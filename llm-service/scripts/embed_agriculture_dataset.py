"""Create Sentence Transformers embeddings and ChromaDB-ready sidecar files."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = PROJECT_ROOT / "data" / "agriculture"
INPUT_CSV = DATA_DIR / "agriculture_qa_clean.csv"
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
EMBEDDINGS_FILE = DATA_DIR / "agriculture_qa_embeddings.npy"
RECORDS_FILE = DATA_DIR / "agriculture_qa_records.jsonl"
MANIFEST_FILE = DATA_DIR / "agriculture_qa_embeddings_manifest.json"


def main() -> None:
    """Encode one question-plus-answer document per row, preserving row order."""
    if not INPUT_CSV.exists():
        raise FileNotFoundError(f"Clean dataset not found: {INPUT_CSV}. Run prepare_agriculture_dataset.py first.")

    df = pd.read_csv(INPUT_CSV, dtype=str, keep_default_na=False)
    if df.empty or df[["question", "answer"]].eq("").any(axis=None):
        raise ValueError("Clean dataset must contain non-empty question and answer text.")

    # Keep the pair together so retrieval can use either field while retaining attribution.
    documents = [f"Question: {row.question}\nAnswer: {row.answer}" for row in df.itertuples(index=False)]
    model = SentenceTransformer(MODEL_NAME)
    vectors = model.encode(
        documents,
        batch_size=32,
        show_progress_bar=True,
        convert_to_numpy=True,
        normalize_embeddings=True,
    ).astype(np.float32)

    if vectors.ndim != 2 or vectors.shape[0] != len(df):
        raise RuntimeError(f"Unexpected embedding shape: {vectors.shape}")
    if not np.isfinite(vectors).all():
        raise RuntimeError("Embeddings contain NaN or infinite values.")

    # IDs, documents and metadata stay aligned with the rows in the cleaned CSV.
    np.save(EMBEDDINGS_FILE, vectors)
    with RECORDS_FILE.open("w", encoding="utf-8", newline="\n") as records:
        for index, (row, document) in enumerate(zip(df.itertuples(index=False), documents)):
            records.write(json.dumps({
                "id": f"agriculture-{index:06d}",
                "document": document,
                "metadata": {"question": row.question, "answer": row.answer},
            }, ensure_ascii=False) + "\n")

    manifest = {
        "model": MODEL_NAME,
        "rows": int(len(df)),
        "dimensions": int(vectors.shape[1]),
        "dtype": str(vectors.dtype),
        "normalized": True,
        "nan_or_infinite_values": int((~np.isfinite(vectors)).sum()),
        "embeddings_file": EMBEDDINGS_FILE.name,
        "records_file": RECORDS_FILE.name,
        "alignment": "row i in embeddings matches line i in records and row i in cleaned CSV",
    }
    MANIFEST_FILE.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    # Reload the saved artifact to verify its shape and values on disk.
    saved = np.load(EMBEDDINGS_FILE, mmap_mode="r")
    record_count = sum(1 for _ in RECORDS_FILE.open(encoding="utf-8"))
    if saved.shape != vectors.shape or record_count != len(df):
        raise RuntimeError("Saved embeddings and record sidecar are not aligned.")
    print(json.dumps({**manifest, "verified_saved_shape": list(saved.shape), "verified_record_count": record_count}, indent=2))


if __name__ == "__main__":
    main()
