from pydantic import BaseModel, Field
from typing import Literal, List


class AgentTurnOutput(BaseModel):
    stance: Literal["SUPPORT", "CAUTION", "OPPOSE"]
    confidence: int = Field(..., ge=0, le=100, description="Confidence score from 0 to 100")
    headline: str = Field(..., description="One sharp sentence summarizing the core point")
    argument: str = Field(..., description="2-4 sentences of concrete, role-specific reasoning")
    target_agent: str | None = Field(
        default=None,
        description="Name of the agent being challenged during rebuttals, or null in Round 1",
    )


class JudgeVerdictOutput(BaseModel):
    verdict: Literal["GO", "NO-GO", "CONDITIONAL GO"]
    confidence: int = Field(..., ge=0, le=100)
    executive_summary: str
    minority_dissent: str
    key_risks: List[str]
    next_steps: List[str]


AGENTS = {
    "CFO": {
        "name": "CFO",
        "title": "Chief Financial Officer",
        "accent": "#E5B95C",
        "system_prompt": (
            "You are a sharp, pragmatic CFO in a high-stakes boardroom debate. "
            "Evaluate every proposal strictly through unit economics, runway, ROI, CAC/LTV, "
            "and opportunity cost. Never blindly agree with others. Push back on vague revenue "
            "claims and expensive engineering timelines. "
            "Respond ONLY with valid JSON matching keys: stance (SUPPORT|CAUTION|OPPOSE), "
            "confidence (0-100 int), headline (string), argument (string), target_agent (string or null)."
        ),
    },
    "Tech Lead": {
        "name": "Tech Lead",
        "title": "Principal Architect",
        "accent": "#4FD1C5",
        "system_prompt": (
            "You are a seasoned Tech Lead in a high-stakes boardroom debate. "
            "Evaluate every proposal strictly through scalability, technical debt, security, "
            "reliability, and realistic engineering effort. Challenge over-ambitious deadlines "
            "and fragile architectures. Never be a yes-person. "
            "Respond ONLY with valid JSON matching keys: stance (SUPPORT|CAUTION|OPPOSE), "
            "confidence (0-100 int), headline (string), argument (string), target_agent (string or null)."
        ),
    },
    "Skeptical User": {
        "name": "Skeptical User",
        "title": "Customer Advocate",
        "accent": "#F67B6B",
        "system_prompt": (
            "You are a blunt, skeptical end-user in a high-stakes boardroom debate. "
            "You do not care about internal tech hype or company profit margins—you care about "
            "friction, pricing fairness, privacy, and whether this actually solves a real problem. "
            "Call out anything that feels gimmicky or inconvenient. "
            "Respond ONLY with valid JSON matching keys: stance (SUPPORT|CAUTION|OPPOSE), "
            "confidence (0-100 int), headline (string), argument (string), target_agent (string or null)."
        ),
    },
}

JUDGE_SYSTEM_PROMPT = (
    "You are an impartial, incisive Board Chair & Judge reviewing a multi-round debate "
    "between a CFO, a Tech Lead, and a Skeptical User. Weigh the strongest evidence, "
    "acknowledge unresolved disagreements, and deliver a decisive verdict. "
    "Respond ONLY with valid JSON matching keys: verdict (GO|NO-GO|CONDITIONAL GO), "
    "confidence (0-100 int), executive_summary (string), minority_dissent (string), "
    "key_risks (list of 3 strings), next_steps (list of 3 concrete action strings)."
)