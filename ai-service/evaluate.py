"""Evaluate both saved models and write models/evaluation.md.

Recreates the exact train/test split used in train.py (same random_state),
so the held-out test set was never seen by the saved models.

Run:  venv\\Scripts\\python evaluate.py
"""
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.metrics import (accuracy_score, classification_report,
                             confusion_matrix, precision_recall_fscore_support)
from sklearn.model_selection import train_test_split

from preprocessing import clean_text

BASE = Path(__file__).parent
DATA_CSV = BASE / "data" / "complaints.csv"
OUT_MD = BASE / "models" / "evaluation.md"


def matrix_table(y_test, pred, labels: list[str]) -> str:
    cm = confusion_matrix(y_test, pred, labels=labels)
    lines = ["| actual \\ predicted | " + " | ".join(labels) + " |",
             "|---|" + "---|" * len(labels)]
    for label, row in zip(labels, cm):
        lines.append(f"| **{label}** | " + " | ".join(str(v) for v in row) + " |")
    return "\n".join(lines)


def section(target: str, df: pd.DataFrame) -> str:
    model = joblib.load(BASE / "models" / f"{target}_model.pkl")
    all_metrics = json.loads((BASE / "models" / f"{target}_metrics.json").read_text())

    X = df["text"].map(clean_text)
    _, X_test, _, y_test = train_test_split(
        X, df[target], test_size=0.2, random_state=42, stratify=df[target])
    pred = model.predict(X_test)
    labels = sorted(df[target].unique())

    acc = accuracy_score(y_test, pred)
    prec, rec, f1, _ = precision_recall_fscore_support(
        y_test, pred, average="macro", zero_division=0)

    comparison = ["| Model | Accuracy | Precision | Recall | F1 |", "|---|---|---|---|---|"]
    for name, m in all_metrics["results"].items():
        best = " **(selected)**" if name == all_metrics["best"] else ""
        comparison.append(f"| {name}{best} | {m['accuracy']} | {m['precision']} "
                          f"| {m['recall']} | {m['f1']} |")

    return f"""## {target.capitalize()} model ({all_metrics['best']})

Test set: {len(y_test)} complaints (20% stratified hold-out, never seen in training).

### Model comparison (macro-averaged)

{chr(10).join(comparison)}

### Selected model: accuracy {acc:.3f}, precision {prec:.3f}, recall {rec:.3f}, F1 {f1:.3f}

### Per-class report

```
{classification_report(y_test, pred, zero_division=0)}```

### Confusion matrix

{matrix_table(y_test, pred, labels)}
"""


def main() -> None:
    df = pd.read_csv(DATA_CSV)
    body = f"""# Model Evaluation — Smart Campus AI Service

Dataset: {len(df)} labeled complaints (240 real records from the production seed
data + template-generated synthetic examples balancing every category to 70+).
Preprocessing: lowercase, hyphen joining, letters only. Features: TF-IDF
(unigrams + bigrams, English stopwords removed, min_df=2).

{section("category", df)}

{section("priority", df)}

## Known limitations

- Synthetic rows generated from the same template share wording, so test
  scores are optimistic compared to fully unseen real-world complaints.
- Stopword removal discards negation ("not working"), which can misdirect
  the category model on some phrasings.
- Priority is subjective; the ~89% ceiling reflects label ambiguity, not
  model failure. A rule-based safety override (danger-word list) forces
  `critical` at prediction time, and safety impact guarantees at least `high`.
- Low-confidence predictions are intended for admin review (the `ai_reviewed`
  workflow in the Laravel application).
"""
    OUT_MD.write_text(body, encoding="utf-8")
    print(f"wrote {OUT_MD}")


if __name__ == "__main__":
    main()
