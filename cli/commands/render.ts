// vs render | qa | selftest
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { TEMPLATE_DEFAULTS } from "../../remotion/defaults.ts";
import { FORMATS, ROOT, config, fail, loadProject, out, projectDir, sh, shLoose, str, writeJson, type Format, type Project } from "../lib/core.ts";
import { brandForProps, cmdNew } from "./project.ts";

export async function renderOne(p: Project, format: Format, draft: boolean, quiet = false) {
  const dir = projectDir(p.slug);
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, "remotion/index.ts"), publicDir: dir, onProgress: () => undefined });
  const inputProps = { ...p.props, format };
  const composition = await selectComposition({ serveUrl, id: p.template, inputProps });
  const raw = path.join(dir, "renders", `.${p.slug}-${format}${draft ? "-draft" : ""}.raw.mp4`);
  const final = path.join(dir, "renders", `${p.slug}-${format}${draft ? "-draft" : ""}.mp4`);
  fs.mkdirSync(path.dirname(raw), { recursive: true });
  let last = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: raw,
    inputProps,
    crf: draft ? 28 : 16,
    scale: draft ? 0.5 : 1,
    pixelFormat: "yuv420p",
    colorSpace: "bt709",
    audioBitrate: "192k",
    concurrency: Math.max(1, Math.floor(os.cpus().length * 0.75)),
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 10) * 10;
      if (!quiet && pct !== last) { last = pct; process.stderr.write(`render ${format} ${pct}%\n`); }
    },
  });
  // Loudness pass (two-pass loudnorm) so every export lands on target. Video stream is copied.
  const hasAudio = sh("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", raw]).stdout.trim().length > 0;
  if (hasAudio) {
    const target = config.loudness.social, tp = config.loudness.truePeak;
    const m = shLoose("ffmpeg", ["-i", raw, "-af", `loudnorm=I=${target}:TP=${tp}:LRA=11:print_format=json`, "-f", "null", "-"]);
    const j = m.stderr.slice(m.stderr.lastIndexOf("{"), m.stderr.lastIndexOf("}") + 1);
    let filter = `loudnorm=I=${target}:TP=${tp}:LRA=11`;
    try {
      const s = JSON.parse(j);
      if (Number.isFinite(Number(s.input_i)) && Number(s.input_i) > -70)
        filter += `:measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}:measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true`;
    } catch { /* single-pass fallback */ }
    // Trim audio to the exact video length: AAC priming and loudnorm can leave a tail.
    const vdur = sh("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration", "-of", "csv=p=0", raw]).stdout.trim();
    sh("ffmpeg", ["-y", "-i", raw, "-c:v", "copy", "-af", `${filter},atrim=0:${vdur}`, "-t", vdur, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final]);
    fs.rmSync(raw);
  } else {
    fs.renameSync(raw, final);
  }
  return final;
}

export async function cmdRender(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  if (!slug) fail("Usage: vs render <slug> [--format 9x16] [--all-formats] [--draft]");
  const p = loadProject(slug);
  if (!p.props.durationInSeconds) fail("durationInSeconds is 0. Run vs voice / vs record / vs ugc first, or set it in project.json.");
  const formats: Format[] = flags["all-formats"] ? (p.publish?.formats ?? [p.format]) : [(str(flags.format) as Format) ?? p.format];
  for (const f of formats) if (!FORMATS[f]) fail(`Bad format ${f}`);
  const files: string[] = [];
  for (const f of formats) files.push(await renderOne(p, f, !!flags.draft));
  out({ ok: true, files, next: `vs qa ${slug}` });
}

// ---------------- QA gate ----------------
type Issue = { level: "error" | "warn"; check: string; detail: string };

