"""Turn uploaded files into plain text (one entry per page for PDFs)."""
import io
from dataclasses import dataclass
from pathlib import PurePath

SUPPORTED_EXTENSIONS = {".txt", ".md", ".pdf"}


class ParsingError(Exception):
    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


@dataclass
class PageText:
    page: int | None  # 1-based page number for PDFs, None for text files
    text: str


def parse_document(filename: str, data: bytes) -> list[PageText]:
    # Decide by file extension: browsers send inconsistent Content-Types for .md files.
    extension = PurePath(filename).suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        raise ParsingError(415, f"Unsupported file type {extension!r}. Use .txt, .md or .pdf.")
    if extension == ".pdf":
        pages = _parse_pdf(data)
    else:
        try:
            pages = [PageText(page=None, text=data.decode("utf-8"))]
        except UnicodeDecodeError:
            raise ParsingError(400, "Text files must be UTF-8 encoded.") from None
    pages = [p for p in pages if p.text.strip()]
    if not pages:
        raise ParsingError(422, "No extractable text found (is it a scanned PDF? That needs OCR).")
    return pages


def _parse_pdf(data: bytes) -> list[PageText]:
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError

    try:
        reader = PdfReader(io.BytesIO(data))
        return [PageText(page=i, text=page.extract_text() or "") for i, page in enumerate(reader.pages, start=1)]
    except (PdfReadError, ValueError, KeyError) as exc:
        raise ParsingError(400, f"Could not read the PDF: {exc}") from None
