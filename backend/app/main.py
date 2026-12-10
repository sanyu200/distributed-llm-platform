"""AgriLLM gateway (Member 1).

Frontend  ->  this API  ->  LLM service
                  |
                  +-> PostgreSQL (request_logs, questions)  ->  /metrics/*  ->  dashboard

Contract with the frontend: GET /health, POST /generate,
errors as {"error": {"code", "message"}}.
"""
import asyncio
import logging
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import BackgroundTasks, Depends, FastAPI, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from . import auth, config, db, llm_client, metrics, topics
from .errors import AppError

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("agricol")

LOGGED_PATHS = {"/generate"}          # /health and /metrics/* are not user traffic
_llm_sem = asyncio.Semaphore(config.MAX_CONCURRENT_LLM)
_tasks: set[asyncio.Task] = set()     # keeps a reference so fire-and-forget tasks are not garbage collected


def fire_and_forget(coro) -> None:
    task = asyncio.create_task(coro)
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)


@asynccontextmanager
async def lifespan(app: FastAPI):
    auth.check_config()          # refuse to start without a strong JWT_SECRET
    await db.startup()
    await llm_client.startup()
    yield
    await llm_client.shutdown()
    await db.shutdown()


app = FastAPI(title="AgriLLM Gateway", lifespan=lifespan)
app.include_router(auth.router)       # POST /auth/register, POST /auth/login


# ============================================================ error handling
def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError):
    request.state.error_code = exc.code
    return _error(exc.status_code, exc.code, exc.message)


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    request.state.error_code = "INVALID_REQUEST"
    return _error(422, "INVALID_REQUEST", "The request body is invalid.")


@app.exception_handler(Exception)
async def unexpected_handler(request: Request, exc: Exception):
    log.exception("Unhandled error")
    return _error(500, "INTERNAL_ERROR", "Unexpected server error.")


# ============================================================ middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Gives every request a ticket number (request_id), starts a timer,
    and writes one row in request_logs when the response is ready.
    Background tasks run AFTER the response, so they are not part of the measured latency."""
    if request.url.path not in LOGGED_PATHS:
        return await call_next(request)

    state = request.state
    state.request_id = str(uuid.uuid4())
    state.t0 = time.perf_counter()
    state.extra = {}
    state.error_code = None

    status = 500
    try:
        response = await call_next(request)
        status = response.status_code
        response.headers["X-Request-ID"] = state.request_id
        return response
    except Exception:
        state.error_code = "INTERNAL_ERROR"
        raise
    finally:
        fire_and_forget(metrics.record_request(
            request_id=state.request_id,
            session_id=state.extra.get("session_id"),
            user_id=state.extra.get("user_id"),
            endpoint=request.url.path,
            status_code=status,
            latency_ms=(time.perf_counter() - state.t0) * 1000,
            error_type=state.error_code,
            extra=state.extra,
        ))


# CORS: added AFTER log_requests so it is the outermost layer (it also covers error responses).
# Needed because the React app runs in a browser on another port.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID"],
)


# ============================================================ endpoints
class GenerateRequest(BaseModel):
    prompt: str
    max_tokens: int = Field(256, ge=1, le=4096)
    temperature: float = Field(0.7, ge=0.0, le=2.0)
    # Optional, sent by the frontend for analytics:
    session_id: str | None = Field(None, max_length=64)   # one per browser session = one "visitor"
    question: str | None = Field(None, max_length=2000)   # what the user typed (the prompt may be a long template)


async def classify_and_save_question(request_id, session_id, user_id, question, answer_len) -> None:
    """Runs AFTER the user already has the answer."""
    topic = await topics.classify(question)
    await metrics.save_question(request_id=request_id, session_id=session_id, user_id=user_id,
                                question=question, topic=topic, answer_len=answer_len)


@app.post("/generate")
async def generate(req: GenerateRequest, request: Request, background_tasks: BackgroundTasks,
                   user: auth.CurrentUser = Depends(auth.get_current_user)):
    state = request.state
    prompt = req.prompt.strip()
    # user.id comes from the signed token, never from the request body.
    state.extra.update(session_id=req.session_id, user_id=user.id, prompt_chars=len(prompt),
                       max_tokens=req.max_tokens, temperature=req.temperature)

    if not prompt:
        raise AppError(422, "INVALID_PROMPT", "The prompt must not be empty.")

    # Load shedding: if every LLM slot is busy, fail fast instead of piling up requests.
    if _llm_sem.locked():
        raise AppError(503, "OVERLOADED", "The service is busy, please retry in a moment.")

    started = time.perf_counter()
    try:
        async with _llm_sem:
            result = await asyncio.wait_for(
                llm_client.generate(prompt, req.max_tokens, req.temperature),
                timeout=config.LLM_TIMEOUT_S,
            )
    except (asyncio.TimeoutError, llm_client.LLMTimeout):
        raise AppError(504, "TIMEOUT", "The LLM service took too long to answer.")
    except llm_client.LLMUnavailable as exc:
        log.warning("LLM unavailable: %s", exc)
        raise AppError(503, "LLM_UNAVAILABLE", "The LLM service is not reachable.")
    finally:
        state.extra["llm_latency_ms"] = (time.perf_counter() - started) * 1000

    state.extra["model"] = result.model

    # Analytics are scheduled, not awaited: the user gets the answer first.
    question = (req.question or prompt)[:500]
    background_tasks.add_task(classify_and_save_question,
                              state.request_id, req.session_id, user.id, question, len(result.text))

    return {
        "request_id": state.request_id,
        "text": result.text,
        "model": result.model,
        "latency_ms": round((time.perf_counter() - state.t0) * 1000),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/health")
async def health():
    llm_ok = await llm_client.is_available()
    return {
        "status": "ok" if llm_ok else "degraded",   # the frontend shows "unavailable" unless "ok"
        "llm_available": llm_ok,
        "db_connected": await db.ping(),            # DB down does NOT stop the service
        "llm_mode": config.LLM_MODE,
    }


@app.get("/metrics/requests", dependencies=[Depends(auth.require_admin)])
async def metrics_requests(limit: int = Query(500, ge=1, le=5000)):
    return await metrics.get_requests(limit)


@app.get("/metrics/summary", dependencies=[Depends(auth.require_admin)])
async def metrics_summary(minutes: int | None = Query(None, ge=1, description="Only the last N minutes")):
    return await metrics.get_summary(minutes)


@app.get("/metrics/topics", dependencies=[Depends(auth.require_admin)])
async def metrics_topics():
    return await metrics.get_topics()