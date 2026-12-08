import { NextRequest } from "next/server";
import { MAX_TEXT_CHARS, SynthesisError, synthesize } from "@/lib/tts";
import { LANGUAGES } from "@/lib/voices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/tts  { text, language, voiceId? }
 * Open endpoint — no API key, no quota, no registration required.
 * Returns audio/mpeg (neural + Google voices) or audio/wav (offline voice).
 */
export async function POST(req: NextRequest) {
  let body: { text?: unknown; language?: unknown; voiceId?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const language = typeof body.language === "string" ? body.language : "ne";
  const voiceId = typeof body.voiceId === "string" ? body.voiceId : undefined;

  if (!text) {
    return Response.json(
      { error: "text is required", docs: "/api-reference" },
      { status: 400 },
    );
  }
  if (text.length > MAX_TEXT_CHARS) {
    return Response.json(
      { error: `text too long — max ${MAX_TEXT_CHARS} characters` },
      { status: 413 },
    );
  }
  if (!LANGUAGES.some((l) => l.code === language)) {
    return Response.json(
      {
        error: `unknown language "${language}"`,
        supported: LANGUAGES.map((l) => l.code),
      },
      { status: 400 },
    );
  }

  try {
    const result = await synthesize(text, language, voiceId);
    return new Response(new Uint8Array(result.audio), {
      status: 200,
      headers: {
        "content-type": result.mime,
        "cache-control": "no-store",
        "x-voice-id": result.voiceId,
        "x-voice-label": encodeURIComponent(result.voiceLabel),
        "x-engine-used": result.engineUsed,
        ...(result.fallbackFrom
          ? { "x-fallback-from": result.fallbackFrom }
          : {}),
        "access-control-expose-headers":
          "x-voice-id, x-voice-label, x-engine-used, x-fallback-from",
      },
    });
  } catch (err) {
    if (err instanceof SynthesisError) {
      return Response.json(
        { error: err.message, ...(err.detail ? { detail: err.detail } : {}) },
        { status: err.status },
      );
    }
    return Response.json(
      {
        error: "synthesis failed",
        detail: String((err as Error)?.message ?? err).slice(0, 400),
      },
      { status: 500 },
    );
  }
}

export async function GET() {
  return Response.json({
    endpoint: "POST /api/tts",
    body: { text: "string (required)", language: "ne | hi | en | bn", voiceId: "optional voice id" },
    languages: LANGUAGES.map((l) => ({
      code: l.code,
      voices: l.voices.map((v) => ({ id: v.id, engine: v.engine, default: !!v.default })),
    })),
    docs: "/api-reference",
  });
}
