"""Everything that reads or writes PostgreSQL for analytics.

The two write functions NEVER raise: analytics must not break the API.
The read functions raise a clean 503 if the database is unreachable."""
import asyncio
import logging
from datetime import datetime, timedelta, timezone

import asyncpg

from . import db
from .errors import AppError

log = logging.getLogger("agricol.metrics")


# ------------------------------------------------------------------ writes
async def record_request(*, request_id, session_id, user_id, endpoint, status_code,
                         latency_ms, error_type, extra) -> None:
    """One row in request_logs (called by the middleware, after the response is ready)."""
    try:
        pool = await db.get_pool()
        if pool is None:
            return
        await pool.execute(
            """INSERT INTO request_logs
                   (request_id, session_id, user_id, endpoint, status_code, latency_ms, error_type,
                    max_tokens, temperature, model, llm_latency_ms, prompt_chars)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)""",
            request_id, session_id, user_id, endpoint, status_code, latency_ms, error_type,
            extra.get("max_tokens"), extra.get("temperature"), extra.get("model"),
            extra.get("llm_latency_ms"), extra.get("prompt_chars"),
        )
    except Exception as exc:  # noqa: BLE001
        log.warning("Could not save request log: %s", exc)


async def save_question(*, request_id, session_id, user_id, question, topic, answer_len,
                        used_rag=False) -> None:
    """One row in questions (called in the background, after the user got the answer)."""
    try:
        pool = await db.get_pool()
        if pool is None:
            return
        await pool.execute(
            """INSERT INTO questions
                   (request_id, session_id, user_id, question, topic, question_len, answer_len, used_rag)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
               ON CONFLICT (request_id) DO NOTHING""",
            request_id, session_id, user_id, question, topic, len(question), answer_len, used_rag,
        )
    except Exception as exc:  # noqa: BLE001
        log.warning("Could not save question: %s", exc)


# ------------------------------------------------------------------ reads
async def _query(kind: str, sql: str, *args):
    """Run a read query. Database problems become clean API errors instead of a vague 500."""
    pool = await db.get_pool()
    if pool is None:
        raise AppError(503, "DB_UNAVAILABLE", "The metrics database is not reachable.")
    try:
        return await getattr(pool, kind)(sql, *args)
    except (asyncpg.UndefinedTableError, asyncpg.UndefinedColumnError) as exc:
        log.error("Database schema out of date: %s", exc)
        raise AppError(500, "DB_SCHEMA", "Database schema is out of date: run db/002_extra_columns.sql.") from exc
    except (asyncpg.PostgresError, asyncpg.InterfaceError, OSError, asyncio.TimeoutError) as exc:
        log.warning("Metrics query failed: %s", exc)
        raise AppError(503, "DB_UNAVAILABLE", "The metrics database is not reachable.") from exc


async def get_requests(limit: int) -> list[dict]:
    """The last `limit` requests, oldest first, with the question's topic and lengths."""
    rows = await _query(
        "fetch",
        """SELECT * FROM (
               SELECT r.created_at                                   AS timestamp,
                      r.request_id::text                             AS request_id,
                      r.session_id,
                      CASE WHEN r.status_code < 400 THEN 'success' ELSE 'error' END AS status,
                      r.status_code,
                      r.error_type                                   AS error_code,
                      r.latency_ms,
                      r.llm_latency_ms,
                      r.model, r.max_tokens, r.temperature, r.prompt_chars,
                      q.topic, q.question_len, q.answer_len
               FROM request_logs r
               LEFT JOIN questions q ON q.request_id = r.request_id
               WHERE r.endpoint = '/generate'
               ORDER BY r.created_at DESC
               LIMIT $1
           ) t ORDER BY timestamp ASC""",
        limit,
    )
    return [dict(r) for r in rows]


async def get_summary(minutes: int | None) -> dict:
    """KPI numbers. Latency stats use successful requests only (a timeout would distort them)."""
    since = datetime.now(timezone.utc) - timedelta(minutes=minutes) if minutes else None
    row = await _query(
        "fetchrow",
        """SELECT COUNT(*)                                             AS total,
                  COUNT(*) FILTER (WHERE status_code < 400)           AS success,
                  COUNT(*) FILTER (WHERE status_code >= 400)          AS errors,
                  COUNT(DISTINCT session_id)                          AS unique_visitors,
                  AVG(latency_ms) FILTER (WHERE status_code < 400)    AS avg_ms,
                  percentile_cont(0.5)  WITHIN GROUP (ORDER BY latency_ms)
                        FILTER (WHERE status_code < 400)              AS median_ms,
                  percentile_cont(0.95) WITHIN GROUP (ORDER BY latency_ms)
                        FILTER (WHERE status_code < 400)              AS p95_ms
           FROM request_logs
           WHERE endpoint = '/generate' AND ($1::timestamptz IS NULL OR created_at >= $1)""",
        since,
    )
    out = dict(row)
    out["error_rate_pct"] = round(100 * out["errors"] / out["total"], 2) if out["total"] else 0.0
    return out


async def get_topics() -> list[dict]:
    """Questions per topic, with the average latency of each topic."""
    rows = await _query(
        "fetch",
        """SELECT q.topic, COUNT(*) AS count, AVG(r.latency_ms) AS avg_latency_ms
           FROM questions q
           LEFT JOIN request_logs r ON r.request_id = q.request_id
           GROUP BY q.topic
           ORDER BY count DESC""")
    return [dict(r) for r in rows]