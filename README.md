# NepalVoice — Nepali Text-to-Speech

Developer-first Nepali TTS platform. Natural neural voices by default,
open REST API, real-time audio visualizers. **No quotas, no registration
during the testing phase.**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmrshah-xo%2FNepali-Text-to-Speech)

## Stack

- Next.js 16 (App Router) + React 19 — studio, visualizers, developer docs
- `POST /api/tts` runs as a **Python serverless function** (`api/tts.py`, FastAPI) with two keyless engines:
  - **edge-tts** — Microsoft neural voices (`ne-NP-SagarNeural`, `ne-NP-HemkalaNeural`, …) — the default, natural
  - **gTTS** — Google voices (the engine behind the Sukuna robot's smooth Nepali) — automatic fallback
- Per-request fallback chain, reported through `x-engine-used` / `x-fallback-from` headers
- The robotic espeak engine is fully retired — every voice is natural

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Studio — pick language + voice, generate, play, download |
| `/wave` | Pulse Wave — mic/playback reactive oscilloscope |
| `/orb` | ORB Pulse — mic/playback reactive pulsing orb |
| `/api-reference` | Developer docs + API key guide |

## API

```bash
curl -X POST https://your-app.vercel.app/api/tts \
  -H "content-type: application/json" \
  -d '{"text":"नमस्ते दोस्त!","language":"ne"}' \
  --output hello.mp3
```

- `GET /api/languages` — voice catalogue (JSON)
- `GET /api/tts?text=नमस्ते&language=ne` — paste into a browser to listen
- `POST /api/tts` — `{ text, language, voiceId? }` → `audio/mpeg`
- No key required while testing. See `/api-reference` for the full contract.

## Develop

```bash
npm install
npm run dev          # serves the UI on localhost:3000
```

The speech endpoint is a Vercel Python function, so plain `npm run dev`
serves the interface without `/api/tts`. To run the whole thing locally
(UI + speech), use the Vercel CLI:

```bash
npm i -g vercel
vercel dev           # runs Next.js + the Python function together
```

## Deploy (Vercel)

1. Import `mrshah-xo/Nepali-Text-to-Speech` at [vercel.com/new](https://vercel.com/new) and hit **Deploy** — zero environment variables needed.
2. Every push to `main` redeploys automatically.

How it works on Vercel:

- The Next.js app builds zero-config; Python 3.12 is pinned in `.python-version`.
- `api/tts.py` becomes the `/api/tts` serverless function; its dependencies
  come from `api/requirements.txt` (edge-tts 7.4.2 + gTTS + FastAPI — no keys).
- Functions may run up to 300 s (Fluid compute default), ample for the
  5,000-character request limit.

## Design

The front end implements the Oracle design language from
`oracle.DESIGN.md`: six-rung warm neutral ladder, charcoal actions,
red wordmark, Georgia display serif, a single gold rule, no shadows.
