#!/usr/bin/env python3
"""Unified TTS CLI: reads text on stdin, writes audio to --out.

Engines:
  gtts   — Google Translate TTS (smooth Nepali/Hindi/English/Bengali, no key)
  edge   — Microsoft Edge neural voices (needs network)
  espeak — offline espeak-ng (basic, robotic; last-resort fallback)

Usage:
  echo "नमस्ते" | python3 tts_cli.py gtts --lang ne --out /tmp/a.mp3
  echo "नमस्ते" | python3 tts_cli.py edge --voice ne-NP-SagarNeural --out /tmp/a.mp3
  echo "नमस्ते" | python3 tts_cli.py espeak --voice ne --out /tmp/a.wav
"""
import argparse
import asyncio
import sys


def synth_gtts(text: str, lang: str, out: str, slow: bool = False) -> None:
    from gtts import gTTS
    tts = gTTS(text=text, lang=lang, slow=slow)
    tts.save(out)


def synth_edge(text: str, voice: str, out: str) -> None:
    import edge_tts

    async def run() -> None:
        communicate = edge_tts.Communicate(text, voice)
        await communicate.save(out)

    asyncio.run(run())


def synth_espeak(text: str, voice: str, out: str) -> None:
    import shutil
    import subprocess
    import tempfile

    bin_path = shutil.which("espeak-ng") or "espeak-ng"
    with tempfile.NamedTemporaryFile("w", suffix=".txt", encoding="utf-8") as tf:
        tf.write(text)
        tf.flush()
        subprocess.run(
            [bin_path, "-v", voice, "-s", "150", "-p", "40",
             "-f", tf.name, "-w", out],
            check=True, timeout=120,
            stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
        )


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("engine", choices=["gtts", "edge", "espeak"])
    ap.add_argument("--lang", default="ne", help="gTTS language code")
    ap.add_argument("--voice", default=None, help="edge voice name / espeak voice")
    ap.add_argument("--out", required=True)
    ap.add_argument("--slow", action="store_true", help="gTTS slow mode")
    args = ap.parse_args()

    text = sys.stdin.read().strip()
    if not text:
        print("empty text", file=sys.stderr)
        return 2

    try:
        if args.engine == "gtts":
            synth_gtts(text, args.lang, args.out, args.slow)
        elif args.engine == "edge":
            synth_edge(text, args.voice or "ne-NP-SagarNeural", args.out)
        else:
            synth_espeak(text, args.voice or "ne", args.out)
    except Exception as exc:  # surfaced to the API route as detail
        print(f"{type(exc).__name__}: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
