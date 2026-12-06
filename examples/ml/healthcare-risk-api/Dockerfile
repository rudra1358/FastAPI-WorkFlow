FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /code

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY risk.py manage.py ./
COPY app/ app/
COPY models/ models/

RUN mkdir -p /code/data && useradd --create-home appuser && chown appuser /code/data
USER appuser
ENV MODEL_DIR=models/heart_risk/1.0.0 \
    DATABASE_URL=sqlite:////code/data/health.db
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
