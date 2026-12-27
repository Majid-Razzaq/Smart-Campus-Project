"""Train and evaluate a complaint classifier.

Usage:
    venv\\Scripts\\python train.py category    -> models/category_model.pkl
    venv\\Scripts\\python train.py priority    -> models/priority_model.pkl

Steps: load data/complaints.csv, clean the text (NLP preprocessing),
vectorize with TF-IDF, compare three classifiers on a held-out test set,
save the best pipeline and its metrics.
"""
import json
import sys
from pathlib import Path

import joblib
import pandas as pd

from preprocessing import clean_text
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, precision_recall_fscore_support
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC
from sklearn.feature_extraction.text import TfidfVectorizer

DATA_CSV = Path(__file__).parent / "data" / "complaints.csv"
MODELS_DIR = Path(__file__).parent / "models"


def build_candidates() -> dict[str, Pipeline]:
    """Three standard text classifiers, each behind the same TF-IDF step."""
    def pipeline(clf):
        return Pipeline([
            ("tfidf", TfidfVectorizer(stop_words="english", ngram_range=(1, 2), min_df=2)),
            ("clf", clf),
        ])
    return {
        "Multinomial Naive Bayes": pipeline(MultinomialNB()),
        "Logistic Regression": pipeline(LogisticRegression(max_iter=1000)),
        "Linear SVM": pipeline(LinearSVC()),
    }


def main(target: str) -> None:
    df = pd.read_csv(DATA_CSV)
    X = df["text"].map(clean_text)
    y = df[target]

    # stratify keeps the same category mix in train and test sets
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y)
    print(f"target={target}  train={len(X_train)}  test={len(X_test)}\n")

    results = {}
    for name, model in build_candidates().items():
        model.fit(X_train, y_train)
        pred = model.predict(X_test)
        acc = accuracy_score(y_test, pred)
        prec, rec, f1, _ = precision_recall_fscore_support(
            y_test, pred, average="macro", zero_division=0)
        results[name] = {"model": model, "pred": pred, "accuracy": acc,
                         "precision": prec, "recall": rec, "f1": f1}
        print(f"{name:<26} accuracy={acc:.3f}  precision={prec:.3f}  "
              f"recall={rec:.3f}  f1={f1:.3f}")

    best_name = max(results, key=lambda n: results[n]["f1"])
    best = results[best_name]
    print(f"\nbest model: {best_name}")
    print(classification_report(y_test, best["pred"], zero_division=0))

    MODELS_DIR.mkdir(exist_ok=True)
    joblib.dump(best["model"], MODELS_DIR / f"{target}_model.pkl")
    metrics = {name: {k: round(v, 4) for k, v in r.items() if k not in ("model", "pred")}
               for name, r in results.items()}
    (MODELS_DIR / f"{target}_metrics.json").write_text(
        json.dumps({"best": best_name, "results": metrics}, indent=2))
    print(f"saved models/{target}_model.pkl and models/{target}_metrics.json")


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("category", "priority"):
        sys.exit("usage: python train.py category|priority")
    main(sys.argv[1])
