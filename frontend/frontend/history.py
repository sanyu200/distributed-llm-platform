# Saves one line per request in a CSV file, and reads it back as a table.

import csv
from datetime import datetime, timezone
from pathlib import Path
import config
import pandas as pd

DATA_DIR = Path(__file__).parent / "data"
HISTORY_FILE = DATA_DIR / "history.csv"

COLUMNS = [
    "timestamp", "request_id", "status", "status_code", "error_code",
    "client_latency_ms", "backend_latency_ms", "model",
    "prompt_chars", "max_tokens", "temperature", "mode",
]


def add_record(result, prompt, max_tokens, temperature):
    """Save one request (the dict returned by api_client.generate_text)."""
    DATA_DIR.mkdir(exist_ok=True)
    is_new_file = not HISTORY_FILE.exists()

    row = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "request_id": result["request_id"],
        "status": "success" if result["ok"] else "error",
        "status_code": result["status_code"],
        "error_code": result["error_code"],
        "client_latency_ms": result["client_latency_ms"],
        "backend_latency_ms": result["backend_latency_ms"],
        "model": result["model"],
        "prompt_chars": len(prompt),
        "max_tokens": max_tokens,
        "temperature": temperature,
        "mode": "mock" if config.USE_MOCK else "real",
    }

    with open(HISTORY_FILE, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        if is_new_file:
            writer.writeheader()   # write the column names only once
        writer.writerow(row)


def load_history():
    """Return the whole history as a pandas table (empty table if no history yet)."""
    if not HISTORY_FILE.exists():
        return pd.DataFrame(columns=COLUMNS)
    try:
        df = pd.read_csv(HISTORY_FILE)
    except pd.errors.ParserError:
        # File is in an old or damaged format: start fresh instead of crashing
        HISTORY_FILE.rename(HISTORY_FILE.with_name("history_corrupted.csv"))
        return pd.DataFrame(columns=COLUMNS)
    df["timestamp"] = pd.to_datetime(df["timestamp"],
     errors="coerce", utc=True)
    if "mode" not in df.columns:
        df["mode"] = "mock"
    return df


def clear_history():
    """Delete the history file."""
    if HISTORY_FILE.exists():
        HISTORY_FILE.unlink()