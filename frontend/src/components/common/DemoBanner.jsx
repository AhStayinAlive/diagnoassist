import React, { useEffect, useState } from 'react';
import { AlertTriangle, Sparkles, FlaskConical } from 'lucide-react';
import { API_BASE_URL, getAiMode, setAiMode } from '../../config';

// Global demo banner: medical disclaimer + AI-mode toggle + rate-limit reminder.
// Rendered above the whole app so it appears on every route.
export default function DemoBanner() {
  const [mode, setMode] = useState(getAiMode());
  const [status, setStatus] = useState(null); // { live_available, remaining_today }

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/ai/status`)
      .then((r) => r.json())
      .then((s) => { if (!cancelled) setStatus(s); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const liveAvailable = status?.live_available ?? false;
  const remaining = status?.remaining_today;

  const choose = (next) => {
    setAiMode(next);
    setMode(next);
  };

  return (
    <div style={styles.bar}>
      <div style={styles.left}>
        <AlertTriangle size={16} style={{ flexShrink: 0 }} />
        <span>
          <strong>Demo only — not a medical device.</strong> No real patient data.
          Illustrative content for portfolio review.
        </span>
      </div>

      <div style={styles.right}>
        <span style={styles.note}>
          AI runs on a rate-limited free key
          {typeof remaining === 'number' ? ` · ${remaining} live calls left today` : ''}
          {' — '}<a href="mailto:joseph_dean_enriquez@dlsu.edu.ph" style={styles.link}>contact for a full walkthrough</a>.
        </span>

        <div style={styles.toggle} role="group" aria-label="AI mode">
          <button
            type="button"
            onClick={() => choose('live')}
            disabled={!liveAvailable}
            title={liveAvailable ? 'Use the live (rate-limited) AI' : 'Live AI unavailable — no key configured'}
            style={{ ...styles.seg, ...(mode === 'live' && liveAvailable ? styles.segOn : {}), ...(!liveAvailable ? styles.segDisabled : {}) }}
          >
            <Sparkles size={13} /> Live
          </button>
          <button
            type="button"
            onClick={() => choose('sample')}
            title="Use free canned sample responses"
            style={{ ...styles.seg, ...(mode === 'sample' || !liveAvailable ? styles.segOn : {}) }}
          >
            <FlaskConical size={13} /> Sample
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  bar: {
    display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    gap: '8px 16px', padding: '8px 16px', fontSize: 12.5, lineHeight: 1.4,
    background: '#0f172a', color: '#e2e8f0', borderBottom: '1px solid #1e293b',
  },
  left: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 260, flex: '1 1 320px' },
  right: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  note: { color: '#94a3b8' },
  link: { color: '#7dd3fc', textDecoration: 'underline' },
  toggle: { display: 'inline-flex', border: '1px solid #334155', borderRadius: 8, overflow: 'hidden' },
  seg: {
    display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px',
    background: 'transparent', color: '#cbd5e1', border: 'none', cursor: 'pointer', fontSize: 12,
  },
  segOn: { background: '#2563eb', color: '#fff' },
  segDisabled: { opacity: 0.4, cursor: 'not-allowed' },
};
