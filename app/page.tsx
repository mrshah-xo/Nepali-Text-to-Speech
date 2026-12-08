import Link from "next/link";
import { StudioClient } from "@/components/studio/StudioClient";
import { LANGUAGES } from "@/lib/voices";

export const dynamic = "force-static";

export default function StudioPage() {
  return (
    <>
      {/* hero band */}
      <section className="band band-warm hero">
        <div className="container">
          <p className="kicker" style={{ color: "var(--primary)" }}>
            NepalVoice · text-to-speech platform
          </p>
          <h1 className="display-serif">
            Nepali speech that finally sounds human.
          </h1>
          <hr className="hero-rule" />
          <p className="lead" style={{ maxWidth: 720 }}>
            Type Nepali, press one button, and hear a natural neural voice — no
            sign-up, no quota, no API key needed. Then take the same open REST
            API into your own project.
          </p>
          <div className="viz-controls" style={{ marginTop: 32 }}>
            <a className="btn btn-primary btn-lg" href="#studio">
              Open the studio
            </a>
            <Link className="btn btn-secondary btn-lg" href="/api-reference">
              Read the API docs
            </Link>
          </div>
        </div>
      </section>

      {/* studio band */}
      <section className="band band-white" id="studio">
        <div className="container">
          <h2 className="heading-xl">The studio</h2>
          <p className="body-loose" style={{ maxWidth: 720, marginBottom: 32 }}>
            Four languages, natural voices by default. Pick a voice, paste your
            text, generate. The engine badge under the player always tells you
            exactly which service produced the audio.
          </p>
          <StudioClient languages={LANGUAGES} />
        </div>
      </section>

      {/* teal stat strip */}
      <section className="band band-teal">
        <div className="container-inner">
          <div className="grid-3">
            {[
              {
                n: "2 neural",
                t: "Nepali voices",
                d: "Sagar and Hemkala — real Microsoft neural voices for नेपाली, no robotic fallback.",
              },
              {
                n: "4 languages",
                t: "Nepali first",
                d: "Nepali, Hindi, English and Bengali — each with natural voices and a sample text.",
              },
              {
                n: "0 limits",
                t: "while testing",
                d: "Quotas and registration are switched off for now. Convert as much as you need.",
              },
            ].map((s) => (
              <div key={s.t}>
                <div className="heading-lg" style={{ marginBottom: 8 }}>
                  {s.n}
                </div>
                <div className="label" style={{ fontWeight: 700, marginBottom: 8 }}>
                  {s.t}
                </div>
                <p className="body-loose" style={{ margin: 0 }}>
                  {s.d}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* forest developer band */}
      <section className="band band-forest">
        <div className="container">
          <div className="grid-2" style={{ alignItems: "center" }}>
            <div className="stack-md">
              <h2 className="heading-xl" style={{ marginBottom: 0 }}>
                Build with the NepalVoice API
              </h2>
              <p className="body-loose">
                One POST request returns audio bytes. Wire it into your app,
                your robot, your school project — the same engine that powers
                this studio, open to every developer.
              </p>
            </div>
            <div className="stack-md">
              <pre className="code-block" style={{ margin: 0 }}>
{`# replace your-app with your Vercel deployment domain
curl -X POST https://your-app.vercel.app/api/tts \\
  -H "content-type: application/json" \\
  -d '{"text":"नमस्ते दोस्त!","language":"ne"}' \\
  --output hello.mp3`}
              </pre>
              <div>
                <Link className="btn btn-inverse" href="/api-reference">
                  Get the API keys guide
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
