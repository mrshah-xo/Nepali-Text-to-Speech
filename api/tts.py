"""
NepalVoice speech endpoint — Vercel Python Serverless Function (FastAPI).

    POST /api/tts          { text, language, voiceId? }   -> audio/mpeg
    GET  /api/tts?text=...&language=...&voiceId=...       -> audio/mpeg
    GET  /api/tts                                          -> service info + voice catalogue (JSON)

Open during the testing phase: no API key, no quota, no registration.

Voices come from Microsoft's neural service through edge-tts; the Google
Translate voice (gTTS) is the automatic fallback. Every response carries
`x-engine-used` so callers know which engine spoke.

Keep the catalogue below in sync with lib/voices.ts (the UI imports it
from there; this file serves the API so it stays honest on its own).
"""

import asyncio
import io
from typing import Any, Optional

from edge_tts import Communicate
from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from starlette.concurrency import run_in_threadpool

MAX_TEXT_CHARS = 5000
EDGE_TIMEOUT_S = 60
GTTS_TIMEOUT_S = 30

VOICES: dict[str, dict[str, Any]] = {
    "ne": {
        "code": "ne",
        "name": "Nepali",
        "native": "नेपाली",
        "sample": "नमस्ते! यो नेपाली टेक्स्ट-टु-स्पिच सेवा हो। तपाईं कस्तो हुनुहुन्छ?",
        "voices": [
            {"id": "ne-sagar", "label": "Sagar", "engine": "edge",
             "voice": "ne-NP-SagarNeural", "detail": "Male · Microsoft neural · natural", "default": True},
            {"id": "ne-hemkala", "label": "Hemkala", "engine": "edge",
             "voice": "ne-NP-HemkalaNeural", "detail": "Female · Microsoft neural · natural"},
            {"id": "ne-google", "label": "Google Nepali", "engine": "gtts",
             "voice": "ne", "detail": "Female · Google voice · the voice used by the Sukuna robot"},
        ],
    },
    "hi": {
        "code": "hi",
        "name": "Hindi",
        "native": "हिन्दी",
        "sample": "नमस्ते! यह हिंदी टेक्स्ट-टू-स्पीच सेवा है। आप कैसे हैं?",
        "voices": [
            {"id": "hi-madhur", "label": "Madhur", "engine": "edge",
             "voice": "hi-IN-MadhurNeural", "detail": "Male · Microsoft neural · natural", "default": True},
            {"id": "hi-swara", "label": "Swara", "engine": "edge",
             "voice": "hi-IN-SwaraNeural", "detail": "Female · Microsoft neural · natural"},
            {"id": "hi-google", "label": "Google Hindi", "engine": "gtts",
             "voice": "hi", "detail": "Female · Google voice"},
        ],
    },
    "en": {
        "code": "en",
        "name": "English",
        "native": "English",
        "sample": "Hello! This is the English text-to-speech service. How are you today?",
        "voices": [
            {"id": "en-christopher", "label": "Christopher", "engine": "edge",
             "voice": "en-US-ChristopherNeural", "detail": "Male · Microsoft neural · natural", "default": True},
            {"id": "en-google", "label": "Google English", "engine": "gtts",
             "voice": "en", "detail": "Female · Google voice"},
        ],
    },
    "bn": {
        "code": "bn",
        "name": "Bengali",
        "native": "বাংলা",
        "sample": "নমস্কার! এটি বাংলা টেক্সট-টু-স্পিচ সেবা। আপনি কেমন আছেন?",
        "voices": [
            {"id": "bn-nabanita", "label": "Nabanita", "engine": "edge",
             "voice": "bn-BD-NabanitaNeural", "detail": "Female · Microsoft neural · natural", "default": True},
            {"id": "bn-bashkar", "label": "Bashkar", "engine": "edge",
             "voice": "bn-IN-BashkarNeural", "detail": "Male · Microsoft neural · natural"},
            {"id": "bn-google", "label": "Google Bengali", "engine": "gtts",
             "voice": "bn", "detail": "Female · Google voice"},
        ],
    },
}

# Per-language neural voice used when the primary engine fails.
EDGE_FALLBACK: dict[str, str] = {
    "ne": "ne-NP-SagarNeural",
    "hi": "hi-IN-MadhurNeural",
    "en": "en-US-ChristopherNeural",
    "bn": "bn-BD-NabanitaNeural",
}

app = FastAPI(
    title="NepalVoice API",
    description="Nepali (plus Hindi, English, Bengali) text-to-speech with neural voices.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["x-voice-id", "x-voice-label", "x-engine-used", "x-fallback-from"],
)


def resolve_voice(language_code: str, voice_id: Optional[str]):
    lang = VOICES.get(language_code)
    if lang is None:
        return None, None
    voices = lang["voices"]
    voice = next((v for v in voices if v["id"] == voice_id), None)
    if voice is None:
        voice = next((v for v in voices if v.get("default")), None) or voices[0]
    return lang, voice


def info_payload() -> dict[str, Any]:
    return {
        "endpoint": "POST /api/tts",
        "body": {
            "text": "string (required)",
            "language": "ne | hi | en | bn",
            "voiceId": "optional voice id",
        },
        "languages": [
            {
                "code": lang["code"],
                "voices": [
                    {"id": v["id"], "engine": v["engine"], "default": bool(v.get("default"))}
                    for v in lang["voices"]
                ],
            }
            for lang in VOICES.values()
        ],
        "docs": "/api-reference",
    }


