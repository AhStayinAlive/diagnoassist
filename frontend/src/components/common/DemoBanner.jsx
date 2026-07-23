import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const CONTACT_EMAIL = 'josephdean09@gmail.com';

// Top-of-page announcement bar. There is no live/sample switch: this public demo
// runs without an AI key, so there is nothing to switch to. The bar says so.
export default function DemoBanner() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="relative z-50 border-b border-slate-700 bg-slate-950 text-slate-100">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:text-sm">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="flex items-center gap-2 text-left hover:text-white"
          aria-expanded={expanded}
        >
          <span>
            ⚕ Interactive demo. Every feature is built and clickable. Live AI is switched off here,
            but it can be turned on for you on request. About this demo →
          </span>
          {expanded ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
        </button>

        <a
          href={`mailto:${CONTACT_EMAIL}?subject=DiagnoAssist%20live%20walkthrough`}
          className="shrink-0 rounded-lg border border-slate-600 px-3 py-1 text-slate-200 transition hover:border-slate-400 hover:text-white"
        >
          Ask for a live run
        </a>
      </div>

      {expanded && (
        <div className="border-t border-slate-700 bg-slate-900 px-4 py-5 text-sm text-slate-200">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-3 text-base font-semibold text-white">About this demo</h2>
            <ul className="space-y-2 leading-relaxed">
              <li>
                <span className="font-semibold text-white">Everything works.</span> This is the full
                DiagnoAssist app, not a mockup.
              </li>
              <li>
                <span className="font-semibold text-white">No AI key is connected.</span> A public
                link wired to a live key can be abused and run up cost. So the AI assistant answers
                from a set of pre-written sample questions, each labelled as a sample. The AI code
                is finished and runs live the moment a key is added.
              </li>
              <li>
                <span className="font-semibold text-white">Voice dictation and ICD-10 search are
                real.</span> Speech-to-text runs in your browser, and the codes come from a real
                bundled ICD-10 database.
              </li>
              <li>
                <span className="font-semibold text-white">Not a medical device.</span> No real
                patient data.
              </li>
              <li className="pt-1 text-slate-300">
                Want it running live?{' '}
                <a className="text-sky-300 underline" href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
