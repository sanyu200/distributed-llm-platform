import os

# Defaults work out of the box; environment variables can override them.
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")
USE_MOCK = os.getenv("USE_MOCK", "true").lower() == "true"
REQUEST_TIMEOUT_S = int(os.getenv("REQUEST_TIMEOUT_S", "30"))