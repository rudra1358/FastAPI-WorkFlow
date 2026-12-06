import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: "python-modules-packages",
    moduleId: "m02",
    groupId: "m02-project",
    title: "Modules and Packages",
    summary: "Split code across files (modules) and folders (packages) so a FastAPI project stays organised as it grows.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 15,
    prerequisites: ["python-functions"],
    related: ["python-imports", "python-pip", "python-virtual-environments"],
    keywords: ["module", "package", "__init__.py", "folder structure", "project layout", "python -m"],
    learningObjectives: [
      "Explain what a module and a package are",
      "Create a small package with __init__.py",
      "Relate packages to a typical FastAPI project layout",
    ],
    what: "- A **module** is simply a `.py` file. `pricing.py` is the module `pricing`.\n- A **package** is a folder of modules, usually with an `__init__.py` file. `shop/` containing `pricing.py` makes the module `shop.pricing`.\n- A **library** (like FastAPI) is a package someone else wrote and published, which you install with pip.",
    why: "A real API has routes, models, database code, settings and tests. Putting everything in one `main.py` becomes unreadable after a few hundred lines. Modules and packages let you group related code, reuse it, and find things quickly.",
    how: "1. When you `import shop.pricing`, Python finds the folder `shop`, runs `shop/__init__.py` once, then runs `shop/pricing.py` once and keeps the resulting module object in memory (`sys.modules`).\n2. Later imports of the same module reuse that object - module code runs only on the first import.\n3. Names defined at the top level of a module (functions, classes, constants) become attributes you can import.",
    when: "As soon as a file grows beyond one clear responsibility. In FastAPI, typically from the moment you have more than one group of endpoints.",
    whenNot: "Do not over-split tiny projects into dozens of one-function files. Avoid naming your modules like standard-library or installed packages (`fastapi.py`, `json.py`, `random.py`) - they shadow the real ones.",
    where: "A typical FastAPI layout (m07): `app/main.py`, `app/routers/users.py`, `app/models.py`, `app/schemas.py`, `app/database.py`, `app/config.py` - all modules inside the `app` package.",
    analogy: "A module is a chapter, a package is a book made of chapters, and a library is a shelf of books written by others.",
    explanation: [
      {
        heading: "A typical project layout",
        body: `\`\`\`text
my_api/
├── app/
│   ├── __init__.py
│   ├── main.py          # creates the FastAPI app
│   ├── config.py        # settings from environment variables
│   ├── routers/
│   │   ├── __init__.py
│   │   └── users.py     # endpoints for /users
│   └── models.py
├── tests/
└── requirements.txt
\`\`\``,
      },
      {
        heading: "What is __init__.py for?",
        body: "It marks a folder as a regular package and runs when the package is first imported. It is usually empty. (Python 3 can import folders without it - *namespace packages* - but keeping it avoids surprises with tools and tests.)",
      },
      {
        heading: "Running modules: python -m",
        body: "`python -m app.main` runs a module *as part of its package*, so imports like `from app.config import ...` work. Running `python app/main.py` directly can break package imports. Servers do the same: `uvicorn app.main:app` means *module* `app.main`, *variable* `app`.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `The main module imports a router module from a sub-package:

\`\`\`python
# app/main.py  (inside a package called "app")
from fastapi import FastAPI

from app.routers import users     # import the module users.py from the app/routers package

app = FastAPI()
app.include_router(users.router)
\`\`\`

With \`app/routers/users.py\` defining \`router = APIRouter()\`, you start the server with \`fastapi dev app/main.py\` or \`uvicorn app.main:app\`.`,
      },
    ],
    examples: [
      {
        id: "pkg-pricing",
        title: "shop/pricing.py - a module",
        language: "python",
        filename: "shop/pricing.py",
        description: "Project layout: `main.py` next to a `shop/` folder containing `__init__.py`, `pricing.py` and `catalog.py`. This module holds a constant and a function.",
        code: `TAX_RATE = 0.2


def with_tax(price: float) -> float:
    return round(price * (1 + TAX_RATE), 2)`,
      },
      {
        id: "pkg-catalog",
        title: "shop/catalog.py - importing a sibling module",
        language: "python",
        filename: "shop/catalog.py",
        description: "One module in the package uses another.",
        code: `from shop.pricing import with_tax      # absolute import from a sibling module
# from .pricing import with_tax        # relative import: same thing, inside a package

PRODUCTS = {"keyboard": 49.0, "mouse": 19.5}


def price_list() -> dict[str, float]:
    return {name: with_tax(price) for name, price in PRODUCTS.items()}`,
        lineByLine: [
          {
            lines: "1",
            text: "Absolute import: full path from the project root.",
          },
          {
            lines: "2",
            text: "The relative alternative: `.` means \"this package\". Only works inside packages.",
          },
          {
            lines: "7-8",
            text: "Uses the imported function in a dict comprehension.",
          },
        ],
      },
      {
        id: "pkg-main",
        title: "main.py - using the package",
        language: "python",
        filename: "main.py",
        description: "`shop/__init__.py` contains a docstring and `print(\"shop package imported\")` so you can see when it runs.",
        code: `import shop.pricing
from shop.catalog import price_list

print(shop.pricing.TAX_RATE)
print(price_list())
print(shop.pricing.__name__)`,
        run: "python main.py",
        output: `shop package imported
0.2
{'keyboard': 58.8, 'mouse': 23.4}
shop.pricing`,
        lineByLine: [
          {
            lines: "1",
            text: "Importing `shop.pricing` first runs `shop/__init__.py` (printing the message), then `pricing.py`.",
          },
          {
            lines: "2",
            text: "`catalog` imports `pricing` again - but it is already loaded, so nothing runs twice.",
          },
          {
            lines: "4-6",
            text: "Access module contents with dot notation; `__name__` and `__file__` show what was loaded.",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "Naming your file `fastapi.py` (or `pydantic.py`, `json.py`).",
        why: "`import fastapi` then imports *your* file, giving errors like \"cannot import name FastAPI\".",
        fix: "Never name modules after packages you use.",
      },
      {
        mistake: "Running `python app/main.py` and getting `ModuleNotFoundError: No module named 'app'`.",
        why: "Python adds `app/` (not the project root) to the search path.",
        fix: "Run from the project root with `python -m app.main` or `uvicorn app.main:app`.",
      },
      {
        mistake: "Circular imports (a imports b, b imports a).",
        why: "One module is only half-loaded when the other needs it, causing ImportError.",
        fix: "Move shared code into a third module, or restructure dependencies.",
      },
    ],
    bestPractices: [
      "Group code by responsibility: routers, schemas, models, services, config.",
      "Keep `__init__.py` files small (usually empty).",
      "Run apps from the project root, referencing modules with dots (`app.main`).",
    ],
    realWorld: "A team's FastAPI service has `app/routers/` with one module per resource (`users.py`, `orders.py`, `products.py`). Each developer works in different modules, merge conflicts are rare, and `app/main.py` just wires the routers together.",
    quiz: [
      {
        question: "What is a Python module?",
        options: ["A folder", "A single .py file", "An installed program", "A class"],
        answer: 1,
        explanation: "Any .py file is a module.",
      },
      {
        question: "How many times does a module's top-level code run if it is imported in five places?",
        options: ["Five", "Once", "Never", "Twice"],
        answer: 1,
        explanation: "Python caches loaded modules in sys.modules; later imports reuse them.",
      },
      {
        question: "In `uvicorn app.main:app`, what is `app.main`?",
        options: ["A function", "The module main inside the package app", "A URL", "A class"],
        answer: 1,
        explanation: "The part before the colon is the dotted module path; after the colon is the variable name.",
      },
    ],
  },
  {
    id: "python-imports",
    moduleId: "m02",
    groupId: "m02-project",
    title: "Import Statements",
    summary: "Use import, from ... import and aliases correctly, understand absolute vs relative imports, and know why if __name__ == \"__main__\" exists.",
    kind: "concept",
    difficulty: "beginner",
    estimatedMinutes: 10,
    prerequisites: ["python-modules-packages"],
    related: ["python-pip", "python-virtual-environments"],
    keywords: ["import", "from import", "as", "alias", "relative import", "absolute import", "__name__", "__main__", "ModuleNotFoundError"],
    learningObjectives: [
      "Choose between import x, from x import y and import x as z",
      "Use absolute and relative imports in packages",
      "Explain the if __name__ == \"__main__\" idiom",
      "Diagnose ModuleNotFoundError",
    ],
    what: `An **import statement** makes code from another module available in the current one:
- \`import math\` - import the module; use \`math.sqrt\`.
- \`from datetime import date\` - import specific names; use \`date\` directly.
- \`import json as j\` - import with an alias.
- \`from .pricing import with_tax\` - a **relative import** inside a package.`,
    why: "Every FastAPI file starts with imports: `from fastapi import FastAPI`, `from pydantic import BaseModel`, `from typing import Annotated`. Reading and writing them correctly is the first step to using any library.",
    how: `1. Python checks \`sys.modules\` (already loaded?).
2. If not, it searches \`sys.path\`: the script's folder, then installed packages in the **active environment's** \`site-packages\`.
3. It runs the module and binds the name(s) in your file.
If nothing matches you get \`ModuleNotFoundError\` - usually because the package is not installed in the *active* virtual environment.`,
    when: "At the top of every file (PEP 8: standard library imports first, then third-party, then your own modules, separated by blank lines).",
    whenNot: "Avoid `from module import *` - it hides where names come from and can overwrite your own names. Avoid imports inside functions unless you have a reason (optional dependency, breaking a circular import).",
    where: "Top of every FastAPI module: `from typing import Annotated`, `from fastapi import FastAPI, Depends, HTTPException`, `from app.database import get_db`.",
    analogy: "Borrowing tools from a neighbour: `import toolbox` borrows the whole box (`toolbox.hammer`); `from toolbox import hammer` borrows just the hammer.",
    explanation: [
      {
        heading: "Import order convention",
        body: `\`\`\`python
import os                                  # 1. standard library
from typing import Annotated

from fastapi import FastAPI, HTTPException  # 2. third-party
from pydantic import BaseModel

from app.config import settings             # 3. your own code
\`\`\`
Tools like Ruff or isort sort these automatically.`,
      },
      {
        heading: "if __name__ == \"__main__\"",
        body: "When a file is run directly, its `__name__` is `\"__main__\"`; when it is imported, `__name__` is the module name. Code under `if __name__ == \"__main__\":` therefore runs only when you execute the file directly - handy for `uvicorn.run(app)` in a script that tests also import.",
      },
      {
        heading: "Absolute vs relative",
        body: "`from app.routers import users` (absolute) is explicit and works everywhere in the project. `from .routers import users` (relative) is shorter but only works inside a package. Pick one style per project; absolute is the most common in FastAPI codebases.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `A typical endpoint file's imports, each name used directly:

\`\`\`python
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
\`\`\`
If \`from fastapi import FastAPI\` fails with \`ModuleNotFoundError\`, FastAPI is not installed in the active virtual environment.`,
      },
    ],
    syntax: `import module
import module as alias
from module import name1, name2
from package.module import name
from .sibling import name   # relative, inside a package`,
    examples: [
      {
        id: "imports-demo",
        title: "Four import styles and __name__",
        language: "python",
        filename: "imports_demo.py",
        description: "Import from the standard library in each style and print the module's `__name__`.",
        code: `# 1) Import the whole module, use module.name
import math
print(math.sqrt(16))

# 2) Import specific names from a module
from datetime import date, timedelta
print(date(2025, 1, 1) + timedelta(days=30))

# 3) Import with an alias (a shorter name)
import json as j
print(j.dumps({"ok": True}))

# 4) Import from a package (a folder of modules)
from urllib.parse import urlparse
print(urlparse("https://api.example.com/items?page=2").path)

# __name__ tells you if a file is run directly or imported
print("this file runs as:", __name__)`,
        output: `4.0
2025-01-31
{"ok": true}
/items
this file runs as: __main__`,
        runnable: true,
        lineByLine: [
          {
            lines: "2-3",
            text: "Import the whole module and use `module.name`.",
          },
          {
            lines: "6-7",
            text: "Import two names directly from the datetime module.",
          },
          {
            lines: "10-11",
            text: "An alias: `j` refers to the json module.",
          },
          {
            lines: "14-15",
            text: "`urllib` is a package; `urllib.parse` is a module inside it.",
          },
          {
            lines: "18",
            text: "Run directly, so `__name__` is \"__main__\".",
          },
        ],
      },
    ],
    commonMistakes: [
      {
        mistake: "`ModuleNotFoundError: No module named 'fastapi'` even though you installed it.",
        why: "It was installed into a different Python/virtual environment than the one running your code.",
        fix: "Activate the venv, then `python -m pip install fastapi` and run with that same `python`.",
      },
      {
        mistake: "`from module import *`.",
        why: "Unclear origins and accidental name clashes.",
        fix: "Import the names you need explicitly.",
      },
      {
        mistake: "Importing the wrong thing: `import FastAPI`.",
        why: "FastAPI is a *class inside* the fastapi package, and module names are lowercase.",
        fix: "`from fastapi import FastAPI`.",
      },
    ],
    bestPractices: [
      "Import explicitly; group and sort imports (stdlib, third-party, local).",
      "Prefer absolute imports in application code.",
      "Use `python -m pip` to make sure you install into the interpreter you run.",
    ],
    realWorld: "A new team member clones the repo, runs `uvicorn app.main:app` and gets `ModuleNotFoundError: No module named 'sqlalchemy'`. The fix is never to change the import - it is to create the venv and `pip install -r requirements.txt`.",
    quiz: [
      {
        question: "After `from datetime import date`, how do you use it?",
        options: ["datetime.date(...)", "date(...)", "import.date(...)", "datetime(...)"],
        answer: 1,
        explanation: "The name `date` is bound directly in your module.",
      },
      {
        question: "What is `__name__` when a file is run with `python file.py`?",
        options: ["\"file\"", "\"__main__\"", "None", "\"__init__\""],
        answer: 1,
        explanation: "The script being executed gets the name \"__main__\".",
      },
      {
        question: "Correct way to import the FastAPI class?",
        options: [
          "import FastAPI",
          "from FastAPI import fastapi",
          "from fastapi import FastAPI",
          "import fastapi.FastAPI as app",
        ],
        answer: 2,
        explanation: "The package is `fastapi` (lowercase); the class is `FastAPI`.",
      },
    ],
  },
  {
    id: "python-virtual-environments",
    moduleId: "m02",
    groupId: "m02-project",
    title: "Virtual Environments",
    summary: "Give every project its own isolated set of packages with python -m venv - with the exact commands for Windows PowerShell and Linux/macOS.",
    kind: "practice",
    difficulty: "beginner",
    estimatedMinutes: 15,
    prerequisites: ["python-imports"],
    related: ["python-pip", "python-environment-variables"],
    keywords: ["venv", "virtual environment", "activate", "deactivate", "isolation", "site-packages", ".venv", "uv"],
    learningObjectives: [
      "Explain why each project needs its own environment",
      "Create, activate and deactivate a venv on Windows and Linux/macOS",
      "Check which Python is active",
      "Keep .venv out of Git",
    ],
    what: "A **virtual environment** (venv) is a self-contained folder with its own Python interpreter link and its own `site-packages` folder for installed libraries. Packages installed while it is *activated* go into that folder only.",
    why: "Project A may need FastAPI 0.110 while project B needs 0.165. If both install into the system Python, one breaks the other. A venv per project keeps versions separate, makes the project reproducible (`requirements.txt`), and avoids needing admin rights to install packages.",
    how: `1. \`python -m venv .venv\` creates the \`.venv\` folder.
2. **Activating** it changes your shell's \`PATH\` so that \`python\` and \`pip\` point to \`.venv\`'s copies. The prompt usually shows \`(.venv)\`.
3. \`pip install ...\` now installs into \`.venv/lib/.../site-packages\` (Windows: \`.venv\\Lib\\site-packages\`).
4. \`deactivate\` restores your normal shell. Delete the folder to remove the environment completely.`,
    when: "Always - for every Python project, including tiny experiments.",
    whenNot: "Do not commit the `.venv` folder to Git (it is large and machine-specific) and do not copy it between machines; recreate it from `requirements.txt`. Inside Docker images a venv is optional because the container itself is isolated.",
    where: "The first step of every FastAPI project (m04 `create-virtualenv`), CI pipelines (`pip install -r requirements.txt` into a fresh environment), and editors (VS Code: *Python: Select Interpreter* -> `.venv`).",
    analogy: "Each project gets its own toolbox. Buying a new hammer for project A does not change the hammer in project B's toolbox.",
    explanation: [
      {
        heading: "Windows PowerShell",
        body: `\`\`\`powershell
py -m venv .venv                 # or: python -m venv .venv
.venv\\Scripts\\Activate.ps1        # activate
python -c "import sys; print(sys.prefix)"
deactivate
\`\`\`
If PowerShell says *running scripts is disabled on this system*, run once:
\`\`\`powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
\`\`\`
(Command Prompt uses \`.venv\\Scripts\\activate.bat\`.)`,
      },
      {
        heading: "Linux / macOS",
        body: `\`\`\`bash
python3 -m venv .venv
source .venv/bin/activate
which python        # -> .../your-project/.venv/bin/python
deactivate
\`\`\`
On Debian/Ubuntu you may first need \`sudo apt install python3-venv\`.`,
      },
      {
        heading: "Is my venv active?",
        body: "- The prompt shows `(.venv)`.\n- `which python` (Linux/macOS) or `Get-Command python` (PowerShell) points into `.venv`.\n- In Python: `sys.prefix != sys.base_prefix` is `True`.",
      },
      {
        heading: "Modern alternative: uv",
        body: "`uv` is a very fast tool that creates venvs and installs packages (`uv venv`, `uv pip install fastapi`, or project mode with `uv add fastapi`). The concept is identical - it still creates a `.venv` folder.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `The FastAPI docs' setup starts exactly like this:
\`\`\`bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\\Scripts\\Activate.ps1
pip install "fastapi[standard]"
fastapi dev main.py
\`\`\`
The \`fastapi\` command only exists *inside* the activated environment where you installed it.`,
      },
    ],
    syntax: `python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
deactivate`,
    examples: [
      {
        id: "venv-linux",
        title: "Create and check a venv (Linux/macOS)",
        language: "bash",
        description: "Create the environment, activate it, and prove that `python` now points inside the project.",
        code: `cd my-project
python3 -m venv .venv
source .venv/bin/activate
which python
python -c "import sys; print(sys.prefix != sys.base_prefix)"
pip --version
deactivate`,
        output: `/home/you/my-project/.venv/bin/python
True
pip 26.2.2 from /home/you/my-project/.venv/lib/python3.13/site-packages/pip (python 3.13)`,
        outputNote: "Real output from Python 3.13; the home folder was renamed to /home/you. Your pip/Python versions may differ.",
      },
      {
        id: "venv-windows",
        title: "Create and check a venv (Windows PowerShell)",
        language: "powershell",
        description: "The same steps on Windows. Note the `Scripts` folder and the backslashes.",
        code: `cd my-project
py -m venv .venv
.venv\\Scripts\\Activate.ps1
(Get-Command python).Source
python -c "import sys; print(sys.prefix != sys.base_prefix)"
deactivate`,
        output: `C:\\Users\\you\\my-project\\.venv\\Scripts\\python.exe
True`,
        outputNote: "Illustrative output - typical result on Windows; not executed in our Linux test environment.",
      },
    ],
    commonMistakes: [
      {
        mistake: "Installing packages before activating the venv.",
        why: "They go into the global Python, and your project's venv does not see them.",
        fix: "Activate first, or use `.venv/bin/python -m pip install ...` explicitly.",
      },
      {
        mistake: "Committing `.venv/` to Git.",
        why: "Huge, OS-specific and useless on other machines.",
        fix: "Add `.venv/` to `.gitignore`; share `requirements.txt` instead.",
      },
      {
        mistake: "VS Code runs a different interpreter than your terminal.",
        why: "The editor was not pointed at `.venv`.",
        fix: "Command Palette -> *Python: Select Interpreter* -> choose `.venv`.",
      },
    ],
    bestPractices: [
      "One venv per project, named `.venv`, in the project root.",
      "Use `python -m pip` to be sure you install into the active interpreter.",
      "Recreate venvs from requirements files instead of copying them.",
    ],
    realWorld: "A developer maintains an old Flask service and a new FastAPI service on the same laptop. Each folder has its own `.venv` with different versions of shared libraries like pydantic - both run without conflicts.",
    quiz: [
      {
        question: "How do you activate a venv named .venv in Windows PowerShell?",
        options: ["source .venv/bin/activate", ".venv\\Scripts\\Activate.ps1", "activate .venv", "python .venv"],
        answer: 1,
        explanation: "Windows venvs keep scripts in `Scripts`; PowerShell uses Activate.ps1.",
      },
      {
        question: "What does activation actually change?",
        options: [
          "It reinstalls Python",
          "It changes PATH so python/pip refer to the venv",
          "It copies all global packages",
          "It starts a server",
        ],
        answer: 1,
        explanation: "Activation only adjusts environment variables like PATH in the current shell.",
      },
      {
        question: "What should you commit to Git so teammates can rebuild your environment?",
        options: [".venv/", "requirements.txt (or pyproject.toml)", "site-packages", "Nothing"],
        answer: 1,
        explanation: "A dependency list lets anyone recreate the venv.",
      },
    ],
  },
  {
    id: "python-pip",
    moduleId: "m02",
    groupId: "m02-project",
    title: "pip and Package Installation",
    summary: "Install, inspect, pin and upgrade third-party packages with pip and requirements.txt.",
    kind: "tool",
    difficulty: "beginner",
    estimatedMinutes: 12,
    prerequisites: ["python-virtual-environments"],
    related: ["python-imports", "python-modules-packages"],
    keywords: ["pip", "pip install", "requirements.txt", "pip freeze", "PyPI", "version pinning", "extras", "fastapi[standard]"],
    learningObjectives: [
      "Install and uninstall packages with pip",
      "Pin versions and use requirements.txt",
      "Understand extras like fastapi[standard]",
    ],
    what: "**pip** is Python's package installer. It downloads packages from **PyPI** (the Python Package Index, pypi.org) and installs them - along with the packages they depend on - into the active environment.",
    why: "FastAPI itself, Uvicorn, Pydantic, SQLAlchemy, pytest... nearly everything you use in this course is a third-party package. pip is how you get them, and requirements files are how you make sure everyone (and every server) gets the *same* versions.",
    how: `1. \`pip install fastapi\` asks PyPI for the newest compatible version.
2. pip reads FastAPI's own requirements (Starlette, Pydantic...) and installs those too - the **dependency tree**.
3. Files are placed in the active environment's \`site-packages\`.
4. \`pip freeze\` lists exactly what is installed with versions - save it to \`requirements.txt\` to reproduce the environment with \`pip install -r requirements.txt\`.`,
    when: "Whenever your project needs a library. Always inside an activated virtual environment.",
    whenNot: "Do not `sudo pip install` into the system Python - it can break OS tools. Larger projects often move to `pyproject.toml` with a tool like uv or Poetry that manages lock files, but pip remains the foundation.",
    where: "`pip install \"fastapi[standard]\"` (m04), `pip install sqlalchemy alembic` (m09), `pip install pyjwt \"pwdlib[argon2]\"` (m10), `pip install -r requirements.txt` in Dockerfiles and CI (m16).",
    analogy: "PyPI is an app store, pip is the store app on your phone, and requirements.txt is a shopping list you can hand to a friend so their phone ends up with the same apps.",
    explanation: [
      {
        heading: "Essential commands",
        body: `\`\`\`bash
pip install fastapi                 # latest version
pip install "fastapi==0.165.2"      # exact version
pip install "fastapi>=0.115,<1.0"   # version range
pip install -U fastapi              # upgrade
pip uninstall fastapi
pip list                            # what is installed
pip show fastapi                    # details of one package
pip freeze > requirements.txt       # save exact versions
pip install -r requirements.txt     # install from the list
\`\`\``,
      },
      {
        heading: "Extras: the [standard] part",
        body: "`fastapi[standard]` installs FastAPI **plus** optional extras the FastAPI team recommends: the `fastapi` CLI, Uvicorn, `python-multipart` (forms/uploads), `email-validator`, `httpx` and more. Quote it in shells (`\"fastapi[standard]\"`) because zsh treats `[...]` specially.",
      },
      {
        heading: "python -m pip",
        body: "`python -m pip install ...` runs pip with the exact interpreter that `python` points to - the safest way to avoid installing into the wrong environment.",
      },
      {
        heading: "Where this shows up in FastAPI",
        body: `Every project starts with:
\`\`\`bash
pip install "fastapi[standard]"
\`\`\`
and a Dockerfile later contains:
\`\`\`dockerfile
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
\`\`\``,
      },
    ],
    syntax: `pip install <package>[extras]==<version>
pip freeze > requirements.txt
pip install -r requirements.txt`,
    examples: [
      {
        id: "pip-fastapi",
        title: "Install FastAPI and save the requirements",
        language: "bash",
        description: "Inside an activated venv: install FastAPI with its standard extras, inspect it, and freeze the environment.",
        code: `pip install "fastapi[standard]"
pip show fastapi
pip freeze | grep -iE "^(fastapi|pydantic|starlette|uvicorn)=="
pip freeze > requirements.txt
pip install -r requirements.txt`,
        output: `Successfully installed ... fastapi-0.165.2 ... pydantic-2.14.4 ... starlette-1.10.0 ... uvicorn-0.55.0 ...
Name: fastapi
Version: 0.165.2
Summary: FastAPI framework, high performance, easy to learn, fast to code, ready for production
...
fastapi==0.165.2
pydantic==2.14.4
starlette==1.10.0
uvicorn==0.55.0`,
        outputNote: "Abbreviated real output (\"...\" marks lines removed). The install pulled in about 60 packages in total. Versions will be newer when you run it.",
      },
    ],
    commonMistakes: [
      {
        mistake: "`pip install fastapi[standard]` fails in zsh with \"no matches found\".",
        why: "zsh interprets square brackets as a filename pattern.",
        fix: "Quote it: `pip install \"fastapi[standard]\"`.",
      },
      {
        mistake: "Unpinned requirements in production.",
        why: "A new release can change behaviour and break deployments unexpectedly.",
        fix: "Pin versions (`pip freeze`) or use a lock file.",
      },
      {
        mistake: "Using `pip` from a different Python than you run.",
        why: "Packages land in another environment, so imports fail.",
        fix: "Activate the venv and/or use `python -m pip`.",
      },
    ],
    bestPractices: [
      "Always install inside a virtual environment.",
      "Pin versions for applications; commit requirements.txt (or a lock file).",
      "Upgrade dependencies deliberately and run your tests afterwards.",
    ],
    realWorld: "CI builds the API in a fresh container: `pip install -r requirements.txt`, then `pytest`. Because every version is pinned, the tests run against exactly the same libraries as production, and a surprise upgrade cannot sneak in.",
    quiz: [
      {
        question: "What does `pip freeze` output?",
        options: [
          "Stops pip",
          "A list of installed packages with exact versions",
          "The newest versions on PyPI",
          "Your source code",
        ],
        answer: 1,
        explanation: "freeze prints name==version for every installed package.",
      },
      {
        question: "What does `[standard]` in `fastapi[standard]` mean?",
        options: ["A version", "An optional extras group of recommended dependencies", "A Python 2 flag", "A typo"],
        answer: 1,
        explanation: "Extras install optional dependencies defined by the package.",
      },
      {
        question: "Why prefer `python -m pip install` over `pip install`?",
        options: [
          "It is faster",
          "It guarantees pip uses the same interpreter as `python`",
          "It installs globally",
          "It skips dependencies",
        ],
        answer: 1,
        explanation: "It ties the installation to the interpreter you will run.",
      },
    ],
  },
];
