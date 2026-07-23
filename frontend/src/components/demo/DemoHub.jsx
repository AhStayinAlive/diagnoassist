import React from 'react';
import { createPortal } from 'react-dom';
import { Check, Compass, X, Sparkles } from 'lucide-react';
import { useDemo } from './DemoContext';
import { chapters, DEMO_PATIENT, DEMO_COMPLAINT } from './chapters';

// The demo hub: a friendly, non-technical launcher. A choose-your-path menu of
// self-directed chapters (not a forced line), each with a plain-language promise,
// plus "explore on my own" and "skip" — the viewer is never trapped.
export default function DemoHub() {
  const { phase, completed, startChapter, closeHub } = useDemo();
  if (phase !== 'hub') return null;

  const doneCount = completed.length;

  return createPortal(
    <div
      style={{ zIndex: 100000 }}
      className="fixed inset-0 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={closeHub}
    >
      <div
        className="da-demo-card w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="relative bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-5 text-white">
          <button
            onClick={closeHub}
            className="absolute right-4 top-4 rounded-lg p-1 text-white/70 transition hover:bg-white/15 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/80">
            <Compass className="h-4 w-4" /> Guided demo
          </div>
          <h2 className="text-xl font-bold">See DiagnoAssist in a few minutes</h2>
          <p className="mt-1 text-sm text-white/90">
            Meet <span className="font-semibold">{DEMO_PATIENT}</span> — here for a {DEMO_COMPLAINT}.
            Walk his whole visit, or jump straight to any part. Most chapters let you try it yourself.
          </p>
        </div>

        {/* chapters */}
        <div className="max-h-[60vh] overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {chapters.map((c) => {
              const done = completed.includes(c.id);
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  onClick={() => startChapter(c.id)}
                  className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-md"
                >
                  <div
                    className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${
                      done ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    {done ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{c.title}</h3>
                      {c.interactive && (
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                          Try it
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{c.blurb}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row">
          <span className="text-xs font-medium text-slate-500">
            {doneCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-emerald-600">
                <Sparkles className="h-3.5 w-3.5" /> {doneCount} of {chapters.length} explored
              </span>
            ) : (
              `${chapters.length} short chapters · about 4 minutes`
            )}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={closeHub}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200"
            >
              Explore on my own
            </button>
            <button
              onClick={closeHub}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-white"
            >
              Skip
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
