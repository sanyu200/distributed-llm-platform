# TEST ONLY: a minimal stand-in backend following the proposed API contract.
import time
import uuid
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()


class GenerateRequest(BaseModel):
    prompt: str
    max_tokens: int = 256
    temperature: float = 0.7


@app.get("/health")
def health():
    return {"status": "ok", "llm_available": True}


@app.post("/generate")
def generate(req: GenerateRequest):
    start = time.perf_counter()
    time.sleep(1)  # pretend the LLM works for 1 second
    if "fail" in req.prompt.lower():
        raise HTTPException(status_code=503, detail="LLM down (simulated)")
    return {
        "request_id": uuid.uuid4().hex[:8],
        "text": f"[TEST SERVER] You asked: {req.prompt[:80]}",
        "model": "test-server",
        "latency_ms": round((time.perf_counter() - start) * 1000),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }