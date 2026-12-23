// Animated product mockups drawn in code. Original, on-brand, licence-free, frame-exact.
// Use them when there is no footage: they show the *job* happening instead of words about it.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Brand } from "../types";
import { clamp01, ease, fontFamily } from "./theme";

type Base = { brand: Brand; width: number; delay?: number };

const useSpring = (delay: number, cfg = { damping: 16, stiffness: 150, mass: 0.7 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: cfg });
};

// Pure spring (not a hook) so it is safe inside .map loops.
const sp = (frame: number, fps: number, delay: number, cfg = { damping: 16, stiffness: 150, mass: 0.7 }) => spring({ frame: frame - delay, fps, config: cfg });

const Card: React.FC<{ brand: Brand; width: number; children: React.ReactNode; pad?: number; style?: React.CSSProperties }> = ({ brand, width, children, pad, style }) => (
  <div
    style={{
      width,
      background: brand.colors.paper,
      borderRadius: width * 0.045,
      padding: pad ?? width * 0.05,
      boxSizing: "border-box",
      fontFamily: fontFamily(brand),
      color: brand.colors.ink,
      boxShadow: `0 ${width * 0.04}px ${width * 0.12}px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.06)`,
      ...style,
    }}
  >
    {children}
  </div>
);

const AV_COLORS = ["#f5b544", "#7fa39d", "#e57a5a", "#6c8cff", "#08dad1"];

// ---------------------------------------------------------------- Inbox
export type InboxItem = { from: string; subject: string; tag?: string; unread?: boolean };
export const InboxMock: React.FC<Base & { items: InboxItem[]; title?: string; count?: string; highlight?: number; highlightAt?: number; stagger?: number }> = ({ brand, width, items, title = "Inbox", count, highlight, highlightAt = 30, stagger = 5, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = width / 100;
  const shown = useSpring(delay);
  return (
    <div style={{ transform: `translateY(${(1 - shown) * 60}px) scale(${0.94 + 0.06 * shown})`, opacity: shown }}>
      <Card brand={brand} width={width} pad={u * 4.5}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: u * 3 }}>
          <div style={{ fontSize: u * 5.2, fontWeight: 800 }}>{title}</div>
          {count ? <div style={{ fontSize: u * 3.4, fontWeight: 800, color: brand.colors.paper, background: "#e5484d", borderRadius: 999, padding: `${u * 0.8}px ${u * 2.4}px` }}>{count}</div> : null}
        </div>
        {items.map((it, i) => {
          const s = sp(frame, fps, delay + 6 + i * stagger, { damping: 18, stiffness: 170, mass: 0.6 });
          const hi = highlight === i ? clamp01((frame - delay - highlightAt) / 8) : 0;
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: u * 3,
                padding: `${u * 2.4}px ${u * 2.6}px`,
                marginBottom: u * 1.6,
                borderRadius: u * 2.6,
                background: hi ? `${brand.colors.primary}${Math.round(0x22 + hi * 0x30).toString(16)}` : "#fff",
                boxShadow: hi ? `0 0 0 ${u * 0.5}px ${brand.colors.primary}` : "0 1px 0 rgba(6,43,37,0.08)",
                transform: `translateX(${(1 - s) * -40}px) scale(${1 + hi * 0.03})`,
                opacity: s,
              }}
            >
              <div style={{ width: u * 8, height: u * 8, borderRadius: "50%", background: AV_COLORS[i % AV_COLORS.length], color: "#fff", fontSize: u * 3.2, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {it.from.split(" ").map((w) => w[0]).join("").slice(0, 2)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: u * 3.6, fontWeight: it.unread !== false ? 800 : 600 }}>{it.from}</div>
                <div style={{ fontSize: u * 3.1, opacity: 0.7, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.subject}</div>
              </div>
              {it.tag ? (
                <div style={{ fontSize: u * 2.7, fontWeight: 800, color: brand.colors.ink, background: brand.colors.primary, borderRadius: 999, padding: `${u * 0.7}px ${u * 2}px`, transform: `scale(${sp(frame, fps, delay + 14 + i * stagger)})` }}>{it.tag}</div>
              ) : null}
            </div>
          );
        })}
      </Card>
    </div>
  );
};

