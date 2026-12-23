// Run: npx tsx --test cli/test/ugc.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { editDecisions } from "../commands/ugc.ts";

// Build words from "text@start" with 0.3 s per word unless a pause marker "|1.2" moves the clock.
function words(script: string) {
  let t = 0;
  const out: { text: string; start: number; end: number }[] = [];
  for (const tok of script.split(" ")) {
    if (tok.startsWith("|")) { t += Number(tok.slice(1)); continue; }
    out.push({ text: tok, start: t, end: t + 0.3 });
    t += 0.32;
  }
  return out;
}
const kept = (r: ReturnType<typeof editDecisions>) => r.segs.map((s) => s.words.map((w) => w.text).join(" ")).join(" / ");

test("scratch that drops the flubbed sentence, keeps the redo", () => {
  const r = editDecisions(words("It takes two minutes. Wait, scratch that. |1 It takes about two minutes."), { gap: 0.45 });
  assert.equal(kept(r), "It takes about two minutes.");
});

test("false start is dropped in favour of the full take", () => {
  const r = editDecisions(words("We built a. |1 We built a tool that drafts quotes."), { gap: 0.45 });
  assert.equal(kept(r), "We built a tool that drafts quotes.");
});

test("fillers and isolated blips are cut, real words stay", () => {
  const r = editDecisions(words("So here is the thing. |1 Um. |1 Lie. |1 That is it."), { gap: 0.45 });
  assert.equal(kept(r), "So here is the thing. / That is it.");
});

test("pauses split segments", () => {
  const r = editDecisions(words("One two three |1.5 four five six"), { gap: 0.45 });
  assert.equal(r.segs.length, 2);
});
