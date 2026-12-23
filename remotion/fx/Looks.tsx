// Looks (grade + film/VHS/leak overlays) and scene backgrounds.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import type { Brand } from "../types";
import { Background } from "../components/Motion";
import { clamp01, ease, seeded, useLayout } from "../components/theme";
import { ChromaDefs } from "./Transitions";

export type Grade = "none" | "warm" | "cool" | "teal-orange" | "mono" | "punchy" | "faded" | "night";
export type LookSpec = {
  grade?: Grade;
  grain?: number; // 0-1
  vignette?: number; // 0-1
  letterbox?: boolean;
  leaks?: boolean;
  vhs?: boolean;
  film?: boolean; // dust, flicker, gate weave
  chroma?: number; // px of constant RGB split
  scanlines?: boolean;
};

const GRADES: Record<Grade, string> = {
  none: "",
  warm: "sepia(0.18) saturate(1.15) hue-rotate(-6deg)",
  cool: "saturate(0.95) hue-rotate(8deg) brightness(1.02)",
  "teal-orange": "contrast(1.12) saturate(1.25) sepia(0.12) hue-rotate(-4deg)",
  mono: "grayscale(1) contrast(1.18)",
  punchy: "contrast(1.15) saturate(1.3)",
  faded: "contrast(0.9) brightness(1.05) saturate(0.82)",
  night: "brightness(0.9) contrast(1.1) saturate(1.2) hue-rotate(12deg)",
};

/** Wraps all scenes: grade, constant chroma, film flicker and gate weave. */
export const LookWrap: React.FC<{ look: LookSpec; children: React.ReactNode }> = ({ look, children }) => {
  const frame = useCurrentFrame();
  const f: string[] = [];
  if (look.grade && look.grade !== "none") f.push(GRADES[look.grade]);
  if (look.film) f.push(`brightness(${1 + noise2D("fl", frame / 2, 0) * 0.035})`);
  if (look.vhs) f.push("saturate(1.3) blur(0.6px)");
  if (look.chroma) f.push("url(#look-chroma)");
  const weave = look.film ? `translate(${noise2D("gw", frame / 6, 0) * 1.6}px, ${noise2D("gw2", 0, frame / 6) * 2}px)` : undefined;
  return (
    <AbsoluteFill style={{ filter: f.join(" ") || undefined, transform: weave }}>
      {look.chroma ? <ChromaDefs id="look-chroma" dx={look.chroma + (look.vhs ? Math.abs(noise2D("vc", frame / 8, 0)) * 3 : 0)} /> : null}
      {children}
    </AbsoluteFill>
  );
};

