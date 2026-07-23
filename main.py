"""
DiagnoAssist — unified demo API entrypoint.

Integrates the two backends that were never merged on any single branch:
  * clinical_api/  -> ICD-10 code search (free, self-contained SQLite)
  * ai_backend/    -> hybrid live-Gemini / sample chat + voice->SOAP

Run locally:  uvicorn main:app --reload --port 8000
"""

import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

# google-genai reads GOOGLE_API_KEY; accept the friendlier GEMINI_API_KEY name too.
if os.getenv("GEMINI_API_KEY") and not os.getenv("GOOGLE_API_KEY"):
    os.environ["GOOGLE_API_KEY"] = os.environ["GEMINI_API_KEY"]

from clinical_api.database.models import create_tables
from clinical_api.database.seed_data import seed_database
from clinical_api.api.routes import health, icd10
from ai_backend import chatbot, transcription, limiter, mode as ai_mode

app = FastAPI(
    title="DiagnoAssist Demo API",
    description="Unified demo backend: ICD-10 search + hybrid AI clinical assistant.",
    version="1.0.0",
)

# Env-driven CORS so the deployed Vercel frontend origin can be added at deploy
# time without a code change. Defaults cover local dev.
_default_origins = (
    "http://localhost:5173,http://localhost:3000,"
    "http://127.0.0.1:5173,http://127.0.0.1:3000"
)
origins = [o.strip() for o in os.getenv("CORS_ORIGINS", _default_origins).split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ICD-10 search (free)
app.include_router(health.router, prefix="/api")
app.include_router(icd10.router, prefix="/api")

# AI (hybrid live/sample)
app.include_router(chatbot.router)
app.include_router(transcription.router)


@app.get("/")
def root():
    return {"service": "DiagnoAssist Demo API", "status": "ok"}


@app.get("/ai/status")
def ai_status():
    """Frontend reads this to render the AI-mode toggle and the reminder banner."""
    return {
        "default_mode": ai_mode.default_mode(),
        "live_available": ai_mode.key_present(),
        "remaining_today": limiter.remaining(),
        "notice": (
            "Live AI on this demo runs on a rate-limited free-tier key. If it is "
            "exhausted it falls back to sample responses automatically. For a full "
            "live walkthrough, please get in touch."
        ),
    }


@app.on_event("startup")
def _startup():
    create_tables()
    seed_database()
    print("DiagnoAssist unified API started. Live AI available:", ai_mode.key_present())
