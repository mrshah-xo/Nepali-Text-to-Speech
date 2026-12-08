"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VizMode = "none" | "mic" | "audio";

interface AudioContextWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

/**
 * Shared Web Audio plumbing for the Pulse Wave / ORB Pulse visualizers.
 *
 * Fixes over the previous implementation:
 *  - AudioContext is created AND resumed inside the click handler (user
 *    gesture), which is required by every modern browser.
 *  - The mic analyser is never connected to the destination (no feedback),
 *    while the <audio> playback path IS connected so the sample is audible.
 *  - The MediaElementSource is created once per element and reused.
 *  - Permission denial / insecure context are surfaced as readable errors.
 */
export function useAudioViz() {
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const elSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const levelRef = useRef(0);

  const [mode, setMode] = useState<VizMode>("none");
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const ensureCtx = useCallback((): AnalyserNode => {
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ||
        (window as AudioContextWindow).webkitAudioContext;
      if (!AC) throw new Error("Web Audio is not supported in this browser");
      ctxRef.current = new AC();
      const analyser = ctxRef.current.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.75;
      analyserRef.current = analyser;
    }
    if (ctxRef.current.state === "suspended") {
      void ctxRef.current.resume();
    }
    return analyserRef.current!;
  }, []);

  /** level metering loop — RMS of the time-domain signal, smoothed */
  const startMeter = useCallback(() => {
    if (rafRef.current !== null) return;
    const analyser = analyserRef.current!;
    const buf = new Uint8Array(analyser.fftSize);
    let smooth = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / buf.length);
      const scaled = Math.min(1, rms * 3.2); // perceptual boost
      smooth = scaled > smooth ? smooth * 0.6 + scaled * 0.4 : smooth * 0.92 + scaled * 0.08;
      levelRef.current = smooth;
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    setRunning(true);
  }, []);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    levelRef.current = 0;
    setRunning(false);
  }, []);

  const stopMic = useCallback(() => {
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    try {
      micSourceRef.current?.disconnect();
    } catch {}
    micSourceRef.current = null;
    if (mode === "mic") setMode("none");
  }, [mode]);

  const startMic = useCallback(async () => {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Microphone access needs a secure context (HTTPS). Open the site over https:// or localhost.",
        );
      }
      const analyser = ensureCtx();
      stopMic();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      micStreamRef.current = stream;
      micSourceRef.current = ctxRef.current!.createMediaStreamSource(stream);
      // analyser only — NOT connected to destination (would feed back)
      micSourceRef.current.connect(analyser);
      setMode("mic");
      startMeter();
    } catch (err) {
      const e = err as Error;
      const msg =
        e.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow it in the browser's address bar, then click again."
          : e.name === "NotFoundError"
            ? "No microphone was found on this device."
            : e.message;
      setError(msg);
      setMode("none");
      stopMeter();
    }
  }, [ensureCtx, startMeter, stopMeter, stopMic]);

  /** route an <audio> element through the analyser (and keep it audible) */
  const attachAudioEl = useCallback(
    (el: HTMLAudioElement) => {
      setError(null);
      try {
        const analyser = ensureCtx();
        if (!elSourceRef.current) {
          elSourceRef.current = ctxRef.current!.createMediaElementSource(el);
        }
        elSourceRef.current.disconnect();
        elSourceRef.current.connect(analyser);
        analyser.connect(ctxRef.current!.destination);
        setMode("audio");
        startMeter();
      } catch (err) {
        setError(String((err as Error).message ?? err));
      }
    },
    [ensureCtx, startMeter],
  );

  const reset = useCallback(() => {
    stopMic();
    stopMeter();
    setMode("none");
    setError(null);
  }, [stopMeter, stopMic]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      void ctxRef.current?.close();
    },
    [],
  );

  return {
    mode,
    running,
    error,
    levelRef,
    analyserRef,
    startMic,
    stopMic,
    attachAudioEl,
    reset,
  };
}
