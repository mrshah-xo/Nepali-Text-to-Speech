"use client";

import { useEffect, useState } from "react";

/*
 * Docs code examples always show the origin of the deployment you are
 * actually viewing — production, a Vercel preview URL, or localhost —
 * so every snippet is copy-paste ready with no manual find-and-replace.
 *
 * SSR renders FALLBACK_ORIGIN (the production domain) so the static HTML
 * is already runnable even with JavaScript disabled; after mount the hook
 * swaps in window.location.origin when the viewer is on another domain.
 * The first client render uses the same fallback as the server HTML, so
 * hydration stays clean.
 */
const FALLBACK_ORIGIN = "https://nepali-tts-dev.vercel.app";

export function useApiOrigin(): string {
  const [origin, setOrigin] = useState(FALLBACK_ORIGIN);
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);
  return origin;
}

/* ---------- POST /api/tts — cURL ---------- */

export function TtsCurlBlock() {
  const origin = useApiOrigin();
  return (
    <pre className="code-block">{`curl -X POST ${origin}/api/tts \\
  -H "content-type: application/json" \\
  -d '{"text":"नमस्ते, तपाईंलाई कस्तो छ?","language":"ne","voiceId":"ne-sagar"}' \\
  --output speech.mp3

# response headers tell you what spoke:
#   x-voice-id:      ne-sagar
#   x-engine-used:   edge        (edge | gtts)
#   x-fallback-from: gtts        (present only if a fallback served the audio)`}</pre>
  );
}

/* ---------- POST /api/tts — JavaScript / TypeScript ---------- */

export function TtsJsBlock() {
  const origin = useApiOrigin();
  return (
    <pre className="code-block">{`// JavaScript / TypeScript — works in Node 18+, browsers, and edge runtimes
const res = await fetch("${origin}/api/tts", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    text: "नमस्ते, तपाईंलाई कस्तो छ?",
    language: "ne",          // ne | hi | en | bn
    voiceId: "ne-sagar",     // optional — defaults to the best voice
  }),
});

if (!res.ok) {
  const { error, detail } = await res.json();
  throw new Error(\`\${error}\${detail ? ": " + detail : ""}\`);
}

const engine = res.headers.get("x-engine-used"); // transparency
const audio = Buffer.from(await res.arrayBuffer());
// audio is audio/mpeg (neural or Google voice)`}</pre>
  );
}

/* ---------- POST /api/tts — Python ---------- */

export function TtsPythonBlock() {
  const origin = useApiOrigin();
  return (
    <pre className="code-block">{`# Python
import requests

res = requests.post(
    "${origin}/api/tts",
    json={
        "text": "नमस्ते, तपाईंलाई कस्तो छ?",
        "language": "ne",
        "voiceId": "ne-sagar",
    },
    timeout=120,
)
res.raise_for_status()

print("engine:", res.headers.get("x-engine-used"))
with open("speech.mp3", "wb") as f:
    f.write(res.content)`}</pre>
  );
}

/* ---------- GET /api/languages ---------- */

export function LanguagesBlock() {
  const origin = useApiOrigin();
  return (
    <pre className="code-block">{`curl ${origin}/api/languages

# → { "languages": [ { "code": "ne", "voices": [
#       { "id": "ne-sagar",  "engine": "edge",  "default": true },
#       { "id": "ne-hemkala","engine": "edge" },
#       { "id": "ne-google", "engine": "gtts" } ] }, ... ] }

# quick listen — paste this straight into a browser:
# ${origin}/api/tts?text=नमस्ते&language=ne`}</pre>
  );
}

/* ---------- home-page teaser curl ---------- */

export function HomeCurlBlock() {
  const origin = useApiOrigin();
  return (
    <pre className="code-block" style={{ margin: 0 }}>{`curl -X POST ${origin}/api/tts \\
  -H "content-type: application/json" \\
  -d '{"text":"नमस्ते दोस्त!","language":"ne"}' \\
  --output hello.mp3`}</pre>
  );
}