// ---------------------------------------------------------------- Draft reply (types itself)
export const DraftMock: React.FC<Base & { to: string; text: string; cps?: number; button?: string; sentLabel?: string; sendAt?: number }> = ({ brand, width, to, text, cps = 38, button = "Ready to send", sentLabel = "Sent", sendAt, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = width / 100;
  const shown = useSpring(delay);
  const typeStart = delay + 10;
  const chars = Math.max(0, Math.floor(((frame - typeStart) / fps) * cps));
  const typed = text.slice(0, chars);
  const done = chars >= text.length;
  const doneAt = typeStart + Math.ceil((text.length / cps) * fps);
  const btn = useSpring(doneAt + 4, { damping: 12, stiffness: 200, mass: 0.6 });
  const sent = sendAt !== undefined ? clamp01((frame - delay - sendAt) / 6) : 0;
  const caret = Math.floor(frame / 15) % 2 === 0;
  return (
    <div style={{ transform: `translateY(${(1 - shown) * 60}px) scale(${0.94 + 0.06 * shown})`, opacity: shown }}>
      <Card brand={brand} width={width} pad={u * 5}>
        <div style={{ display: "flex", alignItems: "center", gap: u * 2, fontSize: u * 3.4, opacity: 0.65, marginBottom: u * 2 }}>
          <span>To:</span>
          <span style={{ fontWeight: 800, opacity: 1 }}>{to}</span>
          <span style={{ marginLeft: "auto", fontSize: u * 2.8, fontWeight: 800, color: brand.colors.ink, background: `${brand.colors.primary}55`, borderRadius: 999, padding: `${u * 0.6}px ${u * 1.8}px` }}>AI draft</span>
        </div>
        <div style={{ height: 1, background: "rgba(6,43,37,0.12)", marginBottom: u * 3 }} />
        <div style={{ fontSize: u * 4, lineHeight: 1.45, minHeight: u * 30, whiteSpace: "pre-wrap" }}>
          {typed}
          {!done || caret ? <span style={{ display: "inline-block", width: u * 0.6, height: u * 4.6, background: brand.colors.ink, marginLeft: 2, verticalAlign: "text-bottom", opacity: done ? (caret ? 1 : 0) : 1 }} /> : null}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: u * 3 }}>
          <div
            style={{
              fontSize: u * 3.8,
              fontWeight: 800,
              color: brand.colors.ink,
              background: sent ? "#3ecf8e" : brand.colors.primary,
              borderRadius: 999,
              padding: `${u * 1.8}px ${u * 4.5}px`,
              transform: `scale(${btn * (1 - sent * 0.08 + sent * 0.08)})`,
              opacity: btn,
              boxShadow: `0 0 0 ${(1 - btn) * u * 3 + (sent ? 0 : Math.sin(frame / 6) * u * 0.6 + u * 0.8)}px ${brand.colors.primary}44`,
            }}
          >
            {sent > 0.5 ? `✓ ${sentLabel}` : button}
          </div>
        </div>
      </Card>
    </div>
  );
};

