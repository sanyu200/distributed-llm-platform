"""Clean the agriculture question/answer CSV without changing answer content."""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = PROJECT_ROOT / "data" / "agriculture"
INPUT_CSV = DATA_DIR / "agriculture_qa.csv"
OUTPUT_CSV = DATA_DIR / "agriculture_qa_clean.csv"
REPORT_JSON = DATA_DIR / "agriculture_qa_clean_report.json"
REQUIRED_COLUMNS = ("question", "answer")


def describe(df: pd.DataFrame) -> dict:
    """Return compact quality and length statistics for the two text fields."""
    return {
        "rows": int(len(df)),
        "columns": {name: str(dtype) for name, dtype in df.dtypes.items()},
        "missing_by_column": {name: int(n) for name, n in df.isna().sum().items()},
        "blank_by_column": {
            name: int(df[name].fillna("").astype(str).str.strip().eq("").sum())
            for name in REQUIRED_COLUMNS
        },
        "exact_duplicate_rows": int(df.duplicated(subset=list(REQUIRED_COLUMNS)).sum()),
        "lengths": {
            name: {
                "min": int(df[name].astype(str).str.len().min()) if len(df) else 0,
                "mean": round(float(df[name].astype(str).str.len().mean()), 2) if len(df) else 0,
                "median": float(df[name].astype(str).str.len().median()) if len(df) else 0,
                "max": int(df[name].astype(str).str.len().max()) if len(df) else 0,
            }
            for name in REQUIRED_COLUMNS
        },
    }


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    source = pd.read_csv(INPUT_CSV, dtype=str, keep_default_na=False)
    missing_columns = set(REQUIRED_COLUMNS) - set(source.columns)
    if missing_columns:
        raise ValueError(f"CSV is missing required columns: {sorted(missing_columns)}")

    before = describe(source)
    cleaned = source.loc[:, list(REQUIRED_COLUMNS)].copy()
    for column in REQUIRED_COLUMNS:
        # Strip surrounding whitespace only; preserve wording, punctuation, and case.
        cleaned[column] = cleaned[column].astype(str).str.strip()
    cleaned = cleaned.loc[
        cleaned["question"].ne("") & cleaned["answer"].ne("")
    ].drop_duplicates(subset=list(REQUIRED_COLUMNS), keep="first").reset_index(drop=True)

    cleaned.to_csv(OUTPUT_CSV, index=False, encoding="utf-8")
    report = {
        "input": str(INPUT_CSV.relative_to(PROJECT_ROOT)),
        "output": str(OUTPUT_CSV.relative_to(PROJECT_ROOT)),
        "before": before,
        "after": describe(cleaned),
        "removed_rows": int(len(source) - len(cleaned)),
        "operations": [
            "trimmed leading and trailing whitespace in question and answer",
            "removed rows with a blank question or answer",
            "removed exact duplicate question-answer pairs after trimming",
        ],
    }
    REPORT_JSON.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
