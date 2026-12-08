"use client";

import { useEffect, useRef, useState } from "react";
import { VizCanvas } from "./VizCanvas";
import { useAudioViz } from "./useAudioViz";
import type { RefObject } from "react";

function LevelMeter({ levelRef }: { levelRef: RefObject<number> }) {
  const fillRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (fillRef.current) {
        fillRef.current.style.width = `${Math.round((levelRef.current ?? 0) * 100)}%`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [levelRef]);
  return (
    <div className="meter" aria-hidden="true">
      <div className="meter-fill" ref={fillRef} />
    </div>
  );
}

export function VizClient({
  title,
  sampleLabel,
}: {
  title: string;
  sampleLabel: string;
}) {
  const viz = useAudioViz();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [sampleState, setSampleState] = useState<
    "idle" | "loading" | "playing" | "error"
  >("idle");
  const [sampleError, setSampleError] = useState<string | null>(null);

  const playSample = async () => {
    setSampleError(null);
    setSampleState("loading");
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: "नमस्ते! म तपाईंको आवाजसँगै नाच्छु। बोल्नुहोस्, म पनि उफ्रिरहेको छु।",
          language: "ne",
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? `request failed (${res.status})`);
      }
      const blob = await res.blob();
      const el = audioRef.current!;
      el.src = URL.createObjectURL(blob);
      viz.stopMic();
      viz.attachAudioEl(el);
      await el.play();
      setSampleState("playing");
      el.onended = () => setSampleState("idle");
    } catch (err) {
      setSampleState("error");
      setSampleError(String((err as Error).message ?? err));
    }
  };

  const stopSample = () => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setSampleState("idle");
  };

  const enableMic = () => {
    stopSample();
    void viz.startMic();
  };

  return (
    <>
      {/* stage */}
      <section className="band band-dark">
        <div className="container">
          <div className="viz-stage">
            <VizCanvas
              variant={title === "Pulse Wave" ? "wave" : "orb"}
              analyserRef={viz.analyserRef}
              levelRef={viz.levelRef}
            />
            <div className="viz-hud">
              <span className="hud-pill">
                <span className={`hud-dot${viz.running ? " live" : ""}`} />
                {viz.mode === "mic"
                  ? "Microphone — live"
                  : viz.mode === "audio"
                    ? "Audio playback"
                    : "Idle — enable the mic or play a sample"}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, maxWidth: 280 }}>
                <LevelMeter levelRef={viz.levelRef} />
              </div>
            </div>
          </div>

          <div className="viz-controls" style={{ marginTop: 24 }}>
            {viz.mode === "mic" ? (
              <button className="btn btn-inverse" onClick={viz.stopMic}>
                Stop microphone
              </button>
            ) : (
              <button className="btn btn-inverse" onClick={enableMic}>
                Enable microphone
              </button>
            )}
            {sampleState === "playing" ? (
              <button className="btn btn-secondary-inverse" onClick={stopSample}>
                Stop sample
              </button>
            ) : (
              <button
                className="btn btn-secondary-inverse"
                onClick={playSample}
                disabled={sampleState === "loading"}
              >
                {sampleState === "loading" ? "Generating…" : sampleLabel}
              </button>
            )}
            {viz.error ? (
              <span className="error-note" style={{ color: "#ffb4a6" }}>
                {viz.error}
              </span>
            ) : null}
            {sampleError ? (
              <span className="error-note" style={{ color: "#ffb4a6" }}>
                {sampleError}
              </span>
            ) : null}
          </div>
        </div>
      </section>

      {/* explanation */}
      <section className="band band-white">
        <div className="container">
          <div className="grid-2">
            <div className="stack-md">
              <h2 className="heading-lg">How it reacts</h2>
              <p className="body-loose">
                The stage listens through the Web Audio{" "}
                <span className="code-inline">AnalyserNode</span>. When the
                microphone is enabled it reads your voice in real time; when a
                sample plays, the generated audio itself is routed through the
                analyser, so the same {title.toLowerCase()} animation pulses to
                the Nepali voice. Nothing is recorded or uploaded — the audio
                exists only inside your browser tab.
              </p>
            </div>
            <div className="stat-panel stack-sm">
              <div className="heading-sm" style={{ marginBottom: 0 }}>
                If nothing moves
              </div>
              <p className="body-loose">
                1. Microphone permission must be allowed for this site — check
                the icon in the address bar.
                <br />
                2. The page must be served over HTTPS (or localhost).
                <br />
                3. Some browsers start audio hardware only after a click — that
                is why every control here is an explicit button.
                <br />
                4. Still flat? Play the sample: it proves the visualizer works
                even without a microphone.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* hidden audio element routed through the analyser */}
      <audio ref={audioRef} hidden />
    </>
  );
}
