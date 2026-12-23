// vs — EMVY Video Studio CLI. Every command prints JSON. Errors go to stderr as JSON with exit 1.
import { parseArgs, fail } from "./lib/core.ts";

const HELP = `vs — EMVY Video Studio

Project
  vs new <template> <slug> [--format 9x16|16x9|1x1|4x5] [--brand emvy]
      templates: Short, ProductDemo, Walkthrough, UGC, KineticType, Explainer, Ad
  vs doctor                       check tools, keys, versions
  vs setup-local                  free local voice (Kokoro) + transcription (faster-whisper)
  vs cost [slug]                  OpenAI spend (project or this month)

Assets
  vs voice <slug> [--voice x] [--style "..."] [--offset 0] [--provider openai|local]   script.md -> AI voice
  vs transcribe <slug> [--file x]  word-level timestamps (OpenAI Whisper)
  vs captions <slug> [--style highlight|karaoke|block|minimal] [--from words|beats]
  vs record <slug> --take take.json   scripted browser take -> mp4 + cursor/click events
  vs ugc <slug> --footage raw.mp4     auto-edit talking-head footage (cuts silences, flubs, retakes)
  vs image <slug> "<prompt>" [--size 1024x1536] [--name hero]   still / thumbnail (gpt-image)
  vs broll <slug> "<prompt>" [--seconds 4] [--size 720x1280]    AI b-roll clip (Sora)
  vs mix <slug> --music <file>     voice + ducked music, loudness normalised

Output
  vs render <slug> [--format f] [--all-formats] [--draft]
  vs qa <slug | file.mp4>          automated gate + contact sheets to inspect
  vs pack <slug>                   publish pack: formats, thumbnails, copy drafts, captions
  vs repurpose <slug> --from long.mp4 [--clips 5]   long video -> short clip projects
  vs metrics <slug> --platform x --views n ...      log results for the learning loop
  vs selftest [--template Short]   render + QA every template from sample props
`;

const [cmd, ...rest] = process.argv.slice(2);
const { pos, flags } = parseArgs(rest);

const routes: Record<string, () => Promise<unknown> | unknown> = {
  new: async () => (await import("./commands/project.ts")).cmdNew(pos, flags),
  doctor: async () => (await import("./commands/project.ts")).cmdDoctor(),
  "setup-local": async () => (await import("./commands/project.ts")).cmdSetupLocal(),
  cost: async () => (await import("./commands/project.ts")).cmdCost(pos),
  voice: async () => (await import("./commands/audio.ts")).cmdVoice(pos, flags),
  transcribe: async () => (await import("./commands/audio.ts")).cmdTranscribe(pos, flags),
  captions: async () => (await import("./commands/audio.ts")).cmdCaptions(pos, flags),
  mix: async () => (await import("./commands/audio.ts")).cmdMix(pos, flags),
  render: async () => (await import("./commands/render.ts")).cmdRender(pos, flags),
  qa: async () => (await import("./commands/render.ts")).cmdQa(pos, flags),
  selftest: async () => (await import("./commands/render.ts")).cmdSelftest(pos, flags),
  record: async () => (await import("./commands/record.ts")).cmdRecord(pos, flags),
  ugc: async () => (await import("./commands/ugc.ts")).cmdUgc(pos, flags),
  image: async () => (await import("./commands/gen.ts")).cmdImage(pos, flags),
  broll: async () => (await import("./commands/gen.ts")).cmdBroll(pos, flags),
  pack: async () => (await import("./commands/publish.ts")).cmdPack(pos, flags),
  repurpose: async () => (await import("./commands/publish.ts")).cmdRepurpose(pos, flags),
  metrics: async () => (await import("./commands/publish.ts")).cmdMetrics(pos, flags),
};

if (!cmd || cmd === "help" || flags.help) {
  process.stdout.write(HELP);
} else if (!routes[cmd]) {
  fail(`Unknown command "${cmd}". Run: vs help`);
} else {
  Promise.resolve(routes[cmd]()).catch((e) => fail(e?.stack ?? String(e)));
}
