"""HTTP contract checks for the standalone FastAPI service."""

from __future__ import annotations

import unittest
from unittest.mock import AsyncMock, patch

import httpx
from groq import APITimeoutError
from fastapi.testclient import TestClient

from app.main import app
from app.services.rag_pipeline import GroqFallbackError, VectorSearchError


class ServiceEndpointTests(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(app)

    def test_health(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "running"})

    def test_generate_vector_database_answer(self):
        result = {
            "answer": "Drip and sprinkler irrigation are common methods.",
            "source": "vector_db",
            "similarity_score": 0.88,
        }
        with patch("app.main.rag_pipeline.answer", new=AsyncMock(return_value=result)):
            response = self.client.post("/generate", json={"prompt": "How can I irrigate crops?"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["source"], "vector_db")
        self.assertEqual(response.json()["similarity_score"], 0.88)
        self.assertEqual(response.json()["response"], result["answer"])

    def test_generate_groq_fallback(self):
        result = {
            "answer": "Monitor the crop and consult local agricultural guidance.",
            "source": "groq",
            "similarity_score": 0.22,
        }
        with patch("app.main.rag_pipeline.answer", new=AsyncMock(return_value=result)):
            response = self.client.post("/generate", json={"prompt": "How do I manage an unknown crop disease?"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["source"], "groq")
        self.assertEqual(response.json()["similarity_score"], 0.22)

    def test_blank_prompt_is_rejected(self):
        response = self.client.post("/generate", json={"prompt": "  "})
        self.assertEqual(response.status_code, 422)

    def test_vector_store_error_maps_to_service_unavailable(self):
        with patch("app.main.rag_pipeline.answer", new=AsyncMock(side_effect=VectorSearchError("unavailable"))):
            response = self.client.post("/generate", json={"prompt": "How can I improve soil health?"})
        self.assertEqual(response.status_code, 503)

    def test_groq_timeout_maps_to_gateway_timeout(self):
        timeout = APITimeoutError(request=httpx.Request("POST", "https://api.groq.com"))
        error = GroqFallbackError("fallback failed", timeout)
        with patch("app.main.rag_pipeline.answer", new=AsyncMock(side_effect=error)):
            response = self.client.post("/generate", json={"prompt": "How can I improve soil health?"})
        self.assertEqual(response.status_code, 504)


if __name__ == "__main__":
    unittest.main()
