import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "python-type-hints",
    moduleId: "m02",
    groupId: "m02-types-async",
    title: "Type Hints",
    summary: "Annotate variables, parameters and return values with types - plain Python ignores them, but FastAPI and Pydantic read them to convert, validate and document your API.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 18,
    prerequisites: ["python-functions", "python-dicts-lists"],
    related: ["python-optional-union", "python-classes-oop", "path-parameters", "pydantic-basemodel"],
    keywords: ["type hints", "annotations", "typing", "list[str]", "dict[str, int]", "Annotated", "mypy", "static typing"],
    learningObjectives: [
      "Annotate parameters, return values and variables",
      "Use generic collection types like list[str] and dict[str, int]",
      "Explain that Python does not enforce hints but FastAPI/Pydantic do",
      "Recognise Annotated[...] in FastAPI signatures",
    ],
    what: `A **type hint** (or *annotation*) states what type a value is expected to have:

\`\`\`python
def add_tax(price: float, rate: float = 0.2) -> float: ...
tags: list[str] = ["api"]
\`\`\`
\`price: float\` annotates a parameter, \`-> float\` the return value, and \`tags: list[str]\` a variable.`,
    why: `Type hints were added to make code easier to read and to let editors and tools (like mypy) catch mistakes. **FastAPI's whole design is built on them**: from one hint, FastAPI
- converts incoming text to the right type,
- validates it (and returns a clear 422 error if it is wrong),
- documents it in the automatic Swagger UI,
- and gives your editor autocomplete.`,
    how: "1. Python stores annotations on the function (`add_tax.__annotations__`) but **does not check them** at runtime.\n2. Editors and type checkers read them *before* running to warn you about mistakes.\n3. Libraries can read them *at runtime* with `typing.get_type_hints()`. FastAPI does this when you register an endpoint, and asks Pydantic to validate each incoming value against the hint.",
    when: "Always in FastAPI code (it does not work properly without them), and as a good habit in all new Python code.",
    whenNot: "Do not expect hints alone to protect plain Python functions from bad input - they are not enforced unless a library like Pydantic validates. Do not over-engineer complex generic types where a simple one is clear.",
    where: "Endpoint parameters (`item_id: int`), Pydantic fields (`price: float`), return types (`-> list[Item]` used as response model), dependencies (`db: Annotated[Session, Depends(get_db)]`).",
    analogy: "Labels on storage boxes. Python itself does not stop you putting shoes in the box labelled \"books\", but a strict librarian (Pydantic/FastAPI) reads the labels and refuses anything that does not belong.",
    explanation: [
      {
        heading: "Common hints",
        body: `- Basic: \`int\`, \`float\`, \`str\`, \`bool\`, \`bytes\`
- Collections (Python 3.9+): \`list[int]\`, \`dict[str, float]\`, \`set[str]\`, \`tuple[int, int]\`
- Optional / union: \`str | None\`, \`int | str\` (next topic)
- Your classes: \`user: User\`
- Anything: \`Any\` (from typing) - avoid when possible`,
      },
      {
        heading: "Old style vs new style",
        body: "Older code imports capitalised versions: `from typing import List, Dict` -> `List[str]`. Since Python 3.9 use the built-in lowercase `list[str]`. You will still see both in tutorials.",
      },
      {
        heading: "Annotated: a hint plus extra information",
        body: "`Annotated[int, Path(gt=0)]` means \"an int, and here is extra metadata\". Python treats it as `int`, while FastAPI reads the metadata (`gt=0`) to add validation rules. Modern FastAPI code uses `Annotated` everywhere for parameters and dependencies.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `One hint = conversion + validation + docs:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()


@app.get("/square/{number}")
def square(number: int) -> dict[str, int]:
    # number: int -> FastAPI converts "4" to 4 and rejects "abc" with a 422 error
    return {"number": number, "square": number * number}
\`\`\`

\`GET /square/4\` -> \`{"number":4,"square":16}\`; \`GET /square/abc\` -> **422** \`"Input should be a valid integer, unable to parse string as an integer"\` - your function never runs.`,
      },
    ],
    syntax: `def func(param: type, other: type = default) -> return_type:
    ...

variable: list[str] = []`,
    examples: [
      {
        id: "type-hints-demo",
        title: "Hints are stored, not enforced",
        language: "python",
        filename: "type_hints.py",
        description: "Annotate a function and some variables, then see that plain Python does not check the hints - but can read them, which is what FastAPI does.",
        code: `def add_tax(price: float, rate: float = 0.2) -> float:
    return round(price * (1 + rate), 2)

tags: list[str] = ["api", "python"]
scores: dict[str, int] = {"ada": 10, "linus": 8}
point: tuple[int, int] = (3, 4)

print(add_tax(100.0))
print(add_tax.__annotations__)

# Hints are NOT enforced by plain Python...
print(add_tax(10, 1))                # an int, not a float: still runs
try:
    add_tax("100")                    # ...a wrong type only fails when used
except TypeError as e:
    print("TypeError:", e)

# ...but libraries like Pydantic/FastAPI READ them and enforce them.
import typing
print(typing.get_type_hints(add_tax))`,
        output: `120.0
{'price': <class 'float'>, 'rate': <class 'float'>, 'return': <class 'float'>}
20
TypeError: can't multiply sequence by non-int of type 'float'
{'price': <class 'float'>, 'rate': <class 'float'>, 'return': <class 'float'>}`,
        runnable: true,
        lineByLine: [
          {
            lines: "1-2",
            text: "Parameters and return value annotated as float; `rate` has a default.",
          },
          {
            lines: "4-6",
            text: "Variable annotations with generic collection types.",
          },
          {
            lines: "9",
            text: "The hints are stored in `__annotations__`.",
          },
          {
            lines: "12",
            text: "Passing ints works - Python does not check hints.",
          },
          {
            lines: "13-16",
            text: "Passing a string is not stopped by the hint; it only fails later when `\"100\" * 1.2` is attempted.",
          },
          {
            lines: "19-20",
            text: "`typing.get_type_hints` reads the annotations at runtime - this is how FastAPI discovers what your endpoint expects.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Leaving out the hint on an endpoint parameter.",
        why: "FastAPI then treats the value as a plain string (or cannot tell it is a body), so no conversion or validation happens.",
        fix: "Annotate every parameter.",
      },
      {
        mistake: "Believing hints validate plain functions.",
        why: "Python ignores them at runtime.",
        fix: "Validate with Pydantic, or rely on FastAPI to do it at the API boundary.",
      },
      {
        mistake: "Using `list` without an item type for request data.",
        why: "FastAPI/Pydantic cannot validate the items.",
        fix: "Write `list[int]`, `list[Item]` etc.",
      },
    ],
    bestPractices: [
      "Annotate all function parameters and return values in new code.",
      "Use built-in generics (`list[str]`) and `X | None`.",
      "Use `Annotated[...]` for FastAPI parameter metadata and dependencies.",
      "Run a type checker (mypy, pyright) or rely on your editor's checks.",
    ],
    realWorld: "A team adds `-> list[ProductOut]` to `def list_products(...)`. FastAPI uses the return type to filter the response (fields not in ProductOut, like internal cost prices, are removed) and documents the exact schema for the frontend team in /docs.",
    quiz: [
      {
        question: "What does plain Python do when you call `f(\"x\")` on `def f(n: int)`?",
        options: [
          "Raises TypeError immediately",
          "Converts \"x\" to int",
          "Nothing special - hints are not enforced",
          "Refuses to start",
        ],
        answer: 2,
        explanation: "Python stores hints but does not check them at runtime.",
      },
      {
        question: "What does FastAPI do with `item_id: int` when the URL contains `abc`?",
        options: ["Passes \"abc\"", "Returns 422 with a validation error", "Returns 404", "Returns 500"],
        answer: 1,
        explanation: "FastAPI validates using the hint and rejects invalid input with 422.",
      },
      {
        question: "Which is the modern hint for a list of strings?",
        options: ["List(str)", "list<str>", "list[str]", "[str]"],
        answer: 2,
        explanation: "Python 3.9+ supports subscripting built-in collection types.",
      },
      {
        question: "What is `Annotated[int, Path(gt=0)]` to plain Python?",
        options: ["A Path object", "int", "A list", "An error"],
        answer: 1,
        explanation: "Annotated adds metadata; the actual type is still int.",
      },
    ],
    challenge: {
      title: "Annotate a function",
      description: "Add full type hints to `def summarize(prices, currency=\"EUR\"): return {\"count\": len(prices), \"total\": sum(prices), \"currency\": currency}`, then print `summarize.__annotations__`.",
      hints: [
        "prices is a list of floats.",
        "The return value is a dict with str keys and mixed values - `dict[str, float | int | str]` or simply `dict`.",
      ],
      solution: `def summarize(prices: list[float], currency: str = "EUR") -> dict[str, float | int | str]:
    return {"count": len(prices), "total": sum(prices), "currency": currency}

print(summarize([1.5, 2.5]))
print(summarize.__annotations__)`,
    },
  },
  {
    id: "python-optional-union",
    moduleId: "m02",
    groupId: "m02-types-async",
    title: "Optional and Union Types",
    summary: "Say \"this can be X or None\" (X | None, Optional[X]) or \"X or Y\" (X | Y, Union[X, Y]) - how FastAPI knows a parameter or field is optional.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["python-type-hints"],
    related: ["query-parameters", "pydantic-field"],
    keywords: ["Optional", "Union", "X | None", "None", "optional parameter", "nullable", "typing"],
    learningObjectives: [
      "Write X | None and Optional[X] and know they are identical",
      "Write unions of several types",
      "Understand that a default value (not the hint) makes a FastAPI parameter optional",
      "Always check for None before using an optional value",
    ],
    what: `- A **Union** type means "one of these types": \`int | str\` (modern, Python 3.10+) or \`Union[int, str]\` (older).
- An **Optional** type is a union with \`None\`: \`str | None\`, \`Optional[str]\` and \`Union[str, None]\` all mean exactly the same - "a \`str\` or \`None\`".

(This topic covers both curriculum bullets *Optional types* and *Union types*.)`,
    why: "Many values legitimately may be missing: a search term the user did not type, a middle name, a record that was not found. Saying so in the type makes the code honest, lets your editor warn you when you forget to handle `None`, and tells FastAPI/Pydantic that `null` is acceptable.",
    how: "1. `def find_user(user_id: int) -> dict | None:` promises \"returns a dict, or None\".\n2. The caller must check `if user is None:` before using it.\n3. In FastAPI, `q: str | None = None` declares a query parameter that may be absent: the **default `= None`** is what makes it optional; the `| None` part says that None is an allowed value.",
    when: "For parameters/fields that can be missing, function results that may not exist, and inputs that accept more than one type.",
    whenNot: "Avoid wide unions like `int | str | list | dict` - they push type-checking work onto every caller. If a value is required, do not make it Optional \"just in case\".",
    where: "Optional query parameters (`q: str | None = None`), PATCH models where every field is optional (`title: str | None = None`), `-> User | None` for lookups, database columns that can be NULL.",
    analogy: "A form with \"Middle name (optional)\". The field type is still \"text\", but the box may also be left empty - that is `str | None`.",
    explanation: [
      {
        heading: "Three spellings, one meaning",
        body: `\`\`\`python
from typing import Optional, Union

name: str | None        # modern (Python 3.10+) - preferred
name: Optional[str]     # older, very common in tutorials
name: Union[str, None]  # oldest, most explicit
\`\`\`
The demo below proves they compare equal.`,
      },
      {
        heading: "Optional does not mean \"has a default\"",
        body: `\`Optional[str]\` only says None is *allowed*. Whether a FastAPI parameter or Pydantic field is *required* depends on whether it has a default:
- \`q: str | None\` -> required, but may be \`null\` (Pydantic field)
- \`q: str | None = None\` -> optional, defaults to None
- \`q: str = "all"\` -> optional, never None`,
      },
      {
        heading: "Narrowing",
        body: "After `if user is None: return ...`, type checkers know `user` is a `dict` in the rest of the function. `isinstance(value, int)` narrows unions the same way.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `An optional query parameter:

\`\`\`python
from fastapi import FastAPI

app = FastAPI()


@app.get("/search")
def search(q: str | None = None, limit: int = 10):
    # q is optional: /search and /search?q=shoes both work
    if q is None:
        return {"results": [], "limit": limit}
    return {"results": [f"result for {q}"], "limit": limit}
\`\`\`

\`GET /search\` -> \`{"results":[],"limit":10}\`; \`GET /search?q=shoes\` -> \`{"results":["result for shoes"],"limit":10}\`.`,
      },
    ],
    syntax: `value: X | None = None        # optional
value: Optional[X] = None     # same, older style
value: int | str              # union`,
    examples: [
      {
        id: "optional-union-demo",
        title: "Optional results, optional arguments and unions",
        language: "python",
        filename: "optional_union.py",
        description: "A lookup that may return None, a greeting with an optional name, a function that accepts int or str - and proof that the spellings are equivalent.",
        code: `from typing import Optional, Union


# Modern syntax (Python 3.10+): X | None
def find_user(user_id: int) -> dict | None:
    users = {1: {"name": "Ada"}}
    return users.get(user_id)          # dict when found, None when not


print(find_user(1))
print(find_user(2))

user = find_user(2)
if user is None:                       # always check before using it
    print("not found")


# Older, equivalent spelling: Optional[X] == Union[X, None] == X | None
def greet(name: Optional[str] = None) -> str:
    return f"Hello, {name or 'stranger'}"


print(greet(), "|", greet("Linus"))


# A Union of two real types
def parse_id(value: int | str) -> int:
    return value if isinstance(value, int) else int(value)


print(parse_id(5), parse_id("7"))

print(Optional[str] == Union[str, None])
print((str | None) == Optional[str])`,
        output: `{'name': 'Ada'}
None
not found
Hello, stranger | Hello, Linus
5 7
True
True`,
        runnable: true,
        lineByLine: [
          {
            lines: "5-7",
            text: "`-> dict | None`: `.get()` returns the dict or None.",
          },
          {
            lines: "13-15",
            text: "The caller handles the None case explicitly.",
          },
          {
            lines: "19-20",
            text: "Older Optional spelling; the default `= None` makes the argument optional. `name or 'stranger'` falls back when name is None.",
          },
          {
            lines: "27-28",
            text: "A union parameter: `isinstance` decides how to handle each type.",
          },
          {
            lines: "33-34",
            text: "Both comparisons print True: the spellings are the same type.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Using an optional value without checking for None (`user[\"name\"]`).",
        why: "`TypeError: 'NoneType' object is not subscriptable` -> 500 error.",
        fix: "Check `if user is None:` first and return/raise.",
      },
      {
        mistake: "Writing `q: str | None` in an endpoint and expecting it to be optional.",
        why: "Without a default, FastAPI still requires the parameter.",
        fix: "Add `= None`.",
      },
      {
        mistake: "Using `X | None` on Python 3.9 or older.",
        why: "The `|` syntax for types needs 3.10+.",
        fix: "Upgrade Python (FastAPI now requires a modern version) or use `Optional[X]`.",
      },
    ],
    bestPractices: [
      "Prefer `X | None` in new code.",
      "Give optional parameters an explicit `= None` default.",
      "Handle None early with guard clauses.",
    ],
    realWorld: "A `PATCH /profile` endpoint uses a model where every field is `str | None = None`. The client sends only `{\"bio\": \"Hi!\"}`; the handler updates just the fields that were actually sent, leaving the others untouched.",
    quiz: [
      {
        question: "Which is NOT equivalent to the others?",
        options: ["Optional[int]", "int | None", "Union[int, None]", "int = None"],
        answer: 3,
        explanation: "`int = None` is a default value, not a type. The other three are the same type.",
      },
      {
        question: "What makes `q` optional in `def search(q: str | None = None)` for FastAPI?",
        options: ["The `| None`", "The `= None` default", "The name q", "Nothing - it is required"],
        answer: 1,
        explanation: "A default value makes the parameter optional; `| None` allows None as a value.",
      },
      {
        question: "`def f() -> User | None` - what must the caller do?",
        options: ["Nothing", "Check for None before using the result", "Wrap it in try/except", "Convert it to a dict"],
        answer: 1,
        explanation: "The result may be None, so the caller must handle that case.",
      },
    ],
  },
  {
    id: "python-async-await",
    moduleId: "m02",
    groupId: "m02-types-async",
    title: "Async and Await Fundamentals",
    summary: "Understand coroutines: async def creates them, await pauses them while waiting for I/O - the basis of FastAPI's async endpoints.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 20,
    prerequisites: ["python-functions"],
    related: ["python-event-loop", "sync-vs-async", "async-endpoints", "def-vs-async-def"],
    keywords: ["async", "await", "coroutine", "asyncio", "asyncio.run", "concurrency", "I/O bound", "non-blocking"],
    learningObjectives: [
      "Define a coroutine function with async def",
      "Explain that calling it returns a coroutine object that has not run yet",
      "Use await to run a coroutine and get its result",
      "Know where await is allowed and what it is good for (I/O waits)",
    ],
    what: `- \`async def\` defines a **coroutine function** - a function that can *pause* in the middle and resume later.
- Calling it does **not** run it; it returns a **coroutine object** (a paused, not-yet-started task).
- \`await something\` runs/waits for an *awaitable* (a coroutine, task, or future) and gives you its result. While waiting, control goes back to the **event loop**, which can run other work.
- \`asyncio.run(main())\` starts an event loop and runs the top-level coroutine.`,
    why: "A web server spends most of its time **waiting**: for the database, for another API, for a file. With normal (synchronous) code, a waiting function blocks its thread. With `async`/`await`, a single thread can start many waits and handle whichever finishes first. That is how an async FastAPI app serves thousands of concurrent, mostly-waiting requests efficiently.",
    how: `1. \`coro = fetch_user(1)\` creates a coroutine object - nothing printed yet.
2. \`await coro\` starts it. It runs until \`await asyncio.sleep(1)\`.
3. That \`await\` tells the event loop "I am waiting for 1 second, run something else meanwhile".
4. After the second, the loop resumes the coroutine right after the \`await\`; it returns \`{"id": 1}\`, which becomes the value of \`await coro\`.`,
    when: "For **I/O-bound** work with async-capable libraries: HTTP calls with `httpx.AsyncClient`, async database drivers, `asyncio.sleep`, websockets, streaming.",
    whenNot: "Async does **not** speed up CPU-heavy work (image processing, ML model inference, big loops) - that still blocks the loop. And never call blocking functions like `time.sleep()` or `requests.get()` inside `async def`: they freeze every other request. In FastAPI, if your code is blocking, use a plain `def` endpoint and FastAPI runs it in a thread pool (m13).",
    where: "`async def` endpoints and dependencies, `await db.execute(...)` with async SQLAlchemy (m09), `await client.get(...)` with httpx, `await websocket.receive_text()` (m14), `await file.read()` for uploads.",
    analogy: "A waiter in a restaurant. A synchronous waiter takes one order, walks to the kitchen and stands there until the food is ready. An async waiter hands the order to the kitchen (`await`) and serves other tables meanwhile, coming back when the food is ready.",
    explanation: [
      {
        heading: "Rules of the road",
        body: "- `await` can only be used **inside** `async def` (or at the top level of an async REPL/notebook).\n- An `async def` function always returns a coroutine; you must `await` it to get the result.\n- Forgetting `await` gives you a coroutine object instead of data, plus the warning *coroutine '...' was never awaited*.",
      },
      {
        heading: "Concurrency, not parallelism",
        body: "Async code runs on **one thread**; only one piece of Python code executes at any moment. The speed-up comes from overlapping *waiting*, not from using more CPU cores.",
      },
      {
        heading: "Running async code",
        body: "In a script: `asyncio.run(main())`. In FastAPI you never call `asyncio.run` - the server (Uvicorn) already runs an event loop and awaits your `async def` endpoints for you.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `An async endpoint that waits without blocking the server:

\`\`\`python
import asyncio

from fastapi import FastAPI

app = FastAPI()


@app.get("/slow")
async def slow():
    await asyncio.sleep(1)     # while waiting, the server can serve other requests
    return {"status": "done"}
\`\`\`

While one request sleeps, the same process keeps answering other requests. (Replace \`asyncio.sleep\` with a real async database query or HTTP call in practice.)`,
      },
    ],
    visual: {
      type: "custom",
      title: "Sync vs async: how waiting is handled",
      caption: "Compare a blocking worker with an event loop that switches tasks while they wait.",
      component: "sync-vs-async",
    },
    syntax: `import asyncio

async def work():
    result = await some_awaitable()
    return result

asyncio.run(work())`,
    examples: [
      {
        id: "async-basics-demo",
        title: "Creating and awaiting a coroutine",
        language: "python",
        filename: "async_basics.py",
        description: "See that calling an async function produces a coroutine object, and that `await` actually runs it.",
        code: `import asyncio


async def fetch_user(user_id: int) -> dict:
    print(f"start fetching user {user_id}")
    await asyncio.sleep(1)             # pretend: waiting for a database / network
    print(f"done fetching user {user_id}")
    return {"id": user_id}


async def main():
    coro = fetch_user(1)               # calling an async def does NOT run it yet
    print("type:", type(coro).__name__)
    user = await coro                  # now it runs; we wait for the result
    print("got", user)


asyncio.run(main())                    # start the event loop and run main()`,
        output: `type: coroutine
start fetching user 1
done fetching user 1
got {'id': 1}`,
        run: "python async_basics.py",
        outputNote: "Real output from CPython 3.13. Not runnable in the browser: asyncio.run() is not supported by the in-browser Python runtime.",
        runnable: false,
        lineByLine: [
          {
            lines: "4",
            text: "`async def` makes `fetch_user` a coroutine function.",
          },
          {
            lines: "6",
            text: "`await asyncio.sleep(1)` pauses this coroutine and lets the event loop do other work for 1 second.",
          },
          {
            lines: "12-13",
            text: "Calling it only creates a coroutine object - \"start fetching\" has NOT been printed yet.",
          },
          {
            lines: "14",
            text: "`await` runs the coroutine to completion and returns its value.",
          },
          {
            lines: "18",
            text: "`asyncio.run` creates an event loop, runs `main()`, and closes the loop.",
          },
        ],
        executionSteps: [
          "`asyncio.run(main())` starts an event loop and schedules main().",
          "main() calls fetch_user(1) - this only creates a coroutine object; it prints its type.",
          "`await coro` starts fetch_user: it prints \"start fetching user 1\".",
          "fetch_user hits `await asyncio.sleep(1)` and yields control to the event loop for one second.",
          "The loop resumes fetch_user, which prints \"done\" and returns the dict.",
          "main() receives the dict, prints it, and asyncio.run closes the loop.",
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Forgetting `await`: `user = fetch_user(1)`.",
        why: "`user` is a coroutine object, not a dict; the code never runs and Python warns \"was never awaited\".",
        fix: "`user = await fetch_user(1)`.",
      },
      {
        mistake: "Calling `time.sleep()` or `requests.get()` inside `async def`.",
        why: "They block the only thread, so every other request waits too.",
        fix: "Use `await asyncio.sleep()` / `httpx.AsyncClient`, or make the endpoint a plain `def`.",
      },
      {
        mistake: "Using async for CPU-heavy work and expecting speed-ups.",
        why: "Async only overlaps waiting; computation still occupies the thread.",
        fix: "Use `def` endpoints (thread pool), process pools or a task queue for heavy work.",
      },
    ],
    bestPractices: [
      "Use `async def` only when everything you await inside is truly async.",
      "If in doubt in FastAPI, a plain `def` endpoint is safe; FastAPI runs it in a thread pool.",
      "Never mix blocking calls into async code paths.",
    ],
    realWorld: "A travel-search API endpoint queries three airline APIs. With `async def` and `httpx.AsyncClient`, all three requests are in flight at once; the endpoint responds in ~the time of the slowest airline instead of the sum of all three.",
    quiz: [
      {
        question: "What does calling an `async def` function (without await) return?",
        options: ["Its return value", "None", "A coroutine object", "A thread"],
        answer: 2,
        explanation: "Calling a coroutine function only creates a coroutine; await runs it.",
      },
      {
        question: "Where can you use `await`?",
        options: ["Anywhere", "Only inside async def functions", "Only inside classes", "Only in loops"],
        answer: 1,
        explanation: "await is only valid inside coroutine functions (or async REPLs).",
      },
      {
        question: "Which call is a mistake inside an async endpoint?",
        options: [
          "await asyncio.sleep(1)",
          "await client.get(url) with httpx.AsyncClient",
          "time.sleep(1)",
          "await file.read()",
        ],
        answer: 2,
        explanation: "time.sleep blocks the event loop thread, freezing all other requests.",
      },
      {
        question: "Async mainly helps with...",
        options: [
          "CPU-heavy calculations",
          "Waiting on I/O (network, database, disk)",
          "Using more CPU cores",
          "Reducing memory",
        ],
        answer: 1,
        explanation: "Async lets one thread overlap many waits.",
      },
    ],
  },
  {
    id: "python-event-loop",
    moduleId: "m02",
    groupId: "m02-types-async",
    title: "Python's Event Loop (asyncio)",
    summary: "See the event loop schedule coroutines: run three 1-second waits sequentially (3 s) vs with asyncio.gather (1 s), and watch a blocking call ruin it.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 20,
    prerequisites: ["python-async-await"],
    related: ["sync-vs-async", "async-endpoints", "thread-pools"],
    keywords: ["event loop", "asyncio", "gather", "concurrency", "scheduling", "blocking", "tasks", "create_task"],
    learningObjectives: [
      "Describe what the event loop does step by step",
      "Run coroutines concurrently with asyncio.gather",
      "Measure the difference between sequential and concurrent awaits",
      "Explain why a blocking call stalls the whole loop",
    ],
    what: "The **event loop** is the scheduler at the heart of `asyncio`. It keeps a list of coroutines that are ready to run, runs one until it hits an `await` on something not yet ready, parks it, and switches to another ready coroutine. When the awaited thing (a timer, a network reply) completes, the parked coroutine becomes ready again.",
    why: "Understanding the loop explains both the power and the danger of async code: you get huge concurrency for I/O-bound work, but **any** code that does not `await` - a heavy computation or a blocking call - holds the loop hostage and every other request waits.",
    how: `1. \`asyncio.gather(a(), b(), c())\` wraps the three coroutines in **tasks** and hands them to the loop.
2. The loop runs \`a\` until \`await asyncio.sleep(1)\` - \`a\` registers a timer and yields.
3. The loop immediately runs \`b\`, then \`c\`, which do the same.
4. All three timers run *at the same time*. After ~1 s the loop wakes each task in turn, they finish, and \`gather\` returns their results **in the order you passed them**.
5. With three sequential \`await\`s, each wait starts only after the previous finished: ~3 s.`,
    when: "Use `asyncio.gather` (or `asyncio.TaskGroup` in Python 3.11+) when you have several independent I/O operations that can run at the same time.",
    whenNot: "Do not gather operations that depend on each other's results (you need A's result to start B). Do not put CPU-heavy or blocking code into coroutines - the measurement below shows it gets no speed-up.",
    where: "Uvicorn runs one event loop per worker process; every `async def` endpoint is a coroutine on that loop. Inside endpoints, `asyncio.gather` fans out to several services; ML APIs offload CPU-bound inference to a thread pool so the loop stays free (m13, m18).",
    analogy: "A chess master playing 30 opponents at once (a simultaneous exhibition). She makes a move at one board and walks on while that opponent thinks (await). If she stopped to read a newspaper at one board (a blocking call), all 30 games would freeze.",
    explanation: [
      {
        heading: "Reading the output",
        body: "In the gather run, all three \"waiting\" lines appear **before** any \"done\" line: the loop started all three waits before the first one finished. That interleaving is concurrency.",
      },
      {
        heading: "Blocking vs non-blocking",
        body: "`await asyncio.sleep(1)` *yields* to the loop. `time.sleep(1)` *blocks* the thread - the loop cannot switch, so two of them take 2 s even inside `gather`. The same applies to `requests.get`, synchronous DB drivers and heavy computation.",
      },
      {
        heading: "TaskGroup (Python 3.11+)",
        body: `\`\`\`python
async with asyncio.TaskGroup() as tg:
    t1 = tg.create_task(call_service("A", 1))
    t2 = tg.create_task(call_service("B", 1))
print(t1.result(), t2.result())
\`\`\`
A modern, safer alternative to gather: if one task fails, the others are cancelled.`,
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Fetching independent data concurrently inside one request:

\`\`\`python
import asyncio

from fastapi import FastAPI

app = FastAPI()


async def get_profile(user_id: int):
    await asyncio.sleep(0.5)            # pretend: call service A
    return {"id": user_id}


async def get_orders(user_id: int):
    await asyncio.sleep(0.5)            # pretend: call service B
    return [{"order": 1}]


@app.get("/dashboard/{user_id}")
async def dashboard(user_id: int):
    profile, orders = await asyncio.gather(get_profile(user_id), get_orders(user_id))
    return {"profile": profile, "orders": orders}   # ~0.5s, not ~1s
\`\`\`

Verified with TestClient: the response arrives after about 0.5 s, not 1 s.`,
      },
    ],
    visual: {
      type: "sequence",
      title: "asyncio.gather on the event loop",
      caption: "One thread, three tasks: the loop switches whenever a task awaits.",
      actors: [
        {
          id: "loop",
          label: "Event loop",
          icon: "RefreshCw",
          color: "emerald",
        },
        {
          id: "a",
          label: "Task A",
          icon: "Box",
          color: "sky",
        },
        {
          id: "b",
          label: "Task B",
          icon: "Box",
          color: "violet",
        },
        {
          id: "c",
          label: "Task C",
          icon: "Box",
          color: "amber",
        },
      ],
      steps: [
        {
          from: "loop",
          to: "a",
          label: "run A",
          detail: "gather created three tasks. The loop runs A first; A prints \"waiting 1s\" and reaches await asyncio.sleep(1).",
        },
        {
          from: "a",
          to: "loop",
          label: "await sleep(1) - yield",
          detail: "A registers a 1-second timer and gives control back to the loop.",
        },
        {
          from: "loop",
          to: "b",
          label: "run B",
          detail: "Without waiting for A, the loop runs B, which also starts its timer and yields.",
        },
        {
          from: "loop",
          to: "c",
          label: "run C",
          detail: "C starts its timer too. Now all three are waiting at the same time; the loop is idle.",
        },
        {
          from: "loop",
          to: "a",
          label: "timer done -> resume A",
          detail: "About 1 second later, A's timer fires. The loop resumes A after its await; A prints \"done\" and returns.",
        },
        {
          from: "loop",
          to: "b",
          label: "resume B, then C",
          detail: "B and C's timers have fired as well; they finish immediately one after another.",
        },
        {
          from: "loop",
          to: "loop",
          label: "gather -> ['A','B','C'] in ~1.0s",
          detail: "gather collects results in the original order. Total time is about the longest single wait, not the sum.",
          payload: "['A', 'B', 'C'] in 1.0s",
        },
      ],
    },
    examples: [
      {
        id: "event-loop-timing",
        title: "Sequential vs gather vs blocking",
        language: "python",
        filename: "event_loop.py",
        description: "Three simulated 1-second service calls, awaited one after another, then concurrently with gather - and finally two blocking time.sleep calls that gather cannot overlap.",
        code: `import asyncio
import time


async def call_service(name: str, seconds: float) -> str:
    print(f"  {name}: waiting {seconds}s")
    await asyncio.sleep(seconds)       # gives control back to the event loop
    print(f"  {name}: done")
    return name


async def sequential():
    return [await call_service("A", 1), await call_service("B", 1), await call_service("C", 1)]


async def concurrent():
    return await asyncio.gather(
        call_service("A", 1), call_service("B", 1), call_service("C", 1)
    )


async def blocking_mistake():
    time.sleep(1)                      # WRONG in async code: freezes the whole loop
    return "blocked"


for label, coro_fn in [("sequential", sequential), ("gather", concurrent)]:
    print(label)
    start = time.perf_counter()
    result = asyncio.run(coro_fn())
    print(f"{label}: {result} in {time.perf_counter() - start:.1f}s\\n")


async def two_blockers():
    return await asyncio.gather(blocking_mistake(), blocking_mistake())

start = time.perf_counter()
asyncio.run(two_blockers())
print(f"two time.sleep(1) inside gather: {time.perf_counter() - start:.1f}s (no speed-up!)")`,
        output: `sequential
  A: waiting 1s
  A: done
  B: waiting 1s
  B: done
  C: waiting 1s
  C: done
sequential: ['A', 'B', 'C'] in 3.0s

gather
  A: waiting 1s
  B: waiting 1s
  C: waiting 1s
  A: done
  B: done
  C: done
gather: ['A', 'B', 'C'] in 1.0s

two time.sleep(1) inside gather: 2.0s (no speed-up!)`,
        run: "python event_loop.py",
        outputNote: "Real output from CPython 3.13 (timings may vary by a few milliseconds). Not runnable in the browser: asyncio.run() is not supported by the in-browser Python runtime.",
        runnable: false,
        lineByLine: [
          {
            lines: "5-9",
            text: "A fake service call: prints, awaits a non-blocking sleep, prints again.",
          },
          {
            lines: "12-13",
            text: "Sequential: each `await` finishes before the next call starts -> 3 s.",
          },
          {
            lines: "16-19",
            text: "`asyncio.gather` schedules all three at once and waits for all -> 1 s.",
          },
          {
            lines: "22-24",
            text: "A coroutine that wrongly uses blocking `time.sleep`.",
          },
          {
            lines: "27-31",
            text: "Run and time both versions with `asyncio.run`.",
          },
          {
            lines: "34-39",
            text: "Two blocking coroutines in gather still take 2 s: the loop could not switch during time.sleep.",
          },
        ],
        executionSteps: [
          "sequential(): A runs and sleeps 1 s; only then B starts, then C - about 3 s total.",
          "concurrent(): gather wraps A, B and C in tasks; the loop starts all three sleeps back-to-back.",
          "All timers expire at ~1 s; the loop resumes each task; gather returns ['A', 'B', 'C'].",
          "two_blockers(): the first task calls time.sleep(1), which blocks the thread - the loop cannot run the second task until it returns.",
          "The second task then blocks for another second, so the total is ~2 s despite gather.",
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Awaiting independent calls one after another.",
        why: "Total time is the sum of all waits.",
        fix: "Use `asyncio.gather` or a TaskGroup for independent I/O.",
      },
      {
        mistake: "Blocking calls inside coroutines (time.sleep, requests, heavy loops).",
        why: "They stop the loop; all other tasks and requests wait.",
        fix: "Use async libraries, or run blocking code with `await asyncio.to_thread(func)` / a `def` endpoint.",
      },
      {
        mistake: "Calling `asyncio.run()` inside a FastAPI endpoint.",
        why: "A loop is already running; asyncio.run raises RuntimeError.",
        fix: "Just `await` the coroutine in an `async def` endpoint.",
      },
    ],
    bestPractices: [
      "Keep the event loop free: only non-blocking code in coroutines.",
      "Use gather/TaskGroup for independent I/O operations.",
      "Offload blocking or CPU-heavy work to threads or processes.",
    ],
    realWorld: "A dashboard endpoint needs the user's profile, notifications and billing status from three internal services. Gathering the three async HTTP calls cuts the response time from ~900 ms (3 x 300 ms) to ~300 ms, without adding threads or servers.",
    quiz: [
      {
        question: "Three coroutines each `await asyncio.sleep(1)`. How long does `asyncio.gather` of all three take?",
        options: ["About 3 s", "About 1 s", "About 0 s", "It depends on CPU cores"],
        answer: 1,
        explanation: "The waits overlap on the event loop, so the total is about the longest single wait.",
      },
      {
        question: "Why did two `time.sleep(1)` calls inside gather take 2 s?",
        options: [
          "gather is broken",
          "time.sleep blocks the thread, so the loop cannot switch tasks",
          "The loop runs tasks in parallel on two cores",
          "asyncio.run adds a second",
        ],
        answer: 1,
        explanation: "Blocking calls never yield to the loop.",
      },
      {
        question: "In what order does gather return results?",
        options: ["Completion order", "Random order", "The order the awaitables were passed", "Alphabetical"],
        answer: 2,
        explanation: "gather preserves argument order regardless of completion order.",
      },
      {
        question: "How many event loops does a single Uvicorn worker process run your async endpoints on?",
        options: ["One per request", "One", "One per CPU core", "None"],
        answer: 1,
        explanation: "Each worker process has a single event loop that runs all its async endpoints.",
      },
    ],
    challenge: {
      title: "Concurrent downloads",
      description: "Write `async def download(name, seconds)` that sleeps for `seconds` and returns `f\"{name} done\"`. Use `asyncio.gather` to run downloads of 1, 2 and 1.5 seconds and print the results and total time (should be about 2 s). Run it locally with `python file.py`.",
      hints: [
        "Time with time.perf_counter() before and after asyncio.run(...).",
        "gather(download(\"a\", 1), download(\"b\", 2), download(\"c\", 1.5)).",
      ],
      solution: `import asyncio
import time

async def download(name, seconds):
    await asyncio.sleep(seconds)
    return f"{name} done"

async def main():
    return await asyncio.gather(download("a", 1), download("b", 2), download("c", 1.5))

start = time.perf_counter()
print(asyncio.run(main()))
print(f"{time.perf_counter() - start:.1f}s")
# ['a done', 'b done', 'c done']
# 2.0s`,
      solutionExplanation: "The total equals the longest single wait (2 s) because all three sleeps overlap on the event loop.",
    },
  },
];
