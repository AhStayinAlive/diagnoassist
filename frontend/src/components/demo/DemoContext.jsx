import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { onDemo, emitDemo, DEMO_EVENTS } from './demoEvents';
import { getChapter } from './chapters';

// State machine for the guided demo:
//   phase 'idle'    -> nothing showing (product fully usable / "explore on my own")
//   phase 'hub'     -> the chapter-picker modal is open
//   phase 'chapter' -> a chapter is running (DemoChapterRunner drives it)
//
// Per-chapter completion + a "seen the hub once" flag persist to localStorage so a
// returning viewer resumes where they left off and the hub doesn't re-nag.

const COMPLETED_KEY = 'diagnoassist_demo_v2_completed';
const SEEN_KEY = 'diagnoassist_demo_v2_seen';

const DemoContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useDemo = () => {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo must be used within a DemoProvider');
  return ctx;
};

const readCompleted = () => {
  try {
    const raw = localStorage.getItem(COMPLETED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const DemoProvider = ({ children }) => {
  const [phase, setPhase] = useState('idle');
  const [activeChapterId, setActiveChapterId] = useState(null);
  const [completed, setCompleted] = useState(readCompleted);

  // The AI assistant panel is a large bottom-right overlay. Only its own chapter
  // wants it open; anywhere else it covers the thing being demonstrated, so every
  // transition that is not "into the assistant chapter" closes it.
  const closeAssistant = () => emitDemo(DEMO_EVENTS.CLOSE_ASSISTANT);

  const openHub = useCallback(() => {
    localStorage.setItem(SEEN_KEY, 'true');
    closeAssistant();
    setActiveChapterId(null);
    setPhase('hub');
  }, []);

  const closeHub = useCallback(() => {
    localStorage.setItem(SEEN_KEY, 'true');
    closeAssistant();
    setPhase('idle');
    setActiveChapterId(null);
  }, []);

  const startChapter = useCallback((id) => {
    if (!getChapter(id)?.usesAssistant) closeAssistant();
    setActiveChapterId(id);
    setPhase('chapter');
  }, []);

  const exitToHub = useCallback(() => {
    closeAssistant();
    setActiveChapterId(null);
    setPhase('hub');
  }, []);

  const markComplete = useCallback((id) => {
    setCompleted((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(COMPLETED_KEY, JSON.stringify(next));
      } catch {
        /* ignore storage failures — demo still works in-session */
      }
      return next;
    });
  }, []);

  const resetProgress = useCallback(() => {
    setCompleted([]);
    try {
      localStorage.removeItem(COMPLETED_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const hasSeenHub = useCallback(() => Boolean(localStorage.getItem(SEEN_KEY)), []);

  // Any component (even the top banner, which lives outside this provider) can open
  // the hub by dispatching the OPEN_HUB event.
  useEffect(() => onDemo('openHub', () => openHub()), [openHub]);

  const value = {
    phase,
    activeChapterId,
    completed,
    openHub,
    closeHub,
    startChapter,
    exitToHub,
    markComplete,
    resetProgress,
    hasSeenHub,
  };

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
};
