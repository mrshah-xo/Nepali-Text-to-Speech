import { VizClient } from "@/components/viz/VizClient";

export const metadata = { title: "ORB Pulse — NepalVoice" };

export default function OrbPage() {
  return (
    <>
      <section className="band band-warm hero">
        <div className="container">
          <p className="kicker" style={{ color: "var(--primary)" }}>
            Visualizer 2 of 2
          </p>
          <h1 className="display-serif">ORB Pulse</h1>
          <hr className="hero-rule" />
          <p className="lead" style={{ maxWidth: 720 }}>
            A breathing orb that swells with every sound. Speak into the
            microphone and the gold core answers you — or fire the Nepali
            sample and let the orb do the talking.
          </p>
        </div>
      </section>
      <VizClient title="ORB Pulse" sampleLabel="Play Nepali sample" />
    </>
  );
}
