"""Authentication for the gateway: register, login, JWT, and the two FastAPI dependencies
used to protect routes:

    Depends(get_current_user)  -> any logged-in user (role "user" or "admin")
    Depends(require_admin)     -> admins only

Design choices:
- Passwords are hashed with argon2 (never stored in clear text).
- The JWT carries the user id and role. Checking it needs NO database access, so the chat
  keeps working even if PostgreSQL is down. Only login/register and admin routes need the DB.
- Registration always creates role "user". Admins are created with create_admin.py.
- All errors use the gateway format {"error": {"code", "message"}} through AppError.
"""
import asyncio
import time
from collections import defaultdict, deque
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import asyncpg
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import APIRouter, Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from . import config, db
from .errors import AppError

_ph = PasswordHasher()
# Used when the email does not exist, so a login takes the same time either way.
_DUMMY_HASH = _ph.hash("not-a-real-password")

_bearer = HTTPBearer(auto_error=False)
router = APIRouter(prefix="/auth", tags=["auth"])

# Simple email shape check (EmailStr would reject addresses like user@agriai.test).
_EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


def check_config() -> None:
    """Called at startup: refuse to start with a weak or missing secret."""
    if len(config.JWT_SECRET) < 32:
        raise RuntimeError(
            "JWT_SECRET is missing or shorter than 32 characters. Generate one with:\n"
            '  python -c "import secrets; print(secrets.token_urlsafe(48))"\n'
            "and put it in the .env file as JWT_SECRET=..."
        )


# ------------------------------------------------------------------ helpers
def hash_password(password: str) -> str:
    return _ph.hash(password)


def _verify(password_hash: str, password: str) -> bool:
    try:
        return _ph.verify(password_hash, password)
    except (VerificationError, InvalidHashError):
        return False


async def _pool() -> asyncpg.Pool:
    pool = await db.get_pool()
    if pool is None:
        raise AppError(503, "DB_UNAVAILABLE", "The database is not reachable.")
    return pool


def create_token(user_id, role: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=config.JWT_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, config.JWT_SECRET, algorithm=config.JWT_ALGORITHM)


def _public(row) -> dict:
    """The user fields the frontend expects: { id, username, email, role }."""
    return {"id": str(row["id"]), "username": row["username"],
            "email": row["email"], "role": row["role"]}


# ------------------------------------------------------------------ login rate limit
# In memory: resets on restart, and each worker keeps its own counter. Fine for a student
# project; use Redis or a reverse proxy if you ever run several instances.
MAX_FAILS = 5
WINDOW_S = 15 * 60
_failed: dict[str, deque] = defaultdict(deque)


def _rate_key(request: Request, email: str) -> str:
    ip = request.client.host if request.client else "unknown"
    return f"{ip}:{email}"


def _check_rate(key: str) -> None:
    now = time.monotonic()
    attempts = _failed[key]
    while attempts and now - attempts[0] > WINDOW_S:
        attempts.popleft()
    if len(attempts) >= MAX_FAILS:
        raise AppError(429, "TOO_MANY_ATTEMPTS", "Too many failed attempts. Try again in a few minutes.")


# ------------------------------------------------------------------ schemas
# Keep these rules in sync with src/utils/validators.js in the frontend.
class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_.-]+$")
    email: str = Field(max_length=254, pattern=_EMAIL_PATTERN)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=128)


# ------------------------------------------------------------------ routes
@router.post("/register", status_code=201)
async def register(body: RegisterRequest):
    pool = await _pool()
    # argon2 is CPU-heavy: run it in a thread so it does not block other requests.
    password_hash = await asyncio.to_thread(hash_password, body.password)
    try:
        row = await pool.fetchrow(
            """INSERT INTO users (username, email, password_hash)
               VALUES ($1, $2, $3)
               RETURNING id, username, email, role""",
            body.username, body.email.strip().lower(), password_hash,
        )
    except asyncpg.UniqueViolationError as exc:
        raise AppError(409, "ALREADY_EXISTS", "This email or username is already used.") from exc
    return _public(row)


@router.post("/login")
async def login(body: LoginRequest, request: Request):
    email = body.email.strip().lower()
    key = _rate_key(request, email)
    _check_rate(key)

    pool = await _pool()
    row = await pool.fetchrow(
        """SELECT id, username, email, role, password_hash, is_active
           FROM users WHERE email = $1""",
        email,
    )
    stored_hash = row["password_hash"] if row else _DUMMY_HASH
    password_ok = await asyncio.to_thread(_verify, stored_hash, body.password)

    # Same error for "unknown email", "wrong password" and "disabled account".
    if row is None or not password_ok or not row["is_active"]:
        _failed[key].append(time.monotonic())
        raise AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.")

    _failed.pop(key, None)
    await pool.execute("UPDATE users SET last_login_at = now() WHERE id = $1", row["id"])
    return {
        "access_token": create_token(row["id"], row["role"]),
        "token_type": "bearer",
        "user": _public(row),
    }


# ------------------------------------------------------------------ dependencies
@dataclass
class CurrentUser:
    id: str
    role: str


async def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> CurrentUser:
    """Reads 'Authorization: Bearer <token>'. 401 if missing, invalid or expired
    (the frontend logs the user out automatically on 401)."""
    if creds is None:
        raise AppError(401, "NOT_AUTHENTICATED", "Authentication required.")
    try:
        payload = jwt.decode(
            creds.credentials,
            config.JWT_SECRET,
            algorithms=[config.JWT_ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
    except jwt.PyJWTError as exc:
        raise AppError(401, "INVALID_TOKEN", "Invalid or expired token.") from exc
    return CurrentUser(id=payload["sub"], role=payload.get("role", "user"))


async def require_admin(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    """Admins only. The role is re-checked in the database (not only in the token), so a
    demoted or disabled admin loses access immediately instead of when the token expires."""
    pool = await _pool()
    row = await pool.fetchrow("SELECT role, is_active FROM users WHERE id = $1", user.id)
    if row is None or not row["is_active"] or row["role"] != "admin":
        raise AppError(403, "FORBIDDEN", "Administrator access required.")
    return user