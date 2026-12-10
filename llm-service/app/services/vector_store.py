"""Persistent ChromaDB ingestion and cosine-similarity search for agriculture QA."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import chromadb
import numpy as np


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = PROJECT_ROOT / "data" / "agriculture"
DEFAULT_DB_DIR = DATA_DIR / "chroma_db"
COLLECTION_NAME = "agriculture_qa"


def _load_source(
    embeddings_path: Path = DATA_DIR / "agriculture_qa_embeddings.npy",
    records_path: Path = DATA_DIR / "agriculture_qa_records.jsonl",
    manifest_path: Path = DATA_DIR / "agriculture_qa_embeddings_manifest.json",
) -> tuple[np.ndarray, list[dict[str, Any]], dict[str, Any]]:
    """Read and validate the prepared artifacts; never computes embeddings."""
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    vectors = np.load(embeddings_path, mmap_mode="r")
    with records_path.open(encoding="utf-8") as source:
        records = [json.loads(line) for line in source if line.strip()]

    expected_shape = (int(manifest["rows"]), int(manifest["dimensions"]))
    if vectors.shape != expected_shape or len(records) != expected_shape[0]:
        raise ValueError(
            f"Artifact alignment mismatch: embeddings={vectors.shape}, "
            f"records={len(records)}, expected={expected_shape}"
        )
    if not np.isfinite(vectors).all():
        raise ValueError("Embedding file contains NaN or infinite values")
    for index, record in enumerate(records):
        if not all(key in record for key in ("id", "document", "metadata")):
            raise ValueError(f"Record {index} lacks id, document, or metadata")
        metadata = record["metadata"]
        if not isinstance(metadata, dict) or not {"question", "answer"}.issubset(metadata):
            raise ValueError(f"Record {index} must retain question and answer metadata")
    return vectors, records, manifest


def ingest_embeddings(
    db_dir: Path = DEFAULT_DB_DIR,
    batch_size: int = 256,
    embeddings_path: Path = DATA_DIR / "agriculture_qa_embeddings.npy",
    records_path: Path = DATA_DIR / "agriculture_qa_records.jsonl",
    manifest_path: Path = DATA_DIR / "agriculture_qa_embeddings_manifest.json",
) -> dict[str, Any]:
    """Upsert existing vectors in batches, removing stale IDs to reconcile source."""
    if batch_size < 1:
        raise ValueError("batch_size must be at least 1")
    vectors, records, manifest = _load_source(embeddings_path, records_path, manifest_path)
    db_dir.mkdir(parents=True, exist_ok=True)
    client = chromadb.PersistentClient(path=str(db_dir))
    collection = client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine", "embedding_model": manifest["model"]},
    )
    source_ids = {record["id"] for record in records}
    # Upsert makes repeated ingestion safe and updates existing records in place.
    for start in range(0, len(records), batch_size):
        batch = records[start : start + batch_size]
        collection.upsert(
            ids=[record["id"] for record in batch],
            embeddings=np.asarray(vectors[start : start + len(batch)], dtype=np.float32).tolist(),
            documents=[record["document"] for record in batch],
            metadatas=[record["metadata"] for record in batch],
        )

    # If the source shrank, remove IDs from an earlier run so the collection mirrors it.
    existing_ids = collection.get(include=[])["ids"]
    stale_ids = [record_id for record_id in existing_ids if record_id not in source_ids]
    for start in range(0, len(stale_ids), batch_size):
        collection.delete(ids=stale_ids[start : start + batch_size])

    return {
        "collection": collection.name,
        "distance_space": collection.metadata.get("hnsw:space"),
        "ingested": len(records),
        "collection_count": collection.count(),
        "batches": (len(records) + batch_size - 1) // batch_size,
        "stale_ids_removed": len(stale_ids),
        "persist_directory": str(db_dir),
    }


class AgricultureVectorStore:
    """Reusable persistent search client for plain-text queries."""

    def __init__(self, db_dir: Path = DEFAULT_DB_DIR):
        self.client = chromadb.PersistentClient(path=str(db_dir))
        # Keep Chroma's built-in ONNX model cache inside the project data directory.
        # This also makes first-use model downloads independent of a user profile path.
        from chromadb.utils.embedding_functions import ONNXMiniLM_L6_V2

        ONNXMiniLM_L6_V2.DOWNLOAD_PATH = DATA_DIR / "chroma_onnx" / "all-MiniLM-L6-v2"
        ONNXMiniLM_L6_V2.DOWNLOAD_PATH.parent.mkdir(parents=True, exist_ok=True)
        self.collection = self.client.get_collection(name=COLLECTION_NAME)
        if self.collection.metadata.get("hnsw:space") != "cosine":
            raise ValueError("The agriculture_qa collection is not configured for cosine distance")

    def search(self, query: str, top_k: int = 5) -> list[dict[str, Any]]:
        """Return the most similar QA records with cosine similarity scores."""
        if not query or not query.strip():
            raise ValueError("query must not be empty")
        if top_k < 1:
            raise ValueError("top_k must be at least 1")
        matches = self.collection.query(
            # Chroma's built-in ONNXMiniLM_L6_V2 uses the same all-MiniLM-L6-v2 model.
            query_texts=[query.strip()],
            n_results=min(top_k, self.collection.count()),
            include=["documents", "metadatas", "distances"],
        )
        results = []
        for index, record_id in enumerate(matches["ids"][0]):
            distance = float(matches["distances"][0][index])
            metadata = matches["metadatas"][0][index]
            results.append({
                "id": record_id,
                "question": metadata["question"],
                "answer": metadata["answer"],
                "document": matches["documents"][0][index],
                "score": 1.0 - distance,
                "distance": distance,
            })
        return results


if __name__ == "__main__":
    print(json.dumps(ingest_embeddings(), ensure_ascii=False, indent=2))
