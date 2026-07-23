"""
Dead-simple in-process daily cap for live LLM calls on the public demo.

This is deliberately not bulletproof (a single-process counter that resets on
restart) — it exists to stop a public URL from quietly burning through the free
Gemini tier, not to be a billing system. When the cap is hit, callers fall back
to sample responses so the UI keeps working for free.
"""

import os
import threading
from datetime import date

_lock = threading.Lock()
_state = {"day": date.today(), "count": 0}


def _daily_cap() -> int:
    try:
        return int(os.getenv("AI_DAILY_CAP", "50"))
    except ValueError:
        return 50


def _roll_day_if_needed() -> None:
    today = date.today()
    if _state["day"] != today:
        _state["day"] = today
        _state["count"] = 0


def remaining() -> int:
    with _lock:
        _roll_day_if_needed()
        return max(0, _daily_cap() - _state["count"])


def try_consume() -> bool:
    """Reserve one live call. Returns False if the daily cap is exhausted."""
    with _lock:
        _roll_day_if_needed()
        if _state["count"] >= _daily_cap():
            return False
        _state["count"] += 1
        return True