export function qaFile(file: string, expect?: { width: number; height: number; captions?: any; lufs?: number; draft?: boolean }, qaDir?: string) {
  const issues: Issue[] = [];
  const probe = JSON.parse(sh("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]).stdout);
  const v = probe.streams.find((s: any) => s.codec_type === "video");
  const a = probe.streams.find((s: any) => s.codec_type === "audio");
  const duration = Number(probe.format.duration);
  const [fn, fd] = String(v?.r_frame_rate ?? "0/1").split("/").map(Number);
  const fps = fn / (fd || 1);
  if (!v) issues.push({ level: "error", check: "video", detail: "no video stream" });
  if (v && v.codec_name !== "h264") issues.push({ level: "warn", check: "codec", detail: v.codec_name });
  if (v && v.pix_fmt !== "yuv420p") issues.push({ level: "error", check: "pix_fmt", detail: `${v.pix_fmt} (needs yuv420p for social players)` });
  if (expect && v && !expect.draft && (v.width !== expect.width || v.height !== expect.height)) issues.push({ level: "error", check: "size", detail: `${v.width}x${v.height}, expected ${expect.width}x${expect.height}` });
  if (Math.abs(fps - config.fps) > 0.5) issues.push({ level: "warn", check: "fps", detail: String(fps) });

  if (v && a && Math.abs(Number(a.duration) - Number(v.duration)) > 0.05)
    issues.push({ level: "warn", check: "av-length", detail: `audio ${a.duration}s vs video ${v.duration}s` });
  let loudness: { I?: number; TP?: number } = {};
  if (a) {
    const r = shLoose("ffmpeg", ["-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]);
    const summary = r.stderr.slice(r.stderr.lastIndexOf("Summary:"));
    const I = Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
    const TP = Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
    loudness = { I, TP };
    const target = expect?.lufs ?? config.loudness.social;
    if (Number.isFinite(I) && Math.abs(I - target) > 1.5) issues.push({ level: "error", check: "loudness", detail: `${I} LUFS, target ${target}` });
    if (Number.isFinite(TP) && TP > config.loudness.truePeak + 0.5) issues.push({ level: "error", check: "true-peak", detail: `${TP} dBFS` });
    const sil = shLoose("ffmpeg", ["-i", file, "-af", "silencedetect=n=-45dB:d=2.5", "-f", "null", "-"]).stderr.match(/silence_start: [\d.]+/g) ?? [];
    if (sil.length) issues.push({ level: "warn", check: "silence", detail: `${sil.length} gap(s) over 2.5 s: ${sil.slice(0, 3).join(", ")}` });
  } else issues.push({ level: "warn", check: "audio", detail: "no audio stream (fine for silent loops; social autoplay is often muted, so captions matter)" });

  const black = shLoose("ffmpeg", ["-i", file, "-vf", "blackdetect=d=0.5:pix_th=0.05", "-an", "-f", "null", "-"]).stderr.match(/black_start:[\d.]+ black_end:[\d.]+/g) ?? [];
  if (black.length) issues.push({ level: "error", check: "black-frames", detail: black.slice(0, 3).join("; ") });
  const freeze = shLoose("ffmpeg", ["-i", file, "-vf", "freezedetect=n=-60dB:d=1.5", "-an", "-f", "null", "-"]).stderr.match(/freeze_start: [\d.]+/g) ?? [];
  if (freeze.length) issues.push({ level: "warn", check: "frozen-frames", detail: `${freeze.length} still section(s) over 1.5 s: ${freeze.slice(0, 4).join(", ")}. Fine for a held title; bad mid-demo.` });

  if (expect?.captions?.pages) {
    const long = expect.captions.pages.filter((pg: any) => pg.tokens.map((t: any) => t.text.trim()).join(" ").length > 42);
    const short = expect.captions.pages.filter((pg: any) => pg.toMs - pg.fromMs < 300);
    if (long.length) issues.push({ level: "warn", check: "caption-length", detail: `${long.length} page(s) over 42 chars` });
    if (short.length) issues.push({ level: "warn", check: "caption-flash", detail: `${short.length} page(s) on screen under 0.3 s` });
  }

  const sheets: string[] = [];
  if (qaDir) {
    fs.mkdirSync(qaDir, { recursive: true });
    const base = path.basename(file, ".mp4");
    const contact = path.join(qaDir, `${base}-contact.jpg`);
    const n = 12;
    sh("ffmpeg", ["-y", "-i", file, "-vf", `fps=${n}/${Math.max(duration, 0.1)},scale=360:-2,tile=4x3:padding=6:color=white`, "-frames:v", "1", "-q:v", "3", contact]);
    sheets.push(contact);
    const scenes = path.join(qaDir, `${base}-cuts.jpg`);
    const r = shLoose("ffmpeg", ["-y", "-i", file, "-vf", "select='gt(scene,0.25)',scale=360:-2,tile=4x2:padding=6:color=white", "-fps_mode", "vfr", "-frames:v", "1", "-q:v", "3", scenes]);
    if (r.code === 0 && fs.existsSync(scenes)) sheets.push(scenes);
  }
  const errors = issues.filter((i) => i.level === "error").length;
  return { file, pass: errors === 0, duration: Number(duration.toFixed(2)), size: v ? `${v.width}x${v.height}` : null, fps, loudness, issues, sheets };
}

export function cmdQa(pos: string[], flags: Record<string, string | boolean>) {
  const [target] = pos;
  if (!target) fail("Usage: vs qa <slug | file.mp4>");
  let reports: any[] = [];
  if (target.endsWith(".mp4")) {
    reports = [qaFile(path.resolve(target), undefined, path.join(path.dirname(path.resolve(target)), "qa"))];
  } else {
    const p = loadProject(target);
    const dir = projectDir(target);
    const files = fs.readdirSync(path.join(dir, "renders")).filter((f) => f.endsWith(".mp4") && !f.startsWith("."));
    if (!files.length) fail("No renders yet. Run vs render first.");
    reports = files.map((f) => {
      const fmt = (f.match(/-(9x16|16x9|1x1|4x5)(-draft)?\.mp4$/)?.[1] ?? p.format) as Format;
      return qaFile(path.join(dir, "renders", f), { ...FORMATS[fmt], captions: p.props.captions, draft: f.includes("-draft") }, path.join(dir, "qa"));
    });
    writeJson(path.join(dir, "qa/report.json"), { at: new Date().toISOString(), reports });
  }
  out({
    ok: reports.every((r) => r.pass),
    reports,
    reminder: "Automated pass is the floor. Open every contact/cuts sheet and look: hook in first 2 s, text readable, nothing cropped, captions clear of UI, brand right, claims true.",
  });
  if (!reports.every((r) => r.pass) && !flags["no-exit"]) process.exitCode = 2;
}

export async function cmdSelftest(_pos: string[], flags: Record<string, string | boolean>) {
  const only = str(flags.template);
  const results: any[] = [];
  for (const [template, def] of Object.entries(TEMPLATE_DEFAULTS)) {
    if (!def.durationInSeconds) continue; // needs a recording or footage
    if (only && only !== template) continue;
    const slug = `selftest-${template.toLowerCase()}`;
    const dir = projectDir(slug);
    if (!fs.existsSync(path.join(dir, "project.json"))) cmdNew([template, slug], { force: true }, true);
    const p = loadProject(slug);
    p.props.brand = brandForProps(p.brand, dir);
    const file = await renderOne(p, p.format, true, true);
    const r = qaFile(file, { ...FORMATS[p.format], captions: p.props.captions, draft: true }, path.join(dir, "qa"));
    results.push({ template, pass: r.pass, file, issues: r.issues, sheets: r.sheets });
  }
  out({ ok: results.every((r) => r.pass), results });
  if (!results.every((r) => r.pass)) process.exitCode = 2;
}
