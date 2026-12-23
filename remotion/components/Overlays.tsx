// Overlays: lower third, callout, end card, cursor, click ripple, browser frame, chapter pill.
import React from "react";
import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Brand } from "../types";
import { ease, fontFamily, src, useLayout } from "./theme";

export const LowerThird: React.FC<{ brand: Brand; title: string; subtitle?: string; durationFrames: number }> = ({ brand, title, subtitle, durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { unit } = useLayout();
  const inP = spring({ frame, fps, config: { damping: 20, stiffness: 160 } });
  const outP = interpolate(frame, [durationFrames - 10, durationFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.in });
  const x = (1 - inP) * -60 * unit - outP * 60 * unit;
  return (
    <div style={{ position: "absolute", left: 72 * unit, bottom: 96 * unit, transform: `translateX(${x}px)`, opacity: inP * (1 - outP), fontFamily: fontFamily(brand) }}>
      <div style={{ display: "flex", alignItems: "stretch", gap: 18 * unit }}>
        <div style={{ width: 8 * unit, background: brand.colors.primary, borderRadius: 4 * unit, transform: `scaleY(${inP})` }} />
        <div>
          <div style={{ fontSize: 44 * unit, fontWeight: 800, color: brand.colors.paper, letterSpacing: "-0.02em" }}>{title}</div>
          {subtitle ? <div style={{ fontSize: 28 * unit, fontWeight: 600, color: brand.colors.muted, marginTop: 6 * unit }}>{subtitle}</div> : null}
        </div>
      </div>
    </div>
  );
};

/** Pill callout with a pointer dot. x/y are pixels in the parent's coordinate space. */
export const Callout: React.FC<{ brand: Brand; text: string; x: number; y: number; durationFrames: number; scale?: number }> = ({ brand, text, x, y, durationFrames, scale = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  const out = interpolate(frame, [durationFrames - 8, durationFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const s = 26 * scale;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: out, pointerEvents: "none" }}>
      <div style={{ position: "absolute", width: s * 0.7, height: s * 0.7, borderRadius: "50%", background: brand.colors.primary, transform: `translate(-50%,-50%) scale(${p})`, boxShadow: `0 0 0 ${s * 0.35 * p}px ${brand.colors.primary}44` }} />
      <div
        style={{
          position: "absolute",
          left: s,
          top: -s * 1.6,
          whiteSpace: "nowrap",
          fontFamily: fontFamily(brand),
          fontWeight: 800,
          fontSize: s * 1.2,
          color: brand.colors.ink,
          background: brand.colors.primary,
          padding: `${s * 0.35}px ${s * 0.7}px`,
          borderRadius: s,
          transform: `scale(${p}) translateY(${(1 - p) * 10}px)`,
          transformOrigin: "left bottom",
          boxShadow: `0 ${s * 0.4}px ${s * 1.2}px #0006`,
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const EndCard: React.FC<{ brand: Brand; cta?: string; line?: string }> = ({ brand, cta, line }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { unit } = useLayout();
  const logoP = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const ctaP = spring({ frame: frame - 10, fps, config: { damping: 18 } });
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 * unit, fontFamily: fontFamily(brand) }}>
      {brand.logo ? <Img src={src(brand.logo)} style={{ width: 360 * unit, transform: `scale(${0.8 + 0.2 * logoP})`, opacity: logoP }} /> : null}
      {line ? <div style={{ fontSize: 52 * unit, fontWeight: 800, color: brand.colors.paper, opacity: ctaP, textAlign: "center", maxWidth: "80%" }}>{line}</div> : null}
      {cta ? (
        <div style={{ fontSize: 40 * unit, fontWeight: 800, color: brand.colors.ink, background: brand.colors.primary, padding: `${16 * unit}px ${36 * unit}px`, borderRadius: 999, opacity: ctaP, transform: `translateY(${(1 - ctaP) * 20}px)` }}>{cta}</div>
      ) : null}
    </div>
  );
};

export const Cursor: React.FC<{ x: number; y: number; size?: number; pressed?: boolean }> = ({ x, y, size = 34, pressed }) => (
  <svg width={size} height={size * 1.3} viewBox="0 0 24 31" style={{ position: "absolute", left: x, top: y, transform: `translate(-3px,-2px) scale(${pressed ? 0.88 : 1})`, filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.45))" }}>
    <path d="M2 2 L2 24 L8 18.5 L12 28 L16 26.3 L12 17 L20 17 Z" fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export const ClickRipple: React.FC<{ x: number; y: number; color: string; frame: number; size?: number }> = ({ x, y, color, frame, size = 90 }) => {
  if (frame < 0 || frame > 18) return null;
  const p = interpolate(frame, [0, 18], [0, 1], { easing: ease.out });
  return <div style={{ position: "absolute", left: x, top: y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: "50%", border: `${4 * (1 - p) + 1}px solid ${color}`, transform: `scale(${0.2 + p})`, opacity: 1 - p }} />;
};

/** Browser window chrome around a recording. */
export const BrowserFrame: React.FC<{ brand: Brand; width: number; height: number; url?: string; children: React.ReactNode; radius?: number }> = ({ brand, width, height, url, children, radius = 18 }) => {
  const bar = Math.round(height * 0.045) + 18;
  return (
    <div style={{ width, height: height + bar, borderRadius: radius, overflow: "hidden", background: "#1b1d1f", boxShadow: "0 40px 120px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.08)" }}>
      <div style={{ height: bar, display: "flex", alignItems: "center", gap: bar * 0.18, padding: `0 ${bar * 0.4}px`, background: "#26292c" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
          <div key={c} style={{ width: bar * 0.26, height: bar * 0.26, borderRadius: "50%", background: c }} />
        ))}
        {url ? (
          <div style={{ marginLeft: bar * 0.4, flex: 1, maxWidth: "55%", height: bar * 0.56, borderRadius: bar, background: "#1b1d1f", color: "#c9cdd1", fontFamily: fontFamily(brand), fontSize: bar * 0.3, display: "flex", alignItems: "center", paddingLeft: bar * 0.4 }}>
            {url.replace(/^https?:\/\//, "")}
          </div>
        ) : null}
      </div>
      <div style={{ width, height, position: "relative", overflow: "hidden" }}>{children}</div>
    </div>
  );
};

export const ChapterPill: React.FC<{ brand: Brand; index: number; title: string; durationFrames: number }> = ({ brand, index, title, durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { unit } = useLayout();
  const p = spring({ frame, fps, config: { damping: 18, stiffness: 150 } });
  const out = interpolate(frame, [durationFrames - 10, durationFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 22 * unit, left: 0, right: 0, justifyContent: "center", display: "flex", alignItems: "center", gap: 16 * unit, fontFamily: fontFamily(brand), opacity: p * out, transform: `translateY(${(1 - p) * -24}px)` }}>
      <div style={{ fontSize: 26 * unit, fontWeight: 800, color: brand.colors.ink, background: brand.colors.primary, borderRadius: 999, padding: `${8 * unit}px ${18 * unit}px` }}>Step {index}</div>
      <div style={{ fontSize: 36 * unit, fontWeight: 800, color: brand.colors.paper, textShadow: "0 2px 14px rgba(0,0,0,0.5)" }}>{title}</div>
    </div>
  );
};
