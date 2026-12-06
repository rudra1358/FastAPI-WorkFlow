"""Text cleaning shared by training (train.py) AND serving (the saved pipeline).

Because `clean_text` is passed to TfidfVectorizer as `preprocessor=`, joblib saves a
*reference* to `app.preprocessing.clean_text` inside the model file. That guarantees the
API cleans text exactly like training did - but it also means this module must be
importable wherever the model is loaded (keep the path and name stable!).
"""
import re
import unicodedata

URL_RE = re.compile(r"https?://\S+|www\.\S+")
NEGATION_RE = re.compile(r"n't\b")  # "didn't" -> "did not": keeps the negation as its own word
NON_TEXT_RE = re.compile(r"[^a-z0-9!?' ]+")
SPACES_RE = re.compile(r"\s+")


def clean_text(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)  # unify look-alike unicode characters
    text = text.replace("’", "'").lower()  # curly apostrophe -> straight, then lowercase
    text = URL_RE.sub(" url ", text)
    text = NEGATION_RE.sub(" not", text)
    text = NON_TEXT_RE.sub(" ", text)  # drop emojis, punctuation (keep ! and ?)
    return SPACES_RE.sub(" ", text).strip()
