import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, FlaskConical, Sparkles } from 'lucide-react';
import { API_BASE_URL, getAiMode, setAiMode } from '../../config';

export default function DemoBanner() {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState(getAiMode());
  const [liveAvailable, setLiveAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/ai/status`)
      .then((response) => response.json())
      .then((status) => {
        if (!cancelled) setLiveAvailable(Boolean(status.live_available));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const chooseMode = (nextMode) => {
    setAiMode(nextMode);
    setMode(nextMode);
  };

  return (
    <div className="relative z-50 border-b border-slate-700 bg-slate-950 text-slate-100">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:text-sm">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="flex items-center gap-2 text-left hover:text-white"
          aria-expanded={expanded}
        >
          <span>⚕ Interactive demo — every feature is built and clickable. AI features run in a safe preview mode. About this demo →</span>
          {expanded ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
        </button>

        <div className="inline-flex overflow-hidden rounded-lg border border-slate-600" role="group" aria-label="AI mode">
          <button
            type="button"
            onClick={() => chooseMode('live')}
            disabled={!liveAvailable}
            title={liveAvailable ? 'Use live AI' : 'Connect an API key to enable live AI'}
            className={`inline-flex items-center gap-1 px-3 py-1 ${mode === 'live' && liveAvailable ? 'bg-blue-600 text-white' : 'text-slate-300'} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Live
          </button>
          <button
            type="button"
            onClick={() => chooseMode('sample')}
            className={`inline-flex items-center gap-1 px-3 py-1 ${mode === 'sample' || !liveAvailable ? 'bg-blue-600 text-white' : 'text-slate-300'}`}
          >
            <FlaskConical className="h-3.5 w-3.5" /> Sample
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-700 bg-slate-900 px-4 py-5 text-sm text-slate-200">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-3 text-base font-semibold text-white">About this demo</h2>
            <ol className="list-decimal space-y-3 pl-5 leading-relaxed">
              <li>Everything here works. This is the complete DiagnoAssist app. Every feature in the guided tour is built and fully clickable.</li>
              <li>The AI features are finished — shown in preview. Differential diagnosis and AI note-generation are fully implemented. For this public demo they return sample results instead of calling a live AI service. That's a deliberate security choice: a public demo wired to a live AI key could be abused or run up cost, so the safe, professional default is preview mode. Connect an API key and they run live. Want a live walkthrough? Email <a className="text-sky-300 underline" href="mailto:joseph_dean_enriquez@dlsu.edu.ph">joseph_dean_enriquez@dlsu.edu.ph</a>.</li>
              <li>Voice dictation is real. It uses your browser's built-in speech-to-text for the demo. The full version routes speech through the AI model for richer structuring; the browser version is a safer, self-contained stand-in for a public link.</li>
              <li>Demo only — not a medical device. No real patient data.</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
