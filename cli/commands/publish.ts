// vs pack | repurpose | metrics — the marketing layer.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FORMATS, PROJECTS, config, fail, loadProject, num, out, probeDuration, projectDir, readJson, saveProject, sh, shLoose, str, writeJson, type Format } from "../lib/core.ts";
import { PRICE, guardSpend, openai, record } from "../lib/openai.ts";
import { cmdNew } from "./project.ts";
import { resolveProvider, stt } from "../lib/speech.ts";
import { qaFile, renderOne } from "./render.ts";

const PLATFORM_RULES = `
TikTok/Reels/Shorts: first line is a hook under 80 chars, no hashtags in the hook, 3 to 5 specific hashtags at the end, CTA in plain words.
LinkedIn: 2 to 4 short lines, a concrete takeaway, no hashtags spam (max 3), no emojis as bullets.
YouTube: title under 60 chars, front-load the payoff, no clickbait the video does not deliver; description first 2 lines carry the value; add chapters if timestamps are given.
X: one line, plain, no hashtags.`;

async function copyDrafts(slug: string, transcript: string, brief: string) {
  guardSpend(slug, PRICE.textPerCall, false);
  const res = await openai().chat.completions.create({
    model: config.openai.textModel,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You write social copy for a small Australian AI consultancy. Plain, specific, short sentences. Australian spelling.
Never use: "unlock", "elevate", "game-changer", "revolutionise", "seamless", "in today's fast-paced world", "dive in", em dashes, emoji bullets.
Never invent results, numbers or testimonials. Only use claims present in the transcript or brief.
${PLATFORM_RULES}
Return JSON: {"titles":[5 strings],"hooks":[3 alternative first lines],"tiktok":string,"linkedin":string,"youtube":{"title":string,"description":string},"x":string,"thumbnailText":[3 options, max 4 words each],"pinnedComment":string}`,
      },
      { role: "user", content: `BRIEF:\n${brief}\n\nTRANSCRIPT:\n${transcript}` },
    ],
  });
  record(slug, "text", PRICE.textPerCall, "pack copy");
  return JSON.parse(res.choices[0].message.content ?? "{}");
}

export async function cmdPack(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  if (!slug) fail("Usage: vs pack <slug> [--draft] [--formats 9x16,1x1,16x9] [--no-render] [--no-copy]");
  const draft = !!flags.draft; // half-size review pack, no paid copy call
  const p = loadProject(slug);
  const dir = projectDir(slug);
  const formats = (str(flags.formats)?.split(",") ?? p.publish?.formats ?? [p.format]) as Format[];
  const pub = path.join(dir, "publish");
  fs.mkdirSync(pub, { recursive: true });
  const files: string[] = [];
  const qa: any[] = [];
  for (const f of formats) {
    if (!FORMATS[f]) fail(`Bad format ${f}`);
    const file = flags["no-render"] ? path.join(dir, "renders", `${slug}-${f}${draft ? "-draft" : ""}.mp4`) : await renderOne(p, f, draft);
    if (!fs.existsSync(file)) fail(`Missing ${file}`);
    const dest = path.join(pub, path.basename(file));
    fs.copyFileSync(file, dest);
    files.push(dest);
    qa.push(qaFile(dest, { ...FORMATS[f], captions: p.props.captions, draft }, path.join(dir, "qa")));
  }
  // Thumbnail candidates: three frames from the main format. Pick one, add text in a design tool or with vs image.
  const main = files[0];
  const dur = probeDuration(main);
  const thumbs: string[] = [];
  [0.12, 0.4, 0.7].forEach((k, i) => {
    const t = path.join(pub, `thumb-${i + 1}.jpg`);
    sh("ffmpeg", ["-y", "-ss", (dur * k).toFixed(2), "-i", main, "-frames:v", "1", "-q:v", "2", t]);
    thumbs.push(t);
  });
  let copy: any = null;
  if (!flags["no-copy"]) {
    const words = path.join(dir, "assets/words.json");
    const transcript = fs.existsSync(words) ? readJson(words).text : JSON.stringify(p.props).slice(0, 3000);
    const brief = fs.existsSync(path.join(dir, "brief.md")) ? fs.readFileSync(path.join(dir, "brief.md"), "utf8") : "";
    if (draft || (await resolveProvider("text", str(flags.provider))) !== "openai") {
      const ask = [
        `# Copy brief for ${slug} (write this yourself, agent)`,
        "",
        "No working OpenAI key, so the agent writes the copy. Follow skills/video-studio/reference/marketing-and-distribution.md and the human-voice skill.",
        "",
        "Write into publish/copy.md: 5 titles, 3 hook lines, TikTok/Reels caption, LinkedIn post, YouTube title + description, X line, 3 thumbnail texts (max 4 words), pinned comment.",
        PLATFORM_RULES,
        "",
        `## Brief\n${brief}`,
        `## Transcript\n${transcript}`,
      ].join("\n");
      fs.writeFileSync(path.join(pub, "copy-brief.md"), ask + "\n");
      copy = { _agent: "publish/copy-brief.md" };
    } else {
    copy = await copyDrafts(slug, transcript, brief);
    const md = [
      `# Publish pack: ${slug}`,
      "",
      "> DRAFT. Run the human-voice skill and slopscan before posting. Jake approves before anything goes live.",
      "",
      `## Titles\n${(copy.titles ?? []).map((t: string) => `- ${t}`).join("\n")}`,
      `## Hook options\n${(copy.hooks ?? []).map((t: string) => `- ${t}`).join("\n")}`,
      `## TikTok / Reels / Shorts\n${copy.tiktok ?? ""}`,
      `## LinkedIn\n${copy.linkedin ?? ""}`,
      `## YouTube\n**${copy.youtube?.title ?? ""}**\n\n${copy.youtube?.description ?? ""}`,
      `## X\n${copy.x ?? ""}`,
      `## Thumbnail text\n${(copy.thumbnailText ?? []).map((t: string) => `- ${t}`).join("\n")}`,
      `## Pinned comment\n${copy.pinnedComment ?? ""}`,
      "",
      `## Files\n${[...files, ...thumbs].map((f) => `- ${path.relative(dir, f)}`).join("\n")}\n- publish/captions.srt (upload as closed captions)`,
    ].join("\n\n");
    fs.writeFileSync(path.join(pub, "copy.md"), md + "\n");
    const scanner = path.join(os.homedir(), ".claude/skills/human-voice/scripts/slopscan.py");
    if (fs.existsSync(scanner)) copy._slopscan = shLoose("python3", [scanner, path.join(pub, "copy.md")]).stdout.slice(0, 1500);
    }
  }
  writeJson(path.join(pub, "pack.json"), { at: new Date().toISOString(), files: files.map((f) => path.relative(dir, f)), thumbs: thumbs.map((f) => path.relative(dir, f)), qa: qa.map((q) => ({ file: path.basename(q.file), pass: q.pass, issues: q.issues })) });
  out({ ok: qa.every((q) => q.pass), files, thumbs, copy: copy?._agent ?? (copy ? "publish/copy.md" : null), slopscan: copy?._slopscan, qa: qa.map((q) => ({ file: path.basename(q.file), pass: q.pass, issues: q.issues })), next: "Look at thumbs + contact sheets, fix copy with human-voice, then ask Jake to approve." });
}

