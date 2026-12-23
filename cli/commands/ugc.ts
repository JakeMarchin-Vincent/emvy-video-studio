// vs ugc: auto-edit raw talking-head footage (phone selfie, webcam, interview).
// 1. Normalise the file (phones shoot HEVC/VFR). 2. Word-level transcript.
// 3. Keep spoken phrases, drop dead air, filler words, flubbed takes and anything before "scratch that".
// 4. Write segments + remapped captions into the UGC template props.
import fs from "node:fs";
import path from "node:path";
import { fail, loadBrand, loadProject, num, out, probeDuration, projectDir, saveProject, sh, shLoose, str, writeJson } from "../lib/core.ts";
import { PRICE, guardSpend, record } from "../lib/openai.ts";
import { resolveProvider, stt } from "../lib/speech.ts";
import { pagesFromWords } from "./audio.ts";

type W = { text: string; start: number; end: number };
const FILLERS = new Set(["um", "umm", "uh", "uhh", "erm", "ah", "hmm", "mm"]);
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, "").trim();

export async function cmdUgc(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  const footageArg = str(flags.footage);
  if (!slug || !footageArg) fail("Usage: vs ugc <slug> --footage raw.mp4 [--gap 0.45] [--keep-fillers] [--no-ai]");
  const p = loadProject(slug);
  const dir = projectDir(slug);
  const srcFile = path.resolve(footageArg);
  if (!fs.existsSync(srcFile)) fail(`No file ${srcFile}`);

  // 1. Normalise: constant 30 fps H.264, 48 kHz AAC, light voice clean-up (high-pass, de-noise, gentle compression).
  const footage = path.join(dir, "assets/footage.mp4");
  sh("ffmpeg", ["-y", "-i", srcFile, "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
    "-af", "highpass=f=80,afftdn=nf=-25,acompressor=threshold=-20dB:ratio=3:attack=10:release=200", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", footage]);
  const dur = probeDuration(footage);

  // 2. Words with timings.
  let words: W[] = [];
  let provider = "none";
  if (!flags["no-ai"]) {
    provider = await resolveProvider("transcribe", str(flags.provider));
    if (provider === "openai") guardSpend(slug, (dur / 60) * PRICE.transcribePerMinute, !!flags["allow-over"]);
    const mp3 = path.join(dir, "assets/.ugc.mp3");
    sh("ffmpeg", ["-y", "-i", footage, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "48k", mp3]);
    const brand = loadBrand(p.brand);
    // Priming with fillers keeps them in the transcript so they can be cut.
    const res = await stt(mp3, { provider: provider as "openai" | "local", prompt: `Um, uh, so, like. ${brand.name}.` });
    if (provider === "openai") record(slug, "transcribe", (dur / 60) * PRICE.transcribePerMinute, `ugc ${dur.toFixed(1)}s`);
    const fix = (w: string) => brand.spellings?.[w.replace(/[^\p{L}\p{N}']/gu, "")] ?? w;
    words = (res.words ?? []).map((w: any) => ({ text: fix(w.word), start: w.start, end: w.end }));
  }

  // 3. Edit decisions. Without a transcript, fall back to silence detection.
  const gap = num(flags.gap, 0.45);
  let segs: { start: number; end: number; words: W[] }[] = [];
  let dropped: { text: string; why: string }[] = [];
  if (words.length) {
    ({ segs, dropped } = editDecisions(words, { gap, keepFillers: !!flags["keep-fillers"], keepIsolated: !!flags["keep-isolated"] }));
  } else {
    const r = shLoose("ffmpeg", ["-i", footage, "-af", `silencedetect=n=-35dB:d=${gap}`, "-f", "null", "-"]).stderr;
    const starts = [...r.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
    const ends = [...r.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
    let t = 0;
    starts.forEach((s, i) => { if (s - t > 0.25) segs.push({ start: t, end: s, words: [] }); t = ends[i] ?? dur; });
    if (dur - t > 0.25) segs.push({ start: t, end: dur, words: [] });
  }
  // Pad so words are not clipped, then merge near-touching cuts.
  const padded = segs.map((s) => ({ ...s, start: Math.max(0, s.start - 0.08), end: Math.min(dur, s.end + 0.14) }));
  const merged: typeof padded = [];
  for (const s of padded) {
    const last = merged[merged.length - 1];
    if (last && s.start - last.end < 0.15) { last.end = s.end; last.words.push(...s.words); } else merged.push({ ...s, words: [...s.words] });
  }
  if (!merged.length) fail("Nothing to keep. Is there speech in the footage?");

  // 4. Remap word times to the edited timeline for captions and ducking.
  let t = 0;
  const outWords: { text: string; startMs: number; endMs: number }[] = [];
  const beats: { start: number; end: number }[] = [];
  for (const s of merged) {
    for (const w of s.words) outWords.push({ text: w.text, startMs: Math.round((t + w.start - s.start) * 1000), endMs: Math.round((t + w.end - s.start) * 1000) });
    beats.push({ start: Number(t.toFixed(3)), end: Number((t + s.end - s.start).toFixed(3)) });
    t += s.end - s.start;
  }
  writeJson(path.join(dir, "assets/words.json"), { source: "assets/footage.mp4 (edited timeline)", text: outWords.map((w) => w.text).join(" "), words: outWords });
  writeJson(path.join(dir, "assets/ugc-edit.json"), { rawSeconds: dur, editedSeconds: t, segments: merged.map(({ start, end }) => ({ start, end })), dropped });

  p.props.footage = { ...(p.props.footage ?? {}), src: "assets/footage.mp4", segments: merged.map((s) => ({ start: Number(s.start.toFixed(3)), end: Number(s.end.toFixed(3)) })) };
  p.props.audio = { ...(p.props.audio ?? {}), voiceBeats: beats };
  if (outWords.length) p.props.captions = { style: p.props.captions?.style ?? "highlight", pages: pagesFromWords(outWords, p.format === "9x16" ? 24 : 36, p.format === "9x16" ? 5 : 8) };
  const endCard = p.props.cta || p.props.endLine ? (p.props.endCardSeconds ?? 2.2) : 0;
  p.props.durationInSeconds = Number((t + endCard).toFixed(2));
  saveProject(p);
  out({
    ok: true,
    provider,
    rawSeconds: Number(dur.toFixed(1)),
    editedSeconds: Number(t.toFixed(1)),
    cuts: merged.length,
    dropped: dropped.length,
    droppedSample: dropped.slice(0, 8),
    transcript: outWords.map((w) => w.text).join(" ").slice(0, 400),
    next: [`set props.hook (first 2 s text) and props.pops in project.json`, `vs render ${slug} --draft`, `vs qa ${slug}`],
  });
}

const MARKER = /\b(scratch that|start again|let me redo( that)?|cut that)\b/i;

/**
 * Pure edit logic (unit-tested in cli/test/ugc.test.ts).
 * Sentences split on . ! ? or a pause. Then:
 *  - "scratch that": drop the marker sentence; if it is short, also drop the sentence before it (the flub).
 *  - retakes: a sentence that starts like one of the next two is a false start; keep the later take.
 *  - fillers (um, uh...) and isolated one-word blips under 0.7 s are cut.
 * Kept words are regrouped into segments wherever a pause or a cut falls between them.
 */
export function editDecisions(words: W[], opts: { gap: number; keepFillers?: boolean; keepIsolated?: boolean }) {
  type S = { words: W[]; drop?: string };
  const sentences: S[] = [];
  let cur: W[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    if (!next || /[.!?]["']?$/.test(w.text) || next.start - w.end > opts.gap) { sentences.push({ words: cur }); cur = []; }
  });
  const txt = (s: S) => s.words.map((w) => w.text).join(" ").trim();
  const dropped: { text: string; why: string }[] = [];

  sentences.forEach((s, i) => {
    const m = txt(s).match(MARKER);
    if (!m) return;
    s.drop = "marker";
    const before = txt(s).slice(0, m.index).split(/\s+/).filter(Boolean).length;
    if (before < 5 && i > 0 && !sentences[i - 1].drop) sentences[i - 1].drop = "before marker";
  });
  const head = (s: S, n: number) => norm(s.words.slice(0, n).map((w) => w.text).join(" "));
  sentences.forEach((s, i) => {
    if (s.drop || s.words.length < 2) return;
    const n = Math.min(3, s.words.length);
    const later = sentences.slice(i + 1, i + 3).filter((x) => !x.drop && x.words.length > s.words.length);
    if (later.some((x) => head(x, n) === head(s, n))) s.drop = "retake";
  });
  if (!opts.keepIsolated)
    sentences.forEach((s, i) => {
      if (s.drop || s.words.length !== 1) return;
      const w = s.words[0];
      const prev = sentences[i - 1]?.words.at(-1), next = sentences[i + 1]?.words[0];
      const isolated = (!prev || w.start - prev.end > opts.gap) && (!next || next.start - w.end > opts.gap);
      if (isolated && w.end - w.start < 0.7) s.drop = FILLERS.has(norm(w.text)) ? "filler" : "isolated blip";
    });
  for (const s of sentences) if (s.drop) dropped.push({ text: txt(s), why: s.drop });

  const segs: { start: number; end: number; words: W[] }[] = [];
  let run: W[] = [];
  const flush = () => { if (run.length) segs.push({ start: run[0].start, end: run[run.length - 1].end, words: run }); run = []; };
  for (const s of sentences) {
    if (s.drop) { flush(); continue; }
    for (const w of s.words) {
      if (!opts.keepFillers && FILLERS.has(norm(w.text))) { dropped.push({ text: w.text, why: "filler" }); flush(); continue; }
      const last = run[run.length - 1];
      if (last && w.start - last.end > opts.gap) flush();
      run.push(w);
    }
  }
  flush();
  return { segs, dropped };
}
