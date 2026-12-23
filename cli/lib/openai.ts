// One OpenAI client with a per-project spend cap and cost ledger.
import fs from "node:fs";
import path from "node:path";
import OpenAI from "openai";
import { config, fail, loadEnvKey, projectDir, PROJECTS } from "./core.ts";

let client: OpenAI | undefined;
export function openai() {
  if (client) return client;
  const key = loadEnvKey("OPENAI_API_KEY");
  if (!key) fail("OPENAI_API_KEY not found (env, ./.env, ~/.config/video-studio/.env or ~/.hermes/.env).");
  client = new OpenAI({ apiKey: key });
  return client;
}

// Rough list prices (USD). Estimates only; the OpenAI dashboard is the truth.
export const PRICE = {
  ttsPerMinute: 0.015,
  transcribePerMinute: 0.006,
  image: { low: 0.011, medium: 0.042, high: 0.167 } as Record<string, number>,
  videoPerSecond: { "sora-2": 0.1, "sora-2-pro": 0.3 } as Record<string, number>,
  textPerCall: 0.002,
};

type Entry = { at: string; slug: string; kind: string; usd: number; note?: string };

export function projectSpend(slug: string): number {
  const f = path.join(projectDir(slug), "cost.json");
  if (!fs.existsSync(f)) return 0;
  return (JSON.parse(fs.readFileSync(f, "utf8")) as Entry[]).reduce((a, e) => a + e.usd, 0);
}

/** Stops the run if this call would push the project over its cap. */
export function guardSpend(slug: string, estimateUsd: number, allowOver = false) {
  const spent = projectSpend(slug);
  const cap = config.spendCapPerProjectUsd;
  if (!allowOver && spent + estimateUsd > cap) {
    fail(`Spend cap: project used $${spent.toFixed(3)}; this call ~$${estimateUsd.toFixed(3)}; cap $${cap}. Pass --allow-over only with Jake's OK.`);
  }
}

export function record(slug: string, kind: string, usd: number, note?: string) {
  const entry: Entry = { at: new Date().toISOString(), slug, kind, usd: Number(usd.toFixed(4)), note };
  const f = path.join(projectDir(slug), "cost.json");
  const list: Entry[] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [];
  list.push(entry);
  fs.writeFileSync(f, JSON.stringify(list, null, 2));
  fs.mkdirSync(PROJECTS, { recursive: true });
  fs.appendFileSync(path.join(PROJECTS, "_ledger.jsonl"), JSON.stringify(entry) + "\n");
}
