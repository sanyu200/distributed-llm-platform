# Request history for the Dashboard. It comes from PostgreSQL through the backend.
# No local file: every user and every load test is in the same place.

import pandas as pd
import requests

import config

COLUMNS = [
    "timestamp", "request_id", "session_id", "status", "status_code", "error_code",
    "client_latency_ms", "backend_latency_ms", "model",
    "prompt_chars", "max_tokens", "temperature",
    "topic", "question_len", "answer_len",
]


class HistoryError(Exception):
    """The history cannot be loaded. The message is safe to show to the user."""


def load_history(limit=2000):
    """Return the last `limit` requests as a pandas table (empty table if none yet).
    Raises HistoryError if the backend or its database cannot be reached."""
    if config.USE_MOCK:
        raise HistoryError("Demo mode is on (USE_MOCK=true). The dashboard needs the real backend: "
                           "start it and set USE_MOCK=false.")
    try:
        resp = requests.get(config.BACKEND_URL + "/metrics/requests",
                            params={"limit": limit}, timeout=10)
    except requests.RequestException:
        raise HistoryError("Cannot reach the backend. Is it running?")

    if resp.status_code != 200:
        try:
            message = resp.json()["error"]["message"]
        except (ValueError, KeyError, TypeError):
            message = f"The backend answered HTTP {resp.status_code}."
        raise HistoryError(message)

    rows = resp.json()
    if not rows:
        return pd.DataFrame(columns=COLUMNS)

    # Temporary compatibility with the existing dashboard column names:
    #   client_latency_ms  <- latency_ms      (total time measured by the backend)
    #   backend_latency_ms <- llm_latency_ms  (time spent waiting for the LLM only)
    df = pd.DataFrame(rows).rename(columns={"latency_ms": "client_latency_ms",
                                            "llm_latency_ms": "backend_latency_ms"})
    df = df.reindex(columns=COLUMNS)
    df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce", utc=True)
    df["max_tokens"] = df["max_tokens"].astype("Int64")      # "256", not "256.0", in the box plot
    return df