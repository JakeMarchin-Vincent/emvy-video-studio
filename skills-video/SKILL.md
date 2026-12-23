---
name: video-studio
description: Make finished videos end to end with the EMVY Video Studio (`vs` CLI + Remotion templates). Use for short-form social video, product demos, screen-recorded walkthroughs and tutorials, UGC / talking-head edits, explainers, kinetic-type posts, ads, captions, AI voiceover, sound design, thumbnails, repurposing long videos into clips, and publish packs. Triggers: "make a video", "reel", "short", "TikTok", "demo video", "screen recording", "walkthrough", "tutorial video", "UGC", "talking head", "captions", "voiceover", "b-roll", "clip this", "repurpose", "ad creative", "thumbnail".
---

# Video Studio

## Jake post attachments and shared effects

For Jake's X/LinkedIn attachments load `post-to-visual`, then `/home/dusk/emvy/07-vault/maya/content/post-to-visual-2026-12-16/shared-video-library/README.md` and `film-craft.md`. Use its source/licence-aware effects entries instead of another recipe list. Named effects require visible before/mid/after-frame proof; one world and a moving reference comparison are part of finishing before Review. No EMVY branding in these videos, no paid AI-video generation, no automatic installs. On the VPS the `vs` shim already guards heavy subcommands; do not nest it inside emvy-heavy. Doctor is not capture proof; use an existing browser executable rather than silently downloading one. Existing native functions remain available; this commission selects only permitted routes.

One CLI (`vs`), seven templates, one QA gate. Every command prints JSON.

## Where it lives
- VPS (renders here, 8 cores): `~/emvy/projects/video-studio`
- Mac: `~/emvy/02-products/video-studio` (4-core Intel: drafts only)
- Repo: `JakeMarchin-Vincent/video-studio`
- Run `vs doctor` first. Run `vs setup-local` once per machine.

## Creative foundation: Claude cinematic and motion skills

Before planning a new film, read [Claude cinematic core](references/claude-cinematic-core.md). Jake wants the whole usable Claude Code cinematic/motion collection as our creative foundation, not optional inspiration or one fixed template. Read the relevant upstream skill instructions and record their chosen techniques in the existing brief before selecting the template. Community Claude Code skills are not automatically official Anthropic skills. Preserve existing production ownership, approval steps and spending limits.

## Pick the template
| Job | Template | Input you need |
|---|---|---|
| Social short from a script | `Short` | script.md, optional images/clips |
| Product demo, site tour | `ProductDemo` | take.json (scripted browser steps) |
| Step-by-step tutorial | `Walkthrough` | take.json with `chapter` steps |
| Talking head, founder clip, customer story | `UGC` | real phone/webcam footage |
| One idea, bold type | `KineticType` | 3–6 short lines |
| How something works | `Explainer` | 3–4 steps, optional real stat |
| Paid or organic ad | `Ad` | hook, problem, proof, CTA |

## The pipeline (do not skip steps)
1. **Brief.** `vs new <Template> <slug>` then fill `projects/<slug>/brief.md`. One goal, one viewer, one CTA. Read `reference/brief-and-script.md`.
2. **Script + storyboard.** Write `script.md` (one beat per paragraph). Run copy through the `human-voice` skill. **Jake approves anything public before production.**
3. **Assets.**
   - Voice: `vs voice <slug>` (OpenAI if a working key exists, else free local Kokoro).
   - Word timing: `vs transcribe <slug>` then `vs captions <slug>`.
   - Screen: write `take.json`, `vs record <slug>`.
   - Footage: `vs ugc <slug> --footage raw.mp4`.
   - Stills/b-roll: `vs image` / `vs broll` (OpenAI only, spend-capped).
4. **Assemble.** Pick a `style` (clean, hype, cinematic, editorial, retro, playful, minimal) and vary scene kinds (mock, screen, device, split, grid, list, quote, logo). Every scene shows a visual. See `reference/effects-and-styles.md` and `reference/templates.md`.
5. **Draft.** `vs render <slug> --draft`.
6. **QA.** `vs qa <slug>`. Then **open every contact sheet and cuts sheet with the Read tool and look.** Fix and re-render until clean. Read `reference/qa-checklist.md`.
7. **Pack.** Review first: `vs pack <slug> --draft` (half size, no paid calls, copy brief for you to write). After Jake's yes: `vs pack <slug>` (full size, all formats).
8. **Approval.** Show Jake the file and the pack. Nothing posts without his yes.
9. **Learn.** `vs metrics <slug> ...` at 48 h and 7 days. Winning hooks go in `reference/hooks-that-worked.md`.

## Reference (load only what the job needs)
- `reference/brief-and-script.md`: formats, hooks, structures, writing for voice
- `reference/effects-and-styles.md`: styles, 20 transitions, camera moves, text animations, looks, recipes (read for every Short)
- `reference/storyboard.md`: scene planning, timing, visual variety
- `reference/screen-recording.md`: take.json, clean demo data, zoom and callouts
- `reference/ugc-playbook.md`: filming guide, scripts, auto-edit, honest testimonials
- `reference/motion-design.md`: easing, timing, type, colour, depth
- `reference/editing-and-pacing.md`: cuts, rhythm, pattern interrupts
- `reference/captions.md`: styles, safe zones, line rules
- `reference/voice.md`: AI voice choice, pronunciation, disclosure
- `reference/sound-design.md`: music beds, ducking, SFX, loudness
- `reference/ai-generation.md`: when to use AI images/b-roll and when not to
- `reference/export-specs.md`: sizes, codecs, platform specs
- `reference/marketing-and-distribution.md`: titles, thumbnails, posting, repurposing, metrics
- `reference/rights-and-honesty.md`: hard rules (read once per session)
- `reference/templates.md`: every prop for every template

## Hard rules
- No fake testimonials, invented numbers, fake reviews or made-up customers. Label example figures as examples.
- No one's face or voice without their recorded consent. No cloned voices of real people without written consent.
- No client private data on screen. Use demo accounts or the `redact` prop.
- Disclose AI voice / AI imagery where the platform requires it.
- Paid generation stays under the per-project cap (`vs.config.json`). Never pass `--allow-over` without Jake's OK.
- A passing `vs qa` is the floor, not the finish. You must look at the frames.
