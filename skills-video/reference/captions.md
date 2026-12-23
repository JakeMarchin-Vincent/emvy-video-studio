# Captions

Most social video is watched muted at first. Captions are not optional.

## Styles (`props.captions.style`)
| Style | Look | Use |
|---|---|---|
| `highlight` | active word in a brand-colour box | default for shorts, UGC |
| `karaoke` | words turn brand colour as spoken | energetic, music-led |
| `block` | uppercase, active word coloured | bold ads, hype |
| `minimal` | plain white, soft shadow | demos, walkthroughs, serious topics |

## Rules
- 9:16: 2–5 words per page, max ~24 characters, centre line at 66% height.
- 16:9: up to 8 words, ~36 characters, bottom 8–16%.
- Never below 78% height on vertical (platform UI), never above 12% (top UI).
- Every page on screen ≥ 0.3 s (QA warns otherwise). Pages hold until the next starts.
- Brand words spelled right: put corrections in `brands/<brand>.json → spellings`.
- Check proper nouns, numbers and product names by reading `assets/words.json` before rendering.
- Upload `publish/captions.srt` as closed captions too (accessibility and search).

## Commands
```
vs transcribe <slug>          # exact word timing (OpenAI or local Whisper)
vs captions <slug> --style highlight
vs captions <slug> --from beats   # free fallback: spreads words over voice beats
```
To fix a word, edit `assets/words.json` and re-run `vs captions`.
