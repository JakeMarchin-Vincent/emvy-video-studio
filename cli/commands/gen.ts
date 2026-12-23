// vs image | broll — AI stills and AI b-roll through OpenAI (credits), behind the spend cap.
import fs from "node:fs";
import path from "node:path";
import { config, fail, loadProject, num, out, projectDir, str } from "../lib/core.ts";
import { PRICE, guardSpend, openai, record } from "../lib/openai.ts";

const safeName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "img";

function brandHint(slug: string) {
  const b = loadProject(slug).props.brand;
  return b ? ` Colour palette: deep green-black ${b.colors.ink}, teal ${b.colors.primary}, warm off-white ${b.colors.paper}. Clean, modern, editorial. No text, no logos, no watermarks.` : "";
}

export async function cmdImage(pos: string[], flags: Record<string, string | boolean>) {
  const [slug, prompt] = pos;
  if (!slug || !prompt) fail('Usage: vs image <slug> "<prompt>" [--size 1024x1536|1536x1024|1024x1024] [--quality low|medium|high] [--name hero] [--no-brand]');
  const quality = str(flags.quality, config.openai.imageQuality)!;
  const est = PRICE.image[quality] ?? 0.05;
  guardSpend(slug, est, !!flags["allow-over"]);
  const size = str(flags.size, "1024x1536")!;
  const full = prompt + (flags["no-brand"] ? "" : brandHint(slug));
  const res: any = await openai().images.generate({ model: config.openai.imageModel, prompt: full, size: size as any, quality: quality as any, n: 1 } as any);
  const b64 = res.data?.[0]?.b64_json;
  if (!b64) fail("No image returned.");
  const name = str(flags.name) ?? safeName(prompt);
  const file = path.join(projectDir(slug), "assets/images", `${name}.png`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(b64, "base64"));
  record(slug, "image", est, `${quality} ${size} ${name}`);
  fs.appendFileSync(path.join(projectDir(slug), "assets/PROVENANCE.md"), `- assets/images/${name}.png — AI generated (${config.openai.imageModel}), prompt: "${prompt}"\n`);
  out({ ok: true, file: `assets/images/${name}.png`, usd: est, use: `{"kind":"image","src":"assets/images/${name}.png", ...}` });
}

export async function cmdBroll(pos: string[], flags: Record<string, string | boolean>) {
  const [slug, prompt] = pos;
  if (!slug || !prompt) fail('Usage: vs broll <slug> "<prompt>" [--seconds 4|8|12] [--size 720x1280|1280x720] [--name x]');
  const seconds = num(flags.seconds, 4);
  if (![4, 8, 12].includes(seconds)) fail("--seconds must be 4, 8 or 12");
  const model = str(flags.model, config.openai.videoModel)!;
  const est = seconds * (PRICE.videoPerSecond[model] ?? 0.1);
  guardSpend(slug, est, !!flags["allow-over"]);
  const p = loadProject(slug);
  const size = str(flags.size, p.format === "9x16" ? "720x1280" : "1280x720")!;
  const videos = (openai() as any).videos;
  if (!videos?.create) fail("This OpenAI SDK has no videos API. Update the openai package.");
  let job: any;
  try {
    job = await videos.create({ model, prompt: prompt + " No text, no logos, no people's faces unless asked.", seconds: String(seconds), size });
  } catch (e: any) {
    fail(`Video generation refused: ${e?.status ?? ""} ${e?.message ?? e}. The key may not have Sora access; use vs image + Ken Burns instead.`);
  }
  const started = Date.now();
  while (job.status !== "completed") {
    if (job.status === "failed") fail(`Video job failed: ${JSON.stringify(job.error ?? job)}`);
    if (Date.now() - started > 15 * 60 * 1000) fail(`Timed out waiting for video ${job.id}`);
    await new Promise((r) => setTimeout(r, 8000));
    job = await videos.retrieve(job.id);
    process.stderr.write(`broll ${job.status} ${job.progress ?? ""}\n`);
  }
  const content = await videos.downloadContent(job.id);
  const name = str(flags.name) ?? safeName(prompt);
  const file = path.join(projectDir(slug), "assets/broll", `${name}.mp4`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(await content.arrayBuffer()));
  record(slug, "broll", est, `${model} ${seconds}s ${name}`);
  fs.appendFileSync(path.join(projectDir(slug), "assets/PROVENANCE.md"), `- assets/broll/${name}.mp4 — AI generated (${model}), prompt: "${prompt}"\n`);
  out({ ok: true, file: `assets/broll/${name}.mp4`, usd: est, seconds });
}
