// Core motion primitives: kinetic text, scene entrances, background, counters.
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Brand, Transition } from "../types";
import { clamp01, ease, fontFamily, seeded, useLayout } from "./theme";

/** Animated brand background: deep ink, two drifting glows, fine grain. */
export const Background: React.FC<{ brand: Brand; variant?: "ink" | "paper" }> = ({ brand, variant = "ink" }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const base = variant === "ink" ? brand.colors.ink : brand.colors.paper;
  const glow = brand.colors.primary;
  const a = frame / 240;
  const x1 = 30 + Math.sin(a) * 12, y1 = 25 + Math.cos(a * 0.8) * 10;
  const x2 = 70 + Math.cos(a * 0.7) * 14, y2 = 78 + Math.sin(a * 1.1) * 8;
  const grainSeed = Math.floor(frame / 2) % 8; // grain changes every 2 frames, like film
  return (
    <AbsoluteFill style={{ backgroundColor: base, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${x1}% ${y1}%, ${glow}${variant === "ink" ? "38" : "26"} 0%, transparent 45%),
                       radial-gradient(circle at ${x2}% ${y2}%, ${glow}${variant === "ink" ? "22" : "14"} 0%, transparent 50%)`,
        }}
      />
      <svg width={width} height={height} style={{ position: "absolute", opacity: variant === "ink" ? 0.07 : 0.05, mixBlendMode: "overlay" }}>
        <filter id={`g${grainSeed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={grainSeed} />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g${grainSeed})`} />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Kinetic headline. Words rise, unblur and settle with a stagger.
 * Wrap words in *asterisks* to colour them with the brand primary.
 */
export const KineticText: React.FC<{
  text: string;
  brand: Brand;
  size?: number;
  delay?: number; // frames
  stagger?: number; // frames per word
  align?: "center" | "left";
  color?: string;
  weight?: number;
  exitAt?: number; // frame (local) to start exit
  maxWidth?: number | string;
}> = ({ text, brand, size = 96, delay = 0, stagger = 3, align = "center", color, weight = 800, exitAt, maxWidth = "86%" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(/\s+/).filter(Boolean);
  const exit = exitAt !== undefined ? interpolate(frame, [exitAt, exitAt + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.in }) : 0;
  return (
    <div
      style={{
        fontFamily: fontFamily(brand),
        fontSize: size,
        fontWeight: weight,
        lineHeight: 1.05,
        letterSpacing: "-0.03em",
        color: color ?? brand.colors.paper,
        textAlign: align,
        maxWidth,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        gap: `0 ${size * 0.26}px`,
        opacity: 1 - exit,
        transform: `translateY(${-exit * 30}px)`,
      }}
    >
      {emphasis(words).map(({ w: clean, em }, i) => {
        const s = spring({ frame: frame - delay - i * stagger, fps, config: { damping: 18, mass: 0.7, stiffness: 140 } });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              transform: `translateY(${(1 - s) * size * 0.55}px) scale(${0.92 + s * 0.08})`,
              opacity: clamp01(s * 1.4),
              filter: `blur(${(1 - s) * 10}px)`,
              color: em ? brand.colors.primary : undefined,
            }}
          >
            {clean}
          </span>
        );
      })}
    </div>
  );
};

/** *Multi word* emphasis: everything between asterisks is coloured, across word boundaries. */
export function emphasis(words: string[]) {
  let on = false;
  return words.map((raw) => {
    const opens = raw.startsWith("*");
    if (opens) on = true;
    const em = on;
    if (/\*[.,!?:;]*$/.test(raw) && (raw.length > 1 || !opens)) on = false;
    return { w: raw.replace(/\*/g, ""), em };
  });
}

/** Wraps a scene and plays its entrance. Use inside a <Sequence>. */
export const SceneIn: React.FC<{ type?: Transition; children: React.ReactNode; durationFrames?: number }> = ({ type = "scale-blur", children, durationFrames = 14 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, durationFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.out });
  let style: React.CSSProperties = {};
  switch (type) {
    case "cut":
      break;
    case "fade":
      style = { opacity: p };
      break;
    case "whip": {
      const v = 1 - p; // speed proxy for motion blur
      style = { transform: `translateX(${v * 100}%)`, filter: `blur(${v * 28}px)` };
      break;
    }
    case "scale-blur":
      style = { transform: `scale(${1.12 - 0.12 * p})`, filter: `blur(${(1 - p) * 18}px)`, opacity: clamp01(p * 1.6) };
      break;
    case "mask-wipe":
      style = { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
      break;
    case "glitch": {
      const on = frame < 6;
      const j = on ? (seeded(frame) - 0.5) * 40 : 0;
      style = { transform: `translateX(${j}px)`, filter: on ? `hue-rotate(${seeded(frame + 3) * 90}deg) saturate(2)` : undefined };
      break;
    }
  }
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

/** Slow push or pull on media, the Ken Burns move. */
export const KenBurns: React.FC<{ children: React.ReactNode; direction?: "in" | "out" | "none"; frames: number; amount?: number }> = ({ children, direction = "in", frames, amount = 0.08 }) => {
  const frame = useCurrentFrame();
  const p = clamp01(frame / Math.max(1, frames));
  const s = direction === "in" ? 1 + amount * p : direction === "out" ? 1 + amount * (1 - p) : 1;
  return <AbsoluteFill style={{ transform: `scale(${s})` }}>{children}</AbsoluteFill>;
};

/** Number that counts up with an ease-out. */
export const Counter: React.FC<{ value: number; prefix?: string; suffix?: string; decimals?: number; frames?: number; brand: Brand; size?: number; label?: string }> = ({ value, prefix = "", suffix = "", decimals = 0, frames = 36, brand, size = 220, label }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, frames], [0, 1], { extrapolateRight: "clamp", easing: ease.out });
  const shown = (value * p).toLocaleString("en-AU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <div style={{ fontFamily: fontFamily(brand), textAlign: "center", color: brand.colors.paper }}>
      <div style={{ fontSize: size, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 1, color: brand.colors.primary, fontVariantNumeric: "tabular-nums" }}>
        {prefix}
        {shown}
        {suffix}
      </div>
      {label ? <div style={{ fontSize: size * 0.2, fontWeight: 600, marginTop: size * 0.12, opacity: interpolate(frame, [10, 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>{label}</div> : null}
    </div>
  );
};

/** Thin progress bar along the top edge. */
export const ProgressBar: React.FC<{ brand: Brand; ticks?: number[] }> = ({ brand, ticks = [] }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width } = useVideoConfig();
  const { unit } = useLayout();
  const p = frame / durationInFrames;
  const h = 8 * unit;
  return (
    <div style={{ position: "absolute", top: 0, left: 0, width, height: h, background: `${brand.colors.paper}22` }}>
      <div style={{ width: `${p * 100}%`, height: "100%", background: brand.colors.primary }} />
      {ticks.map((t, i) => (
        <div key={i} style={{ position: "absolute", left: `${t * 100}%`, top: 0, width: 3 * unit, height: h, background: brand.colors.ink }} />
      ))}
    </div>
  );
};
