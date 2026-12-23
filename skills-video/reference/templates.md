# Template props

All templates share:
```ts
format: "9x16" | "16x9" | "1x1" | "4x5"
brand: { name, colors: { primary, ink, paper, accent, muted }, font, logo, captionStyle, cta }   // set by vs new
durationInSeconds: number                     // set by vs voice / record / ugc; edit if needed
audio?: { voice, voiceOffset, music, musicVolume, duckTo, voiceBeats, sfx: [{at, src, volume}], autoSfx }
captions?: { style: "highlight"|"karaoke"|"block"|"minimal", pages }   // set by vs captions / ugc
showProgress?: boolean
```
Text fields accept `*emphasis*` (multi-word OK) to colour words with the brand primary.
Paths are relative to the project folder (`assets/...`, `music/...`, `sfx/...`) or full URLs.

## Short (universal engine: any format, any style)
Full effect reference: `effects-and-styles.md`. Extra props: `style`, `look`, `font`, `punches`, `stickers`; scene fields `camera`, `textFx`, `bg`, `bgColor`, `n`, `before`/`after`, `by`/`role`, `device`, `items`, `speed`, `startFrom`, `motionBlur`.
```ts
scenes: { kind: "mock"|"screen"|"device"|"split"|"grid"|"list"|"quote"|"bigword"|"logo"|"hook"|"text"|"stat"|"image"|"video", start, end, text?, src?,
          mock?: { type: "notifications"|"inbox"|"draft"|"checklist"|"chart", device?: "phone"|"card", ...data },
          screen?: { src, startFrom?, url?, focus?: { x, y, zoom?, at? } },   // real screen take, recording px
          stat?: { value, prefix?, suffix?, decimals?, label? },
          transition?: "cut"|"whip"|"scale-blur"|"mask-wipe"|"glitch"|"fade",
          zoom?: "in"|"out"|"none", dim?: 0-1 }[]
cta?: string; endLine?: string; endCardSeconds?: number (2.5); captionY?: 0-1
```
`text` on mock/screen scenes becomes the headline above the visual.
Mock data shapes:
- notifications: `items: { app, title, body?, time? }[]` (best on `device: "phone"`)
- inbox: `items: { from, subject, tag? }[], title?, count?, highlight?, highlightAt? (frames)`
- draft: `to, text, cps?, button?, sentLabel?, sendAt? (frames)`: types itself, then shows sent
- checklist: `title?, items: string[]`: ticks off one by one
- chart: `title, values: number[], labels?, caption?` (real numbers only)

## ProductDemo / Walkthrough
```ts
title; subtitle?; demo (set by vs record); zoom? (1.8; 2.2 vertical)
callouts?: { at, duration, text, x, y }[]     // at = raw recording seconds, x/y recording px
redact?: { x, y, w, h }[]                      // recording px, blurred
chapters?: { at, title }[]                     // Walkthrough shows pills + progress ticks
introSeconds? (2.4); outroSeconds? (3); cta?; endLine?
```
Voice-over: `vs voice <slug> --offset <introSeconds>`.

## UGC
```ts
footage: { src, segments (set by vs ugc), faceY?: 0-1 (0.35) }
punchIn?: 0.12; grade?: "natural"|"warm"|"punchy"
hook?: string; hookSeconds?: 2.2
pops?: { at, duration, text }[]                // output-timeline seconds
broll?: { at, duration, src, kind: "image"|"video", mode?: "full"|"split"|"pip" }[]
cta?; endLine?; endCardSeconds? (2.2)
```

## KineticType
```ts
lines: { text, start, end, transition?, size? (120) }[]; variant?: "ink"|"paper"; cta?
```

## Explainer
```ts
title; titleSeconds? (2.4)
steps: { title, body?, start }[]               // 3–4 steps; lines draw between them
stat?: { start, value, prefix?, suffix?, label? }; cta?
```

## Ad
```ts
hook; problem; proof: { text, stat? }; cta
media?: { src, kind: "image"|"video" }         // real product footage preferred
split?: [hook, problem, proof, cta] shares of time; durationInSeconds 6 | 15 | 30
```

## Live preview
`npm run studio` opens Remotion Studio to scrub templates with default props (Mac or VPS with port forward).
