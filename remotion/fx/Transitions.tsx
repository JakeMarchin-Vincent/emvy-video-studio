// Scene transitions. Each scene plays its own entrance; the outgoing scene plays the matching exit
// while the next one overlaps it for T frames. Scenes carry their own background, so every type is clean.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { Transition } from "../types";
import { clamp01, ease, seeded } from "../components/theme";

export const TX_FRAMES = 12;

type S = React.CSSProperties;

function enterStyle(t: Transition, p: number, frame: number, chromaId: string): S {
  const v = 1 - p;
  switch (t) {
    case "cut":
      return {};
    case "fade":
      return { opacity: p };
    case "whip":
      return { transform: `translateX(${v * 100}%)`, filter: `blur(${v * 30}px)` };
    case "whip-up":
      return { transform: `translateY(${v * 100}%)`, filter: `blur(${v * 30}px)` };
    case "push-left":
      return { transform: `translateX(${v * 100}%)` };
    case "push-up":
      return { transform: `translateY(${v * 100}%)` };
    case "scale-blur":
      return { transform: `scale(${1.12 - 0.12 * p})`, filter: `blur(${v * 18}px)`, opacity: clamp01(p * 1.6) };
    case "zoom-through":
      return { transform: `scale(${0.7 + 0.3 * p})`, filter: `blur(${v * 22}px)`, opacity: clamp01(p * 2) };
    case "mask-wipe":
      return { clipPath: `inset(0 ${v * 100}% 0 0)` };
    case "iris":
      return { clipPath: `circle(${p * 80}% at 50% 50%)` };
    case "diagonal": {
      const x = p * 220;
      return { clipPath: `polygon(0 0, ${x}% 0, ${x - 120}% 100%, 0 100%)` };
    }
    case "split":
      return { clipPath: `inset(${v * 50}% 0 ${v * 50}% 0)` };
    case "blinds":
      return p >= 1 ? {} : { WebkitMaskImage: `repeating-linear-gradient(90deg, #000 0%, #000 ${p * 12.5}%, transparent ${p * 12.5}%, transparent 12.5%)`, maskImage: `repeating-linear-gradient(90deg, #000 0%, #000 ${p * 12.5}%, transparent ${p * 12.5}%, transparent 12.5%)` } as S;
    case "flash":
      return {};
    case "light-leak":
    case "film-burn":
      return { opacity: clamp01(p * 1.5) };
    case "glitch": {
      const on = frame < 8;
      const j = on ? (seeded(frame) - 0.5) * 60 : 0;
      return on ? { transform: `translateX(${j}px) skewX(${(seeded(frame + 9) - 0.5) * 8}deg)`, filter: `url(#${chromaId}) saturate(1.6)` } : {};
    }
    case "spin":
      return { transform: `rotate(${v * -25}deg) scale(${1 + v * 0.45})`, filter: `blur(${v * 16}px)`, opacity: clamp01(p * 1.5) };
    case "flip":
      return { transform: `perspective(2200px) rotateY(${v * 90}deg)`, backfaceVisibility: "hidden" };
    case "stack":
      return { transform: `translateY(${v * 100}%) scale(${0.92 + 0.08 * p})`, borderRadius: v * 60, overflow: "hidden", boxShadow: `0 -30px 80px rgba(0,0,0,${0.5 * v})` };
  }
  return {};
}

function exitStyle(next: Transition, q: number): S {
  switch (next) {
    case "whip":
      return { transform: `translateX(${-q * 100}%)`, filter: `blur(${q * 30}px)` };
    case "whip-up":
      return { transform: `translateY(${-q * 100}%)`, filter: `blur(${q * 30}px)` };
    case "push-left":
      return { transform: `translateX(${-q * 100}%)` };
    case "push-up":
      return { transform: `translateY(${-q * 100}%)` };
    case "zoom-through":
      return { transform: `scale(${1 + q * 1.6})`, filter: `blur(${q * 24}px)`, opacity: 1 - q };
    case "spin":
      return { transform: `rotate(${q * 25}deg) scale(${1 + q * 0.5})`, filter: `blur(${q * 16}px)`, opacity: 1 - q };
    case "flip":
      return { transform: `perspective(2200px) rotateY(${-q * 90}deg)`, backfaceVisibility: "hidden" };
    case "flash":
      return { filter: `brightness(${1 + q * 2.5})` };
    case "light-leak":
      return { filter: `brightness(${1 + q * 0.7}) saturate(${1 + q * 0.4})` };
    case "film-burn":
      return { filter: `brightness(${1 + q * 1.4}) sepia(${q * 0.5})` };
    case "stack":
      return { transform: `scale(${1 - 0.08 * q})`, filter: `brightness(${1 - 0.45 * q})` };
  }
  return {};
}

/** SVG chromatic-aberration filter. Reference it with filter: url(#id). */
export const ChromaDefs: React.FC<{ id: string; dx: number }> = ({ id, dx }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
      <feOffset in="r" dx={dx} dy={0} result="r2" />
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
      <feOffset in="b" dx={-dx} dy={0} result="b2" />
      <feBlend in="r2" in2="g" mode="screen" result="rg" />
      <feBlend in="rg" in2="b2" mode="screen" />
    </filter>
  </svg>
);

const Flare: React.FC<{ kind: Transition; p: number }> = ({ kind, p }) => {
  const { width, height } = useVideoConfig();
  const a = Math.sin(Math.PI * clamp01(p));
  if (kind === "flash") return <AbsoluteFill style={{ background: "#fff", opacity: (1 - p) ** 2 }} />;
  if (kind === "light-leak")
    return (
      <AbsoluteFill style={{ mixBlendMode: "screen", opacity: a * 0.95, background: `radial-gradient(ellipse at ${20 + p * 60}% 30%, #ffb35c 0%, #ff5e7e66 25%, transparent 60%), radial-gradient(ellipse at ${80 - p * 40}% 80%, #ffe08a 0%, transparent 50%)` }} />
    );
  if (kind === "film-burn")
    return (
      <AbsoluteFill style={{ mixBlendMode: "screen", opacity: a, background: `radial-gradient(circle at ${10 + p * 80}% ${50 + Math.sin(p * 6) * 20}%, #fff8e0 0%, #ffb347 ${Math.max(width, height) * 0.01}%, #ff4d00aa 35%, transparent 70%)` }} />
    );
  return null;
};

/** Wraps one scene: entrance at the start, exit into `next` at local frame `len`. */
export const SceneTx: React.FC<{ enter: Transition; next?: Transition; len: number; children: React.ReactNode; id: string }> = ({ enter, next, len, children, id }) => {
  const frame = useCurrentFrame();
  const p = ease.out(clamp01(frame / TX_FRAMES));
  const q = next ? ease.in(clamp01((frame - len) / TX_FRAMES)) : 0;
  const chromaId = `chroma-${id}`;
  const jitter = enter === "glitch" && frame < 8 ? 6 + seeded(frame) * 14 : 0;
  return (
    <AbsoluteFill style={q > 0 && next ? exitStyle(next, q) : undefined}>
      {jitter ? <ChromaDefs id={chromaId} dx={jitter} /> : null}
      <AbsoluteFill style={enterStyle(enter, p, frame, chromaId)}>{children}</AbsoluteFill>
      {frame < TX_FRAMES ? <Flare kind={enter} p={frame / TX_FRAMES} /> : null}
    </AbsoluteFill>
  );
};

export const MOVING: Transition[] = ["whip", "whip-up", "push-left", "push-up", "zoom-through", "spin", "stack"];
