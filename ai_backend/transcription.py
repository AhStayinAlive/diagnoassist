"""
Voice -> structured SOAP note endpoint (hybrid live/sample).

Live mode uses pydantic-ai + Google Gemini to turn a short dictated audio clip
into a structured SOAP note. Sample mode returns a canned note so the UI works
for free. Original key-only version: backend/app/routes/transcription.py.
"""

import base64
from typing import Dict, List, Optional

from fastapi import APIRouter
from pydantic import BaseModel
from typing_extensions import TypedDict

from ai_backend import limiter, mode as ai_mode
from ai_backend.samples import SAMPLE_TRANSCRIPTION

router = APIRouter()

SYSTEM_PROMPT = """
You are a clinical documentation assistant. Given a short audio transcript from a physician, extract structured information to auto-fill a SOAP note. Include the following fields: the chief complaint, a summary of the history of present illness (HPI) including symptoms, duration, and relevant exam findings, vital signs such as blood pressure, temperature, pulse, and respiratory rate, the physician's clinical impression or diagnosis, and the planned treatments, medications, or recommendations. Focus on accuracy and clarity, capturing all essential details mentioned in the transcript. For any unknown data, input 'Unknown'.
"""


class Vitals(TypedDict):
    bloodPressure: str
    temperature: str
    pulse: str
    respiratoryRate: str


class PhysicalExam(TypedDict):
    general: str


class Subjective(TypedDict):
    chiefComplaint: str
    hpi: str
    ros: Dict[str, str]


class Objective(TypedDict):
    vitals: Vitals
    physicalExam: PhysicalExam
    labResults: List[str]


class Assessment(TypedDict):
    clinicalImpression: str
    differentialDiagnosis: List[str]


class Plan(TypedDict):
    treatments: List[str]
    diagnostics: List[str]
    followUp: str


class Transcription(TypedDict):
    subjective: Subjective
    objective: Objective
    assessment: Assessment
    plan: Plan


class VoiceData(BaseModel):
    audio_data: str
    mode: Optional[str] = None  # "live" | "sample" | None


def _run_live(audio_b64: str) -> dict:
    from pydantic_ai import Agent, BinaryContent

    agent = Agent(
        "google:gemini-2.0-flash",
        system_prompt=SYSTEM_PROMPT,
        retries=2,
        output_type=Transcription,
    )
    binary = BinaryContent(data=base64.b64decode(audio_b64), media_type="audio/wav")
    result = agent.run_sync([binary])
    return dict(result.output)


@router.post("/transcribe")
def transcribe(voice: VoiceData):
    effective, reason = ai_mode.resolve(voice.mode)

    if effective == "live" and limiter.try_consume():
        try:
            return {
                "success": True,
                "mode": "live",
                "result": _run_live(voice.audio_data),
                "remaining": limiter.remaining(),
            }
        except Exception as e:
            print(f"[transcribe] live call failed, falling back to sample: {e}")
            reason = "live_error"

    return {
        "success": True,
        "mode": "sample",
        "reason": reason,
        "result": SAMPLE_TRANSCRIPTION,
        "remaining": limiter.remaining(),
    }
