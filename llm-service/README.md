
# LLM Service

## 1. Description

This service handles text generation using the Groq API.

It receives prompts from the Backend, sends them to Groq, retrieves the generated response, and returns it to the Backend.

## 2. Technologies

- Python
- FastAPI
- Groq API
- Docker

## 3. Project Structure

```text
llm-service/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── llm_client.py
│   └── schemas.py
├── Dockerfile
├── .dockerignore
├── .gitignore
├── requirements.txt
└── README.md
```

## 4. Configuration

Create a `.env` file and add your Groq API key:

```env
GROQ_API_KEY=your_api_key
```

Never share or upload your API key.

## 5. Run Locally

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the service:

```bash
uvicorn app.main:app --reload --port 8000
```

API documentation:

http://localhost:8000/docs

## 6. Run with Docker

Build the image:

```bash
docker build -t llm-service .
```

Run the container:

```bash
docker run -d --name llm-container -p 8000:8000 --env-file .env llm-service
```

## 7. API Endpoint

- `POST /generate` : Generate a response from a prompt.

## 8. Error Handling

The service handles API errors, request timeouts, and communication problems with Groq.
