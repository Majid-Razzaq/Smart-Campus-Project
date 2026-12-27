# Smart Campus AI Service

Python Flask service that classifies student complaints (category + priority),
recommends the responsible department, and finds similar historical complaints
with ChromaDB. Consumed by the Laravel app through
`app/Services/Ai/FlaskAiAnalyzer.php`.

## Setup (Windows, Python 3.10+)

```powershell
cd ai-service
python -m venv venv
venv\Scripts\pip install -r requirements.txt
venv\Scripts\python build_dataset.py      # data/complaints.csv (630 rows)
venv\Scripts\python train.py category     # models/category_model.pkl
venv\Scripts\python train.py priority     # models/priority_model.pkl
venv\Scripts\python index_complaints.py   # ChromaDB index (240 complaints)
venv\Scripts\python app.py                # serve on http://127.0.0.1:5001
```

First `index_complaints.py` run downloads the embedding model (~80 MB) once.

Then in the Laravel `.env`:

```
AI_DRIVER=flask
AI_SERVICE_URL=http://127.0.0.1:5001
```

and run `php artisan config:clear`. If the Flask service is down, Laravel
automatically falls back to the PHP keyword analyzer — submission never breaks.

## Endpoints

| Endpoint | Body | Returns |
|---|---|---|
| `GET /health` | – | status + indexed complaint count |
| `POST /ai/analyze` | `{title, description, category, impact}` | `{category, priority, department, confidence, keywords, matched, urgent, scores}` |
| `POST /ai/similar` | `{text, limit, exclude_id}` | `[{id, score}]` |
| `POST /complaints` | `{id, text, category, priority, status, resolution}` | upserts one complaint into ChromaDB |

## How it works

- **Dataset** (`build_dataset.py`): 240 real complaints from
  `database/data/seed.json` + template-generated examples balancing all
  9 categories to 70+ rows each.
- **Models** (`train.py`): TF-IDF (unigrams+bigrams) into the best of
  Naive Bayes / Logistic Regression / Linear SVM, chosen by macro F1 on a
  20% stratified hold-out. Metrics in `models/*_metrics.json`.
- **Safety override** (`app.py`): danger words (fire, gas, sparks, injured…)
  force priority `critical`; impact `safety` guarantees at least `high`.
- **Department**: deterministic lookup from the category → department mapping
  in the seed data (same mapping Oracle holds).
- **Similarity** (`vector_store.py`): ChromaDB with all-MiniLM-L6-v2
  embeddings, cosine similarity, persisted in `chroma_db/`. New complaints are
  indexed automatically by Laravel after each submission.
- **Evaluation** (`evaluate.py`): writes `models/evaluation.md` with accuracy,
  precision, recall, F1 and confusion matrices for both models.

## Files

```
app.py               Flask API (the only long-running process)
preprocessing.py     shared text cleaning (train + serve)
build_dataset.py     seed.json -> data/complaints.csv
train.py             train + compare + save best model
evaluate.py          full evaluation report -> models/evaluation.md
index_complaints.py  bulk-load historical complaints into ChromaDB
vector_store.py      all ChromaDB access
```
