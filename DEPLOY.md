# Deploying the DiagnoAssist demo

Two services: **backend → Render**, **frontend → Vercel**. Both free-tier, both
deploy straight from this repo. Branch: `integration/deployable-demo`.

The app is designed to run **free by default** (sample AI mode). Adding a Gemini
key upgrades the AI to live, rate-limited — see step 4.

---

## 1. Backend → Render (~3 min)

1. https://dashboard.render.com → **New → Blueprint**.
2. Connect GitHub, pick **AhStayinAlive/diagnoassist**, branch
   `integration/deployable-demo`. Render reads `render.yaml`.
3. It creates a web service `diagnoassist-api`. Leave `GEMINI_API_KEY` and
   `CORS_ORIGINS` blank for now → **Apply**.
4. Wait for the build; note the URL, e.g. `https://diagnoassist-api.onrender.com`.
   Check `‹url›/api/health` returns `{"status":"healthy",...}`.

> Free Render services sleep after inactivity; first request after idle takes
> ~30–50s to wake. Fine for a demo — mention it if an interviewer hits a cold one.

## 2. Frontend → Vercel (~3 min)

1. https://vercel.com/new → **Import** `AhStayinAlive/diagnoassist`.
2. **Root Directory → `frontend`**. Framework auto-detects Vite (`vercel.json` is there).
3. Add env var **`VITE_API_URL`** = the Render URL from step 1 (no trailing slash).
4. **Deploy.** Note the URL, e.g. `https://diagnoassist.vercel.app`.

## 3. Close the CORS loop

Back in Render → `diagnoassist-api` → **Environment** → set
`CORS_ORIGINS` = your Vercel URL (e.g. `https://diagnoassist.vercel.app`) → save
(redeploys). The frontend can now call the backend.

**Demo is live and clickable at the Vercel URL** — ICD-10 search is real; AI runs
in free sample mode.

## 4. (Optional) Turn on live AI

1. Get a free-tier key: https://aistudio.google.com/apikey
2. Render → `diagnoassist-api` → Environment → `GEMINI_API_KEY` = the key → save.
3. `AI_DAILY_CAP` (default 50) caps live calls/day; past the cap it auto-falls
   back to sample. The frontend banner's **Live / Sample** toggle then works, and
   `/ai/status` reports `live_available: true`.

Cost control: the cap is a hard stop on live calls, and Gemini's free tier means
typical demo traffic bills \$0. Sample mode is always \$0.
