FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY train_models.py .
# Demo only: bake example models into the image. In a real platform, artifacts are uploaded via
# POST /admin/models (or pulled from object storage like S3) and models/ is a persistent volume.
RUN python train_models.py /app/models

RUN useradd --create-home appuser && chown -R appuser /app/models
USER appuser
ENV MODELS_DIR=/app/models

EXPOSE 8000
# One worker per container: Prometheus counters live in process memory (several workers would
# each report their own numbers). Scale out by running more containers behind a load balancer -
# that works because all shared state (logs, aliases, cache) lives in PostgreSQL and Redis.
CMD ["fastapi", "run", "app/main.py", "--host", "0.0.0.0", "--port", "8000"]
