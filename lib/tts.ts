import { spawn } from "child_process";
import { mkdtemp, readFile, rm } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { EDGE_FALLBACK, resolveVoice, type Voice } from "./voices";

export const MAX_TEXT_CHARS = 5000;

export interface SynthesisResult {
  audio: Buffer;
  mime: string;
  voiceId: string;
  voiceLabel: string;
  engineUsed: string;
  /** set when the requested engine failed and a fallback served the audio */
  fallbackFrom?: string;
}

export class SynthesisError extends Error {
  status: number;
  detail?: string;
  constructor(message: string, status = 500, detail?: string) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

const PY_TIMEOUT_MS = 90_000;

function pythonBin(): string {
  return process.env.PYTHON_BIN || "python3";
}

function cliPath(): string {
  // In the standalone stage the CLI ships at <root>/py/tts_cli.py.
  // During dev/build it is resolved from the repo root either way.
  return path.join(process.cwd(), "py", "tts_cli.py");
}

/** Run one synthesis attempt through py/tts_cli.py. Resolves with the audio bytes. */
async function runEngine(
  engine: "gtts" | "edge" | "espeak",
  opts: { lang?: string; voice?: string; slow?: boolean },
  text: string,
): Promise<Buffer> {
  const dir = await mkdtemp(path.join(tmpdir(), "nepvoice-"));
  const out = path.join(dir, "out.bin");
  const ext = engine === "espeak" ? "wav" : "mp3";
  const outFile = path.join(dir, `out.${ext}`);

  const args = [cliPath(), engine, "--out", outFile];
  if (engine === "gtts") args.push("--lang", opts.lang || "ne");
  if (opts.voice) args.push("--voice", opts.voice);
  if (opts.slow) args.push("--slow");

  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(/*turbopackIgnore: true*/ pythonBin(), args, {
        stdio: ["pipe", "ignore", "pipe"],
        env: {
          ...process.env,
          // vendored wheels in the deployment stage (harmless in dev)
          PYTHONPATH: process.env.PYTHONPATH || path.join(process.cwd(), "vendor"),
          PATH: process.env.PATH,
        },
      });
      let stderr = "";
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        reject(new Error("synthesis timed out"));
      }, PY_TIMEOUT_MS);

      child.stderr.on("data", (d) => {
        if (stderr.length < 8000) stderr += d.toString();
      });
      child.on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (code === 0) resolve();
        else reject(new Error(stderr.trim().slice(-500) || `engine exited ${code}`));
      });

      child.stdin.write(text);
      child.stdin.end();
    });

    const audio = await readFile(outFile.endsWith(ext) ? outFile : `${outFile}.${ext}`);
    if (!audio.length) throw new Error("engine produced empty audio");
    return audio;
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function synthEdge(voice: string, text: string): Promise<Buffer> {
  // The Microsoft endpoint occasionally closes the connection (close code
  // 1006) on the first attempt — retry once after a short backoff.
  try {
    return await runEngine("edge", { voice }, text);
  } catch (err) {
    await sleep(700);
    return await runEngine("edge", { voice }, text);
  }
}

/**
 * Synthesize with a fallback chain:
 *   edge  → retry → gTTS → (Bengali) espeak
 *   gtts  → edge  → (Bengali) espeak
 *   espeak → espeak only
 * espeak is never used as a Nepali fallback — a clear error beats a
 * robotic voice for the flagship language.
 */
export async function synthesize(
  text: string,
  languageCode: string,
  voiceId?: string | null,
): Promise<SynthesisResult> {
  const resolved = resolveVoice(languageCode, voiceId);
  if (!resolved) {
    throw new SynthesisError(`unknown language "${languageCode}"`, 400);
  }
  const { language, voice } = resolved;

  const errors: string[] = [];
  const attempt = async (
    engine: "gtts" | "edge" | "espeak",
    opts: { lang?: string; voice?: string },
    label: string,
  ): Promise<Buffer> => {
    try {
      if (engine === "edge") return await synthEdge(opts.voice!, text);
      return await runEngine(engine, opts, text);
    } catch (err) {
      errors.push(`${label}: ${(err as Error).message}`);
      throw err;
    }
  };

  const chain: Array<{
    engine: "gtts" | "edge" | "espeak";
    opts: { lang?: string; voice?: string };
    label: string;
  }> = [];

  if (voice.engine === "edge") {
    chain.push({ engine: "edge", opts: { voice: voice.voice }, label: `edge ${voice.voice}` });
    chain.push({
      engine: "gtts",
      opts: { lang: language.code },
      label: "gtts fallback",
    });
  } else if (voice.engine === "gtts") {
    chain.push({ engine: "gtts", opts: { lang: voice.voice }, label: `gtts ${voice.voice}` });
    chain.push({
      engine: "edge",
      opts: { voice: EDGE_FALLBACK[language.code] },
      label: "edge fallback",
    });
  } else {
    chain.push({ engine: "espeak", opts: { voice: voice.voice }, label: `espeak ${voice.voice}` });
  }

  if (language.code === "bn") {
    chain.push({ engine: "espeak", opts: { voice: "bn" }, label: "espeak offline fallback" });
  }

  let firstError: unknown = null;
  for (const step of chain) {
    try {
      const audio = await attempt(step.engine, step.opts, step.label);
      return {
        audio,
        mime: step.engine === "espeak" ? "audio/wav" : "audio/mpeg",
        voiceId: voice.id,
        voiceLabel: voice.label,
        engineUsed: step.engine,
        fallbackFrom:
          step.engine === voice.engine ? undefined : voice.engine,
      };
    } catch (err) {
      if (!firstError) firstError = err;
    }
  }

  throw new SynthesisError(
    `all speech engines failed for ${language.name}`,
    502,
    errors.join(" | ").slice(0, 800) ||
      String((firstError as Error)?.message ?? firstError),
  );
}
