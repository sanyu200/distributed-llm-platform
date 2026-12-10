"""The ONLY file that talks to the LLM. Everything else just calls generate().

LLM_MODE=fake  -> simulated answers, so the backend, dashboard and load tests work today.
LLM_MODE=http  -> calls the real llm-service (adapt _generate_http once M2's service is ready).

Fake-mode triggers (same idea as the frontend's fake_backend.py):
  - a prompt containing "fail" -> LLMUnavailable (503)
  - a prompt containing "slow" -> hangs, so the TIMEOUT path (504) can be tested
"""
import asyncio
import random
from dataclasses import dataclass

import httpx

from . import config


class LLMTimeout(Exception):
    pass


class LLMUnavailable(Exception):
    pass


@dataclass
class LLMResult:
    text: str
    model: str


_client: httpx.AsyncClient | None = None


async def startup() -> None:
    global _client
    if config.LLM_MODE == "http":
        _client = httpx.AsyncClient(base_url=config.LLM_SERVICE_URL, timeout=config.LLM_TIMEOUT_S)


async def shutdown() -> None:
    if _client is not None:
        await _client.aclose()


async def is_available() -> bool:
    if config.LLM_MODE != "http":
        return True
    try:
        r = await _client.get("/health", timeout=2)
        return r.status_code == 200
    except httpx.HTTPError:
        return False


async def generate(prompt: str, max_tokens: int, temperature: float,
                   context: list[str] | None = None) -> LLMResult:
    """Ask the LLM for an answer. `context` is where RAG passages will plug in later."""
    if config.LLM_MODE == "http":
        return await _generate_http(prompt, max_tokens, temperature)
    return await _generate_fake(prompt)


async def classify_topic(text: str, topics: list[str]) -> str:
    """Ask the LLM to pick one topic from a fixed list. Not available in fake mode."""
    if config.LLM_MODE != "http":
        raise LLMUnavailable("no classifier in fake mode")
    try:
        r = await _client.post("/classify", json={"text": text, "topics": topics})
        r.raise_for_status()
        return str(r.json()["topic"]).strip().lower()
    except httpx.TimeoutException as exc:
        raise LLMTimeout(str(exc)) from exc
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        raise LLMUnavailable(str(exc)) from exc


# ---------------------------------------------------------------- real service
async def _generate_http(prompt, max_tokens, temperature) -> LLMResult:
    # The llm-service answers with {"response": "...", "model": "..."}.
    try:
        r = await _client.post("/generate", json={
            "prompt": prompt, "max_tokens": max_tokens, "temperature": temperature,
        })
    except httpx.TimeoutException as exc:       # must come first: it is a subclass of HTTPError
        raise LLMTimeout(str(exc)) from exc
    except httpx.HTTPError as exc:
        raise LLMUnavailable(str(exc)) from exc

    if r.status_code != 200:
        raise LLMUnavailable(f"llm-service answered HTTP {r.status_code}: {r.text[:200]}")
    try:
        data = r.json()
        # Accept "response" (current llm-service) or "text" (our own contract).
        text = data.get("response") or data.get("text")
        if not text:
            raise KeyError("response")
        return LLMResult(text=text, model=data.get("model", "unknown"))
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise LLMUnavailable("llm-service returned an unexpected response") from exc


# ---------------------------------------------------------------- fake service
async def _generate_fake(prompt: str) -> LLMResult:
    lowered = prompt.lower()
    if "slow" in lowered:
        await asyncio.sleep(config.LLM_TIMEOUT_S + 30)      # gets cancelled by wait_for
    await asyncio.sleep(random.uniform(config.FAKE_MIN_S, config.FAKE_MAX_S))
    if "fail" in lowered or random.random() < config.FAKE_FAIL_RATE:
        raise LLMUnavailable("simulated LLM failure")
    return LLMResult(
        text=f"[FAKE LLM] You asked: {prompt[:80]}\n\nThis is a simulated answer from the gateway.",
        model="fake-llm",
    )