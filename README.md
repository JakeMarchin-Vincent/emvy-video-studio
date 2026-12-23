# EMVY Video Studio (public edition)

The toolkit for making finished videos with an agent: social shorts, product demos, screen walkthroughs, UGC edits, explainers, kinetic type and ads. Captions, voice, motion graphics, sound design, QA and publish packs.

This is the public edition. The skill, the CLI and the Remotion motion library are here. Real client projects, finished cuts, brand assets and voice models stay private.

## What's inside

- `skills-video/` — the skill agents load, plus craft playbooks and references.
- `cli/` — the `vs` command: JSON in, video out.
- `remotion/` — motion components and templates (short, product demo, UGC, graphics).
- `example-range-hype.json` — a sample spec you can run.

## Quick start

```bash
npm install
./cli/vs.ts --spec example-range-hype.json
```

See `skills-video/SKILL.md` for the full workflow, and `cli/` for every command.

## What stays private

Client projects, finished cuts, brand assets, voice models, and any project with a real client's name or logo.
