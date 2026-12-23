# Motion design

The templates already encode these rules. Know them so props choices don't break them.

## Timing
- Entrances 200–450 ms (6–14 frames at 30 fps). Exits faster than entrances (150–250 ms).
- Stagger words 2–3 frames, list items 4–6 frames. Stagger direction = reading direction.
- Readable text holds ≥1.5 s after it lands. Rule of thumb: words ÷ 3 = seconds on screen, minimum 1.5.
- Camera moves (zooms/pans) 600–900 ms, ease in-out. Never snap the camera.
- Nothing moves linearly except progress bars and continuous drifts.

## Easing (in `components/theme.ts`)
- `ease.out` (0.16, 1, 0.3, 1): things arriving. Fast start, soft landing.
- `ease.inOut` (0.65, 0, 0.35, 1): camera, things travelling across the frame.
- `ease.in`: things leaving.
- Springs (damping 14–20) for pops, stickers, callouts: a tiny overshoot reads as "alive".

## Hierarchy and type
- One focal point per frame. If two things move at once, one of them is wrong.
- Type scale (1080 short side): hook 140–160, headline 110–130, body 44–56, captions 70–80 (vertical), labels 26–32.
- Tight tracking on big type (-0.03em), normal on small. Weight 800 for headlines, 600 for support.
- Max 2 lines for headlines. Break lines on meaning, not width.
- Colour: one accent (brand primary) for emphasis only. Ink and paper do everything else.

## Depth and life
- Background is never fully static: slow glow drift + grain (`Background`).
- Text scenes get a slow push (`KenBurns` 3–5%). Media scenes 6–10%.
- Motion blur on fast moves (`whip` transition) sells speed.
- Overlap: next element starts before the previous finishes (stagger), so motion flows.

## Continuity
- Keep objects in the same place across cuts when they're "the same thing".
- Camera follows the action: zoom to the click, pan to the next, release when idle.
- A recurring motif (same colour bar, same pill shape) ties a video together.

## What makes it look cheap
- Every transition different. Pick one plus one accent.
- Text that animates letter by letter for long sentences.
- Bouncy easing on serious content.
- Drop shadows on everything; glows; gradients on text.
- Centred everything; nothing anchored to a grid.
- Zooming into nothing (zoom must have a subject).
