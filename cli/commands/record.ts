// vs record: scripted browser take -> high-quality mp4 + cursor/click/scroll events.
// Uses Chrome's screencast (lossless-ish JPEG frames with exact timestamps), not Playwright's low-bitrate recorder.
// The real cursor is never captured; the template draws a smooth one from events.json.
import fs from "node:fs";
import path from "node:path";
import { chromium, type Page } from "playwright";
import { fail, loadProject, out, probeDuration, projectDir, readJson, saveProject, sh, str, writeJson } from "../lib/core.ts";

type Step =
  | { do: "goto"; url: string }
  | { do: "wait"; ms: number }
  | { do: "move"; selector: string; ms?: number }
  | { do: "click"; selector: string; ms?: number }
  | { do: "type"; selector?: string; text: string; delay?: number }
  | { do: "press"; key: string }
  | { do: "scroll"; y: number; ms?: number }
  | { do: "hover"; selector: string; ms?: number }
  | { do: "chapter"; title: string }
  | { do: "callout"; text: string; selector: string; duration?: number };

type Take = {
  url: string;
  viewport?: { width: number; height: number };
  scale?: number;
  colorScheme?: "light" | "dark";
  hideScrollbars?: boolean;
  steps: Step[];
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export async function cmdRecord(pos: string[], flags: Record<string, string | boolean>) {
  const [slug] = pos;
  if (!slug) fail("Usage: vs record <slug> --take take.json [--headed]");
  const p = loadProject(slug);
  const dir = projectDir(slug);
  const takeFile = path.resolve(dir, str(flags.take, "take.json")!);
  if (!fs.existsSync(takeFile)) fail(`Missing take file ${takeFile}. See skills/video-studio/reference/screen-recording.md`);
  const take: Take = readJson(takeFile);
  const vp = take.viewport ?? { width: 1920, height: 1080 };
  const scale = take.scale ?? 1;
  const framesDir = path.join(dir, "assets/.frames");
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  const browser = await chromium.launch({ headless: !flags.headed });
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: scale, colorScheme: take.colorScheme ?? "light" });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const frames: { file: string; ts: number }[] = [];
  let n = 0;
  cdp.on("Page.screencastFrame", async (f: any) => {
    const file = path.join(framesDir, `${String(n++).padStart(6, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(f.data, "base64"));
    frames.push({ file, ts: f.metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => undefined);
  });

  const events: { t: number; type: "move" | "click" | "scroll"; x: number; y: number }[] = [];
  const chapters: { at: number; title: string }[] = [];
  const callouts: { at: number; duration: number; text: string; x: number; y: number }[] = [];
  let t0 = 0; // wall clock seconds when screencast started
  let mouse = { x: vp.width * 0.5, y: vp.height * 0.6 };
  const now = () => Date.now() / 1000 - t0;

  async function centre(page: Page, selector: string) {
    const loc = page.locator(selector).first();
    await loc.scrollIntoViewIfNeeded({ timeout: 8000 });
    const b = await loc.boundingBox();
    if (!b) fail(`Selector not visible: ${selector}`);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }
  async function glide(to: { x: number; y: number }, ms = 750) {
    // Curved, eased path like a human hand. Logged every step for the drawn cursor.
    const from = { ...mouse };
    const bend = { x: (to.y - from.y) * 0.12, y: (from.x - to.x) * 0.12 };
    const steps = Math.max(8, Math.round(ms / 16));
    for (let i = 1; i <= steps; i++) {
      const k = easeInOut(i / steps);
      const arc = Math.sin(Math.PI * k);
      const x = from.x + (to.x - from.x) * k + bend.x * arc;
      const y = from.y + (to.y - from.y) * k + bend.y * arc;
      await page.mouse.move(x, y);
      events.push({ t: now(), type: "move", x, y });
      await sleep(ms / steps);
    }
    mouse = to;
  }

  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: vp.width * scale, maxHeight: vp.height * scale, everyNthFrame: 1 });
  t0 = Date.now() / 1000;
  let trimStart = 0;
  events.push({ t: 0, type: "move", ...mouse });

  try {
    await page.goto(take.url, { waitUntil: "networkidle" });
    if (take.hideScrollbars !== false) await page.addStyleTag({ content: "::-webkit-scrollbar{display:none} html{scrollbar-width:none}" });
    await sleep(400);
    trimStart = now();
    for (const s of take.steps) {
      switch (s.do) {
        case "goto": await page.goto(s.url, { waitUntil: "networkidle" }); break;
        case "wait": await sleep(s.ms); break;
        case "move": case "hover": await glide(await centre(page, s.selector), s.ms); await sleep(250); break;
        case "click": {
          const c = await centre(page, s.selector);
          await glide(c, s.ms);
          await sleep(120);
          events.push({ t: now(), type: "click", x: c.x, y: c.y });
          await page.mouse.down(); await sleep(70); await page.mouse.up();
          await page.waitForLoadState("networkidle").catch(() => undefined);
          await sleep(500);
          break;
        }
        case "type":
          if (s.selector) { const c = await centre(page, s.selector); await glide(c); events.push({ t: now(), type: "click", ...c }); await page.mouse.click(c.x, c.y); }
          await page.keyboard.type(s.text, { delay: s.delay ?? 55 });
          await sleep(300);
          break;
        case "press": await page.keyboard.press(s.key); await sleep(400); break;
        case "scroll": {
          const ms = s.ms ?? 1200, steps = Math.round(ms / 16);
          let done = 0;
          for (let i = 1; i <= steps; i++) {
            const target = s.y * easeInOut(i / steps);
            await page.mouse.wheel(0, target - done);
            done = target;
            await sleep(ms / steps);
          }
          events.push({ t: now(), type: "scroll", ...mouse });
          await sleep(300);
          break;
        }
        case "chapter": chapters.push({ at: now(), title: s.title }); break;
        case "callout": { const c = await centre(page, s.selector); callouts.push({ at: now(), duration: s.duration ?? 2.5, text: s.text, x: c.x, y: c.y }); break; }
      }
    }
    await sleep(800);
  } finally {
    await cdp.send("Page.stopScreencast").catch(() => undefined);
    await browser.close();
  }
  if (frames.length < 2) fail("Screencast captured no frames.");

  // Frames arrive only when the page changes; turn them into a constant 30 fps video with true timing.
  const end = now();
  const lines = ["ffconcat version 1.0"];
  frames.forEach((f, i) => {
    const next = frames[i + 1]?.ts ?? t0 + end;
    lines.push(`file '${f.file}'`, `duration ${Math.max(0.001, next - f.ts).toFixed(4)}`);
  });
  lines.push(`file '${frames[frames.length - 1].file}'`);
  const offset = Math.max(0, frames[0].ts - t0); // first frame time on our clock
  const list = path.join(framesDir, "list.ffconcat");
  fs.writeFileSync(list, lines.join("\n"));
  const mp4 = path.join(dir, "assets/take.mp4");
  sh("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-vf", `tpad=start_duration=${offset.toFixed(3)}:start_mode=clone,fps=30,scale=${vp.width * scale}:${vp.height * scale}:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "slow", "-crf", "14", mp4]);
  fs.rmSync(framesDir, { recursive: true, force: true });
  const total = probeDuration(mp4);

  // Events are in viewport CSS px; the template maps them to recording px.
  const toPx = (v: number) => v * scale;
  const demo = {
    src: "assets/take.mp4",
    width: vp.width * scale,
    height: vp.height * scale,
    trimStart: Number(trimStart.toFixed(3)),
    duration: Number((total - trimStart).toFixed(3)),
    url: take.url,
    events: events.map((e) => ({ ...e, t: Number(e.t.toFixed(3)), x: Math.round(toPx(e.x)), y: Math.round(toPx(e.y)) })),
  };
  writeJson(path.join(dir, "assets/events.json"), { demo, chapters, callouts });
  p.props.demo = demo;
  if (chapters.length) p.props.chapters = chapters;
  if (callouts.length) p.props.callouts = callouts.map((c) => ({ ...c, x: toPx(c.x), y: toPx(c.y) }));
  p.props.durationInSeconds = Number(((p.props.introSeconds ?? 2.4) + demo.duration + (p.props.outroSeconds ?? 3)).toFixed(2));
  saveProject(p);
  out({ ok: true, take: mp4, seconds: demo.duration, frames: frames.length, clicks: events.filter((e) => e.type === "click").length, chapters: chapters.length, durationInSeconds: p.props.durationInSeconds, next: `vs render ${slug} --draft` });
}
