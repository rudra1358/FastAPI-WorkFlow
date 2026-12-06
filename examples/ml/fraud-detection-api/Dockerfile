FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /code

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ app/
COPY models/ models/

# SQLite file lives in /code/data -> mount a volume there to keep history
RUN mkdir -p /code/data
ENV MODEL_DIR=models/fraud_detector/1.0.0 \
    DATABASE_URL=sqlite:////code/data/fraud.db
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
