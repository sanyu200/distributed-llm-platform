"""Unit tests for both routing paths of the RAG pipeline."""

from __future__ import annotations

import unittest
from typing import Any

from app.services.rag_pipeline import (
    EmptyQueryError,
    GroqFallbackError,
    RAGPipeline,
    VectorSearchError,
)


class FakeVectorStore:
    def __init__(self, matches: list[dict[str, Any]] | None = None, error: Exception | None = None):
        self.matches = matches or []
        self.error = error
        self.last_query = None
        self.last_top_k = None

    def search(self, query: str, top_k: int = 5) -> list[dict[str, Any]]:
        self.last_query = query
        self.last_top_k = top_k
        if self.error:
            raise self.error
        return self.matches


class RAGPipelineTests(unittest.IsolatedAsyncioTestCase):
    async def test_relevant_vector_result_skips_groq_and_searches_top_three(self):
        store = FakeVectorStore([{
            "id": "agriculture-000002",
            "question": "What are the different methods of irrigation?",
            "answer": "Surface, drip, and sprinkler irrigation.",
            "score": 0.91,
        }])
        groq_calls = []

        async def fake_groq(prompt: str) -> str:
            groq_calls.append(prompt)
            return "Generated answer"

        pipeline = RAGPipeline(store, fake_groq, similarity_threshold=0.8)
        result = await pipeline.answer("  How can I irrigate my field?  ")

        self.assertEqual(result, {
            "answer": "Surface, drip, and sprinkler irrigation.",
            "source": "vector_db",
            "similarity_score": 0.91,
        })
        self.assertEqual(store.last_query, "How can I irrigate my field?")
        self.assertEqual(store.last_top_k, 3)
        self.assertEqual(groq_calls, [])

    async def test_low_similarity_uses_groq_and_returns_best_score(self):
        store = FakeVectorStore([{"answer": "An unrelated stored answer", "score": 0.31}])
        groq_calls = []

        async def fake_groq(prompt: str) -> str:
            groq_calls.append(prompt)
            return "  A generated agriculture answer.  "

        pipeline = RAGPipeline(store, fake_groq, similarity_threshold=0.75)
        result = await pipeline.answer("How should I manage a fungal disease in wheat?")

        self.assertEqual(result, {
            "answer": "A generated agriculture answer.",
            "source": "groq",
            "similarity_score": 0.31,
        })
        self.assertEqual(len(groq_calls), 1)
        self.assertIn("How should I manage a fungal disease in wheat?", groq_calls[0])

    async def test_empty_query_is_rejected_before_search(self):
        store = FakeVectorStore()
        pipeline = RAGPipeline(store, similarity_threshold=0.75)
        with self.assertRaises(EmptyQueryError):
            await pipeline.answer("  \n ")
        self.assertIsNone(store.last_query)

    async def test_groq_errors_are_wrapped_with_original_error(self):
        async def failing_groq(prompt: str) -> str:
            raise TimeoutError("provider timed out")

        pipeline = RAGPipeline(FakeVectorStore(), failing_groq)
        with self.assertRaises(GroqFallbackError) as caught:
            await pipeline.answer("How do I improve soil fertility?")
        self.assertIsInstance(caught.exception.original_error, TimeoutError)
        self.assertEqual(caught.exception.error_type, "TimeoutError")

    async def test_vector_search_errors_are_reported(self):
        pipeline = RAGPipeline(FakeVectorStore(error=OSError("database unavailable")))
        with self.assertRaises(VectorSearchError):
            await pipeline.answer("How do I improve soil fertility?")


if __name__ == "__main__":
    unittest.main()
