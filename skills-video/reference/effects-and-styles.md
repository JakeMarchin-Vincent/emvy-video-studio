# Effects and styles (Short template = the universal engine)

Short renders any format (`9x16`, `16x9`, `1x1`, `4x5`) in any style. Pick a style first, then scenes. Override per scene only when it earns it.

## 1. Pick a style (`props.style`)
| Style | Feel | Use for | Fonts / text | Transitions | Look |
|---|---|---|---|---|---|
| `clean` | calm product | default, B2B explainers | brand font, rise | whip, scale-blur, mask-wipe, push-up | glow bg, light grain |
| `hype` | loud, fast | listicles, hooks, TikTok | Anton caps, slam | zoom-through, whip, flash, glitch, spin | neon grid, punches on cuts, motion blur, bursts |
| `cinematic` | brand film | about us, launches, YouTube intros | Instrument Serif, mask-up, italic emphasis | fade, light-leak, film-burn | letterbox, teal-orange grade, film grain, dust, leaks |
| `editorial` | magazine | before/after, opinion, LinkedIn | Fraunces, highlighter marker | push-left, stack, diagonal, blinds | paper bg, faded grade |
| `retro` | VHS / tech | tech tips, pattern interrupts | JetBrains Mono caps, scramble/glitch | glitch, split, blinds | VHS scanlines, RGB split, PLAY/timecode, handheld |
| `playful` | bright, bouncy | consumer, community, fun posts | Syne, per-letter pop/wave | iris, stack, spin, push-up | solid colour cycle, stickers, bursts |
| `minimal` | quiet, premium | quotes, data, founders | Space Grotesk, outline-fill, typewriter | fade, mask-wipe, split | dot paper |

Mix rule: one style per video. Make a series consistent by keeping its style.

## 2. Scene kinds
| kind | Shows | Key fields |
|---|---|---|
| `mock` | animated UI (notifications, inbox, typing draft, checklist, chart) | `mock: {type, ...}` `device: "phone"\|"card"` |
| `screen` | real screen recording in browser frame, push-in | `screen: {src, startFrom, url, focus}` |
| `device` | 3D phone spin or laptop lid opening, screen plays video/mock | `device: {type: "phone"\|"laptop", src\|mock\|screen}` |
| `split` | before/after wipe with sliding divider | `before`, `after`: `{label, mock\|src}` |
| `grid` | 3D tilted wall of tiles flying in | `items: [{src}\|{mock}\|{text}]` + `text` overlay |
| `list` | listicle number (outline fills) + headline | `n`, `text` |
| `quote` | quote mark, line reveal, attribution line | `text`, `by`, `role` |
| `bigword` | one huge slammed word or two | `text` |
| `logo` | logo iris reveal, ring burst, shine sweep | `text` = tagline |
| `image` / `video` | full-bleed media + camera move, `speed` 0.5 = slow-mo | `src`, `startFrom`, `speed` |
| `stat` | counting number (real numbers only) | `stat` |
| `hook` / `text` | headline only. Max once per video | `text` |

## 3. Per-scene overrides
- `transition`: cut, fade, whip, whip-up, push-left, push-up, scale-blur, zoom-through, mask-wipe, iris, diagonal, split, blinds, flash, light-leak, film-burn, glitch, spin, flip, stack.
  - The outgoing scene plays the matching exit, so whips, pushes, zooms, flips and stacks move both scenes.
- `camera`: none, push, pull, drift, orbit, vertigo, handheld, crash, tilt, rotate, float.
- `textFx`: rise, slam, typewriter, scramble, pop, mask-up, highlight, stroke, glitch, gradient, flip, wave.
- `bg`: glow, paper, solid (+ `bgColor`: primary/accent/ink/paper/hex), grid, mesh, stripes, spotlight, bokeh, dots.
- `motionBlur: true`: real motion blur on moving transitions (slower render).

## 4. Video-wide extras
- `look`: override the style look, e.g. `{ "grade": "mono", "letterbox": true, "leaks": true, "vhs": false, "grain": 0.5, "vignette": 0.6, "chroma": 2, "film": true }`. Grades: warm, cool, teal-orange, mono, punchy, faded, night.
- `punches: [seconds]`: zoom punch + shake on beat hits. Hype and retro punch on every cut already.
- `stickers: [{ at, duration, text, x, y, rotate }]`: pop-in tags (x, y are 0–1).
- `font`: override the display font (Anton, Bebas Neue, Archivo, Fraunces, Instrument Serif, JetBrains Mono, Permanent Marker, Space Grotesk, Syne).
- `audio.autoSfx: true`: whoosh/whip/impact per transition, pops on lists and stickers, ding on the end card.

## 5. Pacing by style
- hype: scene every 1.8–2.5 s. retro and playful: 2.5–3.5 s. clean and editorial: 3–5 s. cinematic: 3.5–5 s.
- Every scene must show a visual. Text-only (`hook`, `text`, `bigword`) is an accent, not the video.

## Recipes
- **Listicle (hype):** bigword hook → list 1 → list 2 → list 3 → mock/screen proof → end card.
- **Before/after (editorial):** hook → split → mock checklist (how) → text → end card.
- **Brand film (cinematic, 16:9):** hook → video (site/footage, orbit) → quote → logo.
- **Tech tip (retro):** glitch hook → laptop device with screen take → text → grid → end card.
- **Product moment (playful, 1:1):** hook → phone device with notifications → draft mock → bigword "Done." → end card, plus 2 stickers.
- **Demo short (clean):** notifications mock → inbox mock → checklist → draft → screen → end card.

Working examples: `projects/_examples/range-*.json` (props for each of the recipes above).
