# AI images and b-roll

## Commands (need a working OpenAI key; spend-capped per project)
```
vs image <slug> "warm morning light over a tradie's ute, tools on the tray" --size 1024x1536 --name ute
vs broll <slug> "slow push in on a laptop showing a tidy inbox, soft office light" --seconds 4
vs cost <slug>
```
- Images: `gpt-image-1`, ~$0.04 medium. Brand palette hint added unless `--no-brand`.
- B-roll: Sora (`sora-2`), ~$0.10/s. 4, 8 or 12 s. If the key has no Sora access the command says so; use an image + Ken Burns instead.
- Every file is logged in `assets/PROVENANCE.md`.

## When AI visuals fit
- Mood, metaphor, atmosphere ("a messy desk at 9pm").
- Backgrounds behind text.
- Thumbnail backgrounds.
- Concepts that can't be filmed.

## When AI visuals are wrong
- **Proof.** Product UI, results, customers, before/after: always real capture.
- Real people, real places presented as real, competitor products.
- Anything with text in the image (AI text is unreliable; add text in the template).
- Faces as "customers" or "team" (misleading).

## Prompting that works
- Subject + setting + light + lens/camera + mood. "Close-up of hands typing on a laptop, shallow depth of field, warm desk lamp, evening, calm."
- Say what you don't want: "no text, no logos, no faces".
- Vertical (`1024x1536`) for 9:16 scenes, square for 1:1, landscape for 16:9.
- Generate 2–3 and pick; never ship the first by default.

## Without a key ($0)
- Use real photos and screen takes (best anyway).
- Use the kinetic text and stat scenes.
- Free stock with commercial licences (e.g. Pexels, Unsplash) is fine; log source in `assets/LICENCE.md`.
