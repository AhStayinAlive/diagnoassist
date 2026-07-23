# DiagnoAssist

An AI clinical documentation assistant that helps doctors capture encounters and
work through differentials faster: ICD-10 code search, an AI clinical-assistant
chat, and voice → structured SOAP-note dictation.

> **Demo integration branch (`integration/deployable-demo`).** The original team
> project split its backend across several branches that never converged into one
> runnable app. This branch integrates them into a single deployable demo.
> See [`DEPLOY.md`](./DEPLOY.md). **Demo only — not a medical device; no real
> patient data.**

## Architecture

| Part | Path | Notes |
|---|---|---|
| Frontend | `frontend/` | React + Vite. `VITE_API_URL` points at the backend. |
| ICD-10 API | `clinical_api/` | FastAPI + SQLite. Self-contained, no API key, free. |
| AI API | `ai_backend/` | `/chat` + `/transcribe`. Hybrid: live Gemini or free sample. |
| Entrypoint | `main.py` | One FastAPI app mounting both (`uvicorn main:app`). |

The original key-only AI implementation is preserved at `backend/app/routes/` for
attribution/history; `ai_backend/` wraps that behaviour with a sample-mode
fallback and a daily rate cap so a public demo runs for free and can't be abused.

## Run locally

```bash
# backend  (http://localhost:8000)
python -m venv .venv && . .venv/Scripts/activate   # Windows Git Bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# frontend (http://localhost:5173)
cd frontend && npm install
echo "VITE_API_URL=http://localhost:8000" > .env.local
npm run dev
```

Without a `GEMINI_API_KEY` the AI endpoints return realistic **sample** responses
(free, fully clickable). Set `GEMINI_API_KEY` (free-tier key from
https://aistudio.google.com/apikey) to enable **live** AI, capped by `AI_DAILY_CAP`.

## Endpoints

| Method | Path | What |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/icd10?q=…` | ICD-10 code search |
| POST | `/chat` | Clinical-assistant chat (live/sample) |
| POST | `/transcribe` | Audio → structured SOAP note (live/sample) |
| GET | `/ai/status` | AI mode + remaining live calls (drives the UI toggle) |

## Attribution

DiagnoAssist is a team project I led. Rehosted with the team's consent, full git
history and authorship intact. This branch is an integration + deployment layer on
top of their work.
