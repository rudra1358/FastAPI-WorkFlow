# Workshop: From Jupyter Notebook to Deployed ML App

26 steps, one realistic project: a **loan-approval classifier** trained in a notebook and served
by a separate FastAPI project, with a frontend, tests, Docker, deployment and monitoring.

> The dataset is **synthetic** (`data/generate_data.py`, seed 2024): 5,060 fake applications with
> missing values, messy text, impossible values and duplicates - so cleaning matters.

```
ml-workshop/
├── data/generate_data.py      # creates data/loan_applications.csv
├── notebook/
│   ├── workshop.py            # steps 1-8 as "# %%" cells (VS Code / Jupyter)
│   └── run_cells.py           # runs the cells in order and prints each output
├── requirements-notebook.txt
└── api/                       # steps 9-26 - a SEPARATE project
    ├── app/ (config, features, model, schemas, monitoring, main)
    ├── tests/  frontend/  client.py  Dockerfile  requirements*.txt
```

1. `pip install -r requirements-notebook.txt` and open `notebook/workshop.py` in VS Code
   (Run Cell / Run All), or run `python notebook/run_cells.py`.
2. Then follow `api/README.md`.

Why does `notebook/workshop.py` import `app.features` from the API folder? The feature-engineering
function becomes part of the pickled pipeline **by reference**; it must live in a module the API
can import. Defining it in a notebook cell would break loading in the API.
