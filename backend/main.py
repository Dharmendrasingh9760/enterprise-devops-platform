import os
import json
import uuid
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from kafka import KafkaProducer
from kafka.errors import KafkaError

app = FastAPI(title="Enterprise DevOps Platform")

KAFKA_BOOTSTRAP_SERVERS = os.getenv(
    "KAFKA_BOOTSTRAP_SERVERS",
    "localhost:9092"
)

producer = None

class OrderEvent(BaseModel):
    order_id: str
    product: str
    amount: float

@app.on_event("startup")
def startup_event():
    global producer
    try:
        producer = KafkaProducer(
            bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
            value_serializer=lambda v: json.dumps(v).encode("utf-8"),
            retries=3
        )
        print("Kafka Producer Connected")
    except KafkaError as e:
        print(f"Kafka connection failed: {e}")

@app.get("/")
def home():
    return {"message": "Backend Running Successfully"}

@app.get("/health")
def health():
    return {"status": "healthy"}

@app.post("/orders")
def create_order(order: OrderEvent):
    if producer is None:
        raise HTTPException(status_code=503, detail="Kafka unavailable")

    event = {
        "event_id": str(uuid.uuid4()),
        "event_type": "ORDER_CREATED",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "data": order.model_dump()
    }

    try:
        producer.send("orders", event).get(timeout=10)
        return {
            "message": "Order event published to Kafka",
            "event": event
        }
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))
