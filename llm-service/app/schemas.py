from pydantic import BaseModel, Field


# Données reçues depuis le Backend
class PromptRequest(BaseModel):
    prompt: str = Field(
        ..., 
        min_length=1,
        description="Le prompt envoyé au modèle LLM"
    )


# Données retournées au Backend
class GenerateResponse(BaseModel):
    response: str
    model: str