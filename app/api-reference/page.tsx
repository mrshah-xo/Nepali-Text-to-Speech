import Link from "next/link";

export const metadata = { title: "API Reference — NepalVoice" };

const CODE_BLOCKS: Record<string, string> = {
  curl: `# replace your-app with your Vercel deployment domain
curl -X POST https://your-app.vercel.app/api/tts \\
  -H "content-type: application/json" \\
  -d '{"text":"नमस्ते, तपाईंलाई कस्तो छ?","language":"ne","voiceId":"ne-sagar"}' \\
  --output speech.mp3

# response headers tell you what spoke:
#   x-voice-id:      ne-sagar
#   x-engine-used:   edge        (edge | gtts)
#   x-fallback-from: gtts        (present only if a fallback served the audio)`,
  js: `// JavaScript / TypeScript — works in Node 18+, browsers, and edge runtimes
// (replace your-app with your Vercel deployment domain)
const res = await fetch("https://your-app.vercel.app/api/tts", {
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
// audio is audio/mpeg (neural or Google voice)`,
  py: `# Python (replace your-app with your Vercel deployment domain)
import requests

res = requests.post(
    "https://your-app.vercel.app/api/tts",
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
    f.write(res.content)`,
};

function CodeCard({ id, title }: { id: keyof typeof CODE_BLOCKS; title: string }) {
  return (
    <div className="stack-sm">
      <div className="label" style={{ fontWeight: 700 }}>
        {title}
      </div>
      <pre className="code-block">{CODE_BLOCKS[id]}</pre>
    </div>
  );
}

