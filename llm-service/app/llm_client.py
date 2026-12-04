import os
from dotenv import load_dotenv
from groq import AsyncGroq


# Charger les variables du fichier .env
load_dotenv()

# Récupérer la configuration
API_KEY = os.getenv("GROQ_API_KEY")
MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

# Vérifier la présence de la clé API
if not API_KEY:
    raise ValueError("GROQ_API_KEY est introuvable dans le fichier .env")

# Créer le client Groq asynchrone
client = AsyncGroq(
    api_key=API_KEY,
    timeout=30.0  # Délai maximum d'attente : 30 secondes
)


async def generate_text(prompt: str) -> str:
    """
    Envoyer un prompt à Groq et retourner la réponse générée.
    """

    # Envoyer la requête au modèle
    completion = await client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.7,
        max_completion_tokens=1024
    )

    # Récupérer le texte généré
    response = completion.choices[0].message.content

    return response or ""