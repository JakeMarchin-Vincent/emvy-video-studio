# QA checklist

## Automated (`vs qa <slug>`): must pass
- Size, codec, pixel format (yuv420p), fps
- Loudness −14 LUFS ±1.5, true peak ≤ −0.5 dBTP
- No black frames ≥ 0.5 s
- Warnings to read: frozen sections > 1.5 s, silence > 2.5 s, caption pages over 42 chars or under 0.3 s

## Eyes (you must do this every time)
Open `qa/*-contact.jpg` and `qa/*-cuts.jpg` with the Read tool. For key moments, grab a frame:
`ffmpeg -ss 4.2 -i renders/x.mp4 -frames:v 1 qa/f.jpg`
- [ ] Hook readable and on screen in the first 2 s
- [ ] Nothing important cropped, behind captions, or in platform UI zones
- [ ] Captions match what's said; names and numbers right
- [ ] Headline and caption not saying the same thing on top of each other
- [ ] One focal point per frame
- [ ] Zoom targets land on the right element (demos)
- [ ] No private data visible (emails, names, invoices, API keys, tabs)
- [ ] Brand colours and logo right; CTA correct and current
- [ ] End card ≤ 2.5 s, CTA readable

## Ears
You can't listen. Check instead:
- `loudness` in the QA report is on target
- voice beats line up with scene starts (compare `assets/voice.json` to `props.scenes`)
- music `musicVolume` / `duckTo` within the ranges in `sound-design.md`
Then say clearly in your report: "levels checked numerically, not listened to". A human listens before publishing.

## Truth
- [ ] Every claim is true and supported by the brief's Proof
- [ ] Example figures are labelled as examples
- [ ] AI voice / AI imagery noted for the platform's AI label
- [ ] Consent saved for every real person on screen

## Report to Jake
Send: the file path (or link), the contact sheet, what you checked, what you could not check, and the copy drafts. Ask for a yes before anything is posted.
