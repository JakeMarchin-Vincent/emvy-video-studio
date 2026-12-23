// Text animation modes. Every mode supports *emphasis* (brand colour) and keeps words unbroken.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { emphasis } from "../components/Motion";
import { clamp01, ease, seeded } from "../components/theme";

export type TextFxMode = "rise" | "slam" | "typewriter" | "scramble" | "pop" | "mask-up" | "highlight" | "stroke" | "glitch" | "gradient" | "flip" | "wave";

export type FxTextProps = {
  text: string;
  mode?: TextFxMode;
  font: string;
  size: number;
  color: string;
  em: string; // emphasis colour
  em2?: string; // second accent for gradients
  weight?: number;
  upper?: boolean;
  tight?: boolean;
  delay?: number;
  align?: "center" | "left";
  maxWidth?: string | number;
  italicEm?: boolean;
};

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*<>/";

export const FxText: React.FC<FxTextProps> = (pr) => {
  const { text, mode = "rise", font, size, color, em, em2 = em, weight = 800, upper, tight = true, delay = 0, align = "center", maxWidth = "88%", italicEm } = pr;
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const words = emphasis((upper ? text.toUpperCase() : text).split(/\s+/).filter(Boolean));
  let charIndex = 0;
  const totalChars = words.reduce((n, w) => n + w.w.length + 1, 0);
  const sp = (f: number, cfg = { damping: 18, mass: 0.7, stiffness: 140 }) => spring({ frame: f, fps, config: cfg });

  const wordEls = words.map(({ w, em: isEm }, wi) => {
    const c = isEm ? em : color;
    const base: React.CSSProperties = { display: "inline-block", whiteSpace: "nowrap", color: c, fontStyle: isEm && italicEm ? "italic" : undefined };
    const startChar = charIndex;
    charIndex += w.length + 1;
    switch (mode) {
      case "rise": {
        const s = sp(frame - wi * 3);
        return <span key={wi} style={{ ...base, transform: `translateY(${(1 - s) * size * 0.55}px) scale(${0.92 + s * 0.08})`, opacity: clamp01(s * 1.4), filter: `blur(${(1 - s) * 10}px)` }}>{w}</span>;
      }
      case "slam": {
        const at = wi * 5;
        if (frame < at) return <span key={wi} style={{ ...base, opacity: 0 }}>{w}</span>;
        const s = sp(frame - at, { damping: 13, mass: 0.5, stiffness: 320 });
        const rot = (seeded(wi + 3) - 0.5) * 8 * (1 - s);
        return <span key={wi} style={{ ...base, transform: `scale(${2.3 - 1.3 * s}) rotate(${rot}deg)`, opacity: clamp01((frame - at) / 2) }}>{w}</span>;
      }
      case "typewriter": {
        const shown = Math.floor((frame / fps) * 26);
        return (
          <span key={wi} style={base}>
            {w.split("").map((ch, i) => (
              <span key={i} style={{ opacity: startChar + i < shown ? 1 : 0 }}>{ch}</span>
            ))}
            {startChar <= shown && shown < startChar + w.length + 1 && Math.floor(frame / 8) % 2 === 0 ? <span style={{ display: "inline-block", width: size * 0.06, height: size * 0.9, background: em, marginLeft: size * 0.04, verticalAlign: "middle" }} /> : null}
          </span>
        );
      }
      case "scramble":
      case "glitch": {
        const g = mode === "glitch";
        const spike = g && (frame < 10 || seeded(Math.floor(frame / 3) + 77) > 0.9);
        const dx = spike ? (seeded(frame + wi) - 0.5) * size * 0.12 : 0;
        return (
          <span key={wi} style={{ ...base, transform: dx ? `translateX(${dx}px) skewX(${dx * 0.2}deg)` : undefined, textShadow: g ? `${spike ? 6 : 2}px 0 #ff2a6d, ${spike ? -6 : -2}px 0 #05d9e8` : undefined }}>
            {w.split("").map((ch, i) => {
              const resolve = (startChar + i) * 1.1 + 6;
              const done = frame >= resolve;
              const r = GLYPHS[Math.floor(seeded(frame * 31 + startChar + i) * GLYPHS.length)];
              return <span key={i} style={{ opacity: frame < (startChar + i) * 0.5 ? 0 : 1, color: done ? undefined : em }}>{done ? ch : r}</span>;
            })}
          </span>
        );
      }
      case "pop":
      case "wave":
        return (
          <span key={wi} style={base}>
            {w.split("").map((ch, i) => {
              const s = sp(frame - (startChar + i) * 1.4, { damping: 9, mass: 0.5, stiffness: 220 });
              const wv = mode === "wave" ? Math.sin(frame / 6 + (startChar + i) * 0.6) * size * 0.05 : 0;
              return <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - s) * size * 0.4 + wv}px) scale(${s})`, opacity: clamp01(s * 2) }}>{ch}</span>;
            })}
          </span>
        );
      case "mask-up": {
        const t = ease.out(clamp01((frame - wi * 3) / 16));
        return (
          <span key={wi} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", paddingBottom: size * 0.12, marginBottom: -size * 0.12 }}>
            <span style={{ ...base, transform: `translateY(${(1 - t) * 115}%)` }}>{w}</span>
          </span>
        );
      }
      case "highlight": {
        const s = sp(frame - wi * 2);
        const sweepAt = words.length * 2 + 8;
        const h = isEm ? ease.out(clamp01((frame - sweepAt) / 12)) : 0;
        return (
          <span key={wi} style={{ ...base, color, transform: `translateY(${(1 - s) * size * 0.4}px)`, opacity: clamp01(s * 1.4), backgroundImage: isEm ? `linear-gradient(${em}, ${em})` : undefined, backgroundRepeat: "no-repeat", backgroundPosition: "0 88%", backgroundSize: `${h * 100}% 0.42em`, padding: `0 ${size * 0.04}px` }}>{w}</span>
        );
      }
      case "stroke": {
        const fill = ease.inOut(clamp01((frame - 6 - wi * 4) / 18));
        const fillC = isEm ? em : color;
        return (
          <span key={wi} style={{ ...base, color: "transparent", WebkitTextStroke: `${Math.max(2, size * 0.022)}px ${fillC}`, backgroundImage: `linear-gradient(90deg, ${fillC} ${fill * 100}%, transparent ${fill * 100}%)`, WebkitBackgroundClip: "text", backgroundClip: "text", opacity: clamp01((frame - wi * 2) / 6) } as React.CSSProperties}>{w}</span>
        );
      }
      case "gradient": {
        const s = sp(frame - wi * 3);
        return (
          <span key={wi} style={{ ...base, color: "transparent", backgroundImage: `linear-gradient(100deg, ${color} 0%, ${em} 35%, ${em2} 55%, ${color} 90%)`, backgroundSize: "300% 100%", backgroundPosition: `${(frame * 1.5) % 300}% 0`, WebkitBackgroundClip: "text", backgroundClip: "text", transform: `translateY(${(1 - s) * size * 0.4}px)`, opacity: clamp01(s * 1.4) } as React.CSSProperties}>{w}</span>
        );
      }
      case "flip": {
        const s = sp(frame - wi * 4, { damping: 14, mass: 0.6, stiffness: 160 });
        return <span key={wi} style={{ ...base, transform: `perspective(${size * 8}px) rotateX(${(1 - s) * 95}deg)`, transformOrigin: "50% 100%", opacity: clamp01(s * 2) }}>{w}</span>;
      }
    }
    return <span key={wi}>{w}</span>;
  });
  void totalChars;
  return (
    <div
      style={{
        fontFamily: font,
        fontSize: size,
        fontWeight: weight,
        lineHeight: upper ? 0.98 : 1.06,
        letterSpacing: tight ? "-0.03em" : "0.01em",
        textAlign: align,
        maxWidth,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        gap: `${size * 0.04}px ${size * 0.24}px`,
      }}
    >
      {wordEls}
    </div>
  );
};

export const fadeIn = (frame: number, a: number, b: number) => interpolate(frame, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
