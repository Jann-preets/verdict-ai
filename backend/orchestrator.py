from typing import AsyncGenerator, List, Dict, Any
from agents import AGENTS, JUDGE_SYSTEM_PROMPT
from llm_client import generate_structured_json


def _format_transcript(history: List[Dict[str, Any]]) -> str:
    if not history:
        return "No prior statements yet."
    lines = []
    for entry in history:
        lines.append(
            f"[Round {entry['round']} - {entry['agent']} | Stance: {entry['stance']} ({entry['confidence']}%)]\n"
            f"Headline: {entry['headline']}\n"
            f"Argument: {entry['argument']}\n"
        )
    return "\n".join(lines)


async def run_debate_stream(
    topic: str,
    injected_evidence: str | None = None,
) -> AsyncGenerator[Dict[str, Any], None]:
    history: List[Dict[str, Any]] = []
    agent_keys = ["CFO", "Tech Lead", "Skeptical User"]

    yield {"type": "status", "message": "Round 1: Opening Statements"}

    for key in agent_keys:
        agent = AGENTS[key]
        user_prompt = (
            f"PROPOSAL TO DEBATE:\n{topic}\n\n"
            f"Give your independent Round 1 opening statement. Do NOT hedge—take a clear position."
        )
        result = await generate_structured_json(agent["system_prompt"], user_prompt, temperature=0.75)
        event = {
            "type": "agent_turn",
            "round": 1,
            "agent": agent["name"],
            "title": agent["title"],
            "accent": agent["accent"],
            "stance": result.get("stance", "CAUTION"),
            "confidence": int(result.get("confidence", 60)),
            "headline": result.get("headline", ""),
            "argument": result.get("argument", ""),
            "target_agent": None,
        }
        history.append(event)
        yield event

    evidence_block = (
        f"\nNEW CONSTRAINT / EVIDENCE INJECTED MID-DEBATE:\n{injected_evidence}\n"
        "You MUST directly incorporate this new constraint into your rebuttal.\n"
        if injected_evidence
        else ""
    )

    yield {"type": "status", "message": "Round 2: Cross-Examination & Rebuttals"}

    for key in agent_keys:
        agent = AGENTS[key]
        transcript = _format_transcript(history)
        user_prompt = (
            f"PROPOSAL TO DEBATE:\n{topic}\n"
            f"{evidence_block}\n"
            f"DEBATE TRANSCRIPT SO FAR:\n{transcript}\n\n"
            f"It is Round 2. Directly challenge at least ONE other agent's weakest assumption by naming them "
            f"in target_agent, defend your position, and update your confidence score based on the debate."
        )
        result = await generate_structured_json(agent["system_prompt"], user_prompt, temperature=0.8)
        event = {
            "type": "agent_turn",
            "round": 2,
            "agent": agent["name"],
            "title": agent["title"],
            "accent": agent["accent"],
            "stance": result.get("stance", "CAUTION"),
            "confidence": int(result.get("confidence", 65)),
            "headline": result.get("headline", ""),
            "argument": result.get("argument", ""),
            "target_agent": result.get("target_agent"),
        }
        history.append(event)
        yield event

    yield {"type": "status", "message": "Judge is deliberating final verdict..."}

    full_transcript = _format_transcript(history)
    judge_prompt = (
        f"PROPOSAL:\n{topic}\n"
        f"{evidence_block}\n"
        f"COMPLETE DEBATE TRANSCRIPT:\n{full_transcript}\n\n"
        f"Deliver your final structured verdict now."
    )
    verdict_result = await generate_structured_json(JUDGE_SYSTEM_PROMPT, judge_prompt, temperature=0.4)
    verdict_event = {
        "type": "verdict",
        "verdict": verdict_result.get("verdict", "CONDITIONAL GO"),
        "confidence": int(verdict_result.get("confidence", 70)),
        "executive_summary": verdict_result.get("executive_summary", ""),
        "minority_dissent": verdict_result.get("minority_dissent", ""),
        "key_risks": verdict_result.get("key_risks", []),
        "next_steps": verdict_result.get("next_steps", []),
    }
    yield verdict_event
    yield {"type": "done", "message": "Debate complete."}