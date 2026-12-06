import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  /* ------------------------------------------------------------------ */
  {
    id: 'file-responses',
    moduleId: 'm14',
    groupId: 'm14-files',
    title: 'File Responses (FileResponse)',
    summary: 'Send a file from disk efficiently with the right headers — and without letting users read files they should not.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 20,
    prerequisites: ['path-parameters', 'http-headers', 'http-exception'],
    related: ['streaming-responses', 'static-files', 'upload-file-advanced'],
    keywords: ['FileResponse', 'download', 'Content-Disposition', 'attachment', 'path traversal', 'send file'],
    learningObjectives: [
      'Return a file with FileResponse and control its download name and media type',
      'Understand Content-Disposition: attachment vs inline',
      'Prevent path traversal attacks when the file name comes from the user',
    ],
    what:
      '`FileResponse` is a response class that sends a file from disk. You give it a path; it reads the file in chunks and sets `Content-Type`, `Content-Length`, `Last-Modified` and `ETag` for you. With `filename=` it also adds `Content-Disposition: attachment; filename="..."` so the browser downloads the file instead of displaying it.',
    why:
      'Reports, invoices (PDF), generated images and exports often already exist as files. `FileResponse` sends them without loading the whole file into memory, supports HTTP range requests (resumable downloads, video seeking) and sets caching headers automatically.',
    how:
      '1. Your endpoint decides which file to send (often after checking permissions).\n2. It returns `FileResponse(path, media_type=..., filename=...)`.\n3. Starlette checks the file, sets headers from the file size and modification time, and streams the bytes in chunks.\n4. If the client sent a `Range` header, only the requested part is sent with status `206 Partial Content`.',
    when:
      'Downloading generated reports, user documents, model artefacts, images that need permission checks.',
    whenNot:
      'Public assets that anyone may see (CSS, JS, logos) → mount `StaticFiles`. Data produced on the fly → `StreamingResponse`. Very large public files at scale → a CDN or object storage (S3 pre-signed URLs), so your API does not spend workers on file transfer.',
    where:
      '"Download invoice" buttons, exporting a trained model file, serving user-uploaded attachments after an ownership check.',
    analogy:
      'A library desk: you ask for a book by name, the librarian checks you are allowed to borrow it, then hands over that exact book — and refuses if you ask for "the key to the staff room".',
    explanation: [
      {
        heading: 'attachment vs inline',
        body: '- `Content-Disposition: attachment; filename="report.pdf"` → the browser downloads the file (set by `filename=`).\n- `inline` → the browser tries to display it (PDF viewer, image). Use `FileResponse(path, filename="x.pdf", content_disposition_type="inline")`.',
      },
      {
        heading: 'Path traversal: the classic security bug',
        body: 'If the file name comes from the user, they can try `../../etc/passwd` to escape your folder. Always:\n1. Build the path inside a fixed base folder.\n2. `.resolve()` it (turns `..` into a real absolute path).\n3. Check `path.is_relative_to(BASE_DIR)` and `path.is_file()`.\n\nBetter still: never use user input as a path — store files under random ids and look up the real path in your database.',
      },
    ],
    examples: [
      {
        id: 'file-response-safe',
        title: 'Safe download endpoint',
        language: 'python',
        filename: 'download.py',
        description: 'Uses `{filename:path}` so the parameter may contain slashes, which makes the traversal check essential.',
        code: `from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse

app = FastAPI()
FILES_DIR = Path("files").resolve()


@app.get("/download/{filename:path}")
def download(filename: str):
    path = (FILES_DIR / filename).resolve()
    # Block path traversal like "../../etc/passwd"
    if not path.is_relative_to(FILES_DIR) or not path.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(path, media_type="text/plain", filename=filename)


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    client = TestClient(app)
    r = client.get("/download/report.txt")
    print(r.status_code, r.headers["content-type"])
    print("content-disposition:", r.headers["content-disposition"])
    print("content-length:", r.headers["content-length"])
    print("body:", r.text)
    r = client.get("/download/..%2F..%2Fsecret.txt")
    print(r.status_code, r.json())
    r = client.get("/download/missing.txt")
    print(r.status_code, r.json())`,
        lineByLine: [
          { lines: '7', text: 'The only folder we serve from, as an absolute path.' },
          { lines: '10', text: '`{filename:path}` lets the parameter include `/` (sub-folders).' },
          { lines: '12', text: 'Join with the base folder and resolve `..` segments into a real path.' },
          { lines: '14-15', text: 'Refuse anything outside FILES_DIR or that is not an existing file. Returning 404 (not 403) does not reveal what exists.' },
          { lines: '16', text: 'Send the file; `filename=` sets the download name.' },
          { lines: '27-28', text: 'An attack attempt with encoded `../` is refused.' },
        ],
        executionSteps: [
          '`GET /download/report.txt` → path resolves to `<project>/files/report.txt`, which is inside FILES_DIR and exists.',
          'FileResponse sets Content-Type, Content-Length and Content-Disposition, then streams the bytes.',
          '`GET /download/..%2F..%2Fsecret.txt` → resolves outside FILES_DIR → 404.',
        ],
        run: 'mkdir files && echo "Quarterly report" > files/report.txt && python download.py',
        output: `200 text/plain; charset=utf-8
content-disposition: attachment; filename="report.txt"
content-length: 17
body: Quarterly report

404 {'detail': 'File not found'}
404 {'detail': 'File not found'}`,
        outputNote: 'Real output from FastAPI 0.165 / Starlette 1.10.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `open(BASE + filename)` with the user-supplied name directly.',
        why: 'Path traversal lets attackers read any file the server can read (config, keys).',
        fix: 'Resolve and check `is_relative_to(base)`, or map ids to paths via the database.',
      },
      {
        mistake: 'Reading the whole file and returning `Response(content=data)`.',
        why: 'Big files are loaded into memory; no range support.',
        fix: 'Return `FileResponse(path)`.',
      },
    ],
    bestPractices: [
      'Check permissions before returning a file.',
      'Store uploaded files under generated names; keep the original name only as metadata.',
      'Use object storage + pre-signed URLs for large or high-traffic files.',
    ],
    realWorld:
      'An invoicing API stores PDFs as `invoices/<uuid>.pdf`. `GET /invoices/{id}/pdf` loads the invoice row, checks it belongs to the current user, and returns `FileResponse(row.path, media_type="application/pdf", filename=f"invoice-{row.number}.pdf")`.',
    quiz: [
      {
        question: 'Which header makes the browser download instead of display?',
        options: ['Content-Type: text/plain', 'Content-Disposition: attachment', 'Cache-Control: no-store', 'Accept: */*'],
        answer: 1,
        explanation: 'FileResponse sets it when you pass filename=.',
      },
      {
        question: 'What is a path traversal attack?',
        options: ['Uploading a huge file', 'Using ../ in a file name to read files outside the intended folder', 'Sending too many requests', 'Guessing passwords'],
        answer: 1,
        explanation: 'Resolve the path and check it stays inside the base folder.',
      },
      {
        question: 'Where should public CSS/JS files usually be served from?',
        options: ['A FileResponse endpoint per file', 'A StaticFiles mount or CDN', 'A WebSocket', 'A background task'],
        answer: 1,
        explanation: 'StaticFiles serves a whole folder without writing endpoints.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'upload-file-advanced',
    moduleId: 'm14',
    groupId: 'm14-files',
    title: 'UploadFile in Depth: Size Limits, Type Checks, Chunked Saving',
    summary: 'Accept uploads safely: limit size, verify the real file type, save in chunks under a generated name.',
    kind: 'practice',
    difficulty: 'advanced',
    estimatedMinutes: 30,
    prerequisites: ['file-uploads', 'http-status-codes'],
    related: ['file-responses', 'static-files', 'background-tasks'],
    keywords: ['UploadFile', 'upload', 'max_body_size', '413', '415', 'magic bytes', 'content-type', 'chunks', 'multipart'],
    learningObjectives: [
      'Explain how UploadFile spools large files to disk',
      'Reject files that are too large (413) or the wrong type (415)',
      'Check magic bytes instead of trusting the client\'s Content-Type',
      'Save a file in chunks under a random name',
      'Use FastAPI 0.165\'s built-in max_body_size limit',
    ],
    what:
      '`UploadFile` is FastAPI\'s type for an uploaded file in a `multipart/form-data` request. It gives you `.filename`, `.content_type`, `.size` and async methods `read()`, `seek()`, `close()`.\n\nUnder the hood it uses a **spooled temporary file**: small uploads stay in memory, bigger ones are moved to a temp file on disk, so a 2 GB upload does not need 2 GB of RAM.',
    why:
      'Uploads are one of the riskiest inputs: users can send huge files (filling your disk/memory), files with a fake extension or type (an executable named `cat.png`), or file names with `../` in them. A production upload endpoint must defend against all of these.',
    how:
      '1. **Limit the body size** early (FastAPI `max_body_size`, or your reverse proxy, e.g. Nginx `client_max_body_size`). Too big → `413 Content Too Large`.\n2. **Check the declared type** (`file.content_type`) against an allow-list → `415 Unsupported Media Type`.\n3. **Check the real type** by reading the first bytes ("magic bytes", e.g. PNG files start with `\\x89PNG`). Then `await file.seek(0)`.\n4. **Save in chunks** (`await file.read(64 * 1024)` in a loop), counting bytes and stopping if the limit is exceeded.\n5. Save under a **generated name** (`uuid4().hex + ".png"`), never the user\'s file name.',
    when:
      'Avatars, document uploads, CSV imports, images for ML inference, any user-provided file.',
    whenNot:
      'Very large files (videos, datasets of many GB): let clients upload **directly to object storage** (S3/GCS pre-signed upload URLs) and only send the resulting key to your API.',
    where:
      'Profile pictures, KYC document upload, "Import contacts from CSV", image-classification APIs that accept a photo.',
    analogy:
      'Airport security for files: a size limit for luggage (413), checking the label on the bag (content type), X-raying what is actually inside (magic bytes), and putting a new barcode tag on it (generated name) instead of trusting what the passenger wrote.',
    explanation: [
      {
        heading: 'bytes vs UploadFile',
        body: '`file: bytes = File()` reads the whole upload into memory — fine for tiny files. `file: UploadFile` streams via a spooled temp file and gives you metadata — use it for anything that might be big.',
      },
      {
        heading: 'Built-in body limits in FastAPI 0.165',
        body: 'This FastAPI version has a `max_body_size` option (in bytes) on `FastAPI(...)`, on `APIRouter(...)` and on each route decorator. A more specific limit overrides the app default. Requests over the limit are rejected with **413** before your code runs. There is also `form_limits={"max_files": ..., "max_fields": ..., "max_part_size": ...}`. Older versions had no such option — you enforced limits in the reverse proxy or by counting bytes as in the example below. Doing both (proxy + app) is good defence in depth.',
      },
      {
        heading: 'Why Content-Type alone is not enough',
        body: 'The `Content-Type` of a file part is chosen by the **client**. A script can label any bytes as `image/png`. Magic bytes (file signatures) are part of the file content itself, so they are a much better check. For images you can go further and open the file with Pillow (`Image.open(...).verify()`). Libraries such as `python-magic` or `filetype` detect many formats.',
      },
    ],
    examples: [
      {
        id: 'upload-advanced',
        title: 'Avatar upload with type check, magic bytes and chunked saving',
        language: 'python',
        filename: 'upload.py',
        code: `import uuid
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile, status

app = FastAPI()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
MAX_BYTES = 1 * 1024 * 1024  # 1 MB
CHUNK_SIZE = 64 * 1024  # read 64 KB at a time
ALLOWED_TYPES = {"image/png": ".png", "image/jpeg": ".jpg"}
MAGIC_BYTES = {b"\\x89PNG\\r\\n\\x1a\\n": "image/png", b"\\xff\\xd8\\xff": "image/jpeg"}


def sniff_type(first_bytes: bytes) -> str | None:
    for magic, mime in MAGIC_BYTES.items():
        if first_bytes.startswith(magic):
            return mime
    return None


@app.post("/avatars", status_code=status.HTTP_201_CREATED)
async def upload_avatar(file: UploadFile):
    # 1. Cheap check: the Content-Type the client claims
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(415, f"Unsupported type {file.content_type}")

    # 2. Real check: look at the first bytes of the file itself
    head = await file.read(8)
    if sniff_type(head) != file.content_type:
        raise HTTPException(415, "File content does not match its type")
    await file.seek(0)

    # 3. Save in chunks, counting bytes, abort if too big
    target = UPLOAD_DIR / f"{uuid.uuid4().hex}{ALLOWED_TYPES[file.content_type]}"
    size = 0
    with target.open("wb") as out:
        while chunk := await file.read(CHUNK_SIZE):
            size += len(chunk)
            if size > MAX_BYTES:
                out.close()
                target.unlink()
                raise HTTPException(413, "File larger than 1 MB")
            out.write(chunk)

    return {"original_name": file.filename, "saved_as": target.name, "bytes": size}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    client = TestClient(app)
    png = b"\\x89PNG\\r\\n\\x1a\\n" + b"\\x00" * 1000
    r = client.post("/avatars", files={"file": ("me.png", png, "image/png")})
    print(r.status_code, {**r.json(), "saved_as": "<uuid>.png"})
    r = client.post("/avatars", files={"file": ("notes.txt", b"hello", "text/plain")})
    print(r.status_code, r.json())
    r = client.post("/avatars", files={"file": ("fake.png", b"MZ-not-an-image", "image/png")})
    print(r.status_code, r.json())
    big = b"\\x89PNG\\r\\n\\x1a\\n" + b"\\x00" * (2 * 1024 * 1024)
    r = client.post("/avatars", files={"file": ("big.png", big, "image/png")})
    print(r.status_code, r.json())
    print("files on disk:", len(list(UPLOAD_DIR.iterdir())))`,
        lineByLine: [
          { lines: '8-13', text: 'Configuration: where to save, size limit, chunk size, allowed types with their extensions, and the magic-byte signatures of PNG and JPEG.' },
          { lines: '16-20', text: 'Detect the real type from the first bytes of the file.' },
          { lines: '25-27', text: 'Reject types not on the allow-list with 415.' },
          { lines: '30-33', text: 'Read 8 bytes, compare the real type with the claimed type, then rewind with `seek(0)` so saving starts at the beginning.' },
          { lines: '36', text: 'Generate a random file name; the extension comes from our own table, not from the user.' },
          { lines: '38-45', text: 'Read 64 KB at a time (`:=` assigns and tests in one step). If the running total passes the limit, delete the partial file and return 413.' },
          { lines: '47', text: 'Return metadata. The original name is only echoed back, never used as a path.' },
        ],
        executionSteps: [
          'A multipart request arrives; FastAPI parses it and wraps the file part in an UploadFile (spooled to disk if large).',
          'The declared content type is checked against the allow-list.',
          'The first 8 bytes are compared with known signatures; the file is rewound.',
          'The file is copied to disk in 64 KB chunks while counting the size.',
          'On success the endpoint returns 201 with the generated file name.',
        ],
        run: 'python upload.py',
        output: `201 {'original_name': 'me.png', 'saved_as': '<uuid>.png', 'bytes': 1008}
415 {'detail': 'Unsupported type text/plain'}
415 {'detail': 'File content does not match its type'}
413 {'detail': 'File larger than 1 MB'}
files on disk: 1`,
        outputNote: 'Real output. The random file name is replaced with <uuid> for readability.',
      },
      {
        id: 'upload-max-body-size',
        title: 'Built-in limit: max_body_size (FastAPI 0.165)',
        language: 'python',
        filename: 'bodylimit.py',
        description: 'The app-wide default is 5 MB; one route lowers it to 1 KB. Requests over the limit never reach your function.',
        code: `from fastapi import FastAPI, UploadFile

app = FastAPI(max_body_size=5 * 1024 * 1024)  # 5 MB default for every route


@app.post("/small", max_body_size=1024)  # this route allows only 1 KB
async def small(file: UploadFile):
    return {"bytes": len(await file.read())}


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    client = TestClient(app)
    print(client.post("/small", files={"file": ("a.bin", b"x" * 100)}).json())
    r = client.post("/small", files={"file": ("a.bin", b"x" * 5000)})
    print(r.status_code, repr(r.text), r.headers.get("content-type"))`,
        lineByLine: [
          { lines: '3', text: 'App-wide default limit for the whole request body (including multipart overhead).' },
          { lines: '6', text: 'A route-specific limit overrides the default.' },
          { lines: '15-16', text: 'A 5000-byte upload exceeds 1 KB and is rejected with 413.' },
        ],
        run: 'python bodylimit.py',
        output: `{'bytes': 100}
413 'Content Too Large' text/plain; charset=utf-8`,
        outputNote: 'Real output from FastAPI 0.165.2. The 413 body is plain text, not JSON.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Saving with the user\'s file name: `open(f"uploads/{file.filename}", "wb")`.',
        why: 'Names like `../../app/main.py` overwrite your files; duplicates overwrite each other.',
        fix: 'Generate the name (`uuid4().hex`) and keep the original only as metadata.',
      },
      {
        mistake: 'Trusting `file.content_type` alone.',
        why: 'The client sets it; any bytes can be labelled image/png.',
        fix: 'Check magic bytes (or open the image with Pillow).',
      },
      {
        mistake: '`data = await file.read()` on unbounded uploads.',
        why: 'Loads the whole file into memory; a large upload can crash the worker.',
        fix: 'Limit body size and read in chunks.',
      },
      {
        mistake: 'Forgetting `await file.seek(0)` after peeking at the first bytes.',
        why: 'The saved file would be missing its first bytes and be corrupted.',
        fix: 'Rewind before reading the rest.',
      },
    ],
    bestPractices: [
      'Enforce size limits in the proxy and in the app.',
      'Allow-list types; verify content; generate names.',
      'Store uploads outside the code folder, ideally in object storage.',
      'Scan for malware if users share files with each other.',
      'Process heavy files (resize, OCR) in background jobs.',
    ],
    realWorld:
      'A dating app\'s photo upload limits the body to 10 MB, accepts only JPEG/PNG/WebP after checking signatures, re-encodes the image with Pillow (removing hidden metadata such as GPS location), saves it to S3 under a UUID key, and queues a moderation job.',
    quiz: [
      {
        question: 'Which status code means "the file is too large"?',
        options: ['400', '413', '415', '422'],
        answer: 1,
        explanation: '413 Content Too Large. 415 is for unsupported media types.',
      },
      {
        question: 'Why check magic bytes?',
        options: ['They compress the file', 'They are part of the file content and reveal the real format, unlike the client-chosen Content-Type', 'They are required by HTTP', 'To get the file name'],
        answer: 1,
        explanation: 'The declared type is just a label sent by the client.',
      },
      {
        question: 'What does UploadFile do with a large upload?',
        options: ['Keeps it all in RAM', 'Spools it to a temporary file on disk', 'Rejects it', 'Sends it to S3'],
        answer: 1,
        explanation: 'SpooledTemporaryFile moves data to disk after a size threshold.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'static-files',
    moduleId: 'm14',
    groupId: 'm14-files',
    title: 'Static Files (StaticFiles)',
    summary: 'Serve a whole folder of CSS, JavaScript, images or a built frontend with one app.mount() line.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 15,
    prerequisites: ['first-endpoint'],
    related: ['jinja2-templates', 'file-responses'],
    keywords: ['StaticFiles', 'mount', 'css', 'js', 'images', 'assets', 'spa', 'html=True'],
    learningObjectives: [
      'Mount a folder with StaticFiles',
      'Explain what "mounting" a sub-application means',
      'Build URLs to static files with url_for',
      'Know when a CDN or Nginx should serve static files instead',
    ],
    what:
      '**Static files** are files sent to the browser exactly as they are stored: CSS, JavaScript, images, fonts. `StaticFiles` is a small ASGI app that serves every file in a folder.\n\n`app.mount("/static", StaticFiles(directory="static"), name="static")` means: every URL starting with `/static/` is handled by StaticFiles, so `static/css/site.css` is available at `/static/css/site.css`.',
    why:
      'Server-rendered pages need CSS and images; small tools and demos may want to ship a frontend with the API. Writing one endpoint per file would be silly — mounting a folder handles all of them, with correct content types, `ETag`/`Last-Modified` caching headers and 404s for missing files.',
    how:
      '1. `app.mount(path, app, name)` attaches an independent sub-application at a URL prefix. Requests with that prefix skip FastAPI routing and go straight to it.\n2. StaticFiles strips the prefix, finds the file under `directory`, guesses its type from the extension and streams it (like FileResponse).\n3. It also prevents path traversal outside the folder.\n4. `name="static"` lets templates build URLs with `url_for("static", path="/css/site.css")`.',
    when:
      'Server-rendered sites with Jinja2, admin pages, demos, internal tools, serving a built single-page app (React/Vue) from the same server with `StaticFiles(directory="dist", html=True)`.',
    whenNot:
      'High-traffic production assets: a CDN or Nginx serves static files faster and frees your Python workers. Private files that need permission checks → FileResponse in an endpoint.',
    where:
      'Admin dashboards, documentation sites, small full-stack apps, ML demos with a simple HTML upload form.',
    analogy:
      'A self-service shelf in a shop: customers take what is on the shelf (any file in the folder) without asking a shop assistant (your endpoint code) for each item.',
    explanation: [
      {
        heading: 'Mounted apps are separate',
        body: 'Mounted apps do not appear in `/docs`, and FastAPI dependencies do not run for them. Middleware added to the main app **does** wrap them.',
      },
      {
        heading: 'Serving a single-page app',
        body: '`app.mount("/", StaticFiles(directory="dist", html=True), name="spa")` serves `index.html` for `/`. Mount it **last**, after your API routes (e.g. under `/api`), because a mount at `/` would otherwise catch everything.',
      },
    ],
    examples: [
      {
        id: 'static-and-templates',
        title: 'Static folder + a page that links to it',
        language: 'python',
        filename: 'web.py',
        description: 'Folder layout: `static/css/site.css`, `templates/base.html`, `templates/products.html`. The template part is explained in the next topic; here focus on the `mount` line and the CSS request.',
        code: `from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

PRODUCTS = [{"name": "Keyboard", "price": 49.5}, {"name": "<script>alert(1)</script>", "price": 5}]


@app.get("/products", response_class=HTMLResponse)
def products_page(request: Request, user: str = "guest"):
    return templates.TemplateResponse(
        request, "products.html", {"user": user, "products": PRODUCTS}
    )


if __name__ == "__main__":
    from fastapi.testclient import TestClient
    client = TestClient(app)
    r = client.get("/static/css/site.css")
    print(r.status_code, r.headers["content-type"], "|", r.text.strip())
    print(client.get("/static/missing.css").status_code)
    r = client.get("/products", params={"user": "Ada"})
    print(r.status_code, r.headers["content-type"])
    print(r.text)`,
        lineByLine: [
          { lines: '3', text: 'StaticFiles (re-exported from Starlette).' },
          { lines: '7', text: 'Mount the `static` folder at `/static` and name it "static" for url_for.' },
          { lines: '8', text: 'Template engine pointing at the `templates` folder (next topic).' },
          { lines: '23-24', text: 'A CSS file is served with the correct content type; a missing file gives 404.' },
        ],
        run: 'python web.py',
        output: `200 text/css; charset=utf-8 | body { font-family: sans-serif; }
404
200 text/html; charset=utf-8
<!doctype html>
<html>
<head>
  <title>Products</title>
  <link rel="stylesheet" href="http://testserver/static/css/site.css">
</head>
<body>
<h1>Hello, Ada!</h1>
<ul>

  <li>Keyboard — $49.50</li>

  <li>&lt;script&gt;alert(1)&lt;/script&gt; — $5.00</li>

</ul>
</body>
</html>`,
        outputNote: 'Real output. "testserver" is TestClient\'s host name; in a browser you would see your real host.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Mounting StaticFiles at "/" before defining API routes.',
        why: 'The mount catches every path, so API routes are never reached.',
        fix: 'Mount the SPA last, or under its own prefix.',
      },
      {
        mistake: 'Relative `directory="static"` when starting the server from a different folder.',
        why: 'The path is relative to the current working directory → "Directory does not exist" at startup.',
        fix: 'Build it from the file: `Path(__file__).parent / "static"`.',
      },
    ],
    bestPractices: [
      'Use `url_for("static", path=...)` in templates instead of hard-coded URLs.',
      'Put a CDN or Nginx in front for heavy static traffic.',
      'Never put secrets or private uploads in the static folder.',
    ],
    realWorld:
      'An internal ML labelling tool serves its HTML pages with Jinja2 and its CSS/JS/icons from `/static`, all in one FastAPI container. No separate frontend server is needed.',
    quiz: [
      {
        question: 'After `app.mount("/static", StaticFiles(directory="assets"))`, which URL serves `assets/logo.png`?',
        options: ['/assets/logo.png', '/static/logo.png', '/logo.png', '/static/assets/logo.png'],
        answer: 1,
        explanation: 'The URL prefix is /static; the folder name does not appear in the URL.',
      },
      {
        question: 'Do mounted StaticFiles appear in /docs?',
        options: ['Yes', 'No — mounted apps are separate from FastAPI routing and OpenAPI', 'Only images', 'Only if html=True'],
        answer: 1,
        explanation: 'Mounts are independent ASGI apps.',
      },
      {
        question: 'What is the `name="static"` used for?',
        options: ['Logging', 'Building URLs with url_for("static", path=...)', 'Caching', 'Security'],
        answer: 1,
        explanation: 'Named mounts can be referenced when generating URLs.',
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: 'jinja2-templates',
    moduleId: 'm14',
    groupId: 'm14-files',
    title: 'HTML Templates (Jinja2Templates)',
    summary: 'Render HTML pages on the server by filling Jinja2 templates with data — with automatic escaping against XSS.',
    kind: 'tool',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    prerequisites: ['static-files', 'custom-responses'],
    related: ['sending-emails', 'what-is-frontend'],
    keywords: ['jinja2', 'templates', 'TemplateResponse', 'html', 'server-side rendering', 'xss', 'autoescape', 'htmx'],
    learningObjectives: [
      'Render a template with TemplateResponse and pass a context',
      'Use Jinja2 basics: {{ }}, {% for %}, {% if %}, filters, template inheritance',
      'Explain autoescaping and why it prevents XSS',
    ],
    what:
      'A **template** is an HTML file with placeholders. **Jinja2** is the template language used by Flask, Ansible and FastAPI. `Jinja2Templates(directory="templates")` loads templates, and `templates.TemplateResponse(request, "page.html", {"user": "Ada"})` renders one into an HTML response.\n\nSyntax: `{{ value }}` prints a value, `{% for x in items %}...{% endfor %}` loops, `{% if %}` branches, `{% extends "base.html" %}` / `{% block %}` reuse a layout, `|` applies filters (`{{ price|round(2) }}`).',
    why:
      'Not every app needs a separate React frontend. Admin pages, emails, simple dashboards, server-rendered sites (often with htmx) can be built quickly by rendering HTML on the server. Templates keep HTML out of your Python code and reuse layouts.',
    how:
      '1. Install Jinja2 (`pip install jinja2`; included in `fastapi[standard]`).\n2. Create `Jinja2Templates(directory="templates")` once.\n3. In an endpoint, take `request: Request` and return `templates.TemplateResponse(request, "name.html", context)`.\n4. Jinja2 loads the file, follows `extends`/`include`, replaces placeholders with context values, **escaping** `<`, `>`, `&`, quotes in values, and returns the final HTML string.\n5. The request is put into the context so `url_for(...)` works in the template.',
    when:
      'Server-rendered pages, admin back-offices, HTML emails, small internal tools, progressive enhancement with htmx.',
    whenNot:
      'Rich interactive apps (complex state, offline) are better as a separate SPA calling your JSON API. Do not mix: keep JSON endpoints and HTML endpoints clearly separated (e.g. `/api/...` vs pages).',
    where:
      'Django-style admin panels, invoice HTML that is converted to PDF, transactional email bodies, FastAPI + htmx apps.',
    analogy:
      'A mail-merge letter: one letter template with "Dear {{ name }}", filled in automatically for every customer.',
    explanation: [
      {
        heading: 'Autoescaping = XSS protection',
        body: '**XSS** (cross-site scripting) is when user-provided text containing `<script>` is inserted into a page and runs in other users\' browsers. `Jinja2Templates` enables **autoescaping** for `.html` files, so `<script>` becomes `&lt;script&gt;` (see the output in the example). Never mark user input as safe with `|safe` or `Markup(...)`.',
      },
      {
        heading: 'Template inheritance',
        body: '`base.html` defines the page skeleton with `{% block content %}{% endblock %}`. Child templates start with `{% extends "base.html" %}` and fill the blocks. Change the layout once, every page updates.',
      },
      {
        heading: 'Current call signature',
        body: 'Use `TemplateResponse(request, "name.html", context)` — request first. The older form `TemplateResponse("name.html", {"request": request, ...})` is deprecated.',
      },
    ],
    examples: [
      {
        id: 'jinja-templates',
        title: 'Base layout + product list template',
        language: 'html',
        filename: 'templates/products.html',
        description: 'The two templates used by `web.py` in the Static Files topic. `base.html` holds the layout; `products.html` extends it. Rendered output (with the `<script>` product escaped) is shown in that topic\'s example.',
        code: `<!-- templates/base.html -->
<!doctype html>
<html>
<head>
  <title>{% block title %}Shop{% endblock %}</title>
  <link rel="stylesheet" href="{{ url_for('static', path='/css/site.css') }}">
</head>
<body>{% block content %}{% endblock %}</body>
</html>

<!-- templates/products.html -->
{% extends "base.html" %}
{% block title %}Products{% endblock %}
{% block content %}
<h1>Hello, {{ user }}!</h1>
<ul>
{% for p in products %}
  <li>{{ p.name }} — \${{ "%.2f"|format(p.price) }}</li>
{% else %}
  <li>No products yet.</li>
{% endfor %}
</ul>
{% endblock %}`,
        lineByLine: [
          { lines: '5', text: 'A block with a default title that child templates can replace.' },
          { lines: '6', text: '`url_for` builds the URL to the mounted static folder (works because the request is in the context).' },
          { lines: '12', text: 'Reuse the layout from base.html.' },
          { lines: '15', text: '`{{ user }}` prints a context value, escaped automatically.' },
          { lines: '17-21', text: 'Loop over products; `{% else %}` runs when the list is empty. The `format` filter prints two decimals.' },
        ],
      },
      {
        id: 'jinja-endpoint',
        title: 'The endpoint that renders it',
        language: 'python',
        filename: 'web.py',
        code: `from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates

app = FastAPI()
templates = Jinja2Templates(directory="templates")


@app.get("/products", response_class=HTMLResponse)
def products_page(request: Request, user: str = "guest"):
    return templates.TemplateResponse(
        request, "products.html", {"user": user, "products": [{"name": "Keyboard", "price": 49.5}]}
    )`,
        lineByLine: [
          { lines: '6', text: 'Create the template loader once at import time.' },
          { lines: '9', text: '`response_class=HTMLResponse` documents the route as returning HTML in OpenAPI.' },
          { lines: '11-13', text: 'Render with the request first, then the template name and the context dict.' },
        ],
        run: 'fastapi dev web.py  → open http://127.0.0.1:8000/products?user=Ada',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Building HTML with f-strings: `f"<h1>{user}</h1>"`.',
        why: 'No escaping → XSS if `user` contains HTML.',
        fix: 'Use Jinja2 templates (autoescaping on).',
      },
      {
        mistake: 'Using `|safe` on user content.',
        why: 'It disables escaping for that value.',
        fix: 'Only mark trusted, server-generated HTML as safe.',
      },
      {
        mistake: 'Forgetting to pass `request`.',
        why: '`url_for` in templates needs it; the current API requires it as the first argument.',
        fix: '`TemplateResponse(request, "x.html", ctx)`.',
      },
    ],
    bestPractices: [
      'Keep logic in Python; templates should only display data.',
      'Use a base layout with blocks.',
      'Separate HTML routes from JSON API routes.',
    ],
    realWorld:
      'A small company builds its internal order-management UI with FastAPI + Jinja2 + htmx: each button sends a request that returns a rendered HTML fragment, so the team ships features without a separate frontend project.',
    quiz: [
      {
        question: 'What does `{{ user }}` do in a Jinja2 template?',
        options: ['Runs Python code', 'Prints the value of user, HTML-escaped', 'Defines a block', 'Imports a module'],
        answer: 1,
        explanation: 'Double curly braces output a value; autoescaping makes it safe.',
      },
      {
        question: 'A product name is `<script>alert(1)</script>`. How does it appear in the rendered HTML?',
        options: ['As a running script', 'As &lt;script&gt;alert(1)&lt;/script&gt;', 'It is removed', 'As an error'],
        answer: 1,
        explanation: 'Autoescaping converts special characters to HTML entities.',
      },
      {
        question: 'Which line makes a template reuse a layout?',
        options: ['{% include "base.html" %}', '{% extends "base.html" %}', '{{ base }}', '{% import base %}'],
        answer: 1,
        explanation: 'extends + block is template inheritance.',
      },
    ],
  },
];
