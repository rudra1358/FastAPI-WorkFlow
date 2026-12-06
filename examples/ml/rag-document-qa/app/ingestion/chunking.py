"""Split long text into overlapping chunks.

Why chunk? Embedding a whole 50-page document into ONE vector blurs every topic together,
and LLM prompts have a size limit. Small chunks (~a paragraph) can be matched precisely
and only the relevant ones are sent to the LLM.

Why overlap? If a key sentence sits on the border between two chunks, overlap makes
sure it appears complete in at least one of them.

    words:   w1 ... w120 | w91 ... w210 | w181 ... w300     (size 120, overlap 30)
                   chunk 0       chunk 1        chunk 2
"""
import re


def chunk_text(text: str, chunk_size: int = 120, overlap: int = 30) -> list[str]:
    if not 0 <= overlap < chunk_size:
        raise ValueError("overlap must be >= 0 and smaller than chunk_size")
    # Each "word" keeps the whitespace that follows it, so joining them back preserves
    # line breaks and paragraphs (useful for headings, lists and sentence splitting later).
    words = re.findall(r"\S+\s*", text)
    if not words:
        return []
    step = chunk_size - overlap  # how far the window moves each time
    chunks = []
    for start in range(0, len(words), step):
        chunks.append("".join(words[start : start + chunk_size]).strip())
        if start + chunk_size >= len(words):  # this window already reached the end
            break
    return chunks
