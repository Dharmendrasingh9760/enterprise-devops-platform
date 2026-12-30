FROM python:3.11-slim

WORKDIR /app

RUN pip install --no-cache-dir kafka-python==2.2.15

COPY main.py .

CMD ["python", "main.py"]
