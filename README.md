# NepalVoice — Nepali Text-to-Speech

Developer-first Nepali TTS platform. Natural neural voices by default,
open REST API, real-time audio visualizers. **No quotas, no registration
during the testing phase.**

## Stack

- Next.js 16 (App Router, standalone output) + React 19
- Python speech engines spawned per request:
  - **edge-tts** — Microsoft neural voices (`ne-NP-SagarNeural`, `ne-NP-HemkalaNeural`, …) — the default, natural
  - **gTTS** — Google voices (the engine behind the Sukuna robot's smooth Nepali)
  - **espeak-ng** — offline fallback (Bengali only; robotic on purpose)
- Fallback chain per request with `x-engine-used` / `x-fallback-from` headers

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Studio — pick language + voice, generate, play, download |
| `/wave` | Pulse Wave — mic/playback reactive oscilloscope |
| `/orb` | ORB Pulse — mic/playback reactive pulsing orb |
| `/api-reference` | Developer docs + API key guide |

## API

```bash
curl -X POST http://localhost:3000/api/tts \
  -H "content-type: application/json" \
  -d '{"text":"नमस्ते दोस्त!","language":"ne"}' \
  --output hello.mp3
```

- `GET /api/languages` — voice catalogue
- `POST /api/tts` — `{ text, language, voiceId? }` → `audio/mpeg` | `audio/wav`
- No key required while testing. See `/api-reference` for the full contract.

## Develop

```bash
npm install
pip3 install gTTS edge-tts        # speech engines for local dev
npm run dev
```

## Deploy (zcode-site)

```bash
npm run build
bash /home/z/my-project/scripts/assemble_stage.sh   # builds .zcode-site/stage
# then: zcode-site check / deploy
```

The stage vendors the Python wheels (`vendor/`), ships a Debian bookworm
`espeak-ng` with its full library closure (`espeak/`, `bin/espeak-ng`
wrapper) and starts with `start.sh` (0.0.0.0:3000).

## Design

The front end implements the Oracle design language from
`oracle.DESIGN.md`: six-rung warm neutral ladder, charcoal actions,
red wordmark, Georgia display serif, a single gold rule, no shadows.
