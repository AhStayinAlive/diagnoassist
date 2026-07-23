// Central API + demo-mode config for the DiagnoAssist demo frontend.
//
// API_BASE_URL is injected at build time via VITE_API_URL (set in Vercel to the
// deployed Render backend). Falls back to local dev.

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000';

// AI demo mode: "live" uses the rate-limited Gemini key on the backend; "sample"
// forces free canned responses. Persisted so the toggle survives navigation.
const AI_MODE_KEY = 'diagnoassist.aiMode';

export function getAiMode() {
  return localStorage.getItem(AI_MODE_KEY) || 'live';
}

export function setAiMode(mode) {
  localStorage.setItem(AI_MODE_KEY, mode);
  window.dispatchEvent(new CustomEvent('diagnoassist:aimode', { detail: mode }));
}
