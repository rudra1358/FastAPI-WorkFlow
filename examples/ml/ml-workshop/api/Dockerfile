# Step 23: serving image = API code + trained pipeline (no notebook, no data)
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /code

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ app/
COPY models/ models/

RUN useradd --create-home appuser
USER appuser

ENV MODEL_DIR=models/loan_approval/1.0.0
EXPOSE 8000
# Platforms like Render/Railway set $PORT; default to 8000 locally
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
