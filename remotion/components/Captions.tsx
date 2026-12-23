// Word-timed captions. Four styles. Positions respect platform UI safe zones.
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Brand, CaptionPage, CaptionStyle } from "../types";
import { fontFamily, useLayout } from "./theme";

export const CaptionTrack: React.FC<{
  pages: CaptionPage[];
  brand: Brand;
  style?: CaptionStyle;
  /** 0-1 from top, centre line of the caption block. Default is safe for TikTok/Reels/Shorts. */
  y?: number;
}> = ({ pages, brand, style = "highlight", y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { vertical, unit, height } = useLayout();
  const ms = (frame / fps) * 1000;
  const page = pages.find((p) => ms >= p.fromMs && ms < p.toMs);
  if (!page) return null;

  // Vertical: keep out of the bottom ~22% (UI, description) and top 12%.
  const centreY = y ?? (vertical ? 0.66 : 0.84);
  const size = (vertical ? 76 : 54) * unit * (style === "minimal" ? 0.8 : 1);
  const pageFrame = frame - Math.round((page.fromMs / 1000) * fps);
  const enter = spring({ frame: pageFrame, fps, config: { damping: 20, stiffness: 220, mass: 0.6 } });

  return (
    <div
      style={{
        position: "absolute",
        left: "7%",
        right: "7%",
        top: centreY * height,
        transform: `translateY(-50%) scale(${0.94 + 0.06 * enter})`,
        opacity: enter,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: `${size * 0.08}px ${size * 0.24}px`,
        fontFamily: fontFamily(brand),
        fontSize: size,
        fontWeight: style === "minimal" ? 600 : 800,
        lineHeight: 1.12,
        textAlign: "center",
        textTransform: style === "block" ? "uppercase" : "none",
        letterSpacing: style === "block" ? "0.01em" : "-0.02em",
      }}
    >
      {page.tokens.map((t, i) => {
        const active = ms >= t.fromMs && ms < t.toMs;
        const spoken = ms >= t.fromMs;
        const pop = active ? interpolate(ms - t.fromMs, [0, 90], [1.14, 1], { extrapolateRight: "clamp" }) : 1;
        let color = brand.colors.paper;
        let bg: string | undefined;
        if (style === "highlight" && active) { color = brand.colors.ink; bg = brand.colors.primary; }
        if (style === "karaoke") color = spoken ? brand.colors.primary : brand.colors.paper;
        if (style === "block" && active) color = brand.colors.primary;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              color,
              background: bg,
              padding: bg ? `0 ${size * 0.14}px` : undefined,
              borderRadius: size * 0.16,
              transform: `scale(${pop})`,
              // Stroke + shadow keep captions legible on any footage.
              WebkitTextStroke: style === "minimal" || bg ? undefined : `${Math.max(2, size * 0.06)}px ${brand.colors.ink}`,
              paintOrder: "stroke fill",
              textShadow: style === "minimal" ? `0 2px 12px ${brand.colors.ink}cc` : `0 ${size * 0.06}px ${size * 0.2}px ${brand.colors.ink}aa`,
            }}
          >
            {t.text.trim()}
          </span>
        );
      })}
    </div>
  );
};
