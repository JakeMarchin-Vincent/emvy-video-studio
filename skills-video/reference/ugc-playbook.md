# UGC playbook (our own creator-style content)

UGC here means **real people on camera**: Jake, the team, and customers who agreed. It beats polished ads on trust because it looks like a person, not a brand. The studio does the editing; humans do the filming.

## What to film (formats that work)
| Format | Who | Length | Hook example |
|---|---|---|---|
| Founder tip | Jake | 20–45 s | "One AI job every office should start with." |
| Behind the build | Jake / team | 30–60 s | "Here's what we built for a painter this week." |
| Reaction / teardown | Jake | 30–60 s | "This AI ad is lying to you. Here's how." |
| Customer story | customer, with consent | 30–60 s | "We used to quote at night. Now it's two minutes." |
| Day-in-the-life | team | 30–45 s | "What an AI consultant actually does all day." |
| Myth vs fact | Jake | 15–30 s | "No, AI won't replace your admin. Here's what it does." |
| Screen + face | Jake over a screen take | 30–90 s | "Watch me set this up in under a minute." |

## Filming guide (send this to whoever films)
- **Phone, vertical, back camera** if someone else films; front camera if alone. 1080p 30 fps is plenty.
- **Light in front of you** (window or lamp behind the phone). Never a window behind you.
- **Eyes at lens height.** Phone on a stack of books or a cheap tripod.
- **Sound beats picture.** Quiet room, soft furnishings. A $30 clip-on mic is the best upgrade.
- **Frame:** head and shoulders, eyes about one third from the top. Leave space above the head for the hook text.
- **Talk like a voice note to one person.** Energy slightly higher than feels natural.
- **Mess up freely.** Pause, then say it again. Say **"scratch that"** to bin the last sentence. The editor keeps the last take.
- Record 2–3x more than you need. 90 s of raw becomes 35 s.
- Film b-roll after: hands on keyboard, the screen, the work site, the product. 3–5 s each.

## Edit (automatic)
```
vs new UGC founder-tip-quotes
vs ugc founder-tip-quotes --footage ~/Downloads/IMG_1234.MOV
```
What it does:
- Normalises the phone file (HEVC/VFR → clean 30 fps), cleans the voice (high-pass, de-noise, gentle compression).
- Transcribes word by word.
- Cuts dead air, "um/uh", false starts (keeps the last take), anything before "scratch that", isolated blips.
- Alternates punch-ins on every cut so jump cuts look intentional.
- Builds word-highlight captions.
Check `droppedSample` in the output and `assets/ugc-edit.json`. If a real line was cut, re-run with `--keep-isolated` or `--gap 0.6`.

Then set in `props`:
- `hook`: 3–7 words, top of frame, first 2 s
- `pops`: 1–3 short emphasis stickers `{ at, duration, text }`
- `broll`: cutaways `{ at, duration, src, kind, mode: "full" | "split" | "pip" }`. Use `split` to show the screen on top while the speaker keeps talking.
- `grade`: `natural` (default), `warm`, `punchy`
- `audio.music` at 0.15–0.2 with `duckTo` 0.06. Talking-head music must be barely there.

## Customer UGC and testimonials (strict)
- Written consent before filming (use `reference/rights-and-honesty.md` consent text). Store it in the project folder.
- Their words, unscripted. We can suggest topics, never write lines for them to read as their own opinion.
- No paid testimonial without a clear "paid" or "#ad" disclosure.
- Never generate an AI person, AI voice or AI avatar and present it as a customer. Ever.
- Results they mention must be true for them; add "results vary" on screen for numbers.

## AI avatars / AI presenters
Allowed only as obviously AI presenters, labelled as AI, never as a real customer or as Jake without his recorded yes. Default: don't. Real faces win on trust.

## Repurpose long recordings
Podcast, webinar, Zoom call (with everyone's consent):
```
vs repurpose podcast-ep4 --from ~/Downloads/ep4.mp4 --clips 6
```
It picks hook-led 20–55 s clips and makes one UGC project per clip. Without an OpenAI key it writes the transcript and asks you (the agent) to pick clips into `picks.json`.
