// DemoStage: screen recording in a browser frame with an automatic camera.
// The camera zooms toward each click and pans between nearby clicks (Screen Studio style).
// It also draws a smooth cursor, click ripples, callouts and redaction blurs.
import React from "react";
import { OffthreadVideo, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import type { Brand, DemoEvent, DemoTake } from "../types";
import { BrowserFrame, Callout, ClickRipple, Cursor } from "./Overlays";
import { clamp01, ease, src } from "./theme";

export type DemoCallout = { at: number; duration: number; text: string; x: number; y: number };
export type Redact = { x: number; y: number; w: number; h: number };

type Seg = { from: number; to: number; pts: { t: number; x: number; y: number }[] };

const LEAD = 0.7, HOLD = 1.9, RAMP = 0.7, MERGE_GAP = 0.8;

export function zoomSegments(events: DemoEvent[]): Seg[] {
  const clicks = events.filter((e) => e.type === "click").sort((a, b) => a.t - b.t);
  const segs: Seg[] = [];
  for (const c of clicks) {
    const last = segs[segs.length - 1];
    if (last && c.t - LEAD < last.to + MERGE_GAP) {
      last.to = c.t + HOLD;
      last.pts.push({ t: c.t, x: c.x, y: c.y });
    } else segs.push({ from: c.t - LEAD, to: c.t + HOLD, pts: [{ t: c.t, x: c.x, y: c.y }] });
  }
  return segs;
}

export function cameraAt(t: number, segs: Seg[], zoom: number) {
  const seg = segs.find((s) => t >= s.from && t <= s.to);
  if (!seg) return { s: 1, cx: 0, cy: 0, a: 0 };
  const aIn = ease.inOut(clamp01((t - seg.from) / RAMP));
  const aOut = ease.inOut(clamp01((seg.to - t) / RAMP));
  const a = Math.min(aIn, aOut);
  let { x: cx, y: cy } = seg.pts[0];
  for (let i = 1; i < seg.pts.length; i++) {
    const p = seg.pts[i], prev = seg.pts[i - 1];
    const k = ease.inOut(clamp01((t - (p.t - RAMP)) / RAMP));
    if (k > 0) { cx = prev.x + (p.x - prev.x) * k; cy = prev.y + (p.y - prev.y) * k; }
  }
  return { s: 1 + (zoom - 1) * a, cx, cy, a };
}

function cursorAt(t: number, events: DemoEvent[]) {
  if (!events.length) return null;
  let prev = events[0];
  if (t <= prev.t) return { x: prev.x, y: prev.y };
  for (const e of events) {
    if (e.t >= t) {
      const k = ease.inOut(clamp01((t - prev.t) / Math.max(0.001, e.t - prev.t)));
      return { x: prev.x + (e.x - prev.x) * k, y: prev.y + (e.y - prev.y) * k };
    }
    prev = e;
  }
  return { x: prev.x, y: prev.y };
}

export const DemoStage: React.FC<{
  brand: Brand;
  take: DemoTake;
  displayWidth: number; // px width of the video inside the frame
  zoom?: number;
  callouts?: DemoCallout[];
  redact?: Redact[];
  showCursor?: boolean;
}> = ({ brand, take, displayWidth, zoom = 1.8, callouts = [], redact = [], showCursor = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const trim = take.trimStart ?? 0;
  const t = trim + frame / fps; // time in raw recording seconds
  const k = displayWidth / take.width; // recording px -> display px
  const dw = displayWidth, dh = take.height * k;
  const segs = React.useMemo(() => zoomSegments(take.events), [take.events]);
  const cam = cameraAt(t, segs, zoom);
  const s = cam.s;
  const tx = Math.min(0, Math.max(dw - dw * s, dw / 2 - cam.cx * k * s));
  const ty = Math.min(0, Math.max(dh - dh * s, dh / 2 - cam.cy * k * s));
  const cur = showCursor ? cursorAt(t, take.events) : null;
  const clicks = take.events.filter((e) => e.type === "click");
  const pressed = clicks.some((c) => t >= c.t && t < c.t + 0.12);

  return (
    <BrowserFrame brand={brand} width={dw} height={dh} url={take.url}>
      <div style={{ position: "absolute", left: 0, top: 0, width: dw, height: dh, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
        <OffthreadVideo src={src(take.src)} startFrom={Math.round(trim * fps)} muted style={{ width: dw, height: dh }} />
        {redact.map((r, i) => (
          <div key={i} style={{ position: "absolute", left: r.x * k, top: r.y * k, width: r.w * k, height: r.h * k, backdropFilter: "blur(18px)", background: "rgba(255,255,255,0.08)", borderRadius: 6 }} />
        ))}
        {clicks.map((c, i) => (
          <ClickRipple key={i} x={c.x * k} y={c.y * k} color={brand.colors.primary} frame={Math.round((t - c.t) * fps)} size={70 * (dw / 1600)} />
        ))}
        {callouts.map((c, i) => (
          <Sequence key={i} from={Math.round((c.at - trim) * fps)} durationInFrames={Math.round(c.duration * fps)} layout="none">
            <Callout brand={brand} text={c.text} x={c.x * k} y={c.y * k} durationFrames={Math.round(c.duration * fps)} scale={(dw / 1600) / Math.max(1, s * 0.75)} />
          </Sequence>
        ))}
        {cur ? <Cursor x={cur.x * k} y={cur.y * k} size={30 * (dw / 1600)} pressed={pressed} /> : null}
      </div>
    </BrowserFrame>
  );
};
