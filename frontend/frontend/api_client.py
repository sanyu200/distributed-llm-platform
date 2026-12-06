# The only file that talks to the backend (real or fake).
# It always returns the same simple dictionary, whatever happens.

import time
import requests

import config
import mock_client


def _call(method, path, payload=None):
    """Send one request. Returns (status_code, body_dict)."""
    if config.USE_MOCK:
        if path == "/generate":
            return mock_client.mock_generate(payload)
        return mock_client.mock_health()

    url = config.BACKEND_URL + path
    try:
        if method == "POST":
            resp = requests.post(url, json=payload, timeout=config.REQUEST_TIMEOUT_S)
        else:
            resp = requests.get(url, timeout=config.REQUEST_TIMEOUT_S)
    except requests.exceptions.Timeout:
        return 0, {"error": {"code": "CLIENT_TIMEOUT",
                             "message": f"No answer after {config.REQUEST_TIMEOUT_S} seconds."}}
    except requests.exceptions.ConnectionError:
        return 0, {"error": {"code": "BACKEND_UNREACHABLE",
                             "message": "Cannot connect to the backend. Is it running?"}}
    except requests.exceptions.RequestException as e:
        return 0, {"error": {"code": "REQUEST_FAILED", "message": str(e)}}

    try:
        body = resp.json()
    except ValueError:
        body = {"error": {"code": "INVALID_RESPONSE",
                          "message": "The backend did not return valid JSON."}}
    if not isinstance(body, dict):      # e.g. the backend returned a list
        body = {"data": body}
    return resp.status_code, body

def _extract_error(status, body):
    """Understand both our contract format and FastAPI's default {"detail": ...}."""
    err = body.get("error")
    if isinstance(err, dict):
        return err.get("code", f"HTTP_{status}"), err.get("message", "Unknown error")
    detail = body.get("detail")
    if isinstance(detail, str):
        return f"HTTP_{status}", detail
    if detail is not None:
        return f"HTTP_{status}", "Invalid request (the backend rejected the data)."
    return f"HTTP_{status}", "Unexpected response from the backend."

def generate_text(prompt, max_tokens=256, temperature=0.7):
    """Ask the backend to generate text. Never raises: always returns a dict."""
    payload = {"prompt": prompt, "max_tokens": max_tokens, "temperature": temperature}

    start = time.perf_counter()
    status, body = _call("POST", "/generate", payload)
    client_latency_ms = round((time.perf_counter() - start) * 1000)

    ok = status == 200 and "text" in body
    error_code, error_message = (None, None) if ok else _extract_error(status, body)

    return {
        "ok": ok,
        "status_code": status,
        "request_id": body.get("request_id"),
        "text": body.get("text", ""),
        "model": body.get("model"),
        "backend_latency_ms": body.get("latency_ms"),   # measured by the backend
        "client_latency_ms": client_latency_ms,         # measured by us (always available)
        "error_code": error_code,
        "error_message": error_message,
        "timestamp": body.get("timestamp"),
    }


def check_health():
    """Returns True if the backend says it is OK."""
    status, body = _call("GET", "/health")
    return status == 200 and body.get("status") == "ok"