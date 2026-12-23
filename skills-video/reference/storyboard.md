# Storyboard

Plan scenes against the voice beats, not against a clock you guessed.

## Workflow
1. `vs voice <slug>` prints `beats` with start/end seconds.
2. One scene per beat (split long beats in two).
3. Write scenes into `project.json → props.scenes` with those times.
4. Draft render, look, adjust.

## Hard rule: every scene shows something
- Text on a background is not a scene. Every scene needs a visual: `mock`, `screen`, `image`, `video` or `stat`.
- Use `hook`/`text` only as a 1-scene accent, max once per video.
- No footage? Use `mock` scenes. They draw the job happening (emails arriving, reply typing, checklist ticking).
- Have a site or app? Use `screen` scenes with a `vs record` take. Real screens are the best proof.

## Scene rules
- **Change something every 2–4 s** in shorts: new scene, punch-in, pop, b-roll, or text change.
- On-screen text is the headline, not the transcript. Captions carry the words; scene text carries the "so what".
- Max 6 words of headline per scene. Max 2 lines.
- Use `*word*` to colour the one word that matters. One emphasis per scene.
- Alternate scene kinds: text → media → stat → text. Never three text scenes in a row without a visual change.
- Hold readable text for at least 1.5 s after it finishes animating.

## Visual variety menu
- Real screen (best proof): `screen` scene with a take from `vs record`
- Animated UI mock (default when no footage): `mock` scene
- Real photo/footage of the business
- Stat counter (only real numbers)
- AI still (illustrative only, label if needed): `vs image`
- AI b-roll (atmosphere, never proof): `vs broll`
- Kinetic text on brand background

## Transitions (pick by meaning)
| Transition | Use for |
|---|---|
| `scale-blur` | default, calm, first scene |
| `whip` | energy, "and then", fast lists |
| `mask-wipe` | reveal, before/after, new section |
| `glitch` | pattern interrupt, max once per video |
| `fade` | emotion, endings |
| `cut` | talking head, rhythm edits |

One transition style per video plus at most one accent.

## Example
```json
"scenes": [
  { "kind": "mock", "start": 0, "end": 3.3, "text": "Hours lost to *email*",
    "mock": { "type": "notifications", "device": "phone", "items": [{ "app": "Mail", "title": "Priya", "body": "Are you open Saturday?" }] } },
  { "kind": "mock", "start": 3.3, "end": 8.0, "text": "Same five replies. *Again.*", "transition": "whip",
    "mock": { "type": "inbox", "count": "47", "highlight": 1, "items": [{ "from": "Sam Taylor", "subject": "Price list?", "tag": "again" }] } },
  { "kind": "image","start": 8.0, "end": 11.9,"src": "assets/images/inbox.png", "text": "Teach AI *once*", "zoom": "in" },
  { "kind": "stat", "start": 11.9,"end": 14.3,"stat": { "value": 2, "suffix": " min", "label": "per reply, checked by you" } }
]
```
