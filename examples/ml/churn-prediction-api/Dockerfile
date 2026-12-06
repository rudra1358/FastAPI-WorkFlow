FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /code

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# risk.py is shared by training and serving (risk levels + actions)
COPY risk.py .
COPY app/ app/
COPY models/ models/

RUN mkdir -p /code/data
ENV MODEL_DIR=models/churn/1.0.0 \
    DATABASE_URL=sqlite:////code/data/churn.db
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
