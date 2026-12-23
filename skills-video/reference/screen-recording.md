# Screen recording (demos and walkthroughs)

`vs record` drives a real browser from a script, captures Chrome's own screencast (sharp, exact timestamps) and logs every cursor move and click. The template draws a smooth cursor, zooms toward each click, pans between nearby clicks, adds ripples, callouts and chapter pills.

## take.json
```json
{
  "url": "https://app.example.com/login",
  "viewport": { "width": 1920, "height": 1080 },
  "scale": 1,
  "colorScheme": "light",
  "steps": [
    { "do": "wait", "ms": 1000 },
    { "do": "chapter", "title": "Connect your inbox" },
    { "do": "click", "selector": "text=Connect" },
    { "do": "type", "selector": "#email", "text": "demo@example.com", "delay": 55 },
    { "do": "press", "key": "Enter" },
    { "do": "callout", "text": "Draft ready", "selector": ".draft-card", "duration": 2.5 },
    { "do": "scroll", "y": 600, "ms": 1400 },
    { "do": "move", "selector": "text=Send" },
    { "do": "wait", "ms": 1500 }
  ]
}
```
Steps: `goto`, `wait`, `move`, `hover`, `click`, `type`, `press`, `scroll`, `chapter`, `callout`.
Selectors: Playwright syntax (`text=Send`, `#id`, `.class`, `header >> text=Services`, `.card >> nth=0`).

## Rules for a clean take
- **Demo data only.** Seed a demo account. Never record a client's real inbox, CRM or invoices.
- If anything private may show, add `"redact": [{ "x","y","w","h" }]` in props (recording px).
- Close cookie banners and chat widgets in the first steps.
- Wait 1–2 s after each meaningful action so the viewer sees the result.
- One action per chapter. 3–7 chapters in a walkthrough.
- Prefer fewer, deliberate clicks. Every click triggers a zoom.
- 1920×1080 at scale 1 is the default. Use `scale: 2` only for tiny UI (big files, slow).
- For logged-in apps: create a test user. Never type real passwords into take files; use a session the user prepared or a local dev server.

## After recording
- `vs render <slug> --draft`, check zoom targets and callout positions on the contact sheet.
- Callout `x/y` and redact boxes are in recording pixels; adjust in `project.json`.
- `zoom` prop: 1.6 subtle, 1.8 default, 2.2+ for 9:16 versions.
- Narrate after the take: write script.md to match chapter timings, then `vs voice <slug> --offset <intro seconds>`.
- Turn on click sounds: `props.audio.autoSfx = true`.

## Recording the Mac desktop (non-browser apps)
- `ffmpeg -f avfoundation -framerate 30 -capture_cursor 0 -i "1:none" take.mp4` (screen index from `ffmpeg -f avfoundation -list_devices true -i ""`).
- No events file, so no auto-zoom. Use the `Short` template with a `video` scene and manual zoom, or add events by hand.
