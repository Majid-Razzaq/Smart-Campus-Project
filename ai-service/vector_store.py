"""ChromaDB vector store for complaint similarity search.

Shared by index_complaints.py (bulk load) and app.py (/similar, /complaints).
Documents are embedded with ChromaDB's default sentence-transformer model
(all-MiniLM-L6-v2), so similarity is by meaning, not just shared words.
"""
from pathlib import Path

import chromadb

CHROMA_DIR = str(Path(__file__).parent / "chroma_db")


def get_collection():
    client = chromadb.PersistentClient(path=CHROMA_DIR)
    return client.get_or_create_collection(
        name="complaints", metadata={"hnsw:space": "cosine"})


def add_complaint(collection, complaint_id: str, text: str,
                  category: str, priority: str, status: str = "submitted",
                  resolution: str = "") -> None:
    collection.upsert(
        ids=[complaint_id],
        documents=[text],
        metadatas=[{"category": category, "priority": priority,
                    "status": status, "resolution": resolution}],
    )


def find_similar(collection, text: str, n: int = 5) -> list[dict]:
    res = collection.query(query_texts=[text], n_results=n)
    matches = []
    for cid, doc, meta, dist in zip(res["ids"][0], res["documents"][0],
                                    res["metadatas"][0], res["distances"][0]):
        matches.append({
            "id": cid,
            "text": doc,
            "similarity": round(1 - dist, 4),  # cosine distance -> similarity
            **meta,
        })
    return matches
