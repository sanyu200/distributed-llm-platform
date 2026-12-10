FROM python:3.14-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY data/agriculture/agriculture_qa_embeddings.npy data/agriculture/agriculture_qa_records.jsonl data/agriculture/agriculture_qa_embeddings_manifest.json ./data/agriculture/

# Seed the image's persistent collection using the checked-in prepared vectors.
RUN python -c "from app.services.vector_store import ingest_embeddings; print(ingest_embeddings())"

VOLUME ["/app/data/agriculture/chroma_db", "/app/data/agriculture/chroma_onnx"]

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