// ---------------------------------------------------------------- Notifications (phone lock screen style)
export type Note = { app: string; title: string; body?: string; time?: string };
export const NotificationStack: React.FC<Base & { items: Note[]; stagger?: number }> = ({ brand, width, items, stagger = 7, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = width / 100;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: u * 2.4, fontFamily: fontFamily(brand) }}>
      {items.map((n, i) => {
        const s = sp(frame, fps, delay + i * stagger, { damping: 14, stiffness: 180, mass: 0.6 });
        return (
          <div
            key={i}
            style={{
              width,
              boxSizing: "border-box",
              padding: `${u * 3}px ${u * 4}px`,
              borderRadius: u * 5,
              background: "rgba(250,249,244,0.92)",
              color: brand.colors.ink,
              boxShadow: "0 10px 40px rgba(0,0,0,0.35)",
              transform: `translateY(${(1 - s) * -80}px) scale(${0.85 + 0.15 * s})`,
              opacity: clamp01(s * 1.3),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: u * 2, fontSize: u * 3, opacity: 0.7, marginBottom: u * 0.8 }}>
              <div style={{ width: u * 4.4, height: u * 4.4, borderRadius: u * 1.2, background: brand.colors.primary }} />
              <span style={{ fontWeight: 800, letterSpacing: "0.04em", textTransform: "uppercase" }}>{n.app}</span>
              <span style={{ marginLeft: "auto" }}>{n.time ?? "now"}</span>
            </div>
            <div style={{ fontSize: u * 4.2, fontWeight: 800 }}>{n.title}</div>
            {n.body ? <div style={{ fontSize: u * 3.5, opacity: 0.75, marginTop: u * 0.4 }}>{n.body}</div> : null}
          </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- Chart
export const ChartMock: React.FC<Base & { title: string; values: number[]; labels?: string[]; highlightLast?: boolean; caption?: string }> = ({ brand, width, title, values, labels, highlightLast = true, caption, delay = 0 }) => {
  const frame = useCurrentFrame();
  const u = width / 100;
  const shown = useSpring(delay);
  const max = Math.max(...values);
  const h = u * 50;
  return (
    <div style={{ transform: `translateY(${(1 - shown) * 60}px)`, opacity: shown }}>
      <Card brand={brand} width={width} pad={u * 5}>
        <div style={{ fontSize: u * 4.6, fontWeight: 800, marginBottom: u * 4 }}>{title}</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: u * 2.5, height: h, borderBottom: "2px solid rgba(6,43,37,0.15)" }}>
          {values.map((v, i) => {
            const g = interpolate(frame - delay - 8 - i * 4, [0, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.out });
            const last = highlightLast && i === values.length - 1;
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                <div style={{ width: "100%", height: (v / max) * h * 0.92 * g, borderRadius: `${u * 1.4}px ${u * 1.4}px 0 0`, background: last ? brand.colors.primary : `${brand.colors.ink}33` }} />
              </div>
            );
          })}
        </div>
        {labels ? (
          <div style={{ display: "flex", gap: u * 2.5, marginTop: u * 1.6 }}>
            {labels.map((l, i) => (
              <div key={i} style={{ flex: 1, textAlign: "center", fontSize: u * 2.8, opacity: 0.6, fontWeight: 600 }}>{l}</div>
            ))}
          </div>
        ) : null}
        {caption ? <div style={{ fontSize: u * 3.4, marginTop: u * 3, opacity: 0.75 }}>{caption}</div> : null}
      </Card>
    </div>
  );
};

// ---------------------------------------------------------------- Checklist (items tick off)
export const ChecklistMock: React.FC<Base & { title?: string; items: string[]; stagger?: number }> = ({ brand, width, title, items, stagger = 12, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = width / 100;
  const shown = useSpring(delay);
  return (
    <div style={{ transform: `translateY(${(1 - shown) * 60}px)`, opacity: shown }}>
      <Card brand={brand} width={width} pad={u * 5}>
        {title ? <div style={{ fontSize: u * 4.8, fontWeight: 800, marginBottom: u * 3 }}>{title}</div> : null}
        {items.map((it, i) => {
          const at = delay + 12 + i * stagger;
          const t = clamp01((frame - at) / 8);
          const appear = sp(frame, fps, delay + 4 + i * 4);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: u * 3, padding: `${u * 2}px 0`, opacity: appear, borderBottom: i < items.length - 1 ? "1px solid rgba(6,43,37,0.08)" : undefined }}>
              <svg width={u * 7} height={u * 7} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill={t > 0 ? brand.colors.primary : "none"} stroke={t > 0 ? brand.colors.primary : `${brand.colors.ink}55`} strokeWidth="2" />
                <path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke={brand.colors.ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - t)} />
              </svg>
              <div style={{ fontSize: u * 4, fontWeight: 600, opacity: t > 0.5 ? 0.55 : 1, textDecoration: t > 0.9 ? "line-through" : "none" }}>{it}</div>
            </div>
          );
        })}
      </Card>
    </div>
  );
};

// ---------------------------------------------------------------- Phone device with gentle 3D float
export const PhoneFrame: React.FC<{ width: number; children: React.ReactNode; tilt?: number; screen?: string; delay?: number; ratio?: number }> = ({ width, children, tilt = 10, screen = "#0d1f1c", delay = 0, ratio = 2.05 }) => {
  const frame = useCurrentFrame();
  const s = useSpring(delay, { damping: 18, stiffness: 110, mass: 0.9 });
  const h = width * ratio;
  const ry = -tilt * (1 - s) + Math.sin(frame / 40) * tilt * 0.35;
  const rx = Math.cos(frame / 50) * tilt * 0.2;
  return (
    <div style={{ perspective: width * 4 }}>
      <div
        style={{
          width,
          height: h,
          borderRadius: width * 0.14,
          background: "#111",
          padding: width * 0.035,
          boxSizing: "border-box",
          transform: `translateY(${(1 - s) * 200 + Math.sin(frame / 30) * 8}px) rotateY(${ry}deg) rotateX(${rx}deg)`,
          opacity: s,
          boxShadow: "0 60px 120px rgba(0,0,0,0.55), inset 0 0 0 2px #333",
        }}
      >
        <div style={{ width: "100%", height: "100%", borderRadius: width * 0.11, background: screen, overflow: "hidden", position: "relative", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: width * 0.16, boxSizing: "border-box" }}>
          <div style={{ position: "absolute", top: width * 0.04, width: width * 0.3, height: width * 0.075, borderRadius: 999, background: "#000" }} />
          {children}
        </div>
      </div>
    </div>
  );
};