/** Overlays drawn above the scenes and below captions. */
export const LookOverlays: React.FC<{ look: LookSpec }> = ({ look }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { vertical, unit } = useLayout();
  const seed = Math.floor(frame / 2) % 10;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {look.leaks ? (
        <AbsoluteFill
          style={{
            mixBlendMode: "screen",
            opacity: 0.35 + 0.35 * clamp01(noise2D("lk", frame / 50, 0) + 0.4),
            background: `radial-gradient(ellipse at ${10 + 30 * (0.5 + noise2D("lx", frame / 90, 0))}% ${20 + 20 * noise2D("ly", 0, frame / 80)}%, #ff9d4a88 0%, transparent 45%),
                         radial-gradient(ellipse at ${85 + 10 * noise2D("lx2", frame / 70, 1)}% ${75 + 15 * noise2D("ly2", 1, frame / 60)}%, #ff4f7a55 0%, transparent 40%)`,
          }}
        />
      ) : null}
      {look.scanlines || look.vhs ? <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, transparent 2px, transparent 5px)", mixBlendMode: "multiply" }} /> : null}
      {look.vhs ? (
        <>
          <div style={{ position: "absolute", left: 0, width, top: ((frame * 7) % (height * 1.4)) - height * 0.2, height: height * 0.05, background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.12), rgba(255,255,255,0.05), transparent)", filter: "blur(2px)" }} />
          <div style={{ position: "absolute", top: 60 * unit, left: 60 * unit, fontFamily: "monospace", fontSize: 44 * unit, color: "#f2f2f2", textShadow: "3px 0 #ff2a6d, -3px 0 #05d9e8", opacity: Math.floor(frame / 20) % 2 === 0 || frame > 60 ? 0.9 : 0 }}>PLAY ▶</div>
          <div style={{ position: "absolute", bottom: (vertical ? 120 : 60) * unit, right: 60 * unit, fontFamily: "monospace", fontSize: 38 * unit, color: "#f2f2f2", textShadow: "3px 0 #ff2a6d, -3px 0 #05d9e8", opacity: 0.85 }}>
            SP {String(Math.floor(frame / 1800)).padStart(2, "0")}:{String(Math.floor(frame / 30) % 60).padStart(2, "0")}:{String(frame % 30).padStart(2, "0")}
          </div>
        </>
      ) : null}
      {look.film ? (
        <>
          {Array.from({ length: 4 }).map((_, i) => {
            if (seeded(frame * 13 + i) < 0.55) return null;
            const s = 2 + seeded(frame * 7 + i) * 6;
            return <div key={i} style={{ position: "absolute", left: seeded(frame * 3 + i) * width, top: seeded(frame * 5 + i * 2) * height, width: s, height: s * (seeded(frame + i) > 0.8 ? 6 : 1), borderRadius: s, background: seeded(frame + i * 9) > 0.5 ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)" }} />;
          })}
          {seeded(Math.floor(frame / 4) + 5) > 0.82 ? <div style={{ position: "absolute", left: seeded(Math.floor(frame / 4)) * width, top: 0, width: 2, height, background: "rgba(255,255,255,0.25)" }} /> : null}
        </>
      ) : null}
      {look.grain ? (
        <svg width={width} height={height} style={{ position: "absolute", opacity: look.grain * 0.25, mixBlendMode: "overlay" }}>
          <filter id={`lg${seed}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
          </filter>
          <rect width="100%" height="100%" filter={`url(#lg${seed})`} />
        </svg>
      ) : null}
      {look.vignette ? <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,${look.vignette * 0.75}) 100%)` }} /> : null}
      {look.letterbox ? <Letterbox /> : null}
    </AbsoluteFill>
  );
};

const Letterbox: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const target = height > width ? height * 0.085 : (height - width / 2.39) / 2;
  const h = target * ease.out(clamp01(frame / 18));
  return (
    <>
      <div style={{ position: "absolute", top: 0, left: 0, width, height: h, background: "#000" }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, width, height: h, background: "#000" }} />
    </>
  );
};

// ---------------------------------------------------------------- Backgrounds
export type BgKind = "glow" | "paper" | "solid" | "grid" | "mesh" | "stripes" | "spotlight" | "bokeh" | "dots" | "none";

const lum = (hex: string) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
export const isLight = (kind: BgKind, color: string | undefined, brand: Brand) =>
  kind === "paper" || kind === "dots" || (kind === "solid" && lum(color ?? brand.colors.primary) > 0.6) || (kind === "stripes" && lum(color ?? brand.colors.accent) > 0.6);

export const SceneBg: React.FC<{ kind: BgKind; brand: Brand; color?: string }> = ({ kind, brand, color }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const c = brand.colors;
  switch (kind) {
    case "none":
      return null;
    case "glow":
      return <Background brand={brand} />;
    case "paper":
      return <Background brand={brand} variant="paper" />;
    case "solid":
      return <AbsoluteFill style={{ background: color ?? c.primary }} />;
    case "grid": {
      const cell = 120;
      return (
        <AbsoluteFill style={{ background: `linear-gradient(180deg, #02110e 0%, ${c.ink} 55%, #021a16 100%)`, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: "50%", top: "45%", width: width * 0.9, height: 6, transform: "translateX(-50%)", background: c.primary, boxShadow: `0 0 80px 30px ${c.primary}66`, opacity: 0.6 }} />
          <div style={{ position: "absolute", left: -width, width: width * 3, top: height * 0.46, height: height * 1.2, transformOrigin: "50% 0", transform: "perspective(600px) rotateX(72deg)", backgroundImage: `linear-gradient(${c.primary}aa 2px, transparent 2px), linear-gradient(90deg, ${c.primary}aa 2px, transparent 2px)`, backgroundSize: `${cell}px ${cell}px`, backgroundPosition: `0 ${(frame * 6) % cell}px` }} />
          <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 40%, ${c.ink}00 60%, #000a 100%)` }} />
        </AbsoluteFill>
      );
    }
    case "mesh": {
      const pts = [c.primary, c.accent, "#6c8cff", c.muted].map((col, i) => ({ col, x: 50 + 38 * noise2D(`mx${i}`, frame / 120, i), y: 50 + 38 * noise2D(`my${i}`, i, frame / 120) }));
      return <AbsoluteFill style={{ background: [...pts.map((p) => `radial-gradient(circle at ${p.x}% ${p.y}%, ${p.col}cc 0%, transparent 45%)`), c.ink].join(", ") }} />;
    }
    case "stripes": {
      const a = color ?? c.accent;
      return <AbsoluteFill style={{ background: `repeating-linear-gradient(45deg, ${a} 0 60px, ${a}dd 60px 120px)`, backgroundSize: "170px 170px", backgroundPosition: `${frame * 2}px 0` }} />;
    }
    case "spotlight":
      return <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 45% at ${50 + 25 * noise2D("sx", frame / 90, 0)}% ${40 + 15 * noise2D("sy", 0, frame / 90)}%, ${c.primary}40 0%, transparent 70%), #050c0b` }} />;
    case "bokeh":
      return (
        <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 30%, #0b3a33 0%, ${c.ink} 60%, #020c0a 100%)`, overflow: "hidden" }}>
          {Array.from({ length: 16 }).map((_, i) => {
            const s = 60 + seeded(i) * 220;
            const y = ((seeded(i + 40) * height - frame * (0.6 + seeded(i + 9))) % (height + s)) + height;
            return <div key={i} style={{ position: "absolute", left: seeded(i + 20) * width - s / 2, top: (y % (height + s)) - s / 2, width: s, height: s, borderRadius: "50%", background: `radial-gradient(circle, ${i % 3 ? c.primary : c.accent}55 0%, transparent 70%)` }} />;
          })}
        </AbsoluteFill>
      );
    case "dots":
      return <AbsoluteFill style={{ background: c.paper, backgroundImage: `radial-gradient(${c.ink}22 2.5px, transparent 2.5px)`, backgroundSize: "36px 36px", backgroundPosition: `${frame * 0.6}px ${frame * 0.6}px` }} />;
  }
  return null;
};
