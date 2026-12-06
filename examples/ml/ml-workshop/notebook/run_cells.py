"""Run workshop.py cell by cell and print each cell's output (like Jupyter would).

Usage (from the notebook/ folder):  python run_cells.py
"""
import contextlib
import io
from pathlib import Path

source = Path(__file__).with_name("workshop.py").read_text()
namespace = {"__file__": str(Path(__file__).with_name("workshop.py")), "__name__": "__main__"}
for cell in source.split("# %%")[1:]:
    title = cell.splitlines()[0].strip()
    if title.startswith("[markdown]"):
        continue
    buffer = io.StringIO()
    with contextlib.redirect_stdout(buffer):
        exec(compile("# %%" + cell, "workshop.py", "exec"), namespace)
    print(f"===== {title} =====")
    print(buffer.getvalue())
