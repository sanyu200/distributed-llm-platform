import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from groq import (
    APITimeoutError,
    APIConnectionError,
    RateLimitError,
    APIStatusError
)

from app.schemas import PromptRequest, GenerateResponse
from app.services.rag_pipeline import (
    EmptyQueryError,
    GroqFallbackError,
    RAGPipeline,
    VectorSearchError,
)


load_dotenv()
MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
SIMILARITY_THRESHOLD = float(os.getenv("RAG_SIMILARITY_THRESHOLD", "0.75"))
rag_pipeline = RAGPipeline(similarity_threshold=SIMILARITY_THRESHOLD)


app = FastAPI(
    title="LLM Inference Service",
    description="Microservice de génération de texte avec Groq",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {"status": "running"}


@app.post("/generate", response_model=GenerateResponse)
async def generate(request: PromptRequest):
    try:
        result = await rag_pipeline.answer(request.prompt)

        return GenerateResponse(
            response=result["answer"],
            model=MODEL,
            source=result["source"],
            similarity_score=result["similarity_score"],
        )

    except EmptyQueryError as e:
        raise HTTPException(status_code=422, detail=str(e)) from e

    except VectorSearchError as e:
        raise HTTPException(status_code=503, detail="Agriculture vector search is unavailable") from e

    except GroqFallbackError as e:
        cause = e.original_error
        if isinstance(cause, APITimeoutError):
            raise HTTPException(status_code=504, detail="Groq request timed out") from e
        if isinstance(cause, APIConnectionError):
            raise HTTPException(status_code=503, detail="Unable to connect to Groq") from e
        if isinstance(cause, RateLimitError):
            raise HTTPException(status_code=429, detail="Groq rate limit exceeded") from e
        if isinstance(cause, APIStatusError):
            raise HTTPException(
                status_code=502,
                detail=f"Groq API error: {cause.status_code}",
            ) from e
        if isinstance(cause, ValueError):
            raise HTTPException(status_code=503, detail="Groq is not configured correctly") from e
        raise HTTPException(status_code=502, detail="Groq fallback failed") from e

    except APITimeoutError as e:
        raise HTTPException(
            status_code=504,
            detail="Groq request timed out"
        ) from e

    except APIConnectionError as e:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to Groq"
        ) from e

    except RateLimitError as e:
        raise HTTPException(
            status_code=429,
            detail="Groq rate limit exceeded"
        ) from e

    except APIStatusError as e:
        raise HTTPException(
            status_code=502,
            detail=f"Groq API error: {e.status_code}"
        ) from e

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail="Internal server error"
        ) from e
