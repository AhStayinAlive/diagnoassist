"""Shared mode-resolution for the hybrid (live Gemini / sample) AI endpoints."""

import os

from ai_backend import limiter


def key_present() -> bool:
    return bool(os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"))


def default_mode() -> str:
    """What the server does when the client does not force a mode."""
    return "live" if key_present() else "sample"


def resolve(requested: str | None) -> tuple[str, str]:
    """
    Decide the effective mode for one request.

    Returns (effective_mode, reason) where effective_mode is "live" or "sample".
    `requested` may be "live", "sample", or None (let the server decide).
    """
    if requested == "sample":
        return "sample", "requested"
    if not key_present():
        return "sample", "no_key"
    if not limiter.remaining():
        return "sample", "cap_reached"
    return "live", "ok"
