import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './demo.css';
import {
  ArrowLeft, ArrowRight, Check, Loader2, X, Hand, PartyPopper, GripHorizontal,
} from 'lucide-react';
import { useNavigation } from '../../contexts/NavigationContext';
import { useDemo } from './DemoContext';
import { getChapter, nextChapterId, chapters } from './chapters';
import { onDemo } from './demoEvents';
import { API_BASE_URL } from '../../config';

// Card geometry. EDGE keeps the card inside the viewport, CARD_GAP is the breathing
// room between the spotlight cutout and the card, and FULL_W / MIN_W bound how wide
// the card may be — it narrows to fit beside a tall target rather than sit on it.
const EDGE = 16;
const CARD_GAP = 14;
const FULL_W = 512;
const MIN_W = 300;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v));

const waitForElement = (selector, timeout = 6000) =>
  new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      const el = document.querySelector(selector);
      if (el || Date.now() - started >= timeout) return resolve(el);
      window.setTimeout(tick, 80);
    };
    tick();
  });

// Poll the (possibly asleep, free-tier) backend until it answers or we give up.
const pingBackend = async (maxMs = 40000) => {
  const started = Date.now();
  const once = async () => {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(`${API_BASE_URL}/api/health`, { signal: controller.signal });
      return res.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(t);
    }
  };
  while (Date.now() - started < maxMs) {
    if (await once()) return true;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
};

