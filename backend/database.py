import os
from datetime import datetime, timezone
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
client = AsyncIOMotorClient(MONGO_URI) if MONGO_URI else None
db = client["verdict_ai"] if client is not None else None
debates_collection = db["debates"] if db is not None else None


async def save_debate(topic: str, injected_evidence: str | None, turns: list, verdict: dict | None) -> str | None:
    if debates_collection is None:
        return None
    doc = {
        "topic": topic,
        "injected_evidence": injected_evidence,
        "turns": turns,
        "verdict": verdict,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await debates_collection.insert_one(doc)
    return str(result.inserted_id)


async def get_recent_debates(limit: int = 10) -> list:
    if debates_collection is None:
        return []
    cursor = debates_collection.find({}, {"_id": 0}).sort("created_at", -1).limit(limit)
    return await cursor.to_list(length=limit)