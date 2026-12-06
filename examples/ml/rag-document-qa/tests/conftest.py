import io

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

KEY = {"X-API-Key": "test-key"}


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
def settings(tmp_path) -> Settings:
    return Settings(api_keys=["test-key"], data_dir=tmp_path / "store", chunk_size_words=60, chunk_overlap_words=15)


@pytest.fixture
def client(settings):
    with TestClient(create_app(settings)) as c:
        yield c


HANDBOOK = (
    "Full-time employees receive 25 paid vacation days per calendar year. "
    "Up to 5 unused vacation days can be carried over into the next year.\n\n"
    "Every employee has an annual learning budget of 1,000 EUR for courses and books.\n\n"
    "Laptops must use full-disk encryption and lock the screen after five minutes."
)


@pytest.fixture
def uploaded(client) -> str:
    r = client.post("/documents", files={"file": ("handbook.md", HANDBOOK.encode(), "text/markdown")}, headers=KEY)
    assert r.status_code == 201, r.text
    return r.json()["doc_id"]


def make_pdf(pages: list[str]) -> bytes:
    """Build a tiny but valid PDF with one line of text per page (no PDF library needed)."""
    objects = ["<< /Type /Catalog /Pages 2 0 R >>"]
    kids = " ".join(f"{3 + 2 * i} 0 R" for i in range(len(pages)))
    objects.append(f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>")
    font_id = 3 + 2 * len(pages)
    for i, text in enumerate(pages):
        stream = f"BT /F1 12 Tf 72 720 Td ({text}) Tj ET".encode()
        objects.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents {4 + 2 * i} 0 R "
            f"/Resources << /Font << /F1 {font_id} 0 R >> >> >>"
        )
        objects.append(f"<< /Length {len(stream)} >>\nstream\n{stream.decode()}\nendstream")
    objects.append("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")

    out = io.BytesIO()
    out.write(b"%PDF-1.4\n")
    offsets = []
    for n, obj in enumerate(objects, 1):
        offsets.append(out.tell())
        out.write(f"{n} 0 obj\n{obj}\nendobj\n".encode())
    xref = out.tell()
    out.write(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode())
    for off in offsets:
        out.write(f"{off:010d} 00000 n \n".encode())
    out.write(f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return out.getvalue()
