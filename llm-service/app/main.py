from fastapi import FastAPI, HTTPException
from groq import (
    APITimeoutError,
    APIConnectionError,
    RateLimitError,
    APIStatusError
)

from app.schemas import PromptRequest, GenerateResponse
from app.llm_client import generate_text, MODEL


app = FastAPI(
    title="LLM Inference Service",
    description="Microservice de génération de texte avec Groq",
    version="1.0.0"
)


@app.get("/health")
async def health_check():
    return {"status": "running"}


@app.post("/generate", response_model=GenerateResponse)
async def generate(request: PromptRequest):
    try:
        response = await generate_text(request.prompt)

        return GenerateResponse(
            response=response,
            model=MODEL
        )

    except APITimeoutError:
        raise HTTPException(
            status_code=504,
            detail="Groq request timed out"
        )

    except APIConnectionError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to Groq"
        )

    except RateLimitError:
        raise HTTPException(
            status_code=429,
            detail="Groq rate limit exceeded"
        )

    except APIStatusError as e:
        print("Groq Error:", e.status_code, e.message)
        raise HTTPException(
            status_code=502,
            detail=f"Groq API error: {e.status_code} - {e.message}"
        )

    except Exception as e:
        print("Internal Error:", str(e))
        raise HTTPException(
            status_code=500,
            detail="Internal server error"
        )