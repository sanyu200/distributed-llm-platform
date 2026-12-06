# AgriLLM Frontend and Dashboard (Member 3)

Streamlit interface for the distributed text-generation platform:
**Streamlit frontend → FastAPI backend → remote LLM service**.

## Features
- Chat-style home page: free question, 4 quick actions, recent questions list
- Friendly error messages and a service status indicator
- Performance Dashboard (developers/evaluators): latency KPIs (average, median, p95),
  latency per request, distribution, errors by type, latency by max_tokens,
  client vs backend latency, request history, CSV export
- Mock mode (simulated backend) so the frontend works without the real backend

## Prerequisites
- Python 3.10+
- The backend running (or mock mode)

## Installation
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r frontend/requirements.txt
```

## Run
Always launch from inside the `frontend` folder (the theme file is read from there):
```powershell
cd frontend
streamlit run app.py
```
Open http://localhost:8501.

## Configuration (environment variables)
| Variable | Default | Meaning |
|---|---|---|
| `USE_MOCK` | `true` | `true` = simulated responses, `false` = real backend |
| `BACKEND_URL` | `http://localhost:8000` | Base URL of the FastAPI backend |
| `REQUEST_TIMEOUT_S` | `30` | Seconds to wait for the backend |

Real backend (PowerShell):
```powershell
$env:USE_MOCK = "false"
$env:BACKEND_URL = "http://localhost:8000"
streamlit run app.py
```

## API contract used
See `API_CONTRACT.md`: `GET /health`, `POST /generate`.
Errors are accepted in the contract format `{"error": {"code", "message"}}`
and in FastAPI's default format `{"detail": ...}`.

## Test without the real backend
```powershell
cd frontend/tools
uvicorn fake_backend:app --port 8000
```
Then start Streamlit with `USE_MOCK=false`. A prompt containing the word `fail` triggers a 503.

## Project structure
| File | Role |
|---|---|
| `app.py` | Home page (chat, quick actions, recent questions) |
| `pages/1_Dashboard.py` | Analytics dashboard |
| `api_client.py` | Only module that calls the backend (mock or real) |
| `mock_client.py` | Simulated backend |
| `history.py` | Technical request log (CSV) for the Dashboard |
| `chat_store.py` | User's recent questions (JSON) |
| `theme.py`, `.streamlit/config.toml` | Look and feel |
| `tools/fake_backend.py` | Test-only stand-in backend |

## Data files (created at runtime, not committed)
`frontend/data/history.csv` (metrics) and `frontend/data/chats.json` (recent questions).