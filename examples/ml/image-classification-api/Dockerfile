# CPU image (default sklearn backend): small and runs anywhere.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY frontend ./frontend
COPY train.py .
# Train at build time so the image always contains a model that matches its library versions.
# (In a real team you would download a versioned artifact from a model registry instead.)
RUN python train.py

EXPOSE 8000
CMD ["fastapi", "run", "app/main.py", "--host", "0.0.0.0", "--port", "8000"]