export default function DemoChapterRunner() {
  const { phase, activeChapterId, exitToHub, startChapter, markComplete } = useDemo();
  const navigate = useNavigate();
  const { navigateToSection } = useNavigation();

  const chapter = getChapter(activeChapterId);
  const active = phase === 'chapter' && !!chapter;

  const [beatIndex, setBeatIndex] = useState(0);
  const [uiState, setUiState] = useState('narrate'); // preparing | narrate | waiting | success | done
  const [dynamicBody, setDynamicBody] = useState(null);
  const [spotlight, setSpotlight] = useState(false);
  const [pos, setPos] = useState(null); // {x,y} viewport px; null until first placement
  const [dragging, setDragging] = useState(false);
  const [collectSeen, setCollectSeen] = useState([]);

  const driverRef = useRef(null);
  const runIdRef = useRef(0);
  const cardRef = useRef(null);
  const targetRef = useRef(null); // element currently spotlighted (null = centre the card)
  const movedRef = useRef(false); // viewer dragged the card, so stop auto-placing it
  const dragRef = useRef(null);

  // Park the card clear of the spotlight. Below and above are preferred because the
  // card reads best at full width; when the target is too tall for either (the
  // ICD-10 block with its results dropdown open, the expanded voice panel) we move
  // to whichever side has room and narrow the card to fit that gap.
  const placeCard = useCallback((el) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fullW = Math.min(FULL_W, vw - 2 * EDGE);
    const ch = cardRef.current?.offsetHeight || 340;

    const settle = (x, y, w) =>
      setPos({
        x: clamp(x, EDGE, vw - w - EDGE),
        y: clamp(y, EDGE, vh - ch - EDGE),
        w,
      });

    if (!el || !document.body.contains(el)) {
      settle((vw - fullW) / 2, (vh - ch) / 2, fullW);
      return;
    }

    const r = el.getBoundingClientRect();
    const centeredX = (w) => r.left + r.width / 2 - w / 2;
    const centeredY = r.top + r.height / 2 - ch / 2;

    const below = vh - r.bottom - CARD_GAP - EDGE;
    const above = r.top - CARD_GAP - EDGE;
    const right = vw - r.right - CARD_GAP - EDGE;
    const left = r.left - CARD_GAP - EDGE;

    if (below >= ch) settle(centeredX(fullW), r.bottom + CARD_GAP, fullW);
    else if (above >= ch) settle(centeredX(fullW), r.top - CARD_GAP - ch, fullW);
    else if (right >= MIN_W) {
      const w = Math.min(fullW, right);
      settle(r.right + CARD_GAP, centeredY, w);
    } else if (left >= MIN_W) {
      const w = Math.min(fullW, left);
      settle(r.left - CARD_GAP - w, centeredY, w);
    } else if (below >= above) settle(centeredX(fullW), r.bottom + CARD_GAP, fullW);
    else settle(centeredX(fullW), r.top - CARD_GAP - ch, fullW);
  }, []);

  // A dragged card keeps its spot, but must still survive a window resize.
  const clampIntoView = useCallback(() => {
    setPos((p) => {
      if (!p) return p;
      const cw = cardRef.current?.offsetWidth || 0;
      const ch = cardRef.current?.offsetHeight || 0;
      return {
        ...p,
        x: clamp(p.x, EDGE, window.innerWidth - cw - EDGE),
        y: clamp(p.y, EDGE, window.innerHeight - ch - EDGE),
      };
    });
  }, []);

  const reflow = useCallback(() => {
    if (movedRef.current) clampIntoView();
    else placeCard(targetRef.current);
  }, [clampIntoView, placeCard]);

  const teardownDriver = () => {
    try {
      driverRef.current?.destroy();
    } catch {
      /* noop */
    }
    driverRef.current = null;
    setSpotlight(false);
  };

  const ensureDriver = () => {
    if (!driverRef.current) {
      driverRef.current = driver({
        allowClose: false,
        animate: true,
        overlayColor: '#0f172a',
        overlayOpacity: 0.55,
        stagePadding: 6,
        stageRadius: 12,
        zIndex: 5000, // keep Driver's layers below our coach card (see Z_CARD)
        popoverClass: 'da-demo-hidden-popover',
        disableActiveInteraction: false,
      });
    }
    return driverRef.current;
  };

  // Reset to the first beat whenever a chapter (re)starts. A dragged position is
  // kept for the whole chapter, then forgotten when the next one begins.
  useEffect(() => {
    if (active) {
      setBeatIndex(0);
      movedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, activeChapterId]);

  // Drive the current beat.
  useEffect(() => {
    if (!active) {
      teardownDriver();
      return;
    }
    const runId = ++runIdRef.current;
    const beat = chapter.beats[beatIndex];
    // A chapter switch can leave beatIndex pointing past the new chapter's beats for
    // one render; the reset effect fixes it, so just wait for the re-run.
    if (!beat) return;
    const isCurrent = () => runIdRef.current === runId;
    let cleanupGate = null;
    let settled = false;

    setDynamicBody(null);
    setCollectSeen([]);

    const finishChapter = () => {
      markComplete(chapter.id);
      teardownDriver();
      setUiState('done');
    };

    const advance = () => {
      if (!isCurrent()) return;
      setBeatIndex((i) => (i < chapter.beats.length - 1 ? i + 1 : i));
      if (beatIndex >= chapter.beats.length - 1) finishChapter();
    };

    const ctx = { navigate, navigateToSection, waitForElement, pingBackend };

    const run = async () => {
      // 1) Quick prep (navigate / switch section / emit) — text is already on screen.
      if (beat.prep) {
        try {
          await beat.prep(ctx);
        } catch {
          /* keep going; the beat still narrates */
        }
        if (!isCurrent()) return;
      }

      // 2) Long prep (e.g. waking the backend) with a calming spinner.
      let fallback = false;
      if (beat.prepare) {
        setUiState('preparing');
        let res = {};
        try {
          res = (await beat.prepare(ctx)) || {};
        } catch {
          res = {};
        }
        if (!isCurrent()) return;
        if (res.fallback) {
          fallback = true;
          if (res.body) setDynamicBody(res.body);
        }
      }

      // 3) Spotlight the target element (Driver.js), or clear the stage.
      if (beat.element) {
        const el = await waitForElement(beat.element, 6000);
        if (!isCurrent()) return;
        if (el) {
          ensureDriver().highlight({ element: beat.element });
          setSpotlight(true);
          targetRef.current = el;
        } else {
          teardownDriver();
          targetRef.current = null;
        }
      } else {
        teardownDriver();
        targetRef.current = null;
      }
      reflow();

      // 4) Interactive gate, or narrated.
      const interactive = !fallback && (beat.gate || beat.collect);
      if (interactive && beat.collect) {
        setUiState('waiting');
        const seen = new Set();
        cleanupGate = onDemo(beat.collect.event, (detail) => {
          if (!detail) return;
          seen.add(detail);
          setCollectSeen([...seen]);
          if (beat.collect.need.every((n) => seen.has(n)) && !settled) {
            settled = true;
            cleanupGate?.();
            setUiState('success');
            setTimeout(() => advance(), 1600);
          }
        });
      } else if (interactive) {
        setUiState('waiting');
        cleanupGate = onDemo(beat.gate, () => {
          if (settled) return;
          settled = true;
          cleanupGate?.();
          setUiState('success');
          setTimeout(() => advance(), 1600);
        });
      } else {
        setUiState('narrate');
      }
    };

    run();

    return () => {
      cleanupGate?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, activeChapterId, beatIndex]);

  // The stage keeps moving after the spotlight lands: the ICD-10 results dropdown
  // opens, the voice preview panel expands, the card itself grows when a "do this"
  // or success block appears. Re-place on any of that, and on resize/scroll.
  useEffect(() => {
    if (!active) return undefined;

    const ro = new ResizeObserver(reflow);
    if (cardRef.current) ro.observe(cardRef.current);
    if (targetRef.current) ro.observe(targetRef.current);

    const timers = [window.setTimeout(reflow, 350), window.setTimeout(reflow, 900)];
    window.addEventListener('resize', reflow);
    window.addEventListener('scroll', reflow, true);

    return () => {
      ro.disconnect();
      timers.forEach(window.clearTimeout);
      window.removeEventListener('resize', reflow);
      window.removeEventListener('scroll', reflow, true);
    };
  }, [active, activeChapterId, beatIndex, uiState, reflow]);

  // ---- Dragging the card by its header ----
  const onDragStart = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    movedRef.current = true;
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onDragMove = (e) => {
    if (!dragRef.current) return;
    const cw = cardRef.current?.offsetWidth || 0;
    const ch = cardRef.current?.offsetHeight || 0;
    setPos((p) => ({
      ...p,
      x: clamp(e.clientX - dragRef.current.dx, EDGE, window.innerWidth - cw - EDGE),
      y: clamp(e.clientY - dragRef.current.dy, EDGE, window.innerHeight - ch - EDGE),
    }));
  };

  const onDragEnd = (e) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  if (!active && uiState !== 'done') return null;
  if (!chapter) return null;

  const beat = chapter.beats[beatIndex];
  if (!beat && uiState !== 'done') return null;
  const total = chapter.beats.length;
  const isLastBeat = beatIndex === total - 1;

  const goBack = () => setBeatIndex((i) => Math.max(0, i - 1));
  const goNext = () => {
    if (isLastBeat) {
      markComplete(chapter.id);
      teardownDriver();
      setUiState('done');
    } else {
      setBeatIndex((i) => i + 1);
    }
  };
  const skipStep = () => goNext();

  const upNext = nextChapterId(chapter.id);

  // ---- Chapter-complete celebration ----
  if (uiState === 'done') {
    return createPortal(
      <div style={{ zIndex: 100000 }} className="fixed inset-0 flex items-center justify-center bg-slate-900/60 p-4">
        <div className="da-demo-card w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
          <div className="mb-3 flex items-center gap-2 text-emerald-600">
            <PartyPopper className="h-6 w-6" />
            <h3 className="text-lg font-bold text-slate-900">Chapter complete</h3>
          </div>
          <p className="mb-5 text-sm text-slate-600">
            Nice work. You finished <span className="font-semibold text-slate-800">{chapter.title}</span>.
          </p>
          <div className="flex flex-col gap-2">
            {upNext ? (
              <button
                onClick={() => startChapter(upNext)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Next: {getChapter(upNext).title}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-center text-sm font-medium text-emerald-700">
                That's the last chapter. You've seen the whole product.
              </p>
            )}
            <button
              onClick={exitToHub}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to the demo menu
            </button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  const body = dynamicBody || beat.body;

  // ---- The persistent coach card ----
  const Z_CARD = 2147483000;

  const card = (
    <>
      {!spotlight && <div style={{ zIndex: Z_CARD - 1000 }} className="fixed inset-0 bg-slate-900/45" />}
      <div
        ref={cardRef}
        style={{
          zIndex: Z_CARD,
          left: pos ? `${pos.x}px` : '50%',
          top: pos ? `${pos.y}px` : '50%',
          width: pos ? `${pos.w}px` : undefined,
          transform: pos ? 'none' : 'translate(-50%, -50%)',
          transition: dragging ? 'none' : 'left 180ms ease, top 180ms ease, width 180ms ease',
        }}
        className="da-demo-card fixed w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
      >
        {/* header — also the drag handle */}
        <div
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          title="Drag to move this panel"
          className={`mb-2 flex touch-none select-none items-center justify-between ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-600">
            <chapter.icon className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{chapter.title}</span>
          </div>
          <div className="flex flex-shrink-0 items-center gap-1">
            <span className="hidden items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-slate-400 sm:inline-flex">
              <GripHorizontal className="h-3.5 w-3.5" /> Drag to move
            </span>
            <button
              onClick={exitToHub}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label="Back to demo menu"
            >
              <X className="h-3.5 w-3.5" /> Menu
            </button>
          </div>
        </div>

        {/* progress dots */}
        <div className="mb-3 flex items-center gap-1.5">
          {chapter.beats.map((b, i) => (
            <span
              key={b.key}
              className={`h-1.5 rounded-full transition-all ${
                i === beatIndex ? 'w-6 bg-blue-600' : i < beatIndex ? 'w-1.5 bg-blue-300' : 'w-1.5 bg-slate-200'
              }`}
            />
          ))}
          <span className="ml-2 text-[11px] font-medium text-slate-400">
            {beatIndex + 1} of {total}
          </span>
        </div>

        {/* text */}
        <h3 className="mb-1 text-base font-bold text-slate-900">{beat.title}</h3>
        <p className="text-sm leading-relaxed text-slate-600">{body}</p>

        {/* preparing (backend wake) */}
        {uiState === 'preparing' && (
          <div className="mt-4 flex items-start gap-3 rounded-xl bg-blue-50 p-3">
            <Loader2 className="mt-0.5 h-5 w-5 flex-shrink-0 animate-spin text-blue-600" />
            <p className="text-sm text-blue-800">{beat.preparingText}</p>
          </div>
        )}

        {/* interactive: do this */}
        {uiState === 'waiting' && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
            <div className="flex items-start gap-2">
              <Hand className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
              <p className="text-sm font-medium text-amber-900">{beat.doThis}</p>
            </div>
            {beat.collect && (
              <div className="mt-2 flex items-center gap-1.5 pl-6">
                {beat.collect.need.map((n) => (
                  <span
                    key={n}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                      collectSeen.includes(n) ? 'bg-emerald-100 text-emerald-700' : 'bg-white text-slate-400'
                    }`}
                  >
                    {collectSeen.includes(n) ? '✓ ' : ''}
                    {n}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* success confirmation */}
        {uiState === 'success' && (
          <div className="mt-4 flex items-start gap-3 rounded-xl bg-emerald-50 p-3">
            <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
            <p className="text-sm font-medium text-emerald-800">{beat.success}</p>
          </div>
        )}

        {/* controls */}
        <div className="mt-5 flex items-center justify-between">
          <button
            onClick={goBack}
            disabled={beatIndex === 0}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition enabled:hover:bg-slate-100 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {uiState === 'waiting' ? (
            <button
              onClick={skipStep}
              className="text-sm font-medium text-slate-400 underline-offset-2 transition hover:text-slate-600 hover:underline"
            >
              Skip this step
            </button>
          ) : uiState === 'narrate' ? (
            <button
              onClick={goNext}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              {isLastBeat ? 'Finish chapter' : 'Continue'}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <span className="w-16" />
          )}
        </div>
      </div>
    </>
  );

  return createPortal(card, document.body);
}

// Re-export for callers that want the full list (e.g. the hub).
export { chapters };
