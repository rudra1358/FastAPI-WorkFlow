"""Step 19: call the running API from Python with `requests`.

Start the server first (in another terminal):  uvicorn app.main:app --port 8000
Then run:                                      python client.py
"""
import requests

API_URL = "http://127.0.0.1:8000"

applicant = {
    "age": 34, "annual_income": 52000, "employment_type": "salaried",
    "employment_years": 6, "credit_score": 710, "loan_amount": 15000,
    "loan_term_months": 36, "loan_purpose": "car", "home_ownership": "rent",
    "monthly_debt": 300, "previous_defaults": 0,
}

# 1. Health check
r = requests.get(f"{API_URL}/health", timeout=5)
print("GET /health ->", r.status_code, r.json())

# 2. A valid prediction
r = requests.post(f"{API_URL}/predict", json=applicant, timeout=5)
print("POST /predict ->", r.status_code, r.json(), "| X-Request-ID:", r.headers["X-Request-ID"])

# 3. An invalid request (credit score 900) -> 422 with details
r = requests.post(f"{API_URL}/predict", json={**applicant, "credit_score": 900}, timeout=5)
print("POST /predict (invalid) ->", r.status_code, r.json()["detail"][0]["msg"])

# 4. Several applicants in a loop
for income in (20000, 52000, 120000):
    r = requests.post(f"{API_URL}/predict", json={**applicant, "annual_income": income}, timeout=5)
    d = r.json()
    print(f"income={income:>6}: approved={d['approved']!s:<5} probability={d['approval_probability']}")

# 5. Monitoring counters
print("GET /monitoring/metrics ->", requests.get(f"{API_URL}/monitoring/metrics", timeout=5).json())
