// Scene visuals for Short: animated mockups and real screen footage, staged with depth and camera motion.
import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Brand } from "../types";
import { BrowserFrame } from "./Overlays";
import { ChartMock, ChecklistMock, DraftMock, InboxMock, NotificationStack, PhoneFrame } from "./Mockups";
import type { InboxItem, Note } from "./Mockups";
import { ease, src, useLayout } from "./theme";

export type MockSpec =
  | { type: "inbox"; title?: string; count?: string; items: InboxItem[]; highlight?: number; highlightAt?: number }
  | { type: "draft"; to: string; text: string; button?: string; sentLabel?: string; sendAt?: number; cps?: number }
  | { type: "notifications"; items: Note[] }
  | { type: "chart"; title: string; values: number[]; labels?: string[]; caption?: string }
  | { type: "checklist"; title?: string; items: string[] };

export type MockScene = MockSpec & { device?: "card" | "phone"; tilt?: number };

/** Depth staging: spring entrance, slow 3D drift, gentle bob, slow push-in across the scene. */
export const Float: React.FC<{ children: React.ReactNode; frames: number; tilt?: number; push?: number }> = ({ children, frames, tilt = 8, push = 0.06 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 18, stiffness: 120, mass: 0.8 } });
  const p = interpolate(frame, [0, frames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.inOut });
  const ry = (1 - s) * -tilt * 2 + Math.sin(frame / 45) * tilt * 0.5;
  const rx = (1 - s) * tilt + Math.cos(frame / 55) * tilt * 0.3;
  return (
    <div style={{ perspective: 2400 }}>
      <div style={{ transform: `translateY(${(1 - s) * 120 + Math.sin(frame / 28) * 6}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${(0.9 + 0.1 * s) * (1 + push * p)})`, opacity: Math.min(1, s * 1.4), transformStyle: "preserve-3d" }}>
        {children}
      </div>
    </div>
  );
};

const renderMock = (m: MockSpec, brand: Brand, width: number) => {
  switch (m.type) {
    case "inbox":
      return <InboxMock brand={brand} width={width} {...m} />;
    case "draft":
      return <DraftMock brand={brand} width={width} {...m} />;
    case "notifications":
      return <NotificationStack brand={brand} width={width} items={m.items} />;
    case "chart":
      return <ChartMock brand={brand} width={width} {...m} />;
    case "checklist":
      return <ChecklistMock brand={brand} width={width} {...m} />;
  }
};

/** Width MockVisual uses for a card in this frame. Scale containers by this. */
export const cardWidth = (width: number, height: number) => (height > width * 1.2 ? width * 0.9 : height >= width * 0.95 ? width * 0.76 : width * 0.44);

export const MockVisual: React.FC<{ mock: MockScene; brand: Brand; frames: number }> = ({ mock, brand, frames }) => {
  const { width, height, vertical } = useLayout();
  const square = !vertical && height >= width * 0.95;
  if (mock.device === "phone") {
    const pw = vertical ? width * 0.62 : square ? width * 0.4 : width * 0.26;
    return (
      <Float frames={frames} tilt={mock.tilt ?? 6} push={0.04}>
        <PhoneFrame width={pw} ratio={vertical ? 1.68 : 2.05}>
          <div style={{ marginTop: pw * 0.06 }}>{renderMock(mock, brand, pw * 0.9)}</div>
        </PhoneFrame>
      </Float>
    );
  }
  const cw = cardWidth(width, height);
  return (
    <Float frames={frames} tilt={mock.tilt ?? 8}>
      {renderMock(mock, brand, cw)}
    </Float>
  );
};

/** Real screen footage in a browser frame. focus = recording px point to push in on. */
export type ScreenScene = { src: string; startFrom?: number; url?: string; recWidth?: number; recHeight?: number; focus?: { x: number; y: number; zoom?: number; at?: number } };

export const ScreenVisual: React.FC<{ screen: ScreenScene; brand: Brand; frames: number }> = ({ screen, brand, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { width, vertical } = useLayout();
  const rw = screen.recWidth ?? 1920;
  const rh = screen.recHeight ?? 1080;
  const fw = vertical ? width * 0.86 : width * 0.7;
  const fh = vertical ? fw * 1.15 : (fw * rh) / rw; // vertical: crop to a taller window so the page reads
  const f = screen.focus;
  const z = f ? interpolate(frame, [(f.at ?? 0.6) * fps, (f.at ?? 0.6) * fps + 30], [1, f.zoom ?? 1.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.inOut }) : 1;
  // Fill frame height with the recording, then push in on the focus point.
  const base = Math.max(fw / rw, fh / rh);
  const fx = f ? f.x : rw / 2;
  const fy = f ? f.y : rh / 2;
  const scale = base * z;
  const tx = Math.min(0, Math.max(fw - rw * scale, fw / 2 - fx * scale));
  const ty = Math.min(0, Math.max(fh - rh * scale, fh / 2 - fy * scale));
  return (
    <Float frames={frames} tilt={5} push={0.03}>
      <BrowserFrame brand={brand} width={fw} height={fh} url={screen.url} radius={vertical ? 28 : 18}>
        <div style={{ position: "absolute", left: 0, top: 0, width: rw, height: rh, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${scale})` }}>
          <OffthreadVideo src={src(screen.src)} startFrom={Math.round((screen.startFrom ?? 0) * fps)} muted style={{ width: rw, height: rh }} />
        </div>
      </BrowserFrame>
    </Float>
  );
};

/** Full-bleed stage for a visual with headline above it. */
export const VisualStage: React.FC<{ children: React.ReactNode; headline?: React.ReactNode }> = ({ children, headline }) => {
  const { vertical } = useLayout();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      {headline ? <div style={{ position: "absolute", top: vertical ? "7%" : "6%", width: "100%", display: "flex", justifyContent: "center" }}>{headline}</div> : null}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: vertical ? "12%" : "8%", paddingBottom: vertical ? "18%" : "10%" }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
