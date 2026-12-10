"""Create (or reset) an admin account. Admins can NOT be created through the website.

Run from the folder that CONTAINS the gateway package, with the package name instead of <package>:

    python -m <package>.create_admin admin@example.com my_username

The password is typed in the terminal (hidden), so it never appears in your shell history.
"""
import asyncio
import getpass
import sys

import asyncpg

from . import config
from .auth import hash_password


async def main(email: str, username: str) -> None:
    password = getpass.getpass("Admin password (min 12 characters): ")
    if len(password) < 12:
        sys.exit("Password too short: use at least 12 characters.")
    if password != getpass.getpass("Repeat password: "):
        sys.exit("The two passwords are different.")

    conn = await asyncpg.connect(config.DATABASE_URL)
    try:
        await conn.execute(
            """INSERT INTO users (username, email, password_hash, role)
               VALUES ($1, $2, $3, 'admin')
               ON CONFLICT (email) DO UPDATE
                   SET role = 'admin', password_hash = EXCLUDED.password_hash, is_active = TRUE""",
            username, email.strip().lower(), hash_password(password),
        )
    finally:
        await conn.close()
    print(f"Admin ready: {email.strip().lower()}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: python -m <package>.create_admin <email> <username>")
    asyncio.run(main(sys.argv[1], sys.argv[2]))