"""
Clinical-assistant chat endpoint (hybrid live/sample).

Live mode uses pydantic-ai + Google Gemini (gemini-2.0-flash). Sample mode
returns a canned realistic reply so the UI works for free. The original,
key-only implementation lives at backend/app/routes/chatbot.py and is preserved
for attribution/history.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter
from pydantic import BaseModel

from ai_backend import limiter, mode as ai_mode
from ai_backend.samples import SAMPLE_CHAT_RESPONSE

router = APIRouter()

SYSTEM_PROMPT = """
You are a medical assistant chatbot designed to assist doctors during patient consultations.
You have access to relevant context, including the current encounter, previous encounters within the same episode, and the patient's overall medical record.
Doctors may also upload additional files to provide more context. Use all available information to answer questions clearly, accurately, and with clinical relevance.
When unsure, indicate your uncertainty and suggest what additional information may help.
Always prioritize patient safety, respect privacy, and support the doctor's clinical decision-making process.
"""


class ChatRequest(BaseModel):
    message: str
    message_history: List[Dict] = []
    mode: Optional[str] = None  # "live" | "sample" | None (server decides)


def _to_pydantic_ai_history(custom_messages: List[Dict[str, Any]]) -> List:
    # Imported lazily so the app boots without pydantic-ai installed (sample-only).
    from pydantic_ai.messages import (
        ModelRequest,
        ModelResponse,
        TextPart,
        UserPromptPart,
    )

    out: List = []
    for msg in custom_messages:
        try:
            ts = datetime.fromisoformat(str(msg.get("timestamp", "")).replace("Z", "+00:00"))
        except Exception:
            ts = datetime.now()
        if msg.get("type") == "user":
            out.append(ModelRequest(parts=[UserPromptPart(content=msg["content"], timestamp=ts)]))
        elif msg.get("type") == "ai":
            out.append(
                ModelResponse(parts=[TextPart(content=msg["content"])], timestamp=ts, model_name="gemini-2.0-flash")
            )
    return out


def _run_live(prompt: ChatRequest) -> str:
    from pydantic_ai import Agent

    agent = Agent("google:gemini-2.0-flash", system_prompt=SYSTEM_PROMPT, retries=2)
    history = _to_pydantic_ai_history(prompt.message_history)
    result = agent.run_sync(prompt.message, message_history=history)
    return str(result.output)


@router.post("/chat")
def post_chat(prompt: ChatRequest):
    effective, reason = ai_mode.resolve(prompt.mode)

    if effective == "live" and limiter.try_consume():
        try:
            return {
                "success": True,
                "mode": "live",
                "message": {"response": _run_live(prompt)},
                "remaining": limiter.remaining(),
            }
        except Exception as e:  # fall back to sample rather than 500 on the demo
            print(f"[chat] live call failed, falling back to sample: {e}")
            reason = "live_error"

    return {
        "success": True,
        "mode": "sample",
        "reason": reason,
        "message": {"response": SAMPLE_CHAT_RESPONSE},
        "remaining": limiter.remaining(),
    }
