# AI voice

## Providers (auto-selected)
| Provider | When | Cost | Notes |
|---|---|---|---|
| OpenAI `gpt-4o-mini-tts` | a working `OPENAI_API_KEY` exists | ~$0.015/min | steerable with a style prompt; voices: ash, coral, sage, verse, ballad, onyx, nova... |
| Kokoro-82M (local) | no key, or `--provider local` | $0 | Apache-2.0, CPU; voices: am_michael, am_fenrir, af_heart, af_bella, bm_george, bf_emma |

Key lookup order: env → `./.env` → `~/.config/video-studio/.env` → `~/.hermes/.env`.

## Choosing a voice
- Match the viewer, not the brand ego. Calm and clear beats "announcer".
- One voice per series. Consistency builds recognition.
- OpenAI style prompt lives in `vs.config.json → openai.ttsStyle`. Example: "Warm, confident Australian business voice. Natural pace, short pauses between ideas. Not salesy."
- Kokoro speed: `--speed 1.05` for shorts, `0.95` for tutorials.

## Fixing pronunciation
- Write it how it sounds in `script.md`: "Em-vee" for EMVY if needed, "Zero" for Xero.
- Captions come from the transcript, so correct spellings via `brands/<brand>.json → spellings`.

## Real voices
- Jake's real voice (UGC or a voice-over he records) always beats AI for trust.
- Record voice-over on the phone voice memo app in a quiet room, then `vs transcribe <slug> --file assets/vo.m4a`, and set `props.audio.voice`.
- Cloning anyone's voice needs their written consent saved in the project, and a paid provider. Not set up by default.

## Disclosure
- TikTok, YouTube and Meta ask creators to label realistic AI-generated content. Tick the AI label when the voice is AI and the video presents as real.
- `assets/PROVENANCE.md` records which provider made each voice and image.
