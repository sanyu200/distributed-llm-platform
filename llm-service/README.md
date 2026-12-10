# LLM Service

Standalone FastAPI service for agriculture question answering. It searches the local ChromaDB collection first and calls Groq only when no stored answer reaches the configured similarity threshold. It exposes `POST /generate` so that other services (for example the Backend) can call it.

## Components

- `app/main.py`: `GET /health` and `POST /generate`
- `app/services/rag_pipeline.py`: top-3 retrieval, configurable relevance threshold, and Groq fallback
- `app/services/vector_store.py`: persistent ChromaDB collection `agriculture_qa`
- `scripts/`: dataset download, cleaning, and embedding utilities
- `tests/`: API, RAG routing, and ChromaDB integration tests
- `data/agriculture/agriculture_qa_embeddings.npy`, `agriculture_qa_records.jsonl`, and `agriculture_qa_embeddings_manifest.json`: prepared vectors and their matching content

```text
llm-service/
├── app/
│   ├── main.py
│   ├── llm_client.py
│   ├── schemas.py
│   └── services/
│       ├── rag_pipeline.py
│       └── vector_store.py
├── scripts/
│   ├── download_dataset.py
│   ├── prepare_agriculture_dataset.py
│   └── embed_agriculture_dataset.py
├── data/agriculture/
├── tests/
├── .env.example
├── Dockerfile
├── requirements.txt
└── README.md
```

The prepared vectors use `sentence-transformers/all-MiniLM-L6-v2`. Chroma uses its built-in ONNX implementation of the same `all-MiniLM-L6-v2` model for text queries. The collection uses cosine distance.

## Configuration

Create a local `.env` file (never commit it) with:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
RAG_SIMILARITY_THRESHOLD=0.75
```

`GROQ_API_KEY` is needed only when retrieval falls back to Groq. `RAG_SIMILARITY_THRESHOLD` is a cosine similarity score from -1 to 1; the default is `0.75`.

## Run locally

From the project root, install the runtime dependencies and start the API:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

API documentation (Swagger): http://localhost:8000/docs

Check health and submit a question:

```powershell
Invoke-RestMethod http://localhost:8000/health
Invoke-RestMethod -Method Post http://localhost:8000/generate -ContentType 'application/json' -Body '{"prompt":"What are the different methods of irrigation?"}'
```

`/generate` accepts `{"prompt":"..."}` and returns `response`, `model`, `source` (`vector_db` or `groq`), and `similarity_score`. Blank prompts return HTTP 422. Groq timeout, connection, rate-limit, and provider errors map to 504, 503, 429, and 502 respectively.

## Tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

The dataset maintenance scripts are optional and require their own tooling packages:

```powershell
python -m pip install datasets pandas sentence-transformers
python scripts/download_dataset.py
python scripts/prepare_agriculture_dataset.py
python scripts/embed_agriculture_dataset.py
```

## Docker

Build the image (the build seeds the image's ChromaDB from the prepared vectors):

```powershell
docker build -t llm-service .
```

Run with named persistent volumes for ChromaDB and its ONNX model cache, and pass the local environment file at runtime:

```powershell
docker run -d --name llm-container -p 8000:8000 --env-file .env -v agriculture_chroma_data:/app/data/agriculture/chroma_db -v agriculture_onnx_cache:/app/data/agriculture/chroma_onnx llm-service
```

Validate the running service:

```powershell
Invoke-RestMethod http://localhost:8000/health
Invoke-RestMethod -Method Post http://localhost:8000/generate -ContentType 'application/json' -Body '{"prompt":"What are the different methods of irrigation?"}'
Invoke-RestMethod -Method Post http://localhost:8000/generate -ContentType 'application/json' -Body '{"prompt":"How should I respond to an unfamiliar crop disease?"}'
```

The second question uses Groq when its similarity score is below the configured threshold. Both named volumes survive container recreation. For local lifecycle cleanup, use `docker stop llm-container` and `docker rm llm-container`; the named volumes remain persistent.
