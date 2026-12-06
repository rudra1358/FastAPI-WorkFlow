FROM python:3.12-slim

WORKDIR /code
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

# The SQLite file is created inside the container; mount a volume on /code/data to keep it.
EXPOSE 8000
CMD ["fastapi", "run", "app/main.py", "--port", "8000"]
