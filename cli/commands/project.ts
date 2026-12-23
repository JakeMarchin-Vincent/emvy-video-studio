// vs new | doctor | cost
import fs from "node:fs";
import path from "node:path";
import { TEMPLATE_DEFAULTS } from "../../remotion/defaults.ts";
import { FORMATS, PROJECTS, ROOT, config, fail, loadBrand, loadEnvKey, out, projectDir, readJson, saveProject, shLoose, str, type Format, type Project } from "../lib/core.ts";
import { projectSpend } from "../lib/openai.ts";

export function brandForProps(name: string, dir: string) {
  const b = loadBrand(name);
  if (b.logo) {
    const from = path.join(ROOT, "brands", b.logo);
    const to = path.join(dir, "brand", b.logo);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (fs.existsSync(from)) fs.copyFileSync(from, to);
  }
  const { spellings, ...rest } = b;
  return { ...rest, logo: b.logo ? `brand/${b.logo}` : undefined };
}

export function cmdNew(pos: string[], flags: Record<string, string | boolean>, silent = false) {
  const [template, slug] = pos;
  if (!template || !slug) fail("Usage: vs new <template> <slug> [--format 9x16] [--brand neutral|emvy]");
  const def = TEMPLATE_DEFAULTS[template];
  if (!def) fail(`Unknown template "${template}". One of: ${Object.keys(TEMPLATE_DEFAULTS).join(", ")}`);
  const dir = projectDir(slug);
  if (fs.existsSync(path.join(dir, "project.json")) && !flags.force) fail(`Project "${slug}" exists. Use --force to overwrite.`);
  const format = (str(flags.format) ?? def.format) as Format;
  if (!FORMATS[format]) fail(`Bad format. One of: ${Object.keys(FORMATS).join(", ")}`);
  const brand = str(flags.brand, "neutral")!; // no EMVY branding unless asked (Jake, 14 Dec)
  for (const d of ["assets", "renders", "qa", "publish"]) fs.mkdirSync(path.join(dir, d), { recursive: true });
  for (const d of ["sfx", "music"]) {
    const from = path.join(ROOT, "assets", d);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(dir, d), { recursive: true });
  }
  const p: Project = {
    slug,
    template,
    format,
    brand,
    created: new Date().toISOString(),
    publish: { formats: [format], platform: format === "9x16" ? "tiktok,reels,shorts" : "youtube,linkedin" },
    props: { format, brand: brandForProps(brand, dir), durationInSeconds: def.durationInSeconds || 5, ...structuredClone(def.props) },
  };
  saveProject(p);
  const brief = path.join(dir, "brief.md");
  if (!fs.existsSync(brief))
    fs.writeFileSync(
      brief,
      `# Brief: ${slug}\n\n- Goal (one action the viewer takes):\n- Audience:\n- Platform(s):\n- Hook (first 2 seconds):\n- Proof we can show (real, permitted):\n- CTA:\n- Approval needed from: Jake\n`,
    );
  const script = path.join(dir, "script.md");
  if (!fs.existsSync(script)) fs.writeFileSync(script, `# Voiceover script. One beat per paragraph. Lines starting with # are ignored.\n\n`);
  if (!silent) out({ ok: true, project: dir, template, format, next: ["edit brief.md + script.md", "vs voice " + slug, "vs captions " + slug, "vs render " + slug + " --draft", "vs qa " + slug] });
}

export function cmdDoctor() {
  const check = (name: string, cmd: string, args: string[]) => {
    const r = shLoose(cmd, args);
    return { name, ok: r.code === 0, detail: (r.stdout || r.stderr).split("\n")[0].slice(0, 100) };
  };
  const node = Number(process.versions.node.split(".")[0]);
  const checks = [
    { name: "node>=22", ok: node >= 22, detail: process.versions.node },
    check("ffmpeg", "ffmpeg", ["-version"]),
    check("ffprobe", "ffprobe", ["-version"]),
    { name: "OPENAI_API_KEY", ok: !!loadEnvKey("OPENAI_API_KEY"), detail: loadEnvKey("OPENAI_API_KEY") ? "found" : "missing (voice/transcribe/image/broll need it)" },
    { name: "remotion", ok: fs.existsSync(path.join(ROOT, "node_modules/remotion")), detail: readJson(path.join(ROOT, "node_modules/remotion/package.json")).version },
    { name: "playwright-chromium", ok: shLoose(path.join(ROOT, "node_modules/.bin/playwright"), ["--version"]).code === 0, detail: "run `npx playwright install chromium` if record fails" },
  ];
  out({ ok: checks.every((c) => c.ok), checks, spendCapPerProjectUsd: config.spendCapPerProjectUsd, projects: PROJECTS });
}

export function cmdCost(pos: string[]) {
  const [slug] = pos;
  if (slug) return out({ slug, usd: Number(projectSpend(slug).toFixed(4)), cap: config.spendCapPerProjectUsd, entries: fs.existsSync(path.join(projectDir(slug), "cost.json")) ? readJson(path.join(projectDir(slug), "cost.json")) : [] });
  const f = path.join(PROJECTS, "_ledger.jsonl");
  const lines = fs.existsSync(f) ? fs.readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  const month = new Date().toISOString().slice(0, 7);
  const monthUsd = lines.filter((e) => e.at.startsWith(month)).reduce((a, e) => a + e.usd, 0);
  out({ month, usd: Number(monthUsd.toFixed(4)), entries: lines.length });
}

/** One-time: Python venv with Kokoro (voice) + faster-whisper (captions) so the studio runs at $0. */
export function cmdSetupLocal() {
  const venv = path.join(ROOT, ".venv");
  const py = path.join(venv, "bin/python");
  if (!fs.existsSync(py)) {
    const r = shLoose("python3", ["-m", "venv", venv]);
    if (r.code !== 0) fail(`python3 -m venv failed: ${r.stderr.slice(-400)} (apt install python3-venv)`);
  }
  const pip = shLoose(py, ["-m", "pip", "install", "-q", "--upgrade", "pip", "kokoro-onnx==0.4.9", "soundfile", "requests", "faster-whisper>=1.2"]);
  if (pip.code !== 0) fail(`pip install failed: ${pip.stderr.slice(-800)}`);
  const models = path.join(ROOT, "models/kokoro");
  fs.mkdirSync(models, { recursive: true });
  const base = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0";
  for (const f of ["kokoro-v1.0.onnx", "voices-v1.0.bin"]) {
    const dest = path.join(models, f);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 1_000_000) continue;
    const r = shLoose("curl", ["-fsSL", "-o", dest, `${base}/${f}`]);
    if (r.code !== 0) fail(`Download failed for ${f}: ${r.stderr}`);
  }
  const pw = shLoose(path.join(ROOT, "node_modules/.bin/playwright"), ["install", "chromium-headless-shell"]);
  if (pw.code !== 0) fail(`playwright install failed: ${pw.stderr.slice(-400)}`);
  out({ ok: true, venv, models, note: "Voices: am_michael, am_fenrir, af_heart, af_bella, bm_george, bf_emma. Whisper model downloads on first transcribe." });
}
