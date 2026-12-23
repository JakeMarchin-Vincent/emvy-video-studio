// Shared helpers: paths, config, project file, shell, JSON output.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const PROJECTS = process.env.VS_PROJECTS ?? path.join(ROOT, "projects");

export type Format = "9x16" | "16x9" | "1x1" | "4x5";
export const FORMATS: Record<Format, { width: number; height: number }> = {
  "9x16": { width: 1080, height: 1920 },
  "16x9": { width: 1920, height: 1080 },
  "1x1": { width: 1080, height: 1080 },
  "4x5": { width: 1080, height: 1350 },
};

export type Config = {
  spendCapPerProjectUsd: number;
  openai: Record<string, string>;
  loudness: { social: number; youtube: number; truePeak: number };
  fps: number;
};

export function readJson<T = any>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
export function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

export const config: Config = readJson(path.join(ROOT, "vs.config.json"));

export type Project = {
  slug: string;
  template: string;
  format: Format;
  brand: string;
  created: string;
  publish?: { formats?: Format[]; platform?: string };
  props: Record<string, any>;
};

export function projectDir(slug: string) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) fail(`Bad slug "${slug}". Use lowercase letters, numbers and dashes.`);
  return path.join(PROJECTS, slug);
}
export function loadProject(slug: string): Project {
  const file = path.join(projectDir(slug), "project.json");
  if (!fs.existsSync(file)) fail(`No project "${slug}". Run: vs new <template> ${slug}`);
  return readJson(file);
}
export function saveProject(p: Project) {
  writeJson(path.join(projectDir(p.slug), "project.json"), p);
}
export function loadBrand(name: string) {
  const file = path.join(ROOT, "brands", `${name}.json`);
  if (!fs.existsSync(file)) fail(`No brand "${name}" in brands/.`);
  return readJson(file);
}

export function sh(cmd: string, args: string[], opts: { cwd?: string } = {}) {
  const r = spawnSync(cmd, args, { cwd: opts.cwd, encoding: "utf8", maxBuffer: 1024 * 1024 * 256 });
  if (r.status !== 0) fail(`${cmd} failed: ${(r.stderr || r.stdout || String(r.error ?? "")).slice(-1500)}`);
  return { stdout: r.stdout, stderr: r.stderr };
}
export function shLoose(cmd: string, args: string[]) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1024 * 1024 * 256 });
  return { code: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}
export function probeDuration(file: string): number {
  const { stdout } = sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return Number(stdout.trim());
}

export function out(data: unknown) {
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");
}
export function fail(msg: string): never {
  process.stderr.write(JSON.stringify({ ok: false, error: msg }) + "\n");
  process.exit(1);
}

// Minimal flag parser: positional args + --key value / --flag.
export function parseArgs(argv: string[]) {
  const pos: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) { flags[key] = next; i++; } else flags[key] = true;
    } else pos.push(a);
  }
  return { pos, flags };
}
export const str = (v: string | boolean | undefined, d?: string) => (typeof v === "string" ? v : d);
export const num = (v: string | boolean | undefined, d: number) => (typeof v === "string" ? Number(v) : d);

// Load a key from env, then known .env files. Never prints the key.
export function loadEnvKey(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  const candidates = [
    path.join(ROOT, ".env"),
    path.join(os.homedir(), ".config/video-studio/.env"),
    path.join(os.homedir(), ".hermes/.env"),
  ];
  for (const f of candidates) {
    if (!fs.existsSync(f)) continue;
    const m = fs.readFileSync(f, "utf8").match(new RegExp(`^(?:export )?${name}=["']?([^"'\\n]+)`, "m"));
    if (m) return m[1].trim();
  }
  return undefined;
}

export const secondsToFrames = (s: number) => Math.round(s * config.fps);
