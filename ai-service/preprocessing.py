"""Shared NLP preprocessing. Used by train.py and app.py so training and
prediction always clean text identically."""
import re


def clean_text(text: str) -> str:
    """Lowercase, join hyphenated words (wi-fi -> wifi), keep letters only,
    squeeze spaces."""
    text = text.lower().replace("-", "")
    text = re.sub(r"[^a-z\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()
