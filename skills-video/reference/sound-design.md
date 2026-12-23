# Sound design

Good sound makes cheap visuals feel expensive. Bad sound makes great visuals feel amateur.

## Layers
1. **Voice** (king): always clearest. Everything else serves it.
2. **Music bed:** emotion and pace. Under voice it must sit 15–20 dB lower.
3. **SFX:** sell motion (whoosh on transitions, pop on stats, click on UI, ding on the end card).
4. **Room tone:** never leave true digital silence in talking-head; it sounds broken.

## In the studio
- Music: `props.audio.music = "music/calm-pad.m4a"` (or `drive-pulse.m4a`). Copied into every new project.
- Ducking is automatic: `musicVolume` (bed level, 0.25–0.4 for voiceover shorts, 0.15–0.2 for talking head) and `duckTo` (level under speech, 0.06–0.1).
- Auto SFX: `props.audio.autoSfx = true` (Short: impact, whooshes, pops, ding; demos: clicks).
- Manual SFX: `props.audio.sfx = [{ "at": 4.2, "src": "sfx/riser.m4a", "volume": 0.4 }]`.
- Loudness is normalised on every render (two-pass loudnorm to −14 LUFS, true peak −1 dBTP). QA fails anything off by more than 1.5 LU.
- Standalone mix (podcast, voice note): `vs mix <slug> --music music/calm-pad.m4a`.

## Pack (`assets/sfx`, `assets/music`)
Procedural, made by `scripts/make_sound_pack.sh` with ffmpeg. Zero licence risk.
- sfx: whoosh, whip, pop, click, riser, impact, ding
- music: calm-pad (16 s loop), drive-pulse (16 s loop, 112 BPM)

## Better music (still $0)
- The procedural beds are safe but plain. For hero pieces, a human picks a track from a library whose licence covers commercial social use (for example YouTube Audio Library for YouTube, or the platform's own commercial music library inside TikTok/Instagram at upload).
- Log every third-party track in `assets/LICENCE.md` (source, licence, date). No licence line, no use.
- Never use chart music in business content. Business accounts are not covered by personal music licences.

## Rules of thumb
- SFX at 30–50% volume. If you notice it, it's too loud.
- Cut music on the beat when you can (drive-pulse beat = 0.536 s).
- Music ends with the video: the bed auto-fades over the last 1.2 s.
- One riser max per video, into the biggest reveal.
