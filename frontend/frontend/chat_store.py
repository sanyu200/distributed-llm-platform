# Saves the user's past questions and answers (the "Recent questions" list).
# This is for the user. The Dashboard uses history.py (technical metrics) instead.

import json
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data"
CHATS_FILE = DATA_DIR / "chats.json"
MAX_CHATS = 50        # older ones are dropped
TITLE_LENGTH = 30     # characters shown in the sidebar


def _make_title(text):
    """Short, clean title for the sidebar list."""
    clean = re.sub(r"[*_`#<>\[\]]", "", text)     # remove characters that look like markdown
    clean = " ".join(clean.split())               # remove line breaks and double spaces
    if len(clean) > TITLE_LENGTH:
        clean = clean[:TITLE_LENGTH].rstrip() + "..."
    return clean or "Untitled"


def load_chats():
    """All saved chats, oldest first (empty list if none)."""
    if not CHATS_FILE.exists():
        return []
    try:
        with open(CHATS_FILE, encoding="utf-8") as f:
            data = json.load(f)
    except (json.JSONDecodeError, OSError):
        return []
    return data if isinstance(data, list) else []


def _save(chats):
    DATA_DIR.mkdir(exist_ok=True)
    with open(CHATS_FILE, "w", encoding="utf-8") as f:
        json.dump(chats[-MAX_CHATS:], f, ensure_ascii=False, indent=2)


def add_chat(question, answer):
    """Save one question + answer. Returns its id."""
    chat = {
        "id": uuid.uuid4().hex[:8],
        "title": _make_title(question),
        "question": question,
        "answer": answer,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    chats = load_chats()
    chats.append(chat)
    _save(chats)
    return chat["id"]


def get_chat(chat_id):
    for chat in load_chats():
        if chat.get("id") == chat_id:
            return chat
    return None


def clear_chats():
    if CHATS_FILE.exists():
        CHATS_FILE.unlink()