def error(status: int, message: str, **extra: Any) -> JSONResponse:
    return JSONResponse({"error": message, **extra}, status_code=status)


# ---------------------------------------------------------------- synthesis

async def synth_edge_once(voice: str, text: str) -> bytes:
    com = Communicate(text, voice)
    chunks: list[bytes] = []
    async for chunk in com.stream():
        if chunk["type"] == "audio":
            chunks.append(chunk["data"])
    if not chunks:
        raise RuntimeError("edge-tts produced no audio")
    return b"".join(chunks)


async def synth_edge(voice: str, text: str) -> bytes:
    # The Microsoft endpoint occasionally closes the connection (close code
    # 1006) on the first attempt — retry once after a short backoff.
    try:
        return await asyncio.wait_for(synth_edge_once(voice, text), timeout=EDGE_TIMEOUT_S)
    except Exception:
        await asyncio.sleep(0.8)
        return await asyncio.wait_for(synth_edge_once(voice, text), timeout=EDGE_TIMEOUT_S)


def _gtts_sync(lang: str, text: str) -> bytes:
    from gtts import gTTS

    buf = io.BytesIO()
    gTTS(text=text, lang=lang).write_to_fp(buf)
    return buf.getvalue()


async def synth_gtts(lang: str, text: str) -> bytes:
    return await asyncio.wait_for(run_in_threadpool(_gtts_sync, lang, text), timeout=GTTS_TIMEOUT_S)


async def synthesize(text: str, language_code: str, voice_id: Optional[str]):
    """Returns (audio_bytes, voice, engine_used, fallback_from). Raises RuntimeError."""
    lang, voice = resolve_voice(language_code, voice_id)
    if lang is None:
        supported = list(VOICES.keys())
        raise KeyError(f'unknown language "{language_code}" (supported: {", ".join(supported)})')

    # Developers may pass any raw Microsoft voice name (e.g. "ne-NP-SagarNeural").
    if voice_id and voice_id.endswith("Neural"):
        voice = {**voice, "voice": voice_id, "engine": "edge"}

    # Fallback chain — mirrors the documented contract:
    #   edge voice: edge (with retry) -> gTTS
    #   gtts voice: gTTS -> edge
    if voice["engine"] == "edge":
        chain = [("edge", voice["voice"], f"edge {voice['voice']}"),
                 ("gtts", lang["code"], "gtts fallback")]
    else:
        chain = [("gtts", voice["voice"], f"gtts {voice['voice']}"),
                 ("edge", EDGE_FALLBACK[lang["code"]], "edge fallback")]

    errors: list[str] = []
    for engine, param, label in chain:
        try:
            audio = await synth_edge(param, text) if engine == "edge" else await synth_gtts(param, text)
            fallback_from = None if engine == voice["engine"] else voice["engine"]
            return audio, voice, engine, fallback_from
        except Exception as exc:  # noqa: BLE001 — engines fail in many ways
            errors.append(f"{label}: {exc}")

    raise RuntimeError(f"all speech engines failed for {lang['name']}: " + " | ".join(errors))


def audio_response(audio: bytes, voice: dict, engine_used: str, fallback_from: Optional[str]) -> Response:
    headers = {
        "cache-control": "no-store",
        "x-voice-id": voice["id"],
        "x-voice-label": voice["label"],
        "x-engine-used": engine_used,
        "access-control-expose-headers": "x-voice-id, x-voice-label, x-engine-used, x-fallback-from",
    }
    if fallback_from:
        headers["x-fallback-from"] = fallback_from
    return Response(content=audio, media_type="audio/mpeg", headers=headers)


async def handle_tts(text: Optional[str], language: Optional[str], voice_id: Optional[str]):
    if not text or not text.strip():
        return error(400, "text is required", docs="/api-reference")
    text = text.strip()
    if len(text) > MAX_TEXT_CHARS:
        return error(413, f"text too long — max {MAX_TEXT_CHARS} characters")

    language_code = language or "ne"
    if language_code not in VOICES:
        return error(400, f'unknown language "{language_code}"',
                     supported=list(VOICES.keys()))

    try:
        audio, voice, engine_used, fallback_from = await synthesize(text, language_code, voice_id)
    except KeyError as exc:
        return error(400, str(exc.args[0] if exc.args else exc))
    except Exception as exc:  # noqa: BLE001
        detail = str(exc)
        first = detail.split(" | ")[0]
        msg = first.split(": ", 1)[0] if ": " in first else detail
        return error(502, msg[:300], detail=detail[:800])

    return audio_response(audio, voice, engine_used, fallback_from)


# ------------------------------------------------------------------ routes
# Both path spellings are registered because Vercel may hand the ASGI app
# either the full request path ("/api/tts") or the function-relative one ("/").


@app.post("/api/tts")
@app.post("/")
async def tts_post(request: Request):
    try:
        raw = await request.json()
        if not isinstance(raw, dict):
            raise ValueError("body must be a JSON object")
    except Exception:  # noqa: BLE001
        return error(400, "invalid JSON body")

    return await handle_tts(raw.get("text"), raw.get("language"), raw.get("voiceId"))


@app.get("/api/tts")
@app.get("/")
async def tts_get(
    text: Optional[str] = Query(default=None),
    language: Optional[str] = Query(default=None),
    voiceId: Optional[str] = Query(default=None),
):
    if not text:
        return info_payload()
    return await handle_tts(text, language, voiceId)