export default function ApiReferencePage() {
  return (
    <>
      <section className="band band-warm hero">
        <div className="container">
          <p className="kicker" style={{ color: "var(--primary)" }}>
            Developer documentation
          </p>
          <h1 className="display-serif">API Reference</h1>
          <hr className="hero-rule" />
          <p className="lead" style={{ maxWidth: 760 }}>
            One endpoint, four languages, natural voices. During the testing
            phase the API is open — no NepalVoice key, no quota, no
            registration. Take your API keys for the premium engines below.
          </p>
        </div>
      </section>

      {/* endpoint */}
      <section className="band band-white">
        <div className="container stack-lg">
          <div className="stack-sm">
            <h2 className="heading-lg">POST /api/tts</h2>
            <p className="body-loose">
              Converts text to speech. The{" "}
              <span className="code-inline">language</span> defaults to{" "}
              <span className="code-inline">ne</span> (Nepali) and{" "}
              <span className="code-inline">voiceId</span> defaults to the
              best natural voice for that language. Returns raw audio bytes,
              ready for an <span className="code-inline">&lt;audio&gt;</span>{" "}
              element, a file, or a robot speaker.
            </p>
          </div>

          <div className="card">
            <div className="heading-sm" style={{ marginBottom: 16 }}>
              Request body
            </div>
            <div className="table-scroll">
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ textAlign: "left" }}>
                  {["field", "type", "required", "notes"].map((h) => (
                    <th
                      key={h}
                      className="caption"
                      style={{
                        fontWeight: 600,
                        padding: "10px 12px",
                        background: "var(--canvas-tint)",
                        borderBottom: "1px solid var(--hairline)",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["text", "string", "yes", "1 – 5,000 characters, trimmed"],
                  [
                    "language",
                    "string",
                    "no",
                    'ne (default) · hi · en · bn',
                  ],
                  [
                    "voiceId",
                    "string",
                    "no",
                    "voice id from /api/languages — default voice used when omitted",
                  ],
                ].map(([f, t, r, n]) => (
                  <tr key={f}>
                    <td className="mono" style={{ padding: "10px 12px", borderBottom: "1px solid var(--hairline)" }}>{f}</td>
                    <td className="mono" style={{ padding: "10px 12px", borderBottom: "1px solid var(--hairline)" }}>{t}</td>
                    <td style={{ padding: "10px 12px", borderBottom: "1px solid var(--hairline)" }}>{r}</td>
                    <td style={{ padding: "10px 12px", borderBottom: "1px solid var(--hairline)" }}>{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>

          <div className="card stack-sm">
            <div className="heading-sm" style={{ marginBottom: 0 }}>
              Response headers
            </div>
            <p className="body-loose" style={{ margin: 0 }}>
              <span className="code-inline">content-type</span>{" "}
              <span className="mono">audio/mpeg</span> ·{" "}
              <span className="code-inline">x-voice-id</span> ·{" "}
              <span className="code-inline">x-engine-used</span> (edge | gtts)
              · <span className="code-inline">x-fallback-from</span>{" "}
              (only when your requested engine failed and a fallback answered).
              Errors return JSON with <span className="code-inline">error</span>{" "}
              and <span className="code-inline">detail</span>.
            </p>
          </div>

          <div className="grid-2">
            <CodeCard id="curl" title="cURL" />
            <CodeCard id="js" title="JavaScript / TypeScript" />
            <CodeCard id="py" title="Python" />
            <div className="stack-sm">
              <div className="label" style={{ fontWeight: 700 }}>
                GET /api/languages
              </div>
              <pre className="code-block">{`curl https://your-app.vercel.app/api/languages

# → { "languages": [ { "code": "ne", "voices": [
#       { "id": "ne-sagar",  "engine": "edge",  "default": true },
#       { "id": "ne-hemkala","engine": "edge" },
#       { "id": "ne-google", "engine": "gtts" } ] }, ... ] }

# quick listen — paste this straight into a browser:
# https://your-app.vercel.app/api/tts?text=नमस्ते&language=ne`}</pre>
            </div>
          </div>
        </div>
      </section>

      {/* voices table */}
      <section className="band band-soft">
        <div className="container stack-lg">
          <h2 className="heading-lg">Voice catalogue</h2>
          <div className="grid-2">
            {[
              {
                lang: "Nepali · नेपाली",
                rows: [
                  ["ne-sagar", "Sagar — male, Microsoft neural", "default"],
                  ["ne-hemkala", "Hemkala — female, Microsoft neural", ""],
                  ["ne-google", "Google Nepali — the Sukuna robot voice", ""],
                ],
              },
              {
                lang: "Hindi · हिन्दी",
                rows: [
                  ["hi-madhur", "Madhur — male, Microsoft neural", "default"],
                  ["hi-swara", "Swara — female, Microsoft neural", ""],
                  ["hi-google", "Google Hindi", ""],
                ],
              },
              {
                lang: "English",
                rows: [
                  ["en-christopher", "Christopher — male, Microsoft neural", "default"],
                  ["en-google", "Google English", ""],
                ],
              },
              {
                lang: "Bengali · বাংলা",
                rows: [
                  ["bn-nabanita", "Nabanita — female, Microsoft neural", "default"],
                  ["bn-bashkar", "Bashkar — male, Microsoft neural", ""],
                  ["bn-google", "Google Bengali", ""],
                ],
              },
            ].map((g) => (
              <div className="card" key={g.lang}>
                <div className="heading-sm" style={{ marginBottom: 12 }}>
                  {g.lang}
                </div>
                <div className="stack-sm">
                  {g.rows.map(([id, desc, badge]) => (
                    <div
                      key={id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        alignItems: "baseline",
                        borderBottom: "1px solid var(--hairline)",
                        paddingBottom: 8,
                      }}
                    >
                      <span className="mono" style={{ fontSize: 13 }}>{id}</span>
                      <span className="caption" style={{ flex: 1, textAlign: "right" }}>
                        {desc}
                        {badge ? ` · ${badge}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* api keys guide */}
      <section className="band band-tint">
        <div className="container stack-lg">
          <h2 className="heading-lg">About API keys</h2>
          <div className="grid-2">
            <div className="card stack-sm">
              <div className="heading-sm" style={{ marginBottom: 0 }}>
                1 · NepalVoice — open during testing
              </div>
              <p className="body-loose" style={{ margin: 0 }}>
                No key is needed. Quotas and registration are switched off
                while the platform is in testing; when limits return, keys will
                be issued from this page and every request will carry{" "}
                <span className="code-inline">Authorization: Bearer nv_…</span>.
                The response contract above will not change.
              </p>
            </div>
            <div className="card stack-sm">
              <div className="heading-sm" style={{ marginBottom: 0 }}>
                2 · The engines behind it — bring your own keys
              </div>
              <p className="body-loose" style={{ margin: 0 }}>
                NepalVoice routes each request through two open speech
                services, so your project can use the identical stack with your
                own accounts:{" "}
                <span className="body-strong">Microsoft Azure Neural TTS</span>{" "}
                (the Sagar/Hemkala/Madhur voices — free tier at{" "}
                <a className="link-inline" href="https://azure.microsoft.com/free/" target="_blank" rel="noreferrer">
                  azure.microsoft.com/free
                </a>
                ) and{" "}
                <span className="body-strong">Google Translate voices</span>{" "}
                via gTTS (no key, the same engine the Sukuna robot used for its
                smooth Nepali). For studio-grade control add{" "}
                <span className="body-strong">ElevenLabs</span> — create a key
                at{" "}
                <a className="link-inline" href="https://elevenlabs.io/app/settings/api-keys" target="_blank" rel="noreferrer">
                  elevenlabs.io → API keys
                </a>{" "}
                and call{" "}
                <span className="code-inline">
                  POST https://api.elevenlabs.io/v1/text-to-speech/&#123;voice_id&#125;
                </span>{" "}
                with{" "}
                <span className="code-inline">xi-api-key</span> header and{" "}
                <span className="code-inline">model_id: eleven_multilingual_v2</span>.
                Keep keys in <span className="code-inline">.env</span> — never in git.
              </p>
            </div>
            <div className="card stack-sm">
              <div className="heading-sm" style={{ marginBottom: 0 }}>
                3 · Environment variables this deployment uses
              </div>
              <pre className="code-block" style={{ margin: 0 }}>
{`# server-side (NepalVoice backend)
# none required: edge-tts + gTTS need no keys

# your own project, if you add ElevenLabs
ELEVENLABS_API_KEY=sk_…   # keep in .env, never commit
ELEVENLABS_VOICE_ID=VR6AewLTigWG4xSOukaG`}
              </pre>
            </div>
            <div className="card stack-sm">
              <div className="heading-sm" style={{ marginBottom: 0 }}>
                4 · Agent / robot integration
              </div>
              <p className="body-loose" style={{ margin: 0 }}>
                The Sukuna robot (Robotic_Head repo) can call this API the same
                way its desktop app does — send{" "}
                <span className="code-inline">POST /api/tts</span> per sentence,
                then play the returned bytes through the robot&apos;s audio
                pipeline. Sentence-by-sentence requests (split on{" "}
                <span className="code-inline">। ! ? .</span>) keep latency low
                and match the robot&apos;s jaw-servo timing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* forest CTA */}
      <section className="band band-forest">
        <div className="container" style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2 className="heading-lg" style={{ marginBottom: 8 }}>
              Ready to build?
            </h2>
            <p className="body-loose" style={{ margin: 0 }}>
              Test every voice in the studio, then ship the API into your
              project today.
            </p>
          </div>
          <div className="viz-controls">
            <Link className="btn btn-inverse" href="/">
              Open the studio
            </Link>
            <a
              className="btn btn-secondary-inverse"
              href="https://github.com/mrshah-xo/Nepali-Text-to-Speech"
              target="_blank"
              rel="noreferrer"
            >
              Source on GitHub
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
