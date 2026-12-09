"""PostgreSQL connection pool.

The database is for analytics only: if it is down, the API keeps answering users.
We retry the connection every few seconds in the background of normal traffic."""
import asyncio
import logging
import time

import asyncpg

from . import config

log = logging.getLogger("agricol.db")

RETRY_EVERY_S = 10
pool: asyncpg.Pool | None = None
_last_try = 0.0
_lock = asyncio.Lock()


async def _connect() -> None:
    global pool, _last_try
    _last_try = time.monotonic()
    try:
        pool = await asyncpg.create_pool(config.DATABASE_URL, min_size=1, max_size=10,
                                         timeout=5, command_timeout=10)
        log.info("Connected to PostgreSQL")
        await _check_schema()
    except Exception as exc:  # noqa: BLE001 - any failure just disables analytics for now
        pool = None
        log.warning("PostgreSQL unavailable, analytics paused: %s", exc)


async def startup() -> None:
    await _connect()


async def shutdown() -> None:
    if pool is not None:
        await pool.close()


async def get_pool() -> asyncpg.Pool | None:
    """Return the pool, or None if the database is unreachable (retries every 10 s)."""
    if pool is not None:
        return pool
    if time.monotonic() - _last_try < RETRY_EVERY_S:
        return None
    async with _lock:
        if pool is None and time.monotonic() - _last_try >= RETRY_EVERY_S:
            await _connect()
    return pool


async def _check_schema() -> None:
    """Warn loudly if db/002_extra_columns.sql has not been run yet."""
    try:
        missing = await pool.fetchval(
            """SELECT NOT EXISTS (SELECT 1 FROM information_schema.columns
                                  WHERE table_name = 'request_logs' AND column_name = 'llm_latency_ms')""")
        if missing:
            log.error("request_logs is missing columns: run db/002_extra_columns.sql in pgAdmin. "
                      "Until then NO request will be logged.")
    except Exception as exc:  # noqa: BLE001
        log.warning("Schema check failed: %s", exc)


async def ping() -> bool:
    """True if the database answers right now (used by /health)."""
    p = await get_pool()
    if p is None:
        return False
    try:
        await p.fetchval("SELECT 1", timeout=1)
        return True
    except Exception:  # noqa: BLE001
        return False
