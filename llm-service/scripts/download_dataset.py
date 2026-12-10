from pathlib import Path

from datasets import load_dataset


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = PROJECT_ROOT / "data" / "agriculture"
OUTPUT_CSV = DATA_DIR / "agriculture_qa.csv"

# Charger le dataset depuis Hugging Face
dataset = load_dataset(
    "flamiinngo/agronomy-qa-agriculture",
    split="train"
)

# Convertir en DataFrame
df = dataset.to_pandas()

# Créer le dossier de destination
DATA_DIR.mkdir(parents=True, exist_ok=True)

# Exporter en CSV
df.to_csv(
    OUTPUT_CSV,
    index=False,
    encoding="utf-8"
)

print("Dataset downloaded successfully!")
print("Number of rows:", len(df))
print(df.head())
