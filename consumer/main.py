import os
import json
from kafka import KafkaConsumer

consumer = KafkaConsumer(
    "orders",
    bootstrap_servers=os.getenv(
        "KAFKA_BOOTSTRAP_SERVERS",
        "localhost:9092"
    ),
    auto_offset_reset="earliest",
    enable_auto_commit=True,
    group_id="order-consumer-group",
    value_deserializer=lambda x: json.loads(x.decode("utf-8"))
)

print("Kafka Consumer Started")

for message in consumer:
    event = message.value
    print("Received Kafka Event:")
    print(json.dumps(event, indent=2))
