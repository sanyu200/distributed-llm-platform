from typing import Literal

from pydantic import BaseModel, Field, field_validator


# Données reçues depuis le Backend
class PromptRequest(BaseModel):
    prompt: str = Field(
        ..., 
        min_length=1,
        description="Le prompt envoyé au modèle LLM"
    )

    @field_validator("prompt")
    @classmethod
    def prompt_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("prompt must not be blank")
        return value


# Données retournées au Backend
class GenerateResponse(BaseModel):
    response: str
    model: str
    source: Literal["vector_db", "groq"] = "groq"
    similarity_score: float | None = None
