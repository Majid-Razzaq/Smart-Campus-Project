"""Smart Campus AI service.

Implements the contract Laravel's FlaskAiAnalyzer expects (see
app/Services/Ai/FlaskAiAnalyzer.php):

    GET  /health          -> liveness check
    POST /ai/analyze      -> {title, description, category, impact}
                             returns {category, priority, department, confidence,
                                      keywords, matched, urgent, scores}
    POST /ai/similar      -> {text, limit, exclude_id}
                             returns [{id, score}] from ChromaDB
    POST /complaints      -> {id, text, category, priority, status, resolution}
                             adds/updates one complaint in the ChromaDB index
"""
import json
from pathlib import Path

import joblib
from flask import Flask, jsonify, request

from preprocessing import clean_text
from vector_store import add_complaint, find_similar, get_collection

BASE = Path(__file__).parent

app = Flask(__name__)

# loaded once at startup, not per request
category_model = joblib.load(BASE / "models" / "category_model.pkl")
priority_model = joblib.load(BASE / "models" / "priority_model.pkl")
collection = get_collection()

# category -> department, read from the same seed data Oracle was loaded from.
# Laravel recomputes this from its own tables; returning it keeps the API
# self-sufficient when called directly.
_seed = json.loads((BASE.parent / "database" / "data" / "seed.json").read_text(encoding="utf-8"))
DEPARTMENT_BY_CATEGORY = {
    cat: d["id"] for d in _seed["departments"] for cat in d["categories"]
}

# safety net: these words force priority to critical even when the ML model,
# which only counts known words, has never seen the phrasing before
DANGER_WORDS = {
    "fire", "smoke", "burning", "burnt", "gas", "fumes", "suffocating",
    "spark", "sparks", "sparking", "shock", "electrocuted", "exposed",
    "injured", "injury", "bleeding", "blood", "collapsed", "dizzy", "fainted",
}


def scores_of(model, cleaned: str) -> dict[str, float]:
    proba = model.predict_proba([cleaned])[0]
    return {c: round(float(p), 4) for c, p in zip(model.classes_, proba)}


def matched_words(cleaned: str) -> dict[str, list[str]]:
    """For each category, the complaint's words that point toward it.

    A word points toward the category where the trained classifier gives it
    the highest weight. Used by Laravel's AI-explanation page.
    """
    tfidf = category_model.named_steps["tfidf"]
    clf = category_model.named_steps["clf"]
    weights = getattr(clf, "feature_log_prob_", None)
    if weights is None:
        weights = clf.coef_  # LogisticRegression / LinearSVC

    matched: dict[str, list[str]] = {c: [] for c in category_model.classes_}
    for word in dict.fromkeys(cleaned.split()):  # unique, in order
        j = tfidf.vocabulary_.get(word)
        if j is not None:
            best_class = category_model.classes_[weights[:, j].argmax()]
            matched[best_class].append(word)
    return matched


@app.get("/health")
def health():
    return jsonify(status="ok", service="smart-campus-ai",
                   indexed_complaints=collection.count())


@app.post("/ai/analyze")
def analyze():
    data = request.get_json(silent=True) or {}
    text = f"{data.get('title', '')}. {data.get('description', '')}"
    cleaned = clean_text(text)
    if len(cleaned.split()) < 3:
        return jsonify(error="provide 'title' and 'description'"), 400

    scores = scores_of(category_model, cleaned)
    category = max(scores, key=scores.get)

    priority_scores = scores_of(priority_model, cleaned)
    priority = max(priority_scores, key=priority_scores.get)
    urgent = sorted(DANGER_WORDS & set(cleaned.split()))
    if urgent:
        priority = "critical"
    elif data.get("impact") == "safety" and priority in ("low", "medium"):
        priority = "high"

    matched = matched_words(cleaned)
    return jsonify(
        category=category,
        priority=priority,
        department=DEPARTMENT_BY_CATEGORY.get(category),
        confidence=scores[category],
        keywords=matched[category],
        matched=matched,
        urgent=urgent,
        scores=scores,
    )


@app.post("/ai/similar")
def similar():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    if not text:
        return jsonify(error="provide 'text'"), 400
    limit = min(int(data.get("limit") or 5), 20)
    exclude_id = data.get("exclude_id")

    # fetch extra so excluding the complaint itself and duplicate texts
    # still leaves `limit` results
    hits, seen_texts = [], set()
    for m in find_similar(collection, text, n=limit + 10):
        if m["id"] == exclude_id or m["text"] in seen_texts or m["similarity"] < 0.35:
            continue
        seen_texts.add(m["text"])
        hits.append({"id": m["id"], "score": m["similarity"]})
        if len(hits) == limit:
            break
    return jsonify(hits)


@app.post("/complaints")
def index_complaint():
    data = request.get_json(silent=True) or {}
    missing = [k for k in ("id", "text", "category", "priority") if not data.get(k)]
    if missing:
        return jsonify(error=f"missing fields: {', '.join(missing)}"), 400
    add_complaint(
        collection,
        complaint_id=str(data["id"]),
        text=data["text"],
        category=data["category"],
        priority=data["priority"],
        status=data.get("status", "submitted"),
        resolution=data.get("resolution") or "",
    )
    return jsonify(indexed=str(data["id"]), total=collection.count()), 201


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5001,
        debug=False,
        use_reloader=False
    )
