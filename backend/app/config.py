"""All settings come from environment variables (or a .env file). Defaults work out of the box."""
import os

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:0000@localhost:5432/agricol")

# Authentication. JWT_SECRET has NO default on purpose: put a long random value in .env
# (python -c "import secrets; print(secrets.token_urlsafe(48))"). The app refuses to start without it.
JWT_SECRET = os.getenv("JWT_SECRET", "")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "60"))

# "fake" = simulated answers (no llm-service needed), "http" = call the real llm-service
LLM_MODE = os.getenv("LLM_MODE", "fake").lower()
LLM_SERVICE_URL = os.getenv("LLM_SERVICE_URL", "http://localhost:8001")
# Must stay BELOW the frontend's REQUEST_TIMEOUT_S (30), so the user sees a clean TIMEOUT
# message from us instead of the frontend giving up first.
LLM_TIMEOUT_S = float(os.getenv("LLM_TIMEOUT_S", "15"))

MAX_CONCURRENT_LLM = int(os.getenv("MAX_CONCURRENT_LLM", "20"))
MAX_CONCURRENT_CLASSIFY = int(os.getenv("MAX_CONCURRENT_CLASSIFY", "3"))
CLASSIFY_TIMEOUT_S = float(os.getenv("CLASSIFY_TIMEOUT_S", "5"))
LLM_CLASSIFY = os.getenv("LLM_CLASSIFY", "false").lower() == "true"

# Fake mode knobs (handy for load tests and failure tests)
FAKE_MIN_S = float(os.getenv("FAKE_LLM_MIN_S", "0.5"))
FAKE_MAX_S = float(os.getenv("FAKE_LLM_MAX_S", "2.5"))
FAKE_FAIL_RATE = float(os.getenv("FAKE_LLM_FAIL_RATE", "0.0"))