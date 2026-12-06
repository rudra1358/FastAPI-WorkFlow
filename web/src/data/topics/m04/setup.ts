import type { Topic } from '../../../types/content';

export const topics: Topic[] = [
  {
    id: 'install-python',
    moduleId: 'm04',
    groupId: 'm04-python',
    title: 'Installing Python',
    summary: 'Install a modern Python 3 (3.10+; 3.12/3.13 recommended) on Windows, macOS or Linux so you can run FastAPI.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 15,
    prerequisites: [],
    related: ['check-python-version', 'create-virtualenv'],
    keywords: ['install python', 'python.org', 'PATH', 'winget', 'homebrew', 'apt'],
    learningObjectives: [
      'Install Python 3 on your operating system',
      'Make sure Python is on your PATH',
      'Avoid the Windows Store "python" alias trap',
    ],
    what:
      '**Python** is the programming language FastAPI is written in. Installing it gives you the `python` interpreter (the program that runs `.py` files) and `pip` (the package installer). Current FastAPI versions require a modern Python 3 — use **Python 3.12 or 3.13** for new projects.',
    why:
      'Nothing in this course runs without Python. A clean, recent installation avoids confusing errors caused by very old versions or by the wrong interpreter being picked up.',
    how:
      '- **Windows**: download the installer from python.org (or run `winget install Python.Python.3.13`). On the first installer screen **tick “Add python.exe to PATH”**. Windows also installs the `py` launcher.\n- **macOS**: install from python.org, or with Homebrew: `brew install python@3.13`. Use `python3` in the terminal.\n- **Linux (Ubuntu/Debian)**: `sudo apt update && sudo apt install python3 python3-venv python3-pip`. Use `python3`.\n\n*PATH* is the list of folders your terminal searches for programs. If Python is not on PATH, typing `python` gives “command not found”.',
    when:
      'Once per computer (and again when you want a newer version — multiple versions can live side by side).',
    whenNot:
      'Do not uninstall or modify the system Python that macOS/Linux use internally; install your own version alongside it and use virtual environments.',
    where:
      'Every developer machine, CI runner and Docker image (which usually starts `FROM python:3.13-slim`).',
    analogy:
      'Installing Python is like installing the engine before you build the car — FastAPI and every other library run on it.',
    explanation: [
      {
        heading: 'The Windows Store alias trap',
        body: 'On a fresh Windows, typing `python` may open the Microsoft Store instead of running Python. That is an *App execution alias*. Fix: install from python.org with “Add to PATH” ticked, or turn the alias off in **Settings → Apps → Advanced app settings → App execution aliases** (python.exe / python3.exe).',
      },
      {
        heading: 'python vs python3 vs py',
        body: '- **Windows**: `python` (if on PATH) or `py` (the launcher; `py -3.13` picks a version).\n- **macOS/Linux**: `python3` — plain `python` may not exist or may be an old version.\n- Inside an *activated virtual environment*, `python` always works on every OS.',
      },
    ],
    syntax: 'Windows:     winget install Python.Python.3.13\nmacOS:       brew install python@3.13\nUbuntu:      sudo apt install python3 python3-venv python3-pip',
    examples: [
      {
        id: 'install-python-windows',
        title: 'Windows (PowerShell)',
        language: 'powershell',
        description: 'Install with winget (built into Windows 10/11), then open a NEW terminal so the updated PATH is loaded.',
        code: `winget install Python.Python.3.13
# close and reopen PowerShell, then:
python --version
py --list`,
        output: `Python 3.13.1
 -V:3.13 *        Python 3.13 (64-bit)`,
        outputNote: 'Illustrative/typical output — the exact patch version and the list of installed versions on your machine will differ.',
      },
      {
        id: 'install-python-unix',
        title: 'macOS (Homebrew) and Ubuntu/Debian',
        language: 'bash',
        description: 'Pick the line for your system, then check the version.',
        code: `# macOS
brew install python@3.13

# Ubuntu / Debian
sudo apt update && sudo apt install -y python3 python3-venv python3-pip

python3 --version`,
        output: 'Python 3.13.18',
        outputNote: 'The version line is real output from this course’s Linux environment; your exact version may differ. Package-manager output is not shown.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Forgetting to tick “Add python.exe to PATH” on Windows.',
        why: 'The terminal cannot find `python`.',
        fix: 'Re-run the installer → Modify → enable “Add Python to environment variables”, or use `py`.',
      },
      {
        mistake: 'Not reopening the terminal after installing.',
        why: 'An open terminal keeps the old PATH.',
        fix: 'Close and open a new terminal window.',
      },
      {
        mistake: 'On Ubuntu, `python3 -m venv` fails with “ensurepip is not available”.',
        why: 'The venv module is a separate package on Debian/Ubuntu.',
        fix: '`sudo apt install python3-venv` (or `python3.13-venv` for a specific version).',
      },
    ],
    bestPractices: [
      'Use a recent version (3.12/3.13) for new projects.',
      'Never `sudo pip install` into the system Python — use virtual environments.',
      'Keep the same major.minor version in development, CI and Docker.',
    ],
    realWorld:
      'A new team member gets an onboarding doc: “Install Python 3.13, clone the repo, create a venv, `pip install -r requirements.txt`, run `fastapi dev`.” Using the same Python version as production prevents “works on my machine” bugs.',
    quiz: [
      {
        question: 'On Windows, `python` opens the Microsoft Store. Why?',
        options: ['Python is broken', 'An App execution alias is active and real Python is not on PATH', 'FastAPI is missing', 'You need admin rights'],
        answer: 1,
        explanation: 'Disable the alias or install from python.org with “Add to PATH”.',
      },
      {
        question: 'Which command is safest on macOS/Linux before a venv is activated?',
        options: ['python', 'python3', 'py', 'pip'],
        answer: 1,
        explanation: '`python` may be missing or old; `python3` is the standard name.',
      },
      {
        question: 'What is PATH?',
        options: ['A Python package', 'The list of folders the terminal searches for programs', 'A FastAPI setting', 'A file in your project'],
        answer: 1,
        explanation: 'If Python’s folder is not in PATH, the terminal cannot find it.',
      },
    ],
  },
  {
    id: 'check-python-version',
    moduleId: 'm04',
    groupId: 'm04-python',
    title: 'Checking the Python Version',
    summary: 'Confirm which Python (and which pip) your terminal is using before installing anything.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 8,
    prerequisites: ['install-python'],
    related: ['create-virtualenv', 'activate-virtualenv'],
    keywords: ['python --version', 'which python', 'where python', 'pip --version', 'sys.version'],
    learningObjectives: [
      'Print the Python and pip versions',
      'Find out which python executable is being used',
      'Check the version from inside Python code',
    ],
    what:
      'Checking the version means asking the terminal which Python interpreter it will run and which version it is. Machines often have several Pythons installed; the first one found on PATH wins.',
    why:
      'Installing packages into one Python and running another is the #1 cause of `ModuleNotFoundError: No module named \'fastapi\'`. A 10-second check avoids an hour of confusion.',
    how:
      '- `python --version` (or `python3 --version`) prints the version.\n- `pip --version` shows pip’s version **and which Python it belongs to**.\n- `where.exe python` (Windows) / `which python3` (macOS/Linux) shows the path of the executable.\n- Inside code: `import sys; print(sys.version, sys.executable)`.',
    when:
      'After installing Python, after activating a venv, and whenever you see `ModuleNotFoundError`.',
    where:
      'Debugging setup issues locally and in CI logs (CI jobs usually print versions first).',
    analogy:
      'Like checking which key you are holding before trying the door — several keys look alike.',
    explanation: [
      {
        heading: 'Check from Python itself',
        body: '```python\nimport sys\nprint(sys.version)\nprint(sys.executable)\n```\n`sys.executable` shows the exact interpreter running your code — after activating a venv it points inside `.venv`.',
      },
    ],
    syntax: 'python --version\npip --version\nwhere.exe python      # Windows\nwhich python3         # macOS/Linux',
    examples: [
      {
        id: 'check-version-windows',
        title: 'Windows (PowerShell)',
        language: 'powershell',
        code: `python --version
pip --version
where.exe python`,
        output: `Python 3.13.1
pip 24.3.1 from C:\\Users\\asha\\AppData\\Local\\Programs\\Python\\Python313\\Lib\\site-packages\\pip (python 3.13)
C:\\Users\\asha\\AppData\\Local\\Programs\\Python\\Python313\\python.exe
C:\\Users\\asha\\AppData\\Local\\Microsoft\\WindowsApps\\python.exe`,
        outputNote: 'Illustrative/typical output. The second python.exe under WindowsApps is the Store alias; the first match on PATH is the one that runs.',
      },
      {
        id: 'check-version-unix',
        title: 'macOS / Linux',
        language: 'bash',
        code: `python3 --version
which python3
python3 -c "import sys; print(sys.executable)"`,
        output: `Python 3.13.18
/usr/local/bin/python3
/usr/local/bin/python3`,
        outputNote: 'Real output from this course’s Linux environment; paths differ per machine (e.g. /opt/homebrew/bin/python3 on Apple Silicon Macs).',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Running `pip install` and `python` from different installations.',
        why: '`pip` may belong to another Python than `python`.',
        fix: 'Use `python -m pip install ...` — it always installs into the Python you call.',
      },
      {
        mistake: 'Checking the version before activating the venv and assuming it applies after.',
        why: 'Activation changes which interpreter `python` refers to.',
        fix: 'Re-check after activation; the path should point into `.venv`.',
      },
    ],
    bestPractices: [
      'Prefer `python -m pip` over bare `pip`.',
      'Print versions at the start of CI jobs and bug reports.',
    ],
    realWorld:
      'A student’s IDE kept saying “No module named fastapi” although `pip install` succeeded. `pip --version` revealed pip belonged to Python 3.11, while the IDE ran 3.13. Selecting the venv interpreter in the IDE fixed it.',
    quiz: [
      {
        question: 'Which command shows which Python a `pip` belongs to?',
        options: ['pip list', 'pip --version', 'pip freeze', 'python --help'],
        answer: 1,
        explanation: 'The output ends with “(python 3.x)” and includes its path.',
      },
      {
        question: 'Safest way to install into the Python you are running?',
        options: ['pip install x', 'python -m pip install x', 'sudo pip install x', 'pip3 install --global x'],
        answer: 1,
        explanation: '`python -m pip` binds pip to that exact interpreter.',
      },
      {
        question: 'What does `sys.executable` print?',
        options: ['The Python version', 'The path of the running interpreter', 'The project folder', 'Installed packages'],
        answer: 1,
        explanation: 'It shows exactly which python binary runs your code.',
      },
    ],
  },
  {
    id: 'create-project-directory',
    moduleId: 'm04',
    groupId: 'm04-python',
    title: 'Creating a Project Directory',
    summary: 'Make one folder per project to hold your code, virtual environment and dependency list.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 8,
    prerequisites: ['check-python-version'],
    related: ['create-virtualenv', 'create-main-py', 'project-structure'],
    keywords: ['mkdir', 'project folder', 'cd', 'new-item'],
    learningObjectives: [
      'Create and enter a project folder on any OS',
      'Know which files will live in it',
    ],
    what:
      'A **project directory** is a folder that contains everything for one project: source code (`main.py`), the virtual environment (`.venv/`), the dependency list (`requirements.txt`) and later tests, configs and a `.gitignore`.',
    why:
      'Keeping each project in its own folder keeps dependencies, settings and git history separate. Tools (FastAPI CLI, IDEs, git) assume you run commands from the project root.',
    how:
      '1. Open a terminal.\n2. Go to where you keep projects (e.g. `Documents` or `~/code`).\n3. Create the folder and step into it (`cd` = change directory).\n4. Open it in your editor (`code .` opens VS Code in the current folder).',
    when:
      'At the start of every new project.',
    where:
      'Every repository you will ever clone or create has a root folder like this.',
    analogy:
      'A separate binder for each school subject — notes from one subject never get mixed with another.',
    explanation: [
      {
        heading: 'Target layout after this module',
        body: '```text\nfastapi-demo/\n├── .venv/              # virtual environment (do not commit)\n├── main.py             # your FastAPI app\n└── requirements.txt    # dependency list\n```\nAvoid spaces and special characters in folder names — they cause quoting problems in terminals.',
      },
    ],
    syntax: 'mkdir fastapi-demo\ncd fastapi-demo',
    examples: [
      {
        id: 'mkdir-windows',
        title: 'Windows (PowerShell or cmd)',
        language: 'powershell',
        code: `cd $HOME\\Documents
mkdir fastapi-demo
cd fastapi-demo
code .   # optional: open the folder in VS Code`,
        output: `    Directory: C:\\Users\\asha\\Documents

Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
d----          05/12/2026    10:15                fastapi-demo`,
        outputNote: 'Illustrative PowerShell output for `mkdir`. In cmd use `cd %USERPROFILE%\\Documents` instead of `$HOME`.',
      },
      {
        id: 'mkdir-unix',
        title: 'macOS / Linux',
        language: 'bash',
        code: `mkdir -p ~/code/fastapi-demo
cd ~/code/fastapi-demo
pwd`,
        output: '/home/asha/code/fastapi-demo',
        outputNote: '`pwd` prints the current folder; your username will differ.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Running later commands from the wrong folder.',
        why: '`fastapi dev main.py` and `uvicorn main:app` look for `main.py` in the current directory.',
        fix: 'Check with `pwd` (macOS/Linux) or `Get-Location` / `cd` (Windows) before running.',
      },
      {
        mistake: 'Naming the folder or file `fastapi`.',
        why: 'A local `fastapi.py` or package shadows the real library → confusing import errors.',
        fix: 'Use names like `fastapi-demo` and `main.py`.',
      },
    ],
    bestPractices: [
      'One project = one folder = one virtual environment.',
      'Use lowercase names with hyphens, no spaces.',
      'Run `git init` in the folder if you want version control from day one.',
    ],
    realWorld:
      'Teams keep each microservice in its own repository folder (`orders-service/`, `payments-service/`), each with its own venv and requirements file.',
    quiz: [
      {
        question: 'What does `cd fastapi-demo` do?',
        options: ['Creates the folder', 'Moves the terminal into that folder', 'Deletes it', 'Installs FastAPI'],
        answer: 1,
        explanation: 'cd = change directory.',
      },
      {
        question: 'Why avoid naming your file `fastapi.py`?',
        options: ['It is too long', 'It shadows the real fastapi package on import', 'Windows forbids it', 'Uvicorn needs main.py'],
        answer: 1,
        explanation: '`import fastapi` would import your file instead of the library.',
      },
      {
        question: 'Which item should live inside the project folder?',
        options: ['The system Python', 'The project’s .venv', 'Other projects', 'Your browser'],
        answer: 1,
        explanation: 'Each project keeps its own virtual environment.',
      },
    ],
  },
  {
    id: 'create-virtualenv',
    moduleId: 'm04',
    groupId: 'm04-python',
    title: 'Creating a Virtual Environment',
    summary: 'Create an isolated .venv folder so this project’s packages never clash with other projects.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['create-project-directory', 'python-virtual-environments'],
    related: ['activate-virtualenv', 'install-fastapi', 'requirements-txt'],
    keywords: ['venv', 'virtualenv', 'python -m venv', '.venv', 'isolation'],
    learningObjectives: [
      'Create a virtual environment with `python -m venv .venv`',
      'Describe what is inside the .venv folder',
      'Explain why virtual environments matter',
    ],
    what:
      'A **virtual environment** (venv) is a folder containing its own Python interpreter link and its own `site-packages` (where installed libraries go). Packages installed while it is active go **only** into that folder.',
    why:
      'Project A may need FastAPI 0.110 and project B FastAPI 0.165. Without isolation they would overwrite each other in one global location. Venvs also make projects reproducible and keep the system Python clean.',
    how:
      '`python -m venv .venv` runs the built-in `venv` module and creates a folder called `.venv` containing:\n- `Scripts\\` (Windows) or `bin/` (macOS/Linux) — `python`, `pip`, and **activate** scripts;\n- `Lib\\site-packages` / `lib/python3.x/site-packages` — where packages will be installed;\n- `pyvenv.cfg` — records which base Python it came from.',
    when:
      'Once per project, right after creating the project folder.',
    whenNot:
      'Inside a Docker container that runs a single app, a venv is optional (the container itself is the isolation), though many teams still use one.',
    where:
      'Every professional Python project. Tools like `uv`, Poetry and pipenv also create venvs for you.',
    analogy:
      'A venv is a private toolbox per project. Tools you buy for one project do not end up in the toolbox of another.',
    explanation: [
      {
        heading: 'Why name it .venv?',
        body: 'It is the most common convention: VS Code and PyCharm detect `.venv` automatically, and the leading dot hides it in many file browsers. Add `.venv/` to `.gitignore` — never commit it (it is large and machine-specific).',
      },
      {
        heading: 'Modern alternative: uv',
        body: '`uv` (by Astral) is a very fast package/project manager: `uv venv` creates a venv and `uv pip install ...` installs into it. This course uses the built-in `venv` + `pip`, which work everywhere.',
      },
    ],
    syntax: 'python -m venv .venv      # Windows\npython3 -m venv .venv     # macOS/Linux',
    examples: [
      {
        id: 'venv-create-windows',
        title: 'Windows (PowerShell or cmd)',
        language: 'powershell',
        code: `python -m venv .venv
dir .venv\\Scripts`,
        output: `activate
activate.bat
Activate.ps1
deactivate.bat
pip.exe
pip3.13.exe
pip3.exe
python.exe
pythonw.exe`,
        outputNote: 'Illustrative/typical (file names only; PowerShell `dir` also prints dates and sizes). The command itself prints nothing on success.',
      },
      {
        id: 'venv-create-unix',
        title: 'macOS / Linux',
        language: 'bash',
        code: `python3 -m venv .venv
ls .venv .venv/bin
cat .venv/pyvenv.cfg`,
        output: `.venv:
bin
include
lib
lib64
pyvenv.cfg

.venv/bin:
Activate.ps1
activate
activate.csh
activate.fish
pip
pip3
pip3.13
python
python3
python3.13
home = /usr/local/bin
include-system-site-packages = false
version = 3.13.18
executable = /usr/local/bin/python3.13
command = /usr/local/bin/python3 -m venv /home/asha/code/fastapi-demo/.venv`,
        outputNote: 'Real output from this course’s Linux environment (project path shortened). `lib64` appears on some Linux systems only.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Committing `.venv/` to git.',
        why: 'It is hundreds of MB and contains machine-specific paths — useless on another computer.',
        fix: 'Add `.venv/` to `.gitignore`; share `requirements.txt` instead.',
      },
      {
        mistake: 'Moving or renaming the project folder after creating the venv.',
        why: 'Activation scripts contain absolute paths; the venv may break.',
        fix: 'Delete `.venv` and create it again, then reinstall from requirements.txt.',
      },
      {
        mistake: 'Creating the venv but forgetting to activate it.',
        why: 'Packages still go into the global Python.',
        fix: 'Activate it (next topic) and check `python -c "import sys; print(sys.prefix)"`.',
      },
    ],
    bestPractices: [
      'Create the venv in the project root and name it `.venv`.',
      'Treat venvs as disposable: you can always delete and recreate them.',
      'Select `.venv` as the interpreter in your IDE.',
    ],
    realWorld:
      'On a CI server, each pipeline run creates a fresh venv, installs `requirements.txt`, and runs the tests — guaranteeing the project does not secretly depend on something installed globally.',
    quiz: [
      {
        question: 'What does `python -m venv .venv` do?',
        options: ['Installs FastAPI', 'Creates an isolated environment in the .venv folder', 'Activates a venv', 'Upgrades Python'],
        answer: 1,
        explanation: 'It only creates; activation is a separate step.',
      },
      {
        question: 'Should `.venv/` be committed to git?',
        options: ['Yes, always', 'No — commit requirements.txt instead', 'Only on Windows', 'Only the Scripts folder'],
        answer: 1,
        explanation: 'Venvs are large and machine-specific.',
      },
      {
        question: 'Where do packages go when a venv is active?',
        options: ['The system Python', 'The venv’s site-packages', 'The project root', 'The browser cache'],
        answer: 1,
        explanation: 'That is the whole point of isolation.',
      },
    ],
  },
  {
    id: 'activate-virtualenv',
    moduleId: 'm04',
    groupId: 'm04-python',
    title: 'Activating a Virtual Environment (Windows & Linux/macOS)',
    summary: 'Turn the venv on in PowerShell, cmd or bash/zsh — including the PowerShell “running scripts is disabled” fix.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['create-virtualenv'],
    related: ['install-fastapi', 'check-python-version'],
    keywords: ['activate', 'Activate.ps1', 'execution policy', 'Set-ExecutionPolicy', 'source .venv/bin/activate', 'deactivate'],
    learningObjectives: [
      'Activate a venv in PowerShell, cmd and bash/zsh',
      'Fix the PowerShell execution-policy error',
      'Verify activation and deactivate',
    ],
    what:
      '**Activating** a venv adjusts your current terminal session so that `python` and `pip` point to the venv’s copies. Your prompt shows `(.venv)` as a reminder. It only affects that one terminal window.',
    why:
      'Without activation, `pip install` puts packages into the global Python and `python main.py` may not find them. Activation makes the right interpreter the default.',
    how:
      'The activate script puts `.venv\\Scripts` (Windows) or `.venv/bin` (macOS/Linux) **at the front of PATH** and sets the `VIRTUAL_ENV` variable. `deactivate` restores the old PATH.',
    when:
      'Every time you open a new terminal to work on the project.',
    whenNot:
      'You can skip activation by calling the venv interpreter directly (`.venv\\Scripts\\python.exe main.py` or `.venv/bin/python main.py`) — useful in scripts and CI.',
    where:
      'Daily development. IDEs like VS Code activate the selected venv automatically in their built-in terminal.',
    analogy:
      'Like putting on a project-specific badge: while you wear it, the building (terminal) sends you to that project’s rooms (packages).',
    explanation: [
      {
        heading: 'Windows PowerShell: the execution-policy error',
        body: 'PowerShell blocks scripts by default on many machines, so `.venv\\Scripts\\Activate.ps1` fails with:\n\n```text\n.venv\\Scripts\\Activate.ps1 : File C:\\...\\Activate.ps1 cannot be loaded because running scripts is disabled on this system.\n```\n\nFix (once, for your user only, no admin needed):\n\n```powershell\nSet-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser\n```\n\n`RemoteSigned` allows local scripts and requires downloaded scripts to be signed. If you cannot change it permanently, allow scripts only for the current window:\n\n```powershell\nSet-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process\n```',
      },
      {
        heading: 'Windows cmd (Command Prompt)',
        body: 'cmd does not have execution policies. Use:\n\n```text\n.venv\\Scripts\\activate.bat\n```',
      },
      {
        heading: 'Verify it worked',
        body: '- The prompt starts with `(.venv)`.\n- `where.exe python` (Windows) / `which python` (macOS/Linux) lists the `.venv` path first.\n- `python -c "import sys; print(sys.prefix)"` prints the `.venv` folder.',
      },
    ],
    syntax: 'PowerShell:   .venv\\Scripts\\Activate.ps1\ncmd:          .venv\\Scripts\\activate.bat\nbash/zsh:     source .venv/bin/activate\nany OS:       deactivate',
    examples: [
      {
        id: 'activate-powershell',
        title: 'Windows PowerShell (with the execution-policy fix)',
        language: 'powershell',
        code: `.venv\\Scripts\\Activate.ps1
# If you get "running scripts is disabled on this system":
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
.venv\\Scripts\\Activate.ps1

where.exe python
deactivate`,
        output: `(.venv) PS C:\\Users\\asha\\Documents\\fastapi-demo> where.exe python
C:\\Users\\asha\\Documents\\fastapi-demo\\.venv\\Scripts\\python.exe
C:\\Users\\asha\\AppData\\Local\\Programs\\Python\\Python313\\python.exe
(.venv) PS C:\\Users\\asha\\Documents\\fastapi-demo> deactivate
PS C:\\Users\\asha\\Documents\\fastapi-demo>`,
        outputNote: 'Illustrative/typical PowerShell session. Set-ExecutionPolicy may ask you to confirm with Y.',
      },
      {
        id: 'activate-cmd',
        title: 'Windows cmd',
        language: 'text',
        code: `.venv\\Scripts\\activate.bat
where python
deactivate`,
        output: `(.venv) C:\\Users\\asha\\Documents\\fastapi-demo>where python
C:\\Users\\asha\\Documents\\fastapi-demo\\.venv\\Scripts\\python.exe
C:\\Users\\asha\\AppData\\Local\\Programs\\Python\\Python313\\python.exe`,
        outputNote: 'Illustrative/typical cmd session.',
      },
      {
        id: 'activate-unix',
        title: 'macOS / Linux (bash or zsh)',
        language: 'bash',
        code: `source .venv/bin/activate
which python
python --version
deactivate
which python3`,
        output: `/home/asha/code/fastapi-demo/.venv/bin/python
Python 3.13.18
/usr/local/bin/python3`,
        outputNote: 'Real output from this course’s Linux environment (project path shortened). Your prompt also shows (.venv) while active.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Running `.venv/bin/activate` without `source` on macOS/Linux.',
        why: 'It runs in a sub-shell and the changes vanish immediately (or you get “Permission denied”).',
        fix: 'Use `source .venv/bin/activate` (or `. .venv/bin/activate`).',
      },
      {
        mistake: 'Using the Linux command on Windows (or vice versa).',
        why: 'Windows venvs have `Scripts\\`, not `bin/`.',
        fix: 'PowerShell: `.venv\\Scripts\\Activate.ps1`; cmd: `.venv\\Scripts\\activate.bat`.',
      },
      {
        mistake: 'Setting the execution policy to `Unrestricted` machine-wide.',
        why: 'It weakens security more than necessary.',
        fix: 'Use `RemoteSigned -Scope CurrentUser` or `Bypass -Scope Process`.',
      },
    ],
    bestPractices: [
      'Activate the venv in every new terminal before working.',
      'Configure your IDE to use `.venv` so its terminal activates it automatically.',
      'In scripts/CI, call `.venv/bin/python` directly instead of relying on activation.',
    ],
    realWorld:
      'A Windows laptop managed by a company blocks scripts by policy. The developer uses `Set-ExecutionPolicy Bypass -Scope Process` in each session, or simply works in cmd with `activate.bat`.',
    quiz: [
      {
        question: 'Which command activates a venv in PowerShell?',
        options: ['source .venv/bin/activate', '.venv\\Scripts\\Activate.ps1', 'activate .venv', 'python activate'],
        answer: 1,
        explanation: 'PowerShell uses the Activate.ps1 script in Scripts\\.',
      },
      {
        question: 'Recommended fix for “running scripts is disabled on this system”?',
        options: ['Reinstall Windows', 'Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser', 'Delete .venv', 'Run pip as admin'],
        answer: 1,
        explanation: 'It allows local scripts for your user only.',
      },
      {
        question: 'What does activation actually change?',
        options: ['It copies packages', 'It puts the venv’s scripts folder first on PATH for this terminal', 'It edits main.py', 'It restarts the computer'],
        answer: 1,
        explanation: 'That is why `python` now resolves to the venv interpreter.',
      },
    ],
  },
  {
    id: 'install-fastapi',
    moduleId: 'm04',
    groupId: 'm04-install',
    title: 'Installing FastAPI',
    summary: 'pip install "fastapi[standard]" — FastAPI plus the CLI, Uvicorn, and the optional libraries most apps need.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['activate-virtualenv'],
    related: ['install-uvicorn', 'requirements-txt', 'run-dev-server'],
    keywords: ['pip install fastapi', 'fastapi[standard]', 'extras', 'dependencies'],
    learningObjectives: [
      'Install FastAPI with the standard extras on any OS',
      'Explain what `[standard]` adds compared to plain `fastapi`',
      'Verify the installation',
    ],
    what:
      '`pip install "fastapi[standard]"` installs FastAPI **plus** a recommended set of optional packages. The part in square brackets is a pip *extra* — a named group of optional dependencies a package declares.',
    why:
      'Plain `pip install fastapi` installs only the core (FastAPI, Starlette, Pydantic and small helpers). You would then have no server and no `fastapi dev` command. `[standard]` gives you everything needed to develop and run a typical app in one step.',
    how:
      'Core install (`fastapi`): `fastapi`, `starlette`, `pydantic`, `pydantic-core`, `anyio`, `typing-extensions` and a few tiny helpers.\n\n`[standard]` additionally installs (main ones):\n- **fastapi-cli** — the `fastapi dev` / `fastapi run` commands;\n- **uvicorn[standard]** — the ASGI server with uvloop, httptools, watchfiles (reload) and websockets;\n- **httpx** — needed by `TestClient`;\n- **jinja2** — HTML templates;\n- **python-multipart** — form data and file uploads;\n- **email-validator** — `EmailStr` validation;\n- **pydantic-settings** and **pydantic-extra-types** — settings management and extra field types;\n- plus helpers for FastAPI Cloud deployment and other small dependencies. The exact list can change between versions — run `pip show fastapi` or check the FastAPI docs.',
    when:
      'At the start of every FastAPI project (inside the activated venv).',
    whenNot:
      'For very slim production images you may install `fastapi` plus only the extras you need (e.g. `uvicorn`), or use `fastapi[standard-no-fastapi-cloud-cli]` to skip the cloud CLI.',
    where:
      'Line 1 of almost every FastAPI tutorial and Dockerfile.',
    analogy:
      'Buying a phone with the charger, case and earphones in the box (`[standard]`) vs the phone alone (`fastapi`).',
    explanation: [
      {
        heading: 'Why the quotes?',
        body: 'Square brackets are special characters in zsh (macOS default shell) and in PowerShell. Without quotes, zsh says `zsh: no matches found: fastapi[standard]`. Quoting works in every shell: `pip install "fastapi[standard]"`.',
      },
      {
        heading: 'Proof: plain fastapi has no CLI',
        body: 'With only `pip install fastapi`, running `fastapi dev main.py` prints:\n\n```text\nTo use the fastapi command, please install "fastapi[standard]":\n\n\tpip install "fastapi[standard]"\n```\n(real output, FastAPI 0.165).',
      },
    ],
    syntax: 'python -m pip install "fastapi[standard]"',
    examples: [
      {
        id: 'install-fastapi-cmd',
        title: 'Install and verify (all operating systems)',
        language: 'bash',
        description: 'Run inside the activated venv. The same commands work in PowerShell, cmd, bash and zsh.',
        code: `python -m pip install --upgrade pip
python -m pip install "fastapi[standard]"
fastapi --version
python -c "import fastapi, pydantic, starlette; print(fastapi.__version__, pydantic.VERSION, starlette.__version__)"`,
        output: `Successfully installed MarkupSafe-3.0.4 annotated-doc-0.0.7 annotated-types-0.8.0 anyio-4.16.0 ... fastapi-0.165.2 fastapi-cli-0.0.34 ... httpx-0.29.0 ... jinja2-3.1.6 ... pydantic-2.14.4 pydantic-core-2.50.5 pydantic-extra-types-2.11.1 pydantic-settings-2.16.4 ... python-multipart-0.0.34 ... starlette-1.10.0 ... uvicorn-0.55.0 uvloop-0.23.0 watchfiles-1.3.0 websockets-17.4
FastAPI CLI version: 0.0.34
FastAPI Cloud CLI version: 0.29.0
0.165.2 2.14.4 1.10.0`,
        outputNote: 'Real output from a fresh Linux venv (the long "Successfully installed" line is shortened with "..."; about 59 packages were installed). Versions will be newer when you run it. uvloop is not installed on Windows.',
      },
      {
        id: 'install-fastapi-plain',
        title: 'Compare: what plain `pip install fastapi` gives you',
        language: 'bash',
        code: `python -m pip install fastapi
python -m pip freeze`,
        output: `annotated-doc==0.0.7
annotated-types==0.8.0
anyio==4.16.0
fastapi==0.165.2
idna==3.21
opentelemetry-api==1.46.1
pydantic==2.14.4
pydantic_core==2.50.5
starlette==1.10.0
typing-inspection==0.4.5
typing_extensions==4.16.0`,
        outputNote: 'Real output from a fresh venv. No uvicorn, no httpx, no python-multipart — so no server, no TestClient and no form/file support yet.',
      },
    ],
    commonMistakes: [
      {
        mistake: '`zsh: no matches found: fastapi[standard]`',
        why: 'zsh treats [ ] as a filename pattern.',
        fix: 'Quote it: `pip install "fastapi[standard]"`.',
      },
      {
        mistake: 'Installing before activating the venv.',
        why: 'FastAPI lands in the global Python; your venv cannot import it.',
        fix: 'Activate first, then install. Check with `python -m pip --version`.',
      },
      {
        mistake: '`RuntimeError: Form data requires "python-multipart" to be installed.`',
        why: 'You installed plain `fastapi` and then used `Form`/`UploadFile`.',
        fix: 'Install `fastapi[standard]` or `python-multipart`.',
      },
    ],
    bestPractices: [
      'Use `python -m pip` so pip matches the active interpreter.',
      'Pin versions in requirements.txt once the project works.',
      'Upgrade deliberately (`pip install -U "fastapi[standard]"`) and run tests after upgrading.',
    ],
    realWorld:
      'A Dockerfile for a FastAPI service starts with `COPY requirements.txt .` and `RUN pip install --no-cache-dir -r requirements.txt`, where requirements.txt contains a pinned `fastapi[standard]==0.165.2`.',
    quiz: [
      {
        question: 'What is `[standard]` in `fastapi[standard]`?',
        options: ['A version number', 'A pip "extra": a named group of optional dependencies', 'A Python keyword', 'A FastAPI setting'],
        answer: 1,
        explanation: 'Extras let packages offer optional dependency bundles.',
      },
      {
        question: 'Which package provides the `fastapi dev` command?',
        options: ['starlette', 'fastapi-cli', 'pydantic', 'jinja2'],
        answer: 1,
        explanation: 'fastapi-cli is installed by the standard extra.',
      },
      {
        question: 'Why quote "fastapi[standard]"?',
        options: ['pip requires quotes', 'Shells like zsh/PowerShell treat brackets specially', 'For Windows only', 'It makes installation faster'],
        answer: 1,
        explanation: 'Quoting prevents the shell from interpreting the brackets.',
      },
    ],
  },
  {
    id: 'install-uvicorn',
    moduleId: 'm04',
    groupId: 'm04-install',
    title: 'Installing Uvicorn',
    summary: 'Uvicorn comes with fastapi[standard]; install it separately (uvicorn or "uvicorn[standard]") only when you chose plain fastapi.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 8,
    prerequisites: ['install-fastapi', 'uvicorn'],
    related: ['run-dev-server', 'uvicorn'],
    keywords: ['pip install uvicorn', 'uvicorn[standard]', 'asgi server install'],
    learningObjectives: [
      'Know when Uvicorn is already installed',
      'Choose between `uvicorn` and `uvicorn[standard]`',
      'Verify the installation',
    ],
    what:
      '**Uvicorn** is the ASGI server that runs your app (see Module 3). It is a separate package from FastAPI.',
    why:
      'FastAPI alone cannot accept network connections. If you installed plain `fastapi`, you must add a server yourself.',
    how:
      '- `pip install "fastapi[standard]"` → already includes `uvicorn[standard]`. Nothing more to do.\n- `pip install uvicorn` → minimal server (pure-Python h11 HTTP parser, asyncio loop; dependencies: click, h11).\n- `pip install "uvicorn[standard]"` → adds uvloop (faster event loop, not on Windows), httptools (fast HTTP parser), watchfiles (efficient `--reload`), websockets, python-dotenv and PyYAML.',
    when:
      'Only when you did not install `fastapi[standard]`, or when you need a specific Uvicorn version.',
    whenNot:
      'Do not install it twice in different ways; let `fastapi[standard]` manage it unless you have a reason.',
    where:
      'Minimal production images often contain exactly `fastapi` + `uvicorn[standard]` (+ app dependencies).',
    analogy:
      'If you bought the phone without the charger, buy the charger separately — and the “fast charger” is the `[standard]` version.',
    explanation: [
      {
        heading: 'Check what you have',
        body: '```bash\nuvicorn --version\npython -m pip show uvicorn\n```\nIf `uvicorn` is “not recognized”/“command not found”, it is not installed in the active venv (or the venv is not activated).',
      },
    ],
    syntax: 'python -m pip install "uvicorn[standard]"',
    examples: [
      {
        id: 'install-uvicorn-cmd',
        title: 'Install and verify (all operating systems)',
        language: 'bash',
        code: `python -m pip install "uvicorn[standard]"
uvicorn --version`,
        output: 'Running uvicorn 0.55.0 with CPython 3.13.18 on Linux',
        outputNote: 'Real version line from this course’s Linux venv. On Windows it ends with "on Windows".',
      },
    ],
    commonMistakes: [
      {
        mistake: '`uvicorn : The term \'uvicorn\' is not recognized...` (PowerShell) or `uvicorn: command not found`.',
        why: 'Uvicorn is not installed in the active venv, or the venv is not activated.',
        fix: 'Activate the venv and install; or run `python -m uvicorn main:app`.',
      },
      {
        mistake: 'Expecting `--reload` to be efficient with minimal `uvicorn`.',
        why: 'Without watchfiles, Uvicorn falls back to polling files.',
        fix: 'Install `uvicorn[standard]` (or fastapi[standard]).',
      },
    ],
    bestPractices: [
      'Prefer `fastapi[standard]` during learning — one command, everything included.',
      '`python -m uvicorn` works even when the `uvicorn` script is not on PATH.',
    ],
    realWorld:
      'A team trims its production image by installing `fastapi` + `uvicorn[standard]` explicitly, leaving out development-only extras like the FastAPI Cloud CLI.',
    quiz: [
      {
        question: 'You ran `pip install "fastapi[standard]"`. Do you need `pip install uvicorn`?',
        options: ['Yes, always', 'No — uvicorn[standard] is already included', 'Only on Windows', 'Only for production'],
        answer: 1,
        explanation: 'The standard extra pulls in uvicorn[standard].',
      },
      {
        question: 'What does `uvicorn[standard]` add?',
        options: ['A database', 'uvloop, httptools, watchfiles, websockets and more', 'Swagger UI', 'Django'],
        answer: 1,
        explanation: 'Performance and developer-experience extras.',
      },
      {
        question: 'Alternative when the `uvicorn` command is not found but the package is installed?',
        options: ['python -m uvicorn main:app', 'pip uvicorn', 'fastapi uvicorn', 'run uvicorn.exe'],
        answer: 0,
        explanation: '`python -m` runs the module with the current interpreter.',
      },
    ],
  },
  {
    id: 'requirements-txt',
    moduleId: 'm04',
    groupId: 'm04-install',
    title: 'Understanding requirements.txt',
    summary: 'A text file listing the packages your project needs, so anyone can recreate the environment with one command.',
    kind: 'practice',
    difficulty: 'beginner',
    estimatedMinutes: 12,
    prerequisites: ['install-fastapi'],
    related: ['create-virtualenv', 'dockerfile', 'github-actions-ci'],
    keywords: ['requirements.txt', 'pip freeze', 'pin versions', 'pip install -r', 'dependencies'],
    learningObjectives: [
      'Write a requirements.txt by hand and with pip freeze',
      'Install from it with `pip install -r`',
      'Choose between hand-written (top-level) and frozen (fully pinned) files',
    ],
    what:
      '`requirements.txt` is a plain text file with one package per line, optionally with a version: `fastapi[standard]==0.165.2`. `pip install -r requirements.txt` installs everything listed.',
    why:
      'Your `.venv` is not shared (it is in `.gitignore`). Teammates, CI servers and Docker images need a recipe to rebuild the same environment — requirements.txt is that recipe.',
    how:
      '**Option 1 — hand-written (top-level only):** list only what *you* import, with sensible pins:\n```text\nfastapi[standard]==0.165.2\nsqlalchemy==2.1.*\n```\nShort and readable; sub-dependencies are resolved by pip at install time.\n\n**Option 2 — `pip freeze > requirements.txt`:** writes **every** installed package with its exact version (≈59 lines after installing fastapi[standard]). Fully reproducible, but noisy, and it hides which packages you actually chose.\n\nVersion operators: `==` exact, `>=` minimum, `~=0.165.0` “compatible release” (0.165.x), `==2.1.*` any 2.1 patch.',
    when:
      'From the first day of a project; update it whenever you add or upgrade a dependency.',
    whenNot:
      'Larger projects often move to `pyproject.toml` with a lock file (uv, Poetry, pip-tools) to get both readable top-level deps **and** an exact lock. requirements.txt is still the most universal format.',
    where:
      'Repos, Dockerfiles (`RUN pip install -r requirements.txt`), CI pipelines, cloud platforms (Render, Railway, Heroku-style buildpacks detect it).',
    analogy:
      'A shopping list for your project: hand-written lists say “milk, bread”; a frozen list says “Brand X milk 1L, Brand Y bread 500g, the bag, the receipt paper…” — exact but long.',
    explanation: [
      {
        heading: 'A good beginner workflow',
        body: '1. Hand-write top-level packages with pins in `requirements.txt`.\n2. `pip install -r requirements.txt` in a fresh venv to check it works.\n3. Optionally keep a second, frozen file (e.g. `requirements.lock.txt`) for exact production builds. Tools like `pip-compile` (pip-tools) or `uv pip compile` generate it from the top-level file.',
      },
      {
        heading: 'Separate dev dependencies',
        body: 'Test tools (pytest, ruff) are not needed in production. Common pattern: `requirements-dev.txt` starting with `-r requirements.txt`, then the dev tools.',
      },
    ],
    syntax: 'pip freeze > requirements.txt     # write exact versions of everything\npip install -r requirements.txt   # install from the file',
    examples: [
      {
        id: 'requirements-handwritten',
        title: 'A hand-written requirements.txt',
        language: 'text',
        filename: 'requirements.txt',
        code: `fastapi[standard]==0.165.2
# add more as you need them, e.g.:
# sqlalchemy==2.1.*
# pydantic-settings>=2.6`,
        outputNote: 'Lines starting with # are comments.',
      },
      {
        id: 'requirements-freeze',
        title: 'Freeze, share, and reinstall (Windows and Linux/macOS)',
        language: 'bash',
        description: 'Same commands in PowerShell, cmd and bash/zsh (with the venv activated).',
        code: `python -m pip freeze > requirements.txt
# on another machine / fresh venv:
python -m pip install -r requirements.txt`,
        output: `agent-detector==2.0.0
annotated-doc==0.0.7
annotated-types==0.8.0
anyio==4.16.0
certifi==2026.11.20
...
fastapi==0.165.2
fastapi-cli==0.0.34
...
starlette==1.10.0
...
uvicorn==0.55.0
uvloop==0.23.0
watchfiles==1.3.0
websockets==17.4`,
        outputNote: 'Real start/end of `pip freeze` after installing fastapi[standard] in a fresh Linux venv (59 lines, middle shortened with "..."). Note it lists `fastapi==...` without the [standard] marker — every sub-package is pinned individually instead.',
      },
    ],
    commonMistakes: [
      {
        mistake: 'Running `pip freeze` outside the venv.',
        why: 'You capture every global package on your machine.',
        fix: 'Activate the project venv first.',
      },
      {
        mistake: 'Committing `pip freeze` output from Windows and installing on Linux (or vice versa).',
        why: 'Some packages are platform-specific (e.g. uvloop is not available on Windows; colorama only on Windows).',
        fix: 'Prefer a hand-written top-level file, or generate locks per platform/with environment markers.',
      },
      {
        mistake: 'No version pins at all.',
        why: 'A new major release can break your app on the next install.',
        fix: 'Pin at least major/minor versions; upgrade deliberately.',
      },
    ],
    bestPractices: [
      'Commit requirements.txt; never commit .venv.',
      'Pin versions; review upgrades with tests.',
      'Keep production and development requirements separate.',
    ],
    realWorld:
      'A deployment fails on Monday because an unpinned dependency released a breaking version over the weekend. After pinning versions in requirements.txt, builds become reproducible and upgrades happen in planned pull requests.',
    quiz: [
      {
        question: 'Which command recreates an environment from requirements.txt?',
        options: ['pip freeze', 'pip install -r requirements.txt', 'python requirements.txt', 'pip show -r'],
        answer: 1,
        explanation: '-r means "read requirements from this file".',
      },
      {
        question: 'What is a downside of `pip freeze > requirements.txt`?',
        options: ['It omits versions', 'It lists every sub-dependency, hiding what you actually chose', 'It only works on Windows', 'It installs packages'],
        answer: 1,
        explanation: 'It is exact but noisy.',
      },
      {
        question: 'What does `fastapi~=0.165.0` allow?',
        options: ['Any version', '0.165.x patch releases only', 'Only 0.165.0', 'Versions below 0.165'],
        answer: 1,
        explanation: '~= is the “compatible release” operator.',
      },
    ],
  },
];
