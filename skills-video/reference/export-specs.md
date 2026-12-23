# Export specs

All renders: H.264, yuv420p, 30 fps, AAC 192 kbps 48 kHz, −14 LUFS, faststart. CRF 16 final, 28 draft (half size).

| Format | Size | Use |
|---|---|---|
| `9x16` | 1080×1920 | TikTok, Reels, Shorts, Stories, LinkedIn mobile |
| `4x5` | 1080×1350 | Instagram/Facebook feed, LinkedIn feed |
| `1x1` | 1080×1080 | feed fallback, X |
| `16x9` | 1920×1080 | YouTube, LinkedIn native, website, sales decks |

Set `publish.formats` in `project.json` and run `vs render <slug> --all-formats` or `vs pack <slug>`.

## Platform notes
- **TikTok:** keep text out of the right 15% (buttons) and bottom 22% (caption). Up to 10 min; 21–34 s performs well for education.
- **Reels:** bottom 20% covered by caption/UI. Cover frame chosen at upload; pick a frame with readable text.
- **YouTube Shorts:** ≤ 60 s for the Shorts shelf to be safe (up to 3 min allowed); custom thumbnail not always shown.
- **YouTube long-form:** 16:9, chapters from timestamps in the description (start at 0:00), custom thumbnail 1280×720.
- **LinkedIn:** native upload, captions burned in (autoplay muted), 30–90 s, square or 4:5 gets more feed space.
- **X:** ≤ 2:20 for most accounts, 16:9 or 1:1.

Templates are designed per aspect: they reflow type and layout. Still look at every format's contact sheet; a scene that works at 9:16 can crowd at 1:1.
