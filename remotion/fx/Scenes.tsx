// Scene formats beyond headline + visual: listicle numbers, before/after, quote, 3D device, 3D grid wall, logo reveal, stickers.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Brand } from "../types";
import { clamp01, ease, seeded, src, useLayout } from "../components/theme";
import { cardWidth, MockVisual, ScreenVisual } from "../components/Visuals";
import type { MockScene, ScreenScene } from "../components/Visuals";
import { PhoneFrame } from "../components/Mockups";

export type Visual = { src?: string; kind?: "image" | "video"; mock?: MockScene; screen?: ScreenScene; text?: string; speed?: number; startFrom?: number };

export const Media: React.FC<{ v: Visual; brand: Brand; frames: number; fit?: "cover" | "contain" }> = ({ v, brand, frames, fit = "cover" }) => {
  const { fps } = useVideoConfig();
  if (v.mock) return <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}><MockVisual mock={v.mock} brand={brand} frames={frames} /></AbsoluteFill>;
  if (v.screen) return <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}><ScreenVisual screen={v.screen} brand={brand} frames={frames} /></AbsoluteFill>;
  if (v.src && (v.kind === "video" || /\.(mp4|mov|webm)$/i.test(v.src)))
    return <OffthreadVideo src={src(v.src)} muted playbackRate={v.speed ?? 1} startFrom={Math.round((v.startFrom ?? 0) * fps)} style={{ width: "100%", height: "100%", objectFit: fit }} />;
  if (v.src) return <Img src={src(v.src)} style={{ width: "100%", height: "100%", objectFit: fit }} />;
  return null;
};

// ---------------------------------------------------------------- Listicle number
export const ListNumber: React.FC<{ n: number; font: string; color: string; outline?: boolean; size: number }> = ({ n, font, color, outline = true, size }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 11, mass: 0.6, stiffness: 240 } });
  const fill = ease.inOut(clamp01((frame - 8) / 14));
  return (
    <div
      style={{
        fontFamily: font,
        fontSize: size,
        fontWeight: 900,
        lineHeight: 0.85,
        letterSpacing: "-0.04em",
        color: outline ? "transparent" : color,
        WebkitTextStroke: outline ? `${size * 0.018}px ${color}` : undefined,
        backgroundImage: outline ? `linear-gradient(0deg, ${color} ${fill * 100}%, transparent ${fill * 100}%)` : undefined,
        WebkitBackgroundClip: outline ? "text" : undefined,
        backgroundClip: outline ? "text" : undefined,
        transform: `scale(${2 - s}) rotate(${(1 - s) * -12}deg)`,
        opacity: clamp01(frame / 3),
      } as React.CSSProperties}
    >
      {String(n).padStart(2, "0")}
    </div>
  );
};

