// Tiny window-based event bus so instrumented product components can signal the
// guided-demo runner (voice applied, ICD-10 selected, SOAP tab visited, …)
// without prop-drilling through the whole app. Keeps the demo layer decoupled
// from the product components — they only emit; the runner listens.

const NS = 'diagnoassist:demo:';

export const DEMO_EVENTS = {
  VOICE_APPLIED: 'voiceApplied',       // user applied a voice transcript to the SOAP note
  ICD10_SELECTED: 'icd10Selected',     // user picked a real ICD-10 code
  SOAP_VISITED: 'soapVisited',         // user opened a SOAP tab (detail: section id)
  EXPAND_VOICE: 'expandVoice',         // ask the voice widget to expand + prefer live browser STT
  COLLAPSE_VOICE: 'collapseVoice',     // demo left the voice chapter
  OPEN_ASSISTANT: 'openAssistant',     // ask the AI assistant panel to open
  CLOSE_ASSISTANT: 'closeAssistant',   // ask it to close again (it is not the focus any more)
  OPEN_HUB: 'openHub',                 // open the demo hub (from anywhere, incl. the banner)
};

export function emitDemo(name, detail) {
  window.dispatchEvent(new CustomEvent(NS + name, { detail }));
}

// Subscribe to a demo event. Returns an unsubscribe function.
export function onDemo(name, handler) {
  const wrapped = (e) => handler(e.detail, e);
  window.addEventListener(NS + name, wrapped);
  return () => window.removeEventListener(NS + name, wrapped);
}
