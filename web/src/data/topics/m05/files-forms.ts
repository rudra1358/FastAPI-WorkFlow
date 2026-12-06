import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'form-data',
    moduleId: 'm05',
    groupId: 'm05-files',
    title: 'Form Data',
    summary: 'Receive HTML form submissions (application/x-www-form-urlencoded or multipart) with Form() — requires python-multipart.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: ['request-body', 'multiple-parameters'],
    related: ['file-uploads', 'request-body', 'oauth2-password-bearer', 'install-fastapi'],
    keywords: ['Form', 'form data', 'x-www-form-urlencoded', 'multipart', 'python-multipart', 'login form'],
    learningObjectives: [
      'Receive form fields with `Form()`',
      'Explain the difference between form data and a JSON body',
      'Receive a whole Pydantic model from form fields',
    ],
    what:
      '**Form data** is how HTML `<form>` elements send data: as `application/x-www-form-urlencoded` (`username=asha&password=...`) or, when files are included, `multipart/form-data`. It is **not JSON**.\n\nIn FastAPI you mark parameters with `Form()`: `username: Annotated[str, Form()]`. Form parsing needs the **python-multipart** package (included in `fastapi[standard]`).',
    why:
      'Classic HTML forms and some standards use form encoding — most famously the **OAuth2 password flow**, which requires `username` and `password` as form fields (FastAPI’s `OAuth2PasswordRequestForm`, Module 10).',
    how:
      '1. The browser/client sends `Content-Type: application/x-www-form-urlencoded` with `key=value&key=value`.\n2. FastAPI sees `Form()` parameters, parses the body with python-multipart, and validates each field with its type and constraints (`Form(min_length=8)` works like `Query`).\n3. You can also declare `data: Annotated[ContactForm, Form()]` to collect fields into a Pydantic model.\n4. A request can use form data **or** JSON — not both. Sending JSON to a form endpoint gives 422 “Field required” for every form field.',
    when:
      'Server-rendered HTML forms, OAuth2 password login, file uploads with extra fields, integrations that post form-encoded webhooks.',
    whenNot:
      'For SPA/mobile clients sending structured data, JSON bodies (Pydantic models) are simpler and support nesting.',
    where:
      'Login pages, contact forms, `POST /token` in OAuth2, payment-provider webhooks.',
    analogy:
      'Form data is a paper form with labelled boxes; JSON is a structured document. Same information, different envelope format — the clerk needs to know which one to expect.',
    explanation: [
      {
        heading: 'Without python-multipart',
        body: 'If it is not installed, FastAPI fails at startup when it sees `Form()`:\n\n```text\nRuntimeError: Form data requires "python-multipart" to be installed.\nYou can install "python-multipart" with:\n\npip install python-multipart\n```\n(real message, FastAPI 0.165 with plain `pip install fastapi`).',
      },
      {
        heading: 'What a form body looks like',
        body: 'For `data={"username": "asha", "password": "correct-horse"}` the client sends `Content-Type: application/x-www-form-urlencoded` and the body `username=asha&password=correct-horse` (real httpx request).',
      },
      {
        heading: 'Booleans from checkboxes',
        body: 'An HTML checkbox sends `remember_me=on` when ticked and nothing when unticked; `remember_me: Annotated[bool, Form()] = False` handles both.',
      },
    ],
    syntax: 'def login(\n    username: Annotated[str, Form()],\n    password: Annotated[str, Form()],\n): ...',
    examples: [
      {
        id: 'form-login-contact',
        title: 'Login form fields and a form-backed model',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Annotated

from fastapi import FastAPI, Form
from pydantic import BaseModel

app = FastAPI()


@app.post("/login")
def login(
    username: Annotated[str, Form()],
    password: Annotated[str, Form(min_length=8)],
    remember_me: Annotated[bool, Form()] = False,
):
    return {"username": username, "remember_me": remember_me}


class ContactForm(BaseModel):
    name: str
    email: str
    message: str


@app.post("/contact")
def contact(data: Annotated[ContactForm, Form()]):  # a whole Pydantic model from form fields
    return {"received": data}`,
        lineByLine: [
          { lines: '11-13', text: 'Each Form() parameter is one form field; constraints work like Query().' },
          { lines: '13', text: 'Checkbox-style boolean with a default.' },
          { lines: '15', text: 'Never return the password.' },
          { lines: '25', text: 'Form() on a model: fields name/email/message are read from the form body.' },
        ],
        executionSteps: [
          'Client sends a form-encoded body.',
          'python-multipart parses it into fields; FastAPI validates each.',
          '"on" converts to True for remember_me.',
          'A JSON body has no form fields → every required field is missing → 422.',
        ],
        run: 'fastapi dev main.py',
        request: `POST /login  (form) username=asha&password=correct-horse&remember_me=on
POST /login  (form) username=asha&password=short
POST /login  (JSON) {"username": "asha", "password": "correct-horse"}
POST /contact (form) name=Asha&email=asha@example.com&message=Hi!`,
        output: `POST /login (form) -> 200 {"username":"asha","remember_me":true}
POST /login (short pw) -> 422 {"detail":[{"type":"string_too_short","loc":["body","password"],"msg":"String should have at least 8 characters","input":"short","ctx":{"min_length":8}}]}
POST /login (JSON!) -> 422 {"detail":[{"type":"missing","loc":["body","username"],"msg":"Field required","input":null},{"type":"missing","loc":["body","password"],"msg":"Field required","input":null}]}
POST /contact -> 200 {"received":{"name":"Asha","email":"asha@example.com","message":"Hi!"}}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient; `data=` sends form encoding, `json=` sends JSON).',
      },
      {
        id: 'form-curl',
        title: 'Sending form data from a terminal',
        language: 'bash',
        description: 'curl `-d` without a JSON content type sends form encoding. PowerShell: `Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/login -Body @{username="asha"; password="correct-horse"}` (a hashtable body is form-encoded).',
        code: 'curl -X POST http://127.0.0.1:8000/login -d "username=asha" -d "password=correct-horse"',
        output: '{"username":"asha","remember_me":false}',
        outputNote: 'Expected response, matching the TestClient behaviour above (remember_me not sent → default false).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Declaring `username: str` without `Form()`.',
        why: 'It becomes a query parameter.',
        fix: '`Annotated[str, Form()]`.',
      },
      {
        mistake: 'Sending JSON from the frontend to a form endpoint.',
        why: 'Form endpoints only parse form encodings → 422 missing fields.',
        fix: 'Send `FormData`/`URLSearchParams` from JS, or change the endpoint to a JSON model.',
      },
      {
        mistake: 'Mixing a JSON body model with Form() fields.',
        why: 'A request has one body with one encoding.',
        fix: 'Use all-form (with files) or all-JSON.',
      },
    ],
    bestPractices: [
      'Use JSON for APIs; use forms where a standard or HTML requires them.',
      'Validate form fields with the same constraints you would use for JSON.',
      'For OAuth2 login use `OAuth2PasswordRequestForm` (Module 10).',
    ],
    realWorld:
      'FastAPI’s OAuth2 tutorial exposes `POST /token` reading `username` and `password` as form fields — that is why Swagger UI’s “Authorize” dialog works out of the box.',
    quiz: [
      {
        question: 'Which package must be installed for Form() to work?',
        options: ['jinja2', 'python-multipart', 'httpx', 'email-validator'],
        answer: 1,
        explanation: 'python-multipart parses form and multipart bodies.',
      },
      {
        question: 'Content-Type of a simple HTML form without files?',
        options: ['application/json', 'application/x-www-form-urlencoded', 'text/plain', 'multipart/mixed'],
        answer: 1,
        explanation: 'Files switch it to multipart/form-data.',
      },
      {
        question: 'Can one endpoint receive a JSON body model and Form() fields in the same request?',
        options: ['Yes', 'No — one body, one encoding', 'Only with PUT', 'Only with Body(embed=True)'],
        answer: 1,
        explanation: 'Form and JSON bodies are mutually exclusive.',
      },
    ],
  },
  {
    id: 'file-uploads',
    moduleId: 'm05',
    groupId: 'm05-files',
    title: 'File Uploads',
    summary: 'Accept uploaded files as bytes (small, in memory) or UploadFile (streamed, with filename and content type); validate type and size.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 20,
    prerequisites: ['form-data'],
    related: ['multiple-file-uploads', 'form-data', 'async-endpoints', 'custom-responses'],
    keywords: ['UploadFile', 'File', 'bytes', 'multipart/form-data', 'upload', 'content_type', '413', '415'],
    learningObjectives: [
      'Choose between `bytes` and `UploadFile`',
      'Read filename, content type and contents of an upload',
      'Reject wrong types (415) and too-large files (413)',
    ],
    what:
      'File uploads arrive as `multipart/form-data` (the browser encoding for forms with `<input type="file">`). FastAPI offers two ways to receive a file:\n- `file: Annotated[bytes, File()]` — the whole file as **bytes in memory**. Simple; fine for small files.\n- `file: UploadFile` — a **file-like object** (backed by a *spooled temporary file*: kept in memory up to a limit, then written to disk). Gives `filename`, `content_type`, `size`, and async methods `read()`, `seek()`, `close()`.\n\nBoth need **python-multipart**.',
    why:
      'Profile pictures, CSV imports, documents, images for ML models — many apps receive files. `UploadFile` handles large files without loading everything into RAM and tells you the original filename and type.',
    how:
      '1. The client sends a multipart body with a part named like your parameter (`file`).\n2. FastAPI/Starlette parses it; large parts spill to a temporary file on disk.\n3. Your function gets `bytes` or an `UploadFile`.\n4. With `UploadFile`: `contents = await file.read()` (in `async def`), or `file.file.read()` in a plain `def`.\n5. Check `file.content_type` and size; raise **415 Unsupported Media Type** or **413 Content Too Large** when needed.',
    when:
      '`UploadFile` almost always. `bytes` only for tiny files where simplicity matters.',
    whenNot:
      'Very large uploads (videos, GBs) are better sent directly to object storage (S3 pre-signed URLs) instead of through your API process.',
    where:
      'Avatar uploads, document management, CSV/Excel import, image classification endpoints (`POST /predict/image`).',
    analogy:
      '`bytes` is someone handing you the whole parcel to hold; `UploadFile` is a claim ticket for a parcel kept in the storage room — you open it when you need it.',
    explanation: [
      {
        heading: 'bytes vs UploadFile',
        body: '- **Memory**: bytes → entire file in RAM; UploadFile → spooled to disk when large.\n- **Metadata**: bytes → none; UploadFile → `filename`, `content_type`, `size`, `headers`.\n- **API**: bytes → plain value; UploadFile → `await read()`, `await seek(0)`, `await close()`, and `.file` (a normal Python file object).',
      },
      {
        heading: 'Do not trust the client’s metadata',
        body: '`content_type` and `filename` are sent by the client and can lie. For security-sensitive uploads, check the file’s actual bytes (e.g. image magic numbers with Pillow), generate your own stored filename, and never use the client filename directly as a path (path traversal: `../../etc/passwd`).',
      },
      {
        heading: 'Saving to disk',
        body: '```python\nimport shutil, uuid\n\nsafe_name = f"{uuid.uuid4()}.png"\nwith open(f"uploads/{safe_name}", "wb") as out:\n    shutil.copyfileobj(file.file, out)  # streams, no full read into memory\n```',
      },
    ],
    syntax: 'from fastapi import File, UploadFile\n\ndef small(file: Annotated[bytes, File()]): ...\nasync def large(file: UploadFile):\n    data = await file.read()',
    examples: [
      {
        id: 'upload-bytes-and-uploadfile',
        title: 'bytes vs UploadFile, with type and size checks',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Annotated

from fastapi import FastAPI, File, HTTPException, UploadFile

app = FastAPI()

ALLOWED_TYPES = {"image/png", "image/jpeg"}
MAX_BYTES = 2 * 1024 * 1024  # 2 MB


@app.post("/upload-bytes")
def upload_bytes(file: Annotated[bytes, File()]):
    # the WHOLE file is read into memory as bytes - fine for small files
    return {"size_in_bytes": len(file)}


@app.post("/avatar")
async def upload_avatar(file: UploadFile):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail=f"Unsupported file type: {file.content_type}")
    contents = await file.read()
    if len(contents) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 2 MB)")
    return {"filename": file.filename, "content_type": file.content_type, "size": len(contents)}`,
        lineByLine: [
          { lines: '12-14', text: '`bytes` + `File()`: simplest, entire file in memory.' },
          { lines: '18', text: '`UploadFile` needs no File() marker; async def because we await read().' },
          { lines: '19-20', text: 'Reject unexpected types with 415 (client-declared type — see warning above).' },
          { lines: '21-23', text: 'Read and enforce a size limit with 413. (For very large files, check `file.size` or read in chunks instead.)' },
          { lines: '24', text: 'Metadata comes from the multipart part headers.' },
        ],
        executionSteps: [
          'Client sends multipart/form-data with a part named "file".',
          'FastAPI builds an UploadFile (spooled temporary file).',
          'Type check → read → size check → JSON summary.',
          'No file part at all → 422 missing ["body", "file"].',
        ],
        run: 'fastapi dev main.py',
        request: `POST /upload-bytes  file=notes.txt (11 bytes, text/plain)
POST /avatar        file=me.png (1008 bytes, image/png)
POST /avatar        file=notes.txt (text/plain)
POST /avatar        file=big.png (3 MB, image/png)
POST /avatar        (no file)`,
        output: `POST /upload-bytes -> 200 {"size_in_bytes":11}
POST /avatar (png) -> 200 {"filename":"me.png","content_type":"image/png","size":1008}
POST /avatar (txt) -> 415 {"detail":"Unsupported file type: text/plain"}
POST /avatar (3MB) -> 413 {"detail":"File too large (max 2 MB)"}
POST /avatar (no file) -> 422 {"detail":[{"type":"missing","loc":["body","file"],"msg":"Field required","input":null}]}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient with files={"file": (name, bytes, type)}).',
      },
      {
        id: 'upload-curl',
        title: 'Uploading from a terminal',
        language: 'bash',
        description: '`-F` sends multipart/form-data; `@` reads a local file. On Windows use `curl.exe` with the same arguments (PowerShell 7+ also supports `Invoke-RestMethod -Form @{file=Get-Item .\\me.png}`).',
        code: 'curl -F "file=@me.png;type=image/png" http://127.0.0.1:8000/avatar',
        output: '{"filename":"me.png","content_type":"image/png","size":1008}',
        outputNote: 'Illustrative: the size depends on your file; the shape matches the TestClient output above.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Using `bytes` for large uploads.',
        why: 'Every upload is fully loaded into RAM; many concurrent uploads can exhaust memory.',
        fix: 'Use `UploadFile` and stream to disk/storage.',
      },
      {
        mistake: 'Saving with the client’s filename: `open(f"uploads/{file.filename}", "wb")`.',
        why: 'Path traversal and overwriting other users’ files.',
        fix: 'Generate your own name (uuid) and validate the extension/content.',
      },
      {
        mistake: 'Calling `file.read()` without `await` in `async def`.',
        why: 'You get a coroutine object instead of bytes.',
        fix: '`await file.read()` in async def, or `file.file.read()` in a plain def.',
      },
      {
        mistake: 'Sending the upload as JSON (base64) to a File() endpoint.',
        why: 'File parameters expect multipart/form-data.',
        fix: 'Use multipart (`FormData` in JS, `-F` in curl, `files=` in httpx).',
      },
    ],
    bestPractices: [
      'Prefer UploadFile; enforce size limits (also at the proxy, e.g. Nginx `client_max_body_size`).',
      'Validate real content, not just the declared content type.',
      'Store files in object storage and keep only metadata in the database.',
    ],
    realWorld:
      'An image-classification API exposes `POST /predict/image` with `file: UploadFile`. It rejects non-images with 415, opens valid ones with Pillow, resizes them, runs the model, and returns the label and confidence.',
    quiz: [
      {
        question: 'Which gives you the original filename?',
        options: ['bytes', 'UploadFile.filename', 'File().name', 'Form()'],
        answer: 1,
        explanation: 'bytes has no metadata.',
      },
      {
        question: 'Why is UploadFile better for big files?',
        options: ['It compresses them', 'It is spooled to disk instead of held entirely in memory', 'It is faster to type', 'It validates images'],
        answer: 1,
        explanation: 'A spooled temporary file moves to disk after a size threshold.',
      },
      {
        question: 'Best status for “file too big”?',
        options: ['400', '413', '415', '422'],
        answer: 1,
        explanation: '413 Content Too Large; 415 is for the wrong type.',
      },
    ],
    challenge: {
      title: 'CSV line counter',
      description: 'Create `POST /csv/lines` that accepts an `UploadFile`, rejects files whose name does not end with `.csv` (400), and returns the number of lines.',
      hints: ['`await file.read()` gives bytes; decode with `.decode("utf-8")`.', 'Use `.splitlines()` to count lines.'],
      solution: `from fastapi import FastAPI, HTTPException, UploadFile

app = FastAPI()


@app.post("/csv/lines")
async def count_lines(file: UploadFile):
    if not (file.filename or "").lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file")
    text = (await file.read()).decode("utf-8")
    return {"filename": file.filename, "lines": len(text.splitlines())}`,
    },
  },
  {
    id: 'multiple-file-uploads',
    moduleId: 'm05',
    groupId: 'm05-files',
    title: 'Multiple File Uploads',
    summary: 'Accept several files in one request with list[UploadFile], optionally together with Form() fields.',
    kind: 'concept',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['file-uploads', 'form-data'],
    related: ['file-uploads', 'form-data', 'background-tasks'],
    keywords: ['multiple files', 'list[UploadFile]', 'multipart', 'gallery upload', 'multiple'],
    learningObjectives: [
      'Receive many files with `list[UploadFile]`',
      'Combine files with form fields in one request',
      'Understand how multipart parts are named',
    ],
    what:
      'To accept several files at once, declare a **list**: `photos: Annotated[list[UploadFile], File()]`. The client sends several multipart parts **with the same field name** (`photos`). You can add normal `Form()` fields (like an album title) to the same request because everything travels in one `multipart/form-data` body.',
    why:
      'Users select many photos or documents at once (`<input type="file" multiple>`). One request is simpler and faster than one request per file.',
    how:
      '1. The client builds a multipart body: a `title` part plus one `photos` part per file, each with its own filename and content type.\n2. FastAPI groups all parts named `photos` into a `list[UploadFile]`.\n3. Loop over the list, validate and process each file.\n4. If no `photos` part is sent, the list is missing → 422 (give it a default `= []` only if files are optional).',
    when:
      'Galleries, attaching several documents to a ticket, batch image predictions.',
    whenNot:
      'Hundreds of large files — upload them individually or directly to object storage, so one failure does not lose everything and memory/timeouts stay under control.',
    where:
      'Photo albums, email attachments, batch inference endpoints (`POST /predict/batch-images`).',
    analogy:
      'Mailing one envelope that contains a cover letter (form field) and several photos (files), each labelled “photos”.',
    explanation: [
      {
        heading: 'What the multipart body looks like',
        body: 'Real request built by httpx for one form field and one file (content shortened):\n\n```text\nContent-Type: multipart/form-data; boundary=c09f2d2e...\n\n--c09f2d2e...\nContent-Disposition: form-data; name="title"\n\nHoliday 2026\n--c09f2d2e...\nContent-Disposition: form-data; name="photos"; filename="beach.jpg"\nContent-Type: image/jpeg\n\n<file bytes>\n--c09f2d2e...--\n```\nEach extra file is another `name="photos"` part.',
      },
    ],
    syntax: 'async def upload(\n    title: Annotated[str, Form()],\n    photos: Annotated[list[UploadFile], File()],\n): ...',
    examples: [
      {
        id: 'multi-upload-album',
        title: 'Create an album with a title and several photos',
        language: 'python',
        filename: 'main.py',
        code: `from typing import Annotated

from fastapi import FastAPI, File, Form, UploadFile

app = FastAPI()


@app.post("/albums")
async def create_album(
    title: Annotated[str, Form()],
    photos: Annotated[list[UploadFile], File(description="One or more photos")],
):
    summary = []
    for photo in photos:
        data = await photo.read()
        summary.append({"filename": photo.filename, "size": len(data)})
    return {"title": title, "count": len(photos), "photos": summary}`,
        lineByLine: [
          { lines: '10', text: 'A normal form field in the same multipart request.' },
          { lines: '11', text: 'A list of uploads; File() adds a description for the docs.' },
          { lines: '14-16', text: 'Process each file (here: just measure it).' },
        ],
        executionSteps: [
          'Client sends one multipart body: title + three "photos" parts.',
          'FastAPI collects the photos parts into a list of three UploadFile objects.',
          'The loop reads each one; the summary is returned as JSON.',
          'Without photos → 422 missing ["body", "photos"].',
        ],
        run: 'fastapi dev main.py',
        request: `POST /albums  (multipart/form-data)
  title=Holiday 2026
  photos=beach.jpg (120 bytes), photos=sunset.jpg (300 bytes), photos=dog.png (42 bytes)
POST /albums  title=Empty (no photos)`,
        output: `POST /albums -> 200 {"title":"Holiday 2026","count":3,"photos":[{"filename":"beach.jpg","size":120},{"filename":"sunset.jpg","size":300},{"filename":"dog.png","size":42}]}
POST /albums (no photos) -> 422 {"detail":[{"type":"missing","loc":["body","photos"],"msg":"Field required","input":null}]}`,
        outputNote: 'Real output (FastAPI 0.165 TestClient with files=[("photos", ...), ...] and data={"title": ...}).',
      },
      {
        id: 'multi-upload-curl',
        title: 'Uploading several files with curl',
        language: 'bash',
        description: 'Repeat `-F photos=@...` once per file. On Windows PowerShell use `curl.exe` with identical arguments.',
        code: `curl -F "title=Holiday 2026" \\
     -F "photos=@beach.jpg" \\
     -F "photos=@sunset.jpg" \\
     http://127.0.0.1:8000/albums`,
        output: '{"title":"Holiday 2026","count":2,"photos":[{"filename":"beach.jpg","size":...},{"filename":"sunset.jpg","size":...}]}',
        outputNote: 'Illustrative: sizes depend on your files.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Giving each file a different field name (`photo1`, `photo2`).',
        why: 'Only parts named exactly like the parameter (`photos`) go into the list.',
        fix: 'Use the same name for every file part.',
      },
      {
        mistake: 'No limit on the number or total size of files.',
        why: 'One request could upload thousands of files.',
        fix: 'Check `len(photos)` and total size; also limit body size at the proxy.',
      },
      {
        mistake: 'Processing heavy work for every file inside the request.',
        why: 'The client waits; timeouts.',
        fix: 'Save files, return quickly, process in background tasks or a queue (Module 14).',
      },
    ],
    bestPractices: [
      'Validate each file individually and report which ones failed.',
      'Set a maximum file count and size.',
      'Use background processing for expensive per-file work.',
    ],
    realWorld:
      'A support portal lets customers attach up to 5 screenshots to a ticket. `POST /tickets/{id}/attachments` takes `list[UploadFile]`, rejects more than 5 files or anything over 5 MB each, and stores them in S3.',
    quiz: [
      {
        question: 'How do you declare several uploaded files?',
        options: ['files: UploadFile*', 'files: Annotated[list[UploadFile], File()]', 'files: bytes', 'files: dict'],
        answer: 1,
        explanation: 'A list of UploadFile.',
      },
      {
        question: 'Can you send Form() fields together with files?',
        options: ['Yes, in the same multipart/form-data body', 'No', 'Only one file', 'Only with JSON'],
        answer: 0,
        explanation: 'Multipart bodies carry both fields and files.',
      },
      {
        question: 'What must every file part be named?',
        options: ['file', 'The parameter name, e.g. photos', 'Anything', 'upload[]'],
        answer: 1,
        explanation: 'Parts are matched to parameters by name.',
      },
    ],
  },
];
