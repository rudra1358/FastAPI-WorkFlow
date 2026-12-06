# Loan Approval API (workshop serving project)

The FastAPI half of the workshop. It **only serves** the pipeline that
`../notebook/workshop.py` trained and saved into `models/loan_approval/1.0.0/`.

```powershell
cd api
python -m venv .venv; .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
python ..\notebook\workshop.py            # steps 1-8: creates models/ (if not done yet)
fastapi dev app/main.py                   # http://127.0.0.1:8000/docs
python client.py                          # step 19 (server must be running)
python -m http.server 5500 --directory frontend
pytest -q                                 # step 22 (re-runs the notebook into a temp dir)
docker build -t loan-api . ; docker run -p 8000:8000 loan-api
```

Endpoints: `GET /health`, `GET /model/info`, `POST /predict`, `GET /monitoring/metrics`.
