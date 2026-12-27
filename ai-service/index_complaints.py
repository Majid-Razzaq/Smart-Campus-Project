"""Bulk-load the real historical complaints from seed.json into ChromaDB.

Run once (and re-run any time to refresh; upsert makes it idempotent):
    venv\\Scripts\\python index_complaints.py
"""
import json
from pathlib import Path

from vector_store import add_complaint, get_collection

SEED_JSON = Path(__file__).parent.parent / "database" / "data" / "seed.json"


def main() -> None:
    complaints = json.loads(SEED_JSON.read_text(encoding="utf-8"))["complaints"]
    collection = get_collection()
    for c in complaints:
        add_complaint(
            collection,
            complaint_id=c["id"],
            text=f"{c['title']}. {c['description']}".strip(),
            category=c["category"],
            priority=c["priority"],
            status=c["status"],
            resolution=c.get("resolution") or "",
        )
    print(f"indexed {collection.count()} complaints into ChromaDB")


if __name__ == "__main__":
    main()
