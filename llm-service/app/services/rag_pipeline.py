
"""FastAPI-independent RAG orchestration for agriculture questions."""

from __future__ import annotations

import logging
from typing import Any, Awaitable, Callable, Literal, TypedDict

logger = logging.getLogger(__name__)

TOP_K = 3
DEFAULT_SIMILARITY_THRESHOLD = 0.75
GroqGenerator = Callable[[str], Awaitable[str]]



class RAGResult(TypedDict):
    """Stable result shape for vector-store answers and Groq fallback answers."""

    answer: str
    source: Literal["vector_db", "groq"]
    similarity_score: float | None


class EmptyQueryError(ValueError):
    """Raised when a blank user question is supplied."""


class VectorSearchError(RuntimeError):
    """Raised when the configured vector store cannot search."""


class GroqFallbackError(RuntimeError):
    """Raised when Groq cannot generate a fallback answer."""

    def __init__(self, message: str, original_error: Exception):
        super().__init__(message)
        self.original_error = original_error
        self.error_type = type(original_error).__name__


class RAGPipeline:
    """Route questions to a relevant stored answer or the existing Groq client.

    Dependencies can be injected for tests. By default, vector lookup reuses
    ``AgricultureVectorStore.search`` and Groq is imported lazily on fallback,
    so importing this module does not require a configured API key.
    """

    def __init__(
        self,
        vector_store: Any | None = None,
        groq_generate: GroqGenerator | None = None,
        similarity_threshold: float = DEFAULT_SIMILARITY_THRESHOLD,
    ) -> None:
        if not -1.0 <= similarity_threshold <= 1.0:
            raise ValueError("similarity_threshold must be between -1.0 and 1.0")
        if vector_store is None:
            from app.services.vector_store import AgricultureVectorStore

            vector_store = AgricultureVectorStore()
        self.vector_store = vector_store
        self.groq_generate = groq_generate or self._generate_with_groq
        self.similarity_threshold = similarity_threshold

    @staticmethod
    async def _generate_with_groq(prompt: str) -> str:
        # Delayed import avoids loading app configuration (and requiring its API key)
        # on the vector-database hit path.
        from app.llm_client import generate_text

        return await generate_text(prompt)

    @staticmethod
    def _fallback_prompt(question: str) -> str:
        return (
            "You are an agricultural question answering assistant. "
            "Answer accurately and concisely. If the answer is uncertain, say so.\n\n"
            f"User question: {question.strip()}"
        )

    async def answer(self, question: str) -> RAGResult:
        """Answer with the top relevant stored record, otherwise call Groq."""
        if not isinstance(question, str) or not question.strip():
            raise EmptyQueryError("question must not be empty")

        try:
            matches = self.vector_store.search(question.strip(), top_k=TOP_K)
        except Exception as exc:
            logger.exception("ChromaDB vector search failed")
            raise VectorSearchError("Agriculture vector search failed") from exc
        best = matches[0] if matches else None
        score = float(best["score"]) if best is not None else None
        if (
            best is not None
            and score is not None
            and score >= self.similarity_threshold
            and isinstance(best.get("answer"), str)
            and best["answer"].strip()
        ):
            return {
                "answer": best["answer"],
                "source": "vector_db",
                "similarity_score": score,
            }

        try:
            answer = await self.groq_generate(self._fallback_prompt(question))
        except Exception as exc:
            raise GroqFallbackError("Groq fallback request failed", exc) from exc
        if not isinstance(answer, str) or not answer.strip():
            exc = ValueError("Groq returned an empty answer")
            raise GroqFallbackError("Groq fallback returned no answer", exc) from exc
        return {
            "answer": answer.strip(),
            "source": "groq",
            "similarity_score": score,
        }


async def answer_question(
    question: str,
    *,
    vector_store: Any | None = None,
    groq_generate: GroqGenerator | None = None,
    similarity_threshold: float = DEFAULT_SIMILARITY_THRESHOLD,
) -> RAGResult:
    """Convenience function for callers that do not need to retain a pipeline."""
    pipeline = RAGPipeline(
        vector_store=vector_store,
        groq_generate=groq_generate,
        similarity_threshold=similarity_threshold,
    )
    return await pipeline.answer(question)
