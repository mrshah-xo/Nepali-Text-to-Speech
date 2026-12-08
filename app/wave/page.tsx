import { VizClient } from "@/components/viz/VizClient";

export const metadata = { title: "Pulse Wave — NepalVoice" };

export default function WavePage() {
  return (
    <>
      <section className="band band-warm hero">
        <div className="container">
          <p className="kicker" style={{ color: "var(--primary)" }}>
            Visualizer 1 of 2
          </p>
          <h1 className="display-serif">Pulse Wave</h1>
          <hr className="hero-rule" />
          <p className="lead" style={{ maxWidth: 720 }}>
            A live oscilloscope for your voice. Enable the microphone and watch
            the gold waveform trace every syllable you speak — or play the
            Nepali sample and watch it dance on its own.
          </p>
        </div>
      </section>
      <VizClient title="Pulse Wave" sampleLabel="Play Nepali sample" />
    </>
  );
}
