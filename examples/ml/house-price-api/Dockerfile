FROM python:3.13-slim

# Don't write .pyc files, flush logs immediately
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /code

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# features.py is REQUIRED at inference: the pickled pipeline references
# features.add_engineered_features by name.
COPY features.py .
COPY app/ app/
COPY models/ models/

# Run as a non-root user (good practice)
RUN useradd --create-home appuser
USER appuser

ENV MODEL_DIR=models/house_price/1.0.0
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
