import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useDemo } from './DemoContext';
import DemoHub from './DemoHub';
import DemoChapterRunner from './DemoChapterRunner';
import { chapters } from './chapters';

// Mounts the whole guided-demo layer: the persistent launch button, the hub, and
// the chapter runner. Auto-opens the hub once on the first dashboard visit.
export default function DemoLauncher() {
  const { phase, completed, openHub, hasSeenHub } = useDemo();
  const location = useLocation();
  const autoOpenedRef = useRef(false);

  useEffect(() => {
    const onDashboard = location.pathname === '/' || location.pathname === '/dashboard';
    if (!autoOpenedRef.current && onDashboard && !hasSeenHub()) {
      // Set the guard inside the callback (not synchronously) so React 18/19 StrictMode's
      // mount→unmount→mount in dev doesn't clear the timer and then skip rescheduling.
      const t = setTimeout(() => {
        autoOpenedRef.current = true;
        openHub();
      }, 700);
      return () => clearTimeout(t);
    }
  }, [location.pathname, openHub, hasSeenHub]);

  return (
    <>
      {/* Persistent launcher — hidden while the hub or a chapter is on screen. */}
      {phase === 'idle' && (
        <button
          type="button"
          onClick={openHub}
          className="fixed bottom-24 right-6 z-[45] inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          aria-label="Open the guided demo"
        >
          <Compass className="h-4 w-4" />
          Guided demo
          {completed.length > 0 && (
            <span className="ml-1 rounded-full bg-white/25 px-1.5 py-0.5 text-[11px] font-bold">
              {completed.length}/{chapters.length}
            </span>
          )}
        </button>
      )}

      <DemoHub />
      <DemoChapterRunner />
    </>
  );
}
