// Speech providers. "auto" uses OpenAI when a working key exists, else free local models.
// Local: Kokoro-82M voice (Apache-2.0) and faster-whisper transcription (MIT), both CPU.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, config, fail, loadEnvKey } from "./core.ts";
import { openai } from "./openai.ts";

const PY = path.join(ROOT, ".venv/bin/python");
const KOKORO = path.join(ROOT, "models/kokoro");

let openaiOk: boolean | undefined;
export async function openaiUsable(): Promise<boolean> {
  if (openaiOk !== undefined) return openaiOk;
  const key = loadEnvKey("OPENAI_API_KEY");
  if (!key) return (openaiOk = false);
  try {
    const r = await fetch("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${key}` } });
    openaiOk = r.ok;
  } catch {
    openaiOk = false;
  }
  return openaiOk;
}

export async function resolveProvider(kind: "voice" | "transcribe" | "text", flag?: string): Promise<"openai" | "local"> {
  const want = flag ?? (config as any).providers?.[kind] ?? "auto";
  if (want === "openai") {
    if (!(await openaiUsable())) fail("OpenAI key missing or rejected. Put a working key in ~/.config/video-studio/.env or use --provider local.");
    return "openai";
  }
  if (want === "local") return "local";
  return (await openaiUsable()) ? "openai" : "local";
}

function needLocal(what: string) {
  if (!fs.existsSync(PY)) fail(`Local ${what} not set up. Run: vs setup-local`);
}

/** Text -> wav file. Returns the provider used. */
export async function tts(text: string, outFile: string, opts: { provider: "openai" | "local"; voice?: string; style?: string; speed?: number }) {
  if (opts.provider === "openai") {
    const res = await openai().audio.speech.create({ model: config.openai.ttsModel, voice: (opts.voice ?? config.openai.ttsVoice) as any, input: text, instructions: opts.style ?? config.openai.ttsStyle, response_format: "wav" } as any);
    fs.writeFileSync(outFile, Buffer.from(await res.arrayBuffer()));
    return;
  }
  needLocal("voice");
  const voice = opts.voice && !/^(alloy|ash|ballad|coral|echo|fable|nova|onyx|sage|shimmer|verse)$/.test(opts.voice) ? opts.voice : (config as any).local?.voice ?? "am_michael";
  const r = spawnSync(PY, [path.join(ROOT, "scripts/local_tts.py"), KOKORO, voice, String(opts.speed ?? (config as any).local?.speed ?? 1.0), outFile], { input: text, encoding: "utf8" });
  if (r.status !== 0) fail(`Local TTS failed: ${r.stderr.slice(-800)}`);
}

export type Transcript = { text: string; words: { word: string; start: number; end: number }[]; segments: { start: number; end: number; text: string }[] };

/** Audio file -> words + segments with timings. */
export async function stt(file: string, opts: { provider: "openai" | "local"; prompt?: string }): Promise<Transcript> {
  if (opts.provider === "openai") {
    const res: any = await openai().audio.transcriptions.create({
      file: fs.createReadStream(file),
      model: config.openai.transcribeModel,
      response_format: "verbose_json",
      timestamp_granularities: ["word", "segment"],
      prompt: opts.prompt,
    } as any);
    return { text: res.text, words: res.words ?? [], segments: res.segments ?? [] };
  }
  needLocal("transcription");
  const model = (config as any).local?.whisperModel ?? "small.en";
  const r = spawnSync(PY, [path.join(ROOT, "scripts/local_stt.py"), file, model, opts.prompt ?? ""], { encoding: "utf8", maxBuffer: 1024 * 1024 * 128 });
  if (r.status !== 0) fail(`Local transcription failed: ${r.stderr.slice(-800)}`);
  return JSON.parse(r.stdout.trim().split("\n").pop()!);
}
