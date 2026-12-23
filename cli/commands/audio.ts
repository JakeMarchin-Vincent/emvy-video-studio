// vs voice | transcribe | captions | mix
import fs from "node:fs";
import path from "node:path";
import { config, fail, loadBrand, loadProject, num, out, probeDuration, projectDir, readJson, saveProject, sh, str, writeJson } from "../lib/core.ts";
import { PRICE, guardSpend, record } from "../lib/openai.ts";
import { resolveProvider, stt, tts } from "../lib/speech.ts";

type Word = { text: string; startMs: number; endMs: number };

function beatsFromScript(file: string): string[] {
  if (!fs.existsSync(file)) fail(`Missing ${file}`);
  return fs
    .readFileSync(file, "utf8")
    .split(/\n\s*\n/)
    .map((b) => b.split("\n").filter((l) => !l.trim().startsWith("#")).join(" ").trim())
    .filter(Boolean);
}

export async function cmdVoice(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  if (!slug) fail("Usage: vs voice <slug> [--voice ash] [--style \"...\"] [--gap 0.2] [--offset 0]");
  const p = loadProject(slug);
  const dir = projectDir(slug);
  const beats = beatsFromScript(path.join(dir, str(flags.script, "script.md")!));
  if (!beats.length) fail("script.md has no beats. Write one paragraph per beat.");
  const chars = beats.join(" ").length;
  const estMin = chars / 900; // ~15 chars/sec
  const est = estMin * PRICE.ttsPerMinute;
  const provider = await resolveProvider("voice", str(flags.provider));
  if (provider === "openai") guardSpend(slug, est, !!flags["allow-over"]);
  const voice = str(flags.voice, provider === "openai" ? config.openai.ttsVoice : (config as any).local?.voice)!;
  const style = str(flags.style, config.openai.ttsStyle)!;
  const gap = num(flags.gap, 0.2);
  const offset = num(flags.offset, 0); // seconds of picture before the voice starts
  const vdir = path.join(dir, "assets/voice");
  fs.mkdirSync(vdir, { recursive: true });

  const files: string[] = [];
  for (let i = 0; i < beats.length; i++) {
    const f = path.join(vdir, `${String(i + 1).padStart(2, "0")}.wav`);
    await tts(beats[i], f, { provider, voice, style, speed: num(flags.speed, (config as any).local?.speed ?? 1) });
    files.push(f);
  }
  // Join beats with a short breath of silence, then trim each beat's dead air.
  const timeline: { text: string; start: number; end: number; file: string }[] = [];
  let t = 0;
  const silence = path.join(vdir, "gap.wav");
  sh("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", String(gap), silence]);
  const list: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const trimmed = files[i].replace(/\.wav$/, ".t.wav");
    sh("ffmpeg", ["-y", "-i", files[i], "-af", "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse", "-ar", "24000", "-ac", "1", trimmed]);
    const d = probeDuration(trimmed);
    timeline.push({ text: beats[i], start: Number((t + offset).toFixed(3)), end: Number((t + offset + d).toFixed(3)), file: path.relative(dir, trimmed) });
    list.push(`file '${trimmed}'`);
    t += d;
    if (i < files.length - 1) { list.push(`file '${silence}'`); t += gap; }
  }
  const listFile = path.join(vdir, "list.txt");
  fs.writeFileSync(listFile, list.join("\n"));
  const voiceOut = path.join(dir, "assets/voice.wav");
  sh("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", voiceOut]);
  const total = probeDuration(voiceOut);
  if (provider === "openai") record(slug, "tts", (total / 60) * PRICE.ttsPerMinute, `${beats.length} beats, ${total.toFixed(1)}s`);
  writeJson(path.join(dir, "assets/voice.json"), { provider, voice, style, offset, beats: timeline });
  fs.appendFileSync(path.join(dir, "assets/PROVENANCE.md"), `- assets/voice.wav — AI voice (${provider === "openai" ? config.openai.ttsModel : "Kokoro-82M local"}, ${voice}). Disclose AI voice where the platform asks.\n`);

  p.props.audio = { ...(p.props.audio ?? {}), voice: "assets/voice.wav", voiceOffset: offset, voiceBeats: timeline.map(({ start, end }) => ({ start, end })) };
  const tail = (p.props.cta || p.props.endLine ? 2.5 : 0) + 0.8;
  p.props.durationInSeconds = Math.max(p.props.durationInSeconds ?? 0, Number((offset + total + tail).toFixed(2)));
  saveProject(p);
  out({ ok: true, provider, voice: voiceOut, seconds: Number(total.toFixed(2)), beats: timeline, durationInSeconds: p.props.durationInSeconds, next: `vs transcribe ${slug}  (exact word timing)  or  vs captions ${slug} --from beats  (free, approximate)` });
}

