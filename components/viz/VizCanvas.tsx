"use client";

import { useEffect, useRef, type RefObject } from "react";

interface Props {
  variant: "wave" | "orb";
  analyserRef: RefObject<AnalyserNode | null>;
  levelRef: RefObject<number>;
}

/**
 * Canvas renderer for the visualizers. Runs its own rAF loop and reads the
 * shared AnalyserNode directly, so React re-renders never throttle the
 * animation. Renders an idle "breathing" animation while nothing plays,
 * which keeps the page visibly alive even before the mic is enabled.
 */
export function VizCanvas({ variant, analyserRef, levelRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const { clientWidth, clientHeight } = canvas;
      canvas.width = Math.max(1, Math.round(clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const GOLD = "#f0cc71";
    const GOLD_SOFT = "#f7e0a1";
    const TEAL = "#d6e5e5";

    const drawWave = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const mid = h / 2;
      ctx.clearRect(0, 0, w, h);

      const analyser = analyserRef.current;
      const level = levelRef.current ?? 0;
      const amp = 6 + level * (h * 0.42);

      // faint reference lanes
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 1;
      [0.25, 0.5, 0.75].forEach((p) => {
        ctx.beginPath();
        ctx.moveTo(0, h * p);
        ctx.lineTo(w, h * p);
        ctx.stroke();
      });

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = GOLD;
      ctx.shadowColor = GOLD_SOFT;
      ctx.shadowBlur = 12;

      if (analyser && level > 0.001) {
        const data = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(data);
        const slice = w / data.length;
        ctx.beginPath();
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          const y = mid + v * amp * 1.6;
          const x = i * slice;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        // mirrored ghost line
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          const y = mid - v * amp * 1.6;
          const x = i * slice;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        // idle breathing line
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const y =
            mid +
            Math.sin(x * 0.012 + t * 0.02) * 5 +
            Math.sin(x * 0.003 - t * 0.008) * 3;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    };

    const drawOrb = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      const level = levelRef.current ?? 0;
      const base = Math.min(w, h) * 0.16;
      const pulse = base + level * Math.min(w, h) * 0.26 + Math.sin(t * 0.015) * 4;

      // outer teal ring
      ctx.strokeStyle = TEAL;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse * 1.35 + Math.sin(t * 0.01) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, pulse * 1.75 + Math.cos(t * 0.008) * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // glow
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, pulse * 2);
      grad.addColorStop(0, "rgba(240,204,113,0.55)");
      grad.addColorStop(0.55, "rgba(240,204,113,0.12)");
      grad.addColorStop(1, "rgba(240,204,113,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse * 2, 0, Math.PI * 2);
      ctx.fill();

      // core
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, pulse);
      core.addColorStop(0, GOLD_SOFT);
      core.addColorStop(1, GOLD);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
      ctx.fill();

      // waveform ring when audio is live
      const analyser = analyserRef.current;
      if (analyser && level > 0.001) {
        const bins = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(bins);
        const bars = 96;
        ctx.strokeStyle = GOLD_SOFT;
        ctx.lineWidth = 2;
        for (let i = 0; i < bars; i++) {
          const idx = Math.floor((i / bars) * bins.length * 0.5);
          const v = bins[idx] / 255;
          const len = 6 + v * base * 0.9;
          const a1 = (i / bars) * Math.PI * 2 + t * 0.003;
          const r1 = pulse * 1.1;
          const r2 = r1 + len;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
          ctx.lineTo(cx + Math.cos(a1) * r2, cy + Math.sin(a1) * r2);
          ctx.stroke();
        }
      }
    };

    const loop = () => {
      t += 1;
      if (variant === "wave") drawWave();
      else drawOrb();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [variant, analyserRef, levelRef]);

  return <canvas ref={canvasRef} aria-label="Audio level visualization" />;
}
