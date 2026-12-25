import json
from typing import Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from orchestrator import run_debate_stream
from database import save_debate, get_recent_debates

app = FastAPI(title="VERDICT API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DebateRequest(BaseModel):
    topic: str
    injected_evidence: Optional[str] = None


@app.get("/")
async def health_check():
    return {"status": "ok", "service": "VERDICT Multi-Agent Debate Engine"}


@app.get("/api/debates")
async def list_debates():
    debates = await get_recent_debates()
    return {"debates": debates}


@app.post("/api/debate/stream")
async def stream_debate(payload: DebateRequest):
    async def event_generator():
        turns = []
        verdict = None
        async for event in run_debate_stream(
            topic=payload.topic.strip(),
            injected_evidence=payload.injected_evidence.strip() if payload.injected_evidence else None,
        ):
            if event.get("type") == "agent_turn":
                turns.append(event)
            elif event.get("type") == "verdict":
                verdict = event
            elif event.get("type") == "done":
                try:
                    debate_id = await save_debate(
                        payload.topic.strip(),
                        payload.injected_evidence,
                        turns,
                        verdict,
                    )
                    if debate_id:
                        event["debate_id"] = debate_id
                except Exception as exc:
                    print(f"[DB] Could not save debate: {exc}")

            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    )