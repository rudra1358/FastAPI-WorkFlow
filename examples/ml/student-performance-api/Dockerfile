# Serving image: contains the API + the already-trained model artifact.
# Train first on your machine (python train.py) so that models/ exists.
FROM python:3.13-slim

WORKDIR /code

# Install dependencies first: this layer is cached until requirements.txt changes
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ app/
COPY models/ models/

ENV MODEL_DIR=models/student_score/1.0.0
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
