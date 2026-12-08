import { LANGUAGES } from "@/lib/voices";

export const runtime = "nodejs";

/** GET /api/languages — voice catalog for the studio and API consumers. */
export async function GET() {
  return Response.json({
    languages: LANGUAGES.map((l) => ({
      code: l.code,
      name: l.name,
      native: l.native,
      sample: l.sample,
      voices: l.voices.map((v) => ({
        id: v.id,
        label: v.label,
        engine: v.engine,
        detail: v.detail,
        default: !!v.default,
      })),
    })),
  });
}