export async function cmdTranscribe(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  if (!slug) fail("Usage: vs transcribe <slug> [--file assets/voice.wav] [--offset 0]");
  const p = loadProject(slug);
  const dir = projectDir(slug);
  const rel = str(flags.file) ?? p.props.audio?.voice ?? p.props.footage?.src;
  if (!rel) fail("No audio to transcribe. Pass --file.");
  const file = path.join(dir, rel);
  const dur = probeDuration(file);
  const provider = await resolveProvider("transcribe", str(flags.provider));
  if (provider === "openai") guardSpend(slug, (dur / 60) * PRICE.transcribePerMinute, !!flags["allow-over"]);
  // Whisper takes up to 25 MB. Send compact mono MP3.
  const mp3 = path.join(dir, "assets/.transcribe.mp3");
  sh("ffmpeg", ["-y", "-i", file, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "48k", mp3]);
  const brand = loadBrand(p.brand);
  const res = await stt(mp3, { provider, prompt: `${brand.name}. ${[...new Set(Object.values(brand.spellings ?? {}))].join(", ")}` });
  if (provider === "openai") record(slug, "transcribe", (dur / 60) * PRICE.transcribePerMinute, `${dur.toFixed(1)}s`);
  const offset = num(flags.offset, p.props.audio?.voiceOffset ?? 0) * 1000;
  const fix = (w: string) => {
    const bare = w.replace(/[^\p{L}\p{N}']/gu, "");
    const rep = brand.spellings?.[bare];
    return rep ? w.replace(bare, rep) : w;
  };
  const words: Word[] = (res.words ?? []).map((w: any) => ({ text: fix(w.word), startMs: Math.round(w.start * 1000 + offset), endMs: Math.round(w.end * 1000 + offset) }));
  writeJson(path.join(dir, "assets/words.json"), { source: rel, text: res.text, words });
  out({ ok: true, provider, words: words.length, text: res.text, file: "assets/words.json", next: `vs captions ${slug}` });
}

/** Spread beat text over beat time by character length. Free fallback when no transcript exists. */
function wordsFromBeats(dir: string): Word[] {
  const v = readJson(path.join(dir, "assets/voice.json"));
  const words: Word[] = [];
  for (const b of v.beats) {
    const parts: string[] = b.text.split(/\s+/).filter(Boolean);
    const total = parts.reduce((a, w) => a + w.length + 1, 0);
    let t = b.start * 1000;
    const span = (b.end - b.start) * 1000;
    for (const w of parts) {
      const d = ((w.length + 1) / total) * span;
      words.push({ text: w, startMs: Math.round(t), endMs: Math.round(t + d) });
      t += d;
    }
  }
  return words;
}

export function pagesFromWords(words: Word[], maxChars = 28, maxWords = 6) {
  const pages: { fromMs: number; toMs: number; tokens: { text: string; fromMs: number; toMs: number }[] }[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    pages.push({ fromMs: cur[0].startMs, toMs: cur[cur.length - 1].endMs, tokens: cur.map((w) => ({ text: w.text, fromMs: w.startMs, toMs: w.endMs })) });
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0) + w.text.length;
    const pause = cur.length ? w.startMs - cur[cur.length - 1].endMs : 0;
    if (cur.length && (len > maxChars || cur.length >= maxWords || pause > 350)) flush();
    cur.push(w);
    if (/[.!?]$/.test(w.text) && cur.length >= 2) flush();
  }
  flush();
  // Hold each page until the next starts (no flicker), capped at +600 ms after its last word.
  for (let i = 0; i < pages.length; i++) {
    const next = pages[i + 1]?.fromMs ?? Infinity;
    pages[i].toMs = Math.min(next, pages[i].toMs + 600);
  }
  return pages;
}

const ts = (ms: number, sep: "," | ".") => {
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000), r = Math.floor(ms % 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}${sep}${String(r).padStart(3, "0")}`;
};

export function cmdCaptions(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  if (!slug) fail("Usage: vs captions <slug> [--style highlight|karaoke|block|minimal] [--max-chars 28] [--from words|beats]");
  const p = loadProject(slug);
  const dir = projectDir(slug);
  const from = str(flags.from) ?? (fs.existsSync(path.join(dir, "assets/words.json")) ? "words" : "beats");
  const words: Word[] = from === "words" ? readJson(path.join(dir, "assets/words.json")).words : wordsFromBeats(dir);
  const vertical = p.format === "9x16";
  const pages = pagesFromWords(words, num(flags["max-chars"], vertical ? 24 : 36), vertical ? 5 : 8);
  p.props.captions = { style: str(flags.style, p.props.captions?.style ?? p.props.brand?.captionStyle ?? "highlight"), pages };
  saveProject(p);
  const text = (pg: (typeof pages)[number]) => pg.tokens.map((t) => t.text.trim()).join(" ");
  fs.writeFileSync(path.join(dir, "publish/captions.srt"), pages.map((pg, i) => `${i + 1}\n${ts(pg.fromMs, ",")} --> ${ts(pg.toMs, ",")}\n${text(pg)}\n`).join("\n"));
  fs.writeFileSync(path.join(dir, "publish/captions.vtt"), "WEBVTT\n\n" + pages.map((pg) => `${ts(pg.fromMs, ".")} --> ${ts(pg.toMs, ".")}\n${text(pg)}\n`).join("\n"));
  out({ ok: true, from, pages: pages.length, style: p.props.captions.style, files: ["publish/captions.srt", "publish/captions.vtt"] });
}

/** Standalone audio mix: voice + music bed ducked under speech, loudness normalised. */
export function cmdMix(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  if (!slug) fail("Usage: vs mix <slug> --music assets/music/x.mp3 [--bed 0.35] [--lufs -14]");
  const dir = projectDir(slug);
  const p = loadProject(slug);
  const voice = path.join(dir, p.props.audio?.voice ?? "assets/voice.wav");
  const music = str(flags.music) ?? p.props.audio?.music;
  if (!music) fail("Pass --music <path>");
  const outFile = path.join(dir, "assets/mix.wav");
  const lufs = num(flags.lufs, config.loudness.social);
  const bed = num(flags.bed, 0.35);
  sh("ffmpeg", [
    "-y", "-i", voice, "-stream_loop", "-1", "-i", path.join(dir, music),
    "-filter_complex",
    `[1:a]volume=${bed}[m];[0:a]asplit=2[v][sc];[m][sc]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=400[duck];[v][duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=${lufs}:TP=${config.loudness.truePeak}:LRA=11[out]`,
    "-map", "[out]", "-ar", "48000", outFile,
  ]);
  out({ ok: true, mix: outFile, note: "Use as audio.voice with no audio.music, or for podcasts/voice notes." });
}