/** Long video -> N short clip projects (UGC template), chosen by hook strength. */
export async function cmdRepurpose(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  const from = str(flags.from);
  if (!slug || !from) fail("Usage: vs repurpose <slug> --from long.mp4 [--clips 5] [--min 20] [--max 55]");
  const n = num(flags.clips, 5), min = num(flags.min, 20), max = num(flags.max, 55);
  const src = path.resolve(from);
  const dir = projectDir(slug);
  fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
  if (!fs.existsSync(path.join(dir, "project.json"))) cmdNew(["UGC", slug], {}, true);
  const dur = probeDuration(src);
  const provider = await resolveProvider("transcribe", str(flags.provider));
  if (provider === "openai") guardSpend(slug, (dur / 60) * PRICE.transcribePerMinute + PRICE.textPerCall * 3, !!flags["allow-over"]);
  const mp3 = path.join(dir, "assets/.long.mp3");
  sh("ffmpeg", ["-y", "-i", src, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "32k", mp3]);
  if (provider === "openai" && fs.statSync(mp3).size > 24 * 1024 * 1024) fail("Audio over 25 MB after compression. Split the source first or use --provider local.");
  const picksFile = str(flags.picks);
  const transcriptFile = path.join(dir, "assets/long-transcript.json");
  let tr: any;
  if (picksFile && fs.existsSync(transcriptFile)) tr = readJson(transcriptFile);
  else {
    tr = await stt(mp3, { provider });
    if (provider === "openai") record(slug, "transcribe", (dur / 60) * PRICE.transcribePerMinute, `repurpose ${dur.toFixed(0)}s`);
  }
  const lines = (tr.segments ?? []).map((s: any) => `[${s.start.toFixed(1)}-${s.end.toFixed(1)}] ${s.text.trim()}`).join("\n");
  writeJson(transcriptFile, { source: src, segments: tr.segments });
  let clips: any[];
  if (picksFile) clips = readJson<any>(path.resolve(picksFile)).clips ?? readJson<any>(path.resolve(picksFile));
  else if ((await resolveProvider("text", str(flags["text-provider"]))) !== "openai") {
    fs.writeFileSync(path.join(dir, "assets/long-transcript.txt"), lines);
    return out({ ok: true, needsAgentPick: true, transcript: "assets/long-transcript.txt", instructions: `Pick ${n} standalone clips of ${min}-${max} s. Each opens with a strong hook (claim, number, question, mistake), makes one point, ends on a complete thought. Write {"clips":[{"start","end","title","hook","why"}]} to picks.json, then run: vs repurpose ${slug} --from ${from} --picks picks.json` });
  } else {
  const res = await openai().chat.completions.create({
    model: config.openai.textModel,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: `Pick the ${n} best standalone short clips (${min}-${max} s) from a transcript. A good clip: opens with a strong hook in its first sentence (a claim, a number, a question, a mistake), makes one point, ends on a complete thought. Do not cut mid-sentence. Return JSON {"clips":[{"start":number,"end":number,"title":string,"hook":string,"why":string}]} using the segment times given.` },
      { role: "user", content: lines.slice(0, 120000) },
    ],
  });
  record(slug, "text", PRICE.textPerCall, "repurpose pick");
  clips = JSON.parse(res.choices[0].message.content ?? "{}").clips ?? [];
  }
  const made: any[] = [];
  clips.slice(0, n).forEach((c, i) => {
    const cs = `${slug}-clip-${i + 1}`;
    cmdNew(["UGC", cs], { force: true }, true);
    const cdir = projectDir(cs);
    const raw = path.join(cdir, "assets/raw.mp4");
    sh("ffmpeg", ["-y", "-ss", String(Math.max(0, c.start - 0.2)), "-to", String(c.end + 0.3), "-i", src, "-c:v", "libx264", "-crf", "17", "-c:a", "aac", raw]);
    const cp = loadProject(cs);
    cp.props.hook = c.hook?.split(" ").slice(0, 8).join(" ") ?? "";
    saveProject(cp);
    made.push({ slug: cs, title: c.title, hook: c.hook, why: c.why, seconds: Number((c.end - c.start).toFixed(1)), next: `vs ugc ${cs} --footage ${path.relative(process.cwd(), raw)} && vs render ${cs} --draft` });
  });
  writeJson(path.join(dir, "assets/clips.json"), made);
  out({ ok: true, clips: made });
}

export function cmdMetrics(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  if (!slug) fail("Usage: vs metrics <slug> --platform tiktok --views 1200 [--avg-view-pct 41] [--hold3s 62] [--likes] [--comments] [--shares] [--saves] [--ctr] [--leads] [--notes \"...\"]");
  loadProject(slug);
  const keys = ["views", "avg-view-pct", "hold3s", "likes", "comments", "shares", "saves", "ctr", "leads"];
  const entry: Record<string, unknown> = { at: new Date().toISOString(), slug, platform: str(flags.platform, "unknown") };
  for (const k of keys) if (typeof flags[k] === "string") entry[k] = Number(flags[k]);
  if (typeof flags.notes === "string") entry.notes = flags.notes;
  const f = path.join(projectDir(slug), "metrics.json");
  const list = fs.existsSync(f) ? readJson<any[]>(f) : [];
  list.push(entry);
  writeJson(f, list);
  fs.appendFileSync(path.join(PROJECTS, "_metrics.jsonl"), JSON.stringify(entry) + "\n");
  out({ ok: true, entry, note: "Log at 48 h and 7 days. Winners' hooks go into skills/video-studio/reference/hooks-that-worked.md." });
}
