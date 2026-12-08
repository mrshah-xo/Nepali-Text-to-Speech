"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { Language, Voice } from "@/lib/voices";

interface EngineState {
  status: "idle" | "loading" | "done" | "error";
  engineUsed?: string;
  fallbackFrom?: string;
  voiceLabel?: string;
  error?: string;
  detail?: string;
  bytes?: number;
  ms?: number;
}

export function StudioClient({ languages }: { languages: Language[] }) {
  const [languageCode, setLanguageCode] = useState("ne");
  const language = useMemo(
    () => languages.find((l) => l.code === languageCode) ?? languages[0],
    [languages, languageCode],
  );
  const [voiceId, setVoiceId] = useState(
    language.voices.find((v) => v.default)?.id ?? language.voices[0].id,
  );
  const [text, setText] = useState(language.sample);
  const [state, setState] = useState<EngineState>({ status: "idle" });
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const lastUrl = useRef<string | null>(null);

  const pickLanguage = (code: string) => {
    const lang = languages.find((l) => l.code === code)!;
    setLanguageCode(code);
    setVoiceId(lang.voices.find((v) => v.default)?.id ?? lang.voices[0].id);
    setText((t) => (t.trim() === language.sample || t === "" ? lang.sample : t));
    setState({ status: "idle" });
  };

  const voice: Voice = useMemo(
    () =>
      language.voices.find((v) => v.id === voiceId) ??
      language.voices.find((v) => v.default) ??
      language.voices[0],
    [language, voiceId],
  );

  const generate = useCallback(async () => {
    const started = performance.now();
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, language: languageCode, voiceId }),
      });
      if (!res.ok) {
        let msg = `request failed (${res.status})`;
        let detail: string | undefined;
        try {
          const j = await res.json();
          if (j.error) msg = j.error;
          detail = j.detail;
        } catch {}
        setState({ status: "error", error: msg, detail });
        return;
      }
      const blob = await res.blob();
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
      const url = URL.createObjectURL(blob);
      lastUrl.current = url;
      setAudioUrl(url);
      setState({
        status: "done",
        engineUsed: res.headers.get("x-engine-used") ?? undefined,
        fallbackFrom: res.headers.get("x-fallback-from") ?? undefined,
        voiceLabel: (() => {
          const raw = res.headers.get("x-voice-label");
          return raw ? decodeURIComponent(raw) : undefined;
        })(),
        bytes: blob.size,
        ms: Math.round(performance.now() - started),
      });
    } catch (err) {
      setState({ status: "error", error: String((err as Error).message ?? err) });
    }
  }, [text, languageCode, voiceId]);

  const chars = text.length;
  const over = chars > 5000;

  return (
    <div className="studio-grid">
      {/* left column: input */}
      <div className="stack-lg">
        <div className="stack-md">
          <label className="label" htmlFor="studio-text" style={{ fontWeight: 600 }}>
            Text to speak — {language.name} ({language.native})
          </label>
          <textarea
            id="studio-text"
            className="field"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Type ${language.name} text here…`}
            rows={7}
            spellCheck={false}
          />
          <div className="caption" style={{ color: over ? "var(--error)" : "var(--disabled-ink)" }}>
            {chars.toLocaleString()} / 5,000 characters
          </div>
        </div>

        <div className="stack-md">
          <span className="label" style={{ fontWeight: 600 }}>
            Language
          </span>
          <div className="grid-2" style={{ gap: 8 }}>
            {languages.map((l) => (
              <button
                key={l.code}
                type="button"
                className={`voice-option${l.code === languageCode ? " selected" : ""}`}
                onClick={() => pickLanguage(l.code)}
              >
                <span>
                  <span className="voice-name">{l.name}</span>
                  <div className="voice-detail">{l.native}</div>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="stack-md">
          <span className="label" style={{ fontWeight: 600 }}>
            Voice
          </span>
          <div className="voice-list" role="radiogroup" aria-label="Voice">
            {language.voices.map((v) => (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={v.id === voice.id}
                className={`voice-option${v.id === voice.id ? " selected" : ""}`}
                onClick={() => setVoiceId(v.id)}
              >
                <span>
                  <span className="voice-name">{v.label}</span>
                  <div className="voice-detail">{v.detail}</div>
                </span>
                {v.default ? <span className="engine-badge">default</span> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="stack-md">
          <span className="label" style={{ fontWeight: 600 }}>
            Try a sample
          </span>
          <div className="stack-sm">
            {[
              language.sample,
              ...SAMPLES[language.code]?.slice(0, 2) ?? [],
            ].map((s, i) => (
              <button
                key={i}
                type="button"
                className="sample-chip"
                onClick={() => setText(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* right column: output */}
      <div className="stack-lg">
        <div className="audio-frame stack-md">
          <div className="heading-sm" style={{ marginBottom: 0 }}>
            Generated speech
          </div>
          <p className="body-loose" style={{ color: "var(--disabled-ink)", margin: 0 }}>
            Unlimited conversions. No sign-up, no quota, no waiting.
          </p>
          <button
            className="btn btn-primary btn-lg"
            onClick={generate}
            disabled={state.status === "loading" || !text.trim() || over}
          >
            {state.status === "loading" ? "Synthesizing…" : "Generate speech"}
          </button>

          {state.status === "error" ? (
            <div className="error-note">
              {state.error}
              {state.detail ? (
                <div className="caption mono" style={{ marginTop: 6, wordBreak: "break-all" }}>
                  {state.detail}
                </div>
              ) : null}
            </div>
          ) : null}

          {audioUrl ? (
            <div className="stack-md">
              <audio controls src={audioUrl} key={audioUrl} />
              {state.status === "done" ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <span className="engine-badge">voice: {state.voiceLabel}</span>
                  <span className="engine-badge">engine: {state.engineUsed}</span>
                  {state.fallbackFrom ? (
                    <span className="engine-badge" style={{ borderColor: "var(--accent-gold)" }}>
                      fell back from {state.fallbackFrom}
                    </span>
                  ) : null}
                  <span className="caption" style={{ color: "var(--disabled-ink)" }}>
                    {state.bytes ? `${(state.bytes / 1024).toFixed(0)} KB · ` : ""}
                    {state.ms} ms
                  </span>
                </div>
              ) : null}
              <a className="link-inline label" href={audioUrl} download={`nepalvoice-${languageCode}.audio`}>
                Download audio
              </a>
            </div>
          ) : null}
        </div>

        <div className="stat-panel stack-sm">
          <div className="heading-sm" style={{ marginBottom: 0 }}>
            How it works
          </div>
          <p className="body-loose">
            Every request hits the open <span className="code-inline">POST /api/tts</span> endpoint.
            Neural voices (Sagar, Hemkala, Madhur…) stream from Microsoft&apos;s neural service;
            Google voices come from the same engine the Sukuna robot uses. If one engine is
            unreachable, the next one takes over automatically and the response header{" "}
            <span className="code-inline">x-engine-used</span> tells you which one spoke.
          </p>
          <p className="body-loose" style={{ color: "var(--disabled-ink)" }}>
            Robotic formant engines are retired completely — every voice in this
            studio is a natural neural or Google voice.
          </p>
        </div>
      </div>
    </div>
  );
}

const SAMPLES: Record<string, string[]> = {
  ne: [
    "छ सित फलिएको खेतको बाली हेर्न आज गएका थियौं। नेपालको आकाश अहिले एकदमै सफा छ।",
    "सुन्नुहोस्, यो आवाज पूर्ण रूपमा स्वाभाविक छ — कृत्रिम नेपाली आवाजको युग समाप्त भयो।",
  ],
  hi: [
    "आज मौसम बहुत सुहावना है और आसमान बिल्कुल साफ है।",
    "यह आवाज़ पूरी तरह स्वाभाविक है — रोबोटिक आवाज़ का युग समाप्त हो गया है।",
  ],
  en: [
    "The sky is perfectly clear today and the weather is beautiful.",
    "This voice is completely natural — the era of robotic speech is over.",
  ],
  bn: [
    "আজকের আবহাওয়া খুব সুন্দর এবং আকাশ একদম পরিষ্কার।",
    "এই কণ্ঠস্বর সম্পূর্ণ স্বাভাবিক — রোবটিক কণ্ঠের যুগ শেষ হয়ে গেছে।",
  ],
};
