FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY frontend ./frontend

# Non-root user + a writable folder for the SQLite file.
RUN useradd --create-home appuser && mkdir /data && chown appuser /data
USER appuser
ENV DATABASE_URL=sqlite:////data/chat.db

EXPOSE 8000
# One worker: the rate limiter lives in process memory (see app/rate_limit.py).
CMD ["fastapi", "run", "app/main.py", "--host", "0.0.0.0", "--port", "8000"]