// ---------------------------------------------------------------- Before / after wipe
export const BeforeAfter: React.FC<{ before: Visual & { label?: string }; after: Visual & { label?: string }; brand: Brand; frames: number; font: string }> = ({ before, after, brand, frames, font }) => {
  const frame = useCurrentFrame();
  const { width } = useLayout();
  const { unit } = useLayout();
  const a = frames * 0.32, b = frames * 0.62;
  const x = 100 - 55 * ease.inOut(clamp01((frame - a) / (b - a))) + (frame > b ? Math.sin((frame - b) / 14) * 2 : 0);
  const pill = (t: string, bg: string, fg: string, side: "left" | "right", show: number) => (
    <div style={{ position: "absolute", top: "6%", [side]: 50 * unit, fontFamily: font, fontWeight: 800, fontSize: 44 * unit, letterSpacing: "0.08em", padding: `${10 * unit}px ${26 * unit}px`, borderRadius: 999, background: bg, color: fg, opacity: show, transform: `translateY(${(1 - show) * -30}px)` }}>{t}</div>
  );
  return (
    <AbsoluteFill>
      <AbsoluteFill><Media v={before} brand={brand} frames={frames} /></AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${x}%)` }}>
        <AbsoluteFill style={{ background: brand.colors.ink }} />
        <Media v={after} brand={brand} frames={frames} />
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 0, bottom: 0, left: `${x}%`, width: 8 * unit, marginLeft: -4 * unit, background: brand.colors.primary, boxShadow: `0 0 40px ${brand.colors.primary}`, opacity: x < 99.5 ? 1 : 0 }}>
        <div style={{ position: "absolute", top: "50%", left: "50%", width: 90 * unit, height: 90 * unit, transform: "translate(-50%,-50%)", borderRadius: "50%", background: brand.colors.primary, color: brand.colors.ink, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44 * unit, fontWeight: 800 }}>⇆</div>
      </div>
      {pill(before.label ?? "BEFORE", "#e5484d", "#fff", "left", clamp01(frame / 8))}
      {pill(after.label ?? "AFTER", brand.colors.primary, brand.colors.ink, "right", clamp01((frame - a) / 8))}
      <div style={{ display: "none" }}>{width}</div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Quote
export const QuoteMark: React.FC<{ color: string; size: number; font: string }> = ({ color, size, font }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12, stiffness: 160 } });
  return <div style={{ fontFamily: font, fontSize: size, lineHeight: 0.7, height: size * 0.5, color, transform: `scale(${s}) rotate(${(1 - s) * -30}deg)`, fontWeight: 900 }}>“</div>;
};

export const Attribution: React.FC<{ by: string; role?: string; color: string; font: string; size: number; delay: number }> = ({ by, role, color, font, size, delay }) => {
  const frame = useCurrentFrame() - delay;
  const line = ease.out(clamp01(frame / 14));
  const t = clamp01((frame - 8) / 10);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.6, fontFamily: font, color, marginTop: size * 1.2 }}>
      <div style={{ width: size * 3 * line, height: Math.max(2, size * 0.08), background: color }} />
      <div style={{ opacity: t, transform: `translateX(${(1 - t) * 20}px)` }}>
        <div style={{ fontSize: size, fontWeight: 800 }}>{by}</div>
        {role ? <div style={{ fontSize: size * 0.75, opacity: 0.7 }}>{role}</div> : null}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 3D device (phone spin or laptop lid open)
export const Device3D: React.FC<{ type: "phone" | "laptop"; v: Visual; brand: Brand; frames: number }> = ({ type, v, brand, frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { width, height, vertical } = useLayout();
  const s = spring({ frame, fps, config: { damping: 20, stiffness: 70, mass: 1.1 } });
  const sway = Math.sin(frame / 40) * 6;
  const screen = (w: number, h: number) => (
    <div style={{ width: w, height: h, position: "relative", overflow: "hidden", background: "#000" }}>
      {v.mock ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: brand.colors.ink }}><div style={{ transform: `scale(${(w * 0.94) / cardWidth(width, height)})` }}><MockVisual mock={{ ...v.mock, device: "card" }} brand={brand} frames={frames} /></div></AbsoluteFill>
      ) : (
        <Media v={v} brand={brand} frames={frames} />
      )}
    </div>
  );
  if (type === "phone") {
    const pw = vertical ? width * 0.58 : height >= width * 0.95 ? width * 0.34 : width * 0.22;
    return (
      <div style={{ perspective: 2600 }}>
        <div style={{ transform: `rotateY(${(1 - s) * 220 - 14 + sway}deg) rotateX(${6 + Math.cos(frame / 50) * 3}deg) translateY(${(1 - s) * 200}px)`, transformStyle: "preserve-3d" }}>
          <PhoneFrame width={pw} ratio={vertical ? 1.9 : 2.05} tilt={0} delay={-30}>
            <div style={{ position: "absolute", inset: 0 }}>{screen(pw * 0.93, pw * (vertical ? 1.83 : 1.98))}</div>
          </PhoneFrame>
        </div>
      </div>
    );
  }
  const lw = vertical ? width * 0.92 : width * 0.62;
  const sh = lw * 0.62;
  const lid = ease.out(clamp01((frame - 6) / 26));
  return (
    <div style={{ perspective: 3000, transform: `scale(${0.85 + 0.15 * s})`, opacity: clamp01(s * 2) }}>
      <div style={{ transform: `rotateX(${10 + (1 - s) * 20}deg) rotateY(${sway * 0.8 - 6}deg)`, transformStyle: "preserve-3d", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ transformOrigin: "50% 100%", transform: `rotateX(${(1 - lid) * -100}deg)`, borderRadius: `${lw * 0.025}px ${lw * 0.025}px 0 0`, background: "#111", padding: lw * 0.018, boxShadow: "0 40px 120px rgba(0,0,0,0.55)" }}>
          {screen(lw - lw * 0.036, sh)}
        </div>
        <div style={{ width: lw * 1.12, height: lw * 0.035, borderRadius: `0 0 ${lw * 0.03}px ${lw * 0.03}px`, background: "linear-gradient(180deg, #d9dcdf, #8d9296)", boxShadow: "0 30px 60px rgba(0,0,0,0.5)" }} />
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- 3D grid wall
export const GridWall: React.FC<{ items: Visual[]; brand: Brand; frames: number; font: string }> = ({ items, brand, frames, font }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { width, height, vertical } = useLayout();
  const cols = vertical ? 2 : 3;
  const tw = vertical ? width * 0.5 : width * 0.36;
  const th = tw * (vertical ? 1.25 : 0.62);
  const p = ease.inOut(clamp01(frame / frames));
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 2600, overflow: "hidden" }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${tw}px)`, gap: tw * 0.08, transform: `rotateX(${24 - p * 10}deg) rotateZ(${-12 + p * 6}deg) scale(${1.05 + p * 0.25}) translateY(${(0.5 - p) * height * 0.1}px)`, transformStyle: "preserve-3d" }}>
        {items.map((it, i) => {
          const s = spring({ frame: frame - i * 4, fps, config: { damping: 14, stiffness: 150, mass: 0.7 } });
          return (
            <div key={i} style={{ width: tw, height: th, borderRadius: tw * 0.06, overflow: "hidden", position: "relative", background: i % 2 ? brand.colors.paper : brand.colors.primary, transform: `translateZ(${(1 - s) * 600 + seeded(i) * 40}px) scale(${s})`, opacity: clamp01(s * 1.5), boxShadow: "0 30px 80px rgba(0,0,0,0.5)" }}>
              {it.text && !it.src && !it.mock ? (
                <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: tw * 0.08, fontFamily: font, fontWeight: 800, fontSize: tw * 0.13, lineHeight: 1.05, textAlign: "center", color: brand.colors.ink }}>{it.text}</AbsoluteFill>
              ) : it.mock ? (
                <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: brand.colors.ink }}><div style={{ transform: `scale(${(tw / cardWidth(width, height)) * 0.95})` }}><MockVisual mock={{ ...it.mock, device: "card" }} brand={brand} frames={frames} /></div></AbsoluteFill>
              ) : (
                <Media v={it} brand={brand} frames={frames} />
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Logo reveal
export const LogoReveal: React.FC<{ brand: Brand; font: string; line?: string }> = ({ brand, font, line }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { unit } = useLayout();
  const s = spring({ frame: frame - 4, fps, config: { damping: 13, stiffness: 120 } });
  const ring = ease.out(clamp01(frame / 22));
  const shine = clamp01((frame - 16) / 16);
  const sz = 420 * unit;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <div style={{ position: "relative", width: sz, height: sz, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `${6 * unit}px solid ${brand.colors.primary}`, transform: `scale(${0.3 + ring * 1.2})`, opacity: 1 - ring }} />
        <div style={{ position: "absolute", inset: sz * 0.1, borderRadius: "50%", background: `radial-gradient(circle, ${brand.colors.primary}55, transparent 70%)`, opacity: s }} />
        <div style={{ clipPath: `circle(${s * 75}% at 50% 50%)`, position: "relative", overflow: "hidden" }}>
          {brand.logo ? <Img src={src(brand.logo)} style={{ width: sz * 0.7, transform: `scale(${0.6 + 0.4 * s})` }} /> : <div style={{ fontFamily: font, fontSize: sz * 0.3, fontWeight: 900, color: brand.colors.primary }}>{brand.name}</div>}
          <div style={{ position: "absolute", top: 0, bottom: 0, width: "30%", left: `${-40 + shine * 140}%`, background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.6), transparent)", transform: "skewX(-20deg)" }} />
        </div>
      </div>
      {line ? <div style={{ fontFamily: font, fontWeight: 700, fontSize: 52 * unit, color: brand.colors.paper, letterSpacing: `${0.4 - 0.3 * clamp01((frame - 12) / 20)}em`, opacity: clamp01((frame - 12) / 12), marginTop: 30 * unit }}>{line}</div> : null}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Stickers
export type Sticker = { at: number; duration?: number; text: string; x?: number; y?: number; rotate?: number; color?: string; bg?: string };
export const Stickers: React.FC<{ items: Sticker[]; brand: Brand; font: string }> = ({ items, brand, font }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { width, height, unit } = useLayout();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {items.map((st, i) => {
        const a = Math.round(st.at * fps);
        const d = Math.round((st.duration ?? 1.6) * fps);
        if (frame < a || frame > a + d) return null;
        const s = spring({ frame: frame - a, fps, config: { damping: 8, stiffness: 260, mass: 0.5 } });
        const out = clamp01((frame - (a + d - 6)) / 6);
        const wig = Math.sin((frame - a) / 3) * 3 * (1 - clamp01((frame - a) / 20));
        return (
          <div key={i} style={{ position: "absolute", left: (st.x ?? 0.5) * width, top: (st.y ?? 0.3) * height, transform: `translate(-50%,-50%) rotate(${(st.rotate ?? -6) + wig}deg) scale(${s * (1 - out)})`, fontFamily: font, fontWeight: 900, fontSize: 64 * unit, padding: `${14 * unit}px ${30 * unit}px`, borderRadius: 22 * unit, background: st.bg ?? brand.colors.accent, color: st.color ?? brand.colors.ink, boxShadow: `${8 * unit}px ${8 * unit}px 0 ${brand.colors.ink}`, whiteSpace: "nowrap" }}>
            {st.text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
