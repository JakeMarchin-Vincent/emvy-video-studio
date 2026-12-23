// Virtual camera: moves applied to a scene's content, plus beat punches and handheld shake.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { clamp01, ease } from "../components/theme";

export type CameraMove = "none" | "push" | "pull" | "drift" | "orbit" | "vertigo" | "handheld" | "crash" | "tilt" | "rotate" | "float";

export const Camera: React.FC<{ move?: CameraMove; frames: number; children: React.ReactNode; strength?: number }> = ({ move = "push", frames, children, strength = 1 }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const p = ease.inOut(clamp01(frame / Math.max(1, frames)));
  const k = strength;
  let t = "";
  switch (move) {
    case "none":
      break;
    case "push":
      t = `scale(${1 + 0.1 * k * p})`;
      break;
    case "pull":
      t = `scale(${1 + 0.12 * k * (1 - p)})`;
      break;
    case "drift":
      t = `translateX(${(p - 0.5) * -0.05 * width * k}px) scale(${1.06 + 0.02 * p})`;
      break;
    case "orbit":
      t = `perspective(2400px) rotateY(${(p - 0.5) * -18 * k}deg) rotateX(${4 * k}deg) scale(1.06)`;
      break;
    case "vertigo":
      t = `scale(${1 + 0.3 * k * ease.in(clamp01(frame / Math.max(1, frames)))})`;
      break;
    case "handheld": {
      const x = noise2D("hx", frame / 40, 0) * 14 * k;
      const y = noise2D("hy", 0, frame / 40) * 10 * k;
      const r = noise2D("hr", frame / 60, 1) * 0.7 * k;
      t = `translate(${x}px, ${y}px) rotate(${r}deg) scale(1.05)`;
      break;
    }
    case "crash": {
      const c = ease.out(clamp01(frame / 9));
      const shake = (1 - clamp01(frame / 14)) * 22 * k;
      t = `translate(${noise2D("cx", frame / 2, 0) * shake}px, ${noise2D("cy", 0, frame / 2) * shake}px) scale(${1.5 - 0.5 * c + 0.04 * p})`;
      break;
    }
    case "tilt":
      t = `perspective(2400px) translateY(${(1 - p) * 4 * k}%) rotateX(${(1 - p) * 10 * k}deg)`;
      break;
    case "rotate":
      t = `rotate(${(p - 0.5) * 5 * k}deg) scale(1.1)`;
      break;
    case "float":
      t = `translateY(${Math.sin(frame / 24) * 10 * k}px) rotate(${Math.sin(frame / 40) * 0.6 * k}deg)`;
      break;
  }
  return <AbsoluteFill style={{ transform: t || undefined }}>{children}</AbsoluteFill>;
};

/** Zoom punch + shake on given frames (beat hits, cuts). */
export const Punches: React.FC<{ at: number[]; children: React.ReactNode; amount?: number; shake?: number }> = ({ at, children, amount = 0.07, shake = 16 }) => {
  const frame = useCurrentFrame();
  const last = at.filter((t) => t <= frame).pop();
  const d = last === undefined ? 99 : frame - last;
  const e = d < 12 ? (1 - d / 12) ** 2 : 0;
  const x = noise2D("px", frame / 1.5, 3) * shake * e;
  const y = noise2D("py", 3, frame / 1.5) * shake * e;
  return <AbsoluteFill style={{ transform: e ? `translate(${x}px, ${y}px) scale(${1 + amount * e})` : undefined }}>{children}</AbsoluteFill>;
};

/** Burst accent: rings and sparks fired at a scene start. */
export const Burst: React.FC<{ color: string; color2?: string; x?: string; y?: string; size?: number }> = ({ color, color2 = color, x = "50%", y = "40%", size = 600 }) => {
  const frame = useCurrentFrame();
  if (frame > 26) return null;
  const p = ease.out(clamp01(frame / 22));
  const fade = 1 - clamp01((frame - 10) / 16);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
      {[0, 1].map((r) => (
        <div key={r} style={{ position: "absolute", left: 0, top: 0, width: size * p * (1 + r * 0.5), height: size * p * (1 + r * 0.5), transform: "translate(-50%,-50%)", borderRadius: "50%", border: `${8 * (1 - p) + 2}px solid ${r ? color2 : color}`, opacity: fade }} />
      ))}
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const d = size * 0.55 * p;
        return <div key={i} style={{ position: "absolute", left: Math.cos(a) * d, top: Math.sin(a) * d, width: 18 * (1 - p) + 6, height: 18 * (1 - p) + 6, borderRadius: "50%", background: i % 2 ? color : color2, transform: "translate(-50%,-50%)", opacity: fade }} />;
      })}
    </div>
  );
};

export const lerpFrames = (frame: number, a: number, b: number) => interpolate(frame, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
