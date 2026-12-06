import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "python-exceptions",
    moduleId: "m02",
    groupId: "m02-errors-io",
    title: "Exception Handling",
    summary: "Catch errors with try / except / else / finally, raise your own exceptions, and understand how FastAPI's HTTPException turns a Python error into an HTTP response.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 18,
    prerequisites: ["python-functions", "python-classes-oop"],
    related: ["python-conditionals", "http-status-codes", "python-oop-fundamentals"],
    keywords: ["try", "except", "finally", "raise", "exception", "error", "traceback", "ValueError", "KeyError", "custom exception"],
    learningObjectives: [
      "Catch specific exceptions with try/except",
      "Know what else and finally do",
      "Raise built-in and custom exceptions",
      "Explain how FastAPI uses exceptions for error responses",
    ],
    what: "An **exception** is Python's way of saying \"something went wrong, I cannot continue here\" - for example `int(\"abc\")` raises a `ValueError`, `d[\"missing\"]` raises a `KeyError`. If nobody catches it, the program stops and prints a **traceback** (the list of calls that led to the error).\n\n**Exception handling** means catching an exception with `try/except` and reacting to it instead of crashing.",
    why: "In a server, uncaught exceptions become **500 Internal Server Error** responses - useless for the client and alarming in logs. Handling expected failures (bad input, missing record, unavailable service) lets you return a clear, correct error such as 400 or 404.",
    how: `\`\`\`text
try:      code that might fail
except:   runs only if a matching exception was raised in try
else:     runs only if try finished WITHOUT an exception
finally:  runs ALWAYS (cleanup: close files, release connections)
\`\`\`
When an exception is raised, Python stops the current block and walks *up* the call stack looking for a matching \`except\`. \`raise SomeError("message")\` throws one yourself.`,
    when: "Around operations that can legitimately fail: converting input, reading files, calling external APIs, database writes. Raise exceptions when your function cannot do what it promises (item not found).",
    whenNot: "Do not wrap everything in `try: ... except Exception: pass` - it hides real bugs. Do not use exceptions for normal control flow when a simple `if` is clearer.",
    where: "`raise HTTPException(status_code=404, ...)` in endpoints, custom domain exceptions (`OrderNotFound`) with exception handlers (m12), `try/finally` in database session dependencies (m08), retry logic around external calls.",
    analogy: "A smoke alarm. `raise` sets it off; `except` is the person who hears it and deals with the problem; `finally` is locking the door when you leave, whether there was a fire or not.",
    explanation: [
      {
        heading: "Catch specific exceptions",
        body: "`except ValueError:` handles only conversion problems. A bare `except:` or `except Exception:` also catches bugs like typos (`NameError`), which you *want* to see. Catch the narrowest type you can.",
      },
      {
        heading: "Common built-in exceptions",
        body: `- \`ValueError\` - right type, wrong value (\`int("abc")\`)
- \`TypeError\` - wrong type (\`"a" + 1\`)
- \`KeyError\` - missing dict key
- \`IndexError\` - list index out of range
- \`AttributeError\` - missing attribute (\`None.name\`)
- \`FileNotFoundError\` - missing file
- \`ZeroDivisionError\` - division by zero`,
      },
      {
        heading: "Custom exceptions",
        body: "Subclass `Exception` (inheritance!) to create meaningful error types: `class ItemNotFound(Exception): pass`. Callers can then catch exactly that case.",
      },
      {
        heading: "Re-raising and chaining",
        body: "`raise NewError(\"...\") from e` keeps the original cause in the traceback - useful when translating a low-level error into a domain error.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `\`HTTPException\` is just an exception class. Raising it anywhere in the request stops your code, and FastAPI converts it into a response:

\`\`\`python
from fastapi import FastAPI, HTTPException

app = FastAPI()
items = {1: "Keyboard"}


@app.get("/items/{item_id}")
def read_item(item_id: int):
    try:
        return {"name": items[item_id]}
    except KeyError:
        # HTTPException is a normal Python exception that FastAPI turns into a response
        raise HTTPException(status_code=404, detail="Item not found")
\`\`\`

\`GET /items/9\` -> **404** \`{"detail": "Item not found"}\`. An exception you do **not** handle becomes a 500.`,
      },
    ],
    syntax: `try:
    risky()
except SomeError as e:
    handle(e)
else:
    on_success()
finally:
    cleanup()`,
    examples: [
      {
        id: "exceptions-demo",
        title: "try/except/else/finally, custom exceptions, multiple types",
        language: "python",
        filename: "exceptions.py",
        description: "Parse ages safely, raise and catch a custom ItemNotFound, and handle two exception types in one except clause.",
        code: `def parse_age(raw: str) -> int:
    try:
        age = int(raw)
    except ValueError:
        print(f"'{raw}' is not a number")
        return -1
    else:
        print("parsed OK")      # runs only if no exception
        return age
    finally:
        print("finally always runs")

print(parse_age("42"))
print(parse_age("forty"))

# Raising your own exception
class ItemNotFound(Exception):
    pass

items = {1: "Keyboard"}

def get_item(item_id: int) -> str:
    if item_id not in items:
        raise ItemNotFound(f"Item {item_id} does not exist")
    return items[item_id]

try:
    get_item(99)
except ItemNotFound as e:
    print("Caught:", e)

# Catching several types, and inspecting the error
for raw in ["10", "0", "x"]:
    try:
        print(100 / int(raw))
    except (ValueError, ZeroDivisionError) as e:
        print(type(e).__name__, "->", e)`,
        output: `parsed OK
finally always runs
42
'forty' is not a number
finally always runs
-1
Caught: Item 99 does not exist
10.0
ZeroDivisionError -> division by zero
ValueError -> invalid literal for int() with base 10: 'x'`,
        runnable: true,
        lineByLine: [
          {
            lines: "2-3",
            text: "The risky operation goes inside `try`.",
          },
          {
            lines: "4-6",
            text: "Runs only for ValueError (e.g. \"forty\").",
          },
          {
            lines: "7-9",
            text: "`else` runs only when no exception happened.",
          },
          {
            lines: "10-11",
            text: "`finally` runs in both cases - note it prints before the returned value is printed by the caller.",
          },
          {
            lines: "17-18",
            text: "A custom exception is just a subclass of Exception.",
          },
          {
            lines: "22-25",
            text: "Raise it when the item does not exist, with a helpful message.",
          },
          {
            lines: "27-30",
            text: "Catch the custom type and read its message via `e`.",
          },
          {
            lines: "33-37",
            text: "A tuple of types catches either error; `type(e).__name__` shows which one happened.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "`except: pass` (swallowing all errors).",
        why: "Bugs disappear silently and data may be corrupted.",
        fix: "Catch specific exceptions and log or handle them.",
      },
      {
        mistake: "Catching HTTPException's parent `Exception` inside an endpoint around a `raise HTTPException`.",
        why: "Your own 404 gets caught and replaced with something else.",
        fix: "Keep try blocks small and catch only the low-level error you expect (e.g. KeyError).",
      },
      {
        mistake: "Returning error dicts with status 200 (`return {\"error\": \"not found\"}`).",
        why: "Clients check the status code; 200 means success.",
        fix: "Raise `HTTPException` with the correct status code.",
      },
    ],
    bestPractices: [
      "Keep `try` blocks as small as possible.",
      "Catch the most specific exception type.",
      "Use `finally` (or `with`) for cleanup.",
      "Create custom exception classes for domain errors and map them to HTTP responses in one place.",
    ],
    realWorld: "A payment endpoint calls an external provider. A `try/except httpx.TimeoutException` returns 503 \"payment provider unavailable, try again\"; a custom `InsufficientFunds` exception is mapped to 402; anything unexpected is logged and becomes a 500 so the on-call engineer is alerted.",
    quiz: [
      {
        question: "When does the `else` block of a try statement run?",
        options: ["Always", "Only if an exception occurred", "Only if no exception occurred", "Only if finally fails"],
        answer: 2,
        explanation: "else runs only when the try block completes without raising.",
      },
      {
        question: "What happens in FastAPI if your endpoint raises an exception you did not handle (not HTTPException)?",
        options: [
          "The client gets 200",
          "The client gets 500 Internal Server Error",
          "The server shuts down",
          "FastAPI retries the request",
        ],
        answer: 1,
        explanation: "Unhandled exceptions become 500 responses (and a traceback in the server log).",
      },
      {
        question: "How do you create a custom exception?",
        options: ["def MyError(): ...", "class MyError(Exception): pass", "raise 'MyError'", "import MyError"],
        answer: 1,
        explanation: "Custom exceptions are classes that inherit from Exception.",
      },
      {
        question: "Which block is best for closing a file or connection no matter what?",
        options: ["except", "else", "finally", "raise"],
        answer: 2,
        explanation: "finally always runs.",
      },
    ],
    challenge: {
      title: "Safe division",
      description: "Write `safe_divide(a, b)` that returns `a / b`, returns `None` and prints a message when b is 0, and raises `TypeError` with a clear message if either argument is not a number.",
      hints: ["Use `isinstance(x, (int, float))` to check types.", "Catch ZeroDivisionError."],
      solution: `def safe_divide(a, b):
    if not isinstance(a, (int, float)) or not isinstance(b, (int, float)):
        raise TypeError("a and b must be numbers")
    try:
        return a / b
    except ZeroDivisionError:
        print("cannot divide by zero")
        return None

print(safe_divide(10, 4))   # 2.5
print(safe_divide(1, 0))    # cannot divide by zero / None`,
    },
  },
  {
    id: "python-file-handling",
    moduleId: "m02",
    groupId: "m02-errors-io",
    title: "File Handling",
    summary: "Read and write text and JSON files safely with open(), with-blocks and pathlib - the same tools you use for uploads, configs and saved ML models.",
    kind: "practice",
    difficulty: "beginner",
    estimatedMinutes: 14,
    prerequisites: ["python-exceptions"],
    related: ["what-is-json", "python-environment-variables"],
    keywords: ["open", "with", "read", "write", "pathlib", "Path", "encoding", "json file", "context manager"],
    learningObjectives: [
      "Open files for reading, writing and appending",
      "Use with-blocks so files are always closed",
      "Use pathlib.Path for file paths",
      "Save and load JSON files",
    ],
    what: `**File handling** means reading data from files on disk and writing data to them.
- \`open(path, mode)\` opens a file. Modes: \`"r"\` read (default), \`"w"\` write (overwrites!), \`"a"\` append, \`"rb"\`/\`"wb"\` for binary data (images, models).
- \`with open(...) as f:\` is a **context manager**: it closes the file automatically when the block ends, even if an error happens.
- \`pathlib.Path\` is the modern way to build and inspect paths.`,
    why: "Backends regularly touch files: saving uploaded images, reading a config file, writing logs, exporting CSVs, loading a trained ML model (`model.joblib`) at startup.",
    how: `1. \`open()\` asks the operating system for a *file handle*.
2. \`f.write(...)\`/\`f.read()\`/\`for line in f\` move data between memory and disk.
3. Leaving the \`with\` block calls \`f.close()\`, flushing data to disk and freeing the handle.
4. Text mode decodes bytes to \`str\` using an encoding - always pass \`encoding="utf-8"\` to avoid platform differences (Windows defaults differ).`,
    when: "For small configs, exports, uploads and model files.",
    whenNot: "Do not use files as a database for data that many requests change at once - concurrent writes corrupt files. Use a real database (m09). Do not save user uploads using the raw client-provided filename without sanitising it.",
    where: "`UploadFile` handling (m05), loading ML models in a lifespan handler (m18), reading `.env` files, writing CSV exports.",
    analogy: "A library book: you check it out (`open`), read or write in it, and the `with` block is the librarian who makes sure it is always returned (`close`), even if you trip on the way out.",
    explanation: [
      {
        heading: "Why `with`?",
        body: "Without `with`, an exception between `open` and `close` leaves the file open. Servers run for weeks; leaked file handles eventually hit the OS limit. `with` guarantees cleanup - the same idea FastAPI uses for database sessions with `yield` dependencies.",
      },
      {
        heading: "pathlib in a nutshell",
        body: `\`\`\`python
from pathlib import Path
BASE_DIR = Path(__file__).parent        # folder of this file
model_path = BASE_DIR / "models" / "model.joblib"
model_path.exists(); model_path.suffix   # True/False, ".joblib"
\`\`\`
\`/\` joins path parts and works on Windows and Linux.`,
      },
      {
        heading: "Text vs binary",
        body: "Text mode (`\"r\"`, `\"w\"`) gives you `str`. Binary mode (`\"rb\"`, `\"wb\"`) gives you `bytes` - needed for images, PDFs and pickled/joblib model files.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Saving an uploaded file uses the same \`open()\` you just learned:

\`\`\`python
from fastapi import FastAPI, UploadFile

app = FastAPI()


@app.post("/upload")
async def upload(file: UploadFile):
    content = await file.read()                  # bytes
    with open(f"/tmp/{file.filename}", "wb") as f:   # same open() you already know
        f.write(content)
    return {"filename": file.filename, "size": len(content)}
\`\`\`

(\`UploadFile\` needs the \`python-multipart\` package, included in \`fastapi[standard]\`. In production, sanitise the filename and store uploads outside your code folder or in object storage.)`,
      },
    ],
    syntax: `with open(path, "w", encoding="utf-8") as f:
    f.write(text)

with open(path, encoding="utf-8") as f:
    content = f.read()`,
    examples: [
      {
        id: "files-demo",
        title: "Write, append, read and JSON round-trip",
        language: "python",
        filename: "files.py",
        description: "Work in /tmp: write and append lines, read them back, save a settings dict as JSON and load it again, and handle a missing file.",
        code: `import json
from pathlib import Path

folder = Path("/tmp/fileplay")
folder.mkdir(exist_ok=True)
notes = folder / "notes.txt"

# Write text (mode "w" overwrites, "a" appends)
with open(notes, "w", encoding="utf-8") as f:
    f.write("first line\\n")
with open(notes, "a", encoding="utf-8") as f:
    f.write("second line\\n")

# Read it back
with open(notes, encoding="utf-8") as f:
    for line in f:
        print("read:", line.strip())

# JSON files: save and load Python data
settings_file = folder / "settings.json"
settings_file.write_text(json.dumps({"app": "demo", "debug": True}), encoding="utf-8")
loaded = json.loads(settings_file.read_text(encoding="utf-8"))
print(loaded, type(loaded).__name__)

print("exists?", notes.exists(), "| size:", notes.stat().st_size, "bytes")

try:
    open(folder / "missing.txt")
except FileNotFoundError as e:
    print("Error:", e.strerror)`,
        output: `read: first line
read: second line
{'app': 'demo', 'debug': True} dict
exists? True | size: 23 bytes
Error: No such file or directory`,
        runnable: true,
        lineByLine: [
          {
            lines: "4-6",
            text: "Build paths with pathlib. `mkdir(exist_ok=True)` does not fail if the folder exists.",
          },
          {
            lines: "9-12",
            text: "`\"w\"` creates/overwrites the file, `\"a\"` appends. Each `with` closes the file afterwards.",
          },
          {
            lines: "15-17",
            text: "Iterating over a file yields one line at a time (memory-friendly for big files).",
          },
          {
            lines: "20-23",
            text: "`json.dumps` + `write_text` saves a dict; `read_text` + `json.loads` loads it back as a dict.",
          },
          {
            lines: "25",
            text: "Path helpers: `exists()` and `stat().st_size` (23 bytes = two lines including newlines).",
          },
          {
            lines: "27-30",
            text: "Opening a missing file raises FileNotFoundError.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Opening with `\"w\"` when you meant to add data.",
        why: "`\"w\"` erases the file first.",
        fix: "Use `\"a\"` to append.",
      },
      {
        mistake: "Relative paths like `open(\"model.joblib\")`.",
        why: "They are relative to the *current working directory*, which differs between your terminal, tests and Docker.",
        fix: "Build paths from `Path(__file__).parent`.",
      },
      {
        mistake: "Not specifying `encoding=\"utf-8\"`.",
        why: "Windows may default to a different encoding and break on non-ASCII text.",
        fix: "Always pass `encoding=\"utf-8\"` in text mode.",
      },
    ],
    bestPractices: [
      "Always use `with` when opening files.",
      "Use `pathlib.Path` and absolute paths derived from `__file__`.",
      "Use binary mode for non-text files.",
      "Never trust user-provided filenames.",
    ],
    realWorld: "An ML API stores its trained model at `models/churn_v3.joblib`. At startup it builds the path from `Path(__file__).parent`, checks `.exists()`, opens it in binary mode via joblib, and keeps the loaded model in memory for every prediction request.",
    quiz: [
      {
        question: "Which mode appends to an existing file?",
        options: ["\"r\"", "\"w\"", "\"a\"", "\"x\""],
        answer: 2,
        explanation: "\"a\" appends; \"w\" truncates the file first.",
      },
      {
        question: "What is the main benefit of `with open(...) as f`?",
        options: [
          "Faster reading",
          "The file is closed automatically, even on errors",
          "It creates the folder",
          "It encrypts the file",
        ],
        answer: 1,
        explanation: "The context manager guarantees `close()`.",
      },
      {
        question: "Which mode should you use to save an uploaded image?",
        options: ["\"w\"", "\"wb\"", "\"r\"", "\"a\""],
        answer: 1,
        explanation: "Images are binary data: write bytes with \"wb\".",
      },
    ],
  },
  {
    id: "python-environment-variables",
    moduleId: "m02",
    groupId: "m02-errors-io",
    title: "Environment Variables",
    summary: "Keep configuration and secrets out of your code by reading them from environment variables with os.getenv - and load them from a .env file during development.",
    kind: "practice",
    difficulty: "beginner",
    estimatedMinutes: 14,
    prerequisites: ["python-variables-types"],
    related: ["python-virtual-environments", "python-file-handling"],
    keywords: ["environment variable", "os.environ", "os.getenv", ".env", "dotenv", "secrets", "configuration", "12-factor", "export", "$env:"],
    learningObjectives: [
      "Explain what environment variables are and why apps use them",
      "Set them in Linux/macOS shells and Windows PowerShell",
      "Read them in Python with os.environ and os.getenv",
      "Load a .env file during development",
    ],
    what: "An **environment variable** is a named text value that the operating system gives to every program it starts, e.g. `DATABASE_URL=postgresql://...` or `DEBUG=true`. Your Python program can read them through `os.environ`.",
    why: "The same code runs in many places: your laptop, a test server, production. Each needs different settings (database address, debug mode, API keys). Hard-coding them means editing code per environment - and committing **secrets** to Git, where anyone with repo access (or a leak) can read them.\n\nEnvironment variables separate **configuration** (changes per deployment) from **code** (the same everywhere). This is a core rule of modern apps (the \"12-factor app\").",
    how: `1. The shell or platform (Docker, Kubernetes, a cloud host) sets variables before starting your program.
2. Python copies them into the dict-like \`os.environ\` at startup.
3. \`os.environ["NAME"]\` reads one (KeyError if missing); \`os.getenv("NAME", "default")\` returns a default instead.
4. Values are **always strings** - convert \`"8000"\` to \`int\` and \`"true"\` to \`bool\` yourself (or let pydantic-settings do it).`,
    when: "For anything that differs between environments or is secret: database URLs, API keys, JWT secret keys, debug flags, allowed CORS origins, model file locations.",
    whenNot: "Not for large or structured data (use files or a database), and not for values that are truly constant for the app (put those in code). Never print or log secret values.",
    where: "`DATABASE_URL`, `SECRET_KEY` for JWTs (m10), `pydantic-settings` `BaseSettings` classes (m07 configuration management), Docker `environment:` sections and `.env` files (m16).",
    analogy: "A hotel room card: the room (your code) is the same for every guest, but the card each guest receives (environment variables) decides which floor they can reach and which services they get.",
    explanation: [
      {
        heading: "Setting variables in the shell",
        body: `**Linux / macOS (bash/zsh):**
\`\`\`bash
export APP_NAME="Bookstore API"     # for this terminal session
APP_NAME="One-off" python app.py     # for one command only
\`\`\`
**Windows PowerShell:**
\`\`\`powershell
$env:APP_NAME = "Bookstore API"     # for this terminal session
\`\`\`
They disappear when you close the terminal.`,
      },
      {
        heading: ".env files for development",
        body: `Typing exports every time is tedious, so projects keep a \`.env\` file (and **add it to \`.gitignore\`!**):

\`\`\`ini
APP_NAME="Bookstore API"
DEBUG=true
DATABASE_URL=sqlite:///./shop.db
\`\`\`
\`python-dotenv\`'s \`load_dotenv()\` or pydantic-settings reads it into the environment. Commit a \`.env.example\` with dummy values so teammates know which variables exist.`,
      },
      {
        heading: "Typed settings (preview of m07)",
        body: `\`pydantic-settings\` reads environment variables into a typed class, converting \`"true"\` to \`True\` and failing fast if a required variable is missing:

\`\`\`python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_name: str = "My API"
    debug: bool = False
    database_url: str
\`\`\``,
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Reading configuration once at startup:

\`\`\`python
import os

from fastapi import FastAPI

APP_NAME = os.getenv("APP_NAME", "My API")
DEBUG = os.getenv("DEBUG", "false").lower() == "true"

app = FastAPI(title=APP_NAME, debug=DEBUG)


@app.get("/info")
def info():
    return {"app": APP_NAME, "debug": DEBUG}
\`\`\`

Run with \`APP_NAME="Bookstore API" fastapi dev main.py\` and \`GET /info\` returns \`{"app":"Bookstore API","debug":false}\`.`,
      },
    ],
    syntax: `import os
value = os.getenv("NAME", "default")   # optional
value = os.environ["NAME"]            # required (KeyError if missing)`,
    examples: [
      {
        id: "envvars-python",
        title: "Reading environment variables in Python",
        language: "python",
        filename: "envvars.py",
        description: "Read required and optional variables, convert string values to bool/int, and detect a missing required variable. (We set two variables in code only so the demo is self-contained.)",
        code: `import os

# Pretend these were set in the shell (normally you do NOT set them in code)
os.environ["APP_NAME"] = "Bookstore API"
os.environ["DEBUG"] = "true"

# Reading: os.environ[...] fails if missing, os.getenv(...) returns a default
print(os.environ["APP_NAME"])
print(os.getenv("DATABASE_URL", "sqlite:///./dev.db"))

# Environment variables are ALWAYS strings
debug_raw = os.getenv("DEBUG")
print(repr(debug_raw), type(debug_raw).__name__)
debug = debug_raw.lower() in ("1", "true", "yes")
print("debug enabled:", debug)

port = int(os.getenv("PORT", "8000"))
print("port + 1 =", port + 1)

try:
    os.environ["SECRET_KEY"]
except KeyError as e:
    print("Missing required variable:", e)`,
        output: `Bookstore API
sqlite:///./dev.db
'true' str
debug enabled: True
port + 1 = 8001
Missing required variable: 'SECRET_KEY'`,
        runnable: true,
        lineByLine: [
          {
            lines: "4-5",
            text: "Simulates variables set by the shell. In real apps you never set them in code.",
          },
          {
            lines: "8",
            text: "`os.environ[...]` - use for required values.",
          },
          {
            lines: "9",
            text: "`os.getenv(name, default)` - returns the default because DATABASE_URL is not set.",
          },
          {
            lines: "12-15",
            text: "Values are strings; convert \"true\" to a real bool by comparison.",
          },
          {
            lines: "17-18",
            text: "Convert numeric settings with int().",
          },
          {
            lines: "20-23",
            text: "A missing required variable raises KeyError - better to fail at startup than mid-request.",
          },
        ],
      },
      {
        id: "envvars-shell",
        title: "Setting variables from the shell (Linux/macOS)",
        language: "bash",
        description: "Run the same script with and without variables set. `settings_check.py` just prints `os.getenv(\"APP_NAME\", \"<not set>\")` and `os.getenv(\"DEBUG\", \"<not set>\")`.",
        code: `export APP_NAME="Bookstore API"
export DEBUG=true
python settings_check.py

unset APP_NAME DEBUG
python settings_check.py

APP_NAME="One-off" python settings_check.py`,
        output: `APP_NAME = Bookstore API
DEBUG    = true
---
APP_NAME = <not set>
DEBUG    = <not set>
---
APP_NAME = One-off
DEBUG    = <not set>`,
        outputNote: "Real output (separator lines added between the three runs). In Windows PowerShell use `$env:APP_NAME = \"Bookstore API\"` and `Remove-Item Env:APP_NAME` instead of export/unset.",
      },
      {
        id: "envvars-dotenv",
        title: "Loading a .env file with python-dotenv",
        language: "python",
        filename: "dotenv_demo.py",
        description: "With a `.env` file next to the script containing APP_NAME, DEBUG and DATABASE_URL, `load_dotenv()` copies them into os.environ. Install with `pip install python-dotenv`.",
        code: `import os

from dotenv import load_dotenv

load_dotenv()                      # reads .env in the current folder into os.environ

print(os.getenv("APP_NAME"))
print(os.getenv("DATABASE_URL"))`,
        run: "python dotenv_demo.py",
        output: `Bookstore API
sqlite:///./shop.db`,
        lineByLine: [
          {
            lines: "3",
            text: "Import the loader from the python-dotenv package.",
          },
          {
            lines: "5",
            text: "Reads `KEY=value` lines from `.env` into the environment (existing real variables are not overwritten by default).",
          },
          {
            lines: "7-8",
            text: "Now normal `os.getenv` calls see the values.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Committing `.env` with real secrets to Git.",
        why: "Anyone with access to the repository (or its history) gets your keys.",
        fix: "Add `.env` to `.gitignore`; commit `.env.example` with placeholders; rotate any leaked secret.",
      },
      {
        mistake: "`if os.getenv(\"DEBUG\"):` to check a flag.",
        why: "The string \"false\" is non-empty, so it is truthy.",
        fix: "Compare explicitly: `os.getenv(\"DEBUG\", \"false\").lower() == \"true\"`, or use pydantic-settings.",
      },
      {
        mistake: "Setting a variable in one terminal and running the app in another.",
        why: "Variables belong to the shell session that set them.",
        fix: "Set them in the same terminal, use a .env file, or set them permanently in your OS/platform.",
      },
    ],
    bestPractices: [
      "Read configuration once at startup, in one place (a settings module).",
      "Fail fast when required variables are missing.",
      "Never hard-code secrets; never log them.",
      "Use pydantic-settings for typed, validated configuration in FastAPI apps.",
    ],
    realWorld: "On a laptop, `DATABASE_URL=sqlite:///./dev.db` lives in `.env`. In production, the hosting platform injects `DATABASE_URL=postgresql://...` and `SECRET_KEY=...` from its secret manager. The exact same Docker image runs in both places - only the environment differs.",
    quiz: [
      {
        question: "What type is every value in `os.environ`?",
        options: ["Whatever was set", "str", "bytes", "int or str"],
        answer: 1,
        explanation: "Environment variables are always text.",
      },
      {
        question: "What does `os.getenv(\"PORT\", \"8000\")` return if PORT is not set?",
        options: ["None", "8000 (int)", "\"8000\" (str)", "KeyError"],
        answer: 2,
        explanation: "It returns the default you passed, which is the string \"8000\".",
      },
      {
        question: "Where should real secrets for local development live?",
        options: ["In main.py", "In a committed config.py", "In a git-ignored .env file", "In the README"],
        answer: 2,
        explanation: "A .env file that is ignored by Git keeps secrets out of the repository.",
      },
      {
        question: "How do you set a variable for the current session in Windows PowerShell?",
        options: ["export NAME=value", "set NAME value", "$env:NAME = \"value\"", "env NAME=value"],
        answer: 2,
        explanation: "PowerShell uses the $env: drive.",
      },
    ],
  },
];
