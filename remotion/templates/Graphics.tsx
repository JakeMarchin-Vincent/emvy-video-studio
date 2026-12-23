// Motion-graphics templates: KineticType, Explainer, Ad.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BaseProps, Transition } from "../types";
import { AudioLayer } from "../components/AudioLayer";
import { CaptionTrack } from "../components/Captions";
import { Background, Counter, KenBurns, KineticText, ProgressBar, SceneIn } from "../components/Motion";
import { EndCard } from "../components/Overlays";
import { ease, fontFamily, src, useLayout } from "../components/theme";

// ---------- KineticType: one strong line at a time ----------
export type KineticTypeProps = BaseProps & {
  lines: { text: string; start: number; end: number; transition?: Transition; size?: number }[];
  variant?: "ink" | "paper";
  cta?: string;
};

export const KineticType: React.FC<KineticTypeProps> = (p) => {
  const { fps, durationInFrames } = useVideoConfig();
  const { unit } = useLayout();
  return (
    <AbsoluteFill>
      <Background brand={p.brand} variant={p.variant} />
      {p.lines.map((l, i) => {
        const len = Math.round((l.end - l.start) * fps);
        return (
          <Sequence key={i} from={Math.round(l.start * fps)} durationInFrames={len}>
            <SceneIn type={l.transition ?? (i % 2 ? "mask-wipe" : "scale-blur")}>
              <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
                <KineticText text={l.text} brand={p.brand} size={(l.size ?? 120) * unit} exitAt={len - 8} color={p.variant === "paper" ? p.brand.colors.ink : undefined} />
              </AbsoluteFill>
            </SceneIn>
          </Sequence>
        );
      })}
      {p.cta ? (
        <Sequence from={durationInFrames - Math.round(2.2 * fps)}>
          <Background brand={p.brand} />
          <EndCard brand={p.brand} cta={p.cta} />
        </Sequence>
      ) : null}
      {p.captions?.pages?.length ? <CaptionTrack pages={p.captions.pages} brand={p.brand} style={p.captions.style} /> : null}
      <AudioLayer audio={p.audio} />
    </AbsoluteFill>
  );
};

// ---------- Explainer: steps drawn as a connected flow, then a stat ----------
export type ExplainerProps = BaseProps & {
  title: string;
  titleSeconds?: number;
  steps: { title: string; body?: string; start: number }[]; // start = seconds
  stat?: { start: number; value: number; prefix?: string; suffix?: string; label?: string };
  cta?: string;
};

const StepCard: React.FC<{ p: ExplainerProps; i: number; activeFrom: number; nextFrom: number; x: number; y: number; w: number; h: number }> = ({ p, i, activeFrom, nextFrom, x, y, w, h }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { unit } = useLayout();
  const s = spring({ frame: frame - activeFrom, fps, config: { damping: 16, stiffness: 140 } });
  const active = frame >= activeFrom && frame < nextFrom;
  const step = p.steps[i];
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${active ? 1.03 : 1})`, transition: "none", borderRadius: 28 * unit, background: active ? p.brand.colors.primary : `${p.brand.colors.paper}12`, border: `2px solid ${active ? p.brand.colors.primary : p.brand.colors.paper + "30"}`, padding: 32 * unit, boxSizing: "border-box", fontFamily: fontFamily(p.brand), color: active ? p.brand.colors.ink : p.brand.colors.paper }}>
      <div style={{ fontSize: 26 * unit, fontWeight: 800, opacity: 0.7 }}>0{i + 1}</div>
      <div style={{ fontSize: 46 * unit, fontWeight: 800, letterSpacing: "-0.02em", marginTop: 8 * unit }}>{step.title}</div>
      {step.body ? <div style={{ fontSize: 30 * unit, fontWeight: 600, marginTop: 12 * unit, opacity: 0.85, lineHeight: 1.25 }}>{step.body}</div> : null}
    </div>
  );
};

export const Explainer: React.FC<ExplainerProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { width, height, vertical, unit } = useLayout();
  const titleF = Math.round((p.titleSeconds ?? 2.4) * fps);
  const n = p.steps.length;
  const statF = p.stat ? Math.round(p.stat.start * fps) : durationInFrames;
  // Layout: vertical stacks top-down, horizontal runs left-right.
  const gap = 40 * unit;
  const w = vertical ? width * 0.8 : (width * 0.86 - gap * (n - 1)) / n;
  const h = vertical ? Math.min(300 * unit, (height * 0.62 - gap * (n - 1)) / n) : 360 * unit;
  const ox = vertical ? (width - w) / 2 : width * 0.07;
  const oy = vertical ? height * 0.2 : (height - h) / 2;
  const pos = (i: number) => (vertical ? { x: ox, y: oy + i * (h + gap) } : { x: ox + i * (w + gap), y: oy });
  const starts = p.steps.map((s) => Math.round(s.start * fps));
  const flowOut = interpolate(frame, [statF - 10, statF], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      <Background brand={p.brand} />
      <Sequence durationInFrames={titleF}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <KineticText text={p.title} brand={p.brand} size={110 * unit} exitAt={titleF - 8} />
        </AbsoluteFill>
      </Sequence>
      <AbsoluteFill style={{ opacity: frame < titleF ? 0 : flowOut }}>
        <svg width={width} height={height} style={{ position: "absolute" }}>
          {p.steps.slice(1).map((_, j) => {
            const a = pos(j), b = pos(j + 1);
            const x1 = vertical ? a.x + w / 2 : a.x + w, y1 = vertical ? a.y + h : a.y + h / 2;
            const x2 = vertical ? b.x + w / 2 : b.x, y2 = vertical ? b.y : b.y + h / 2;
            const len = Math.hypot(x2 - x1, y2 - y1);
            const d = interpolate(frame, [starts[j + 1] - 12, starts[j + 1]], [len, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease.out });
            return <line key={j} x1={x1} y1={y1} x2={x2} y2={y2} stroke={p.brand.colors.primary} strokeWidth={6 * unit} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={d} />;
          })}
        </svg>
        {p.steps.map((_, i) => {
          const { x, y } = pos(i);
          return <StepCard key={i} p={p} i={i} activeFrom={starts[i]} nextFrom={starts[i + 1] ?? statF} x={x} y={y} w={w} h={h} />;
        })}
      </AbsoluteFill>
      {p.stat ? (
        <Sequence from={statF} durationInFrames={durationInFrames - statF - (p.cta ? Math.round(2.2 * fps) : 0)}>
          <SceneIn type="scale-blur">
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
              <Counter {...p.stat} brand={p.brand} size={240 * unit} />
            </AbsoluteFill>
          </SceneIn>
        </Sequence>
      ) : null}
      {p.cta ? (
        <Sequence from={durationInFrames - Math.round(2.2 * fps)}>
          <Background brand={p.brand} />
          <EndCard brand={p.brand} cta={p.cta} />
        </Sequence>
      ) : null}
      {p.captions?.pages?.length ? <CaptionTrack pages={p.captions.pages} brand={p.brand} style={p.captions.style ?? "minimal"} y={vertical ? 0.86 : 0.92} /> : null}
      {p.showProgress ? <ProgressBar brand={p.brand} /> : null}
      <AudioLayer audio={p.audio} />
    </AbsoluteFill>
  );
};

// ---------- Ad: hook / problem / proof / CTA ----------
export type AdProps = BaseProps & {
  hook: string;
  problem: string;
  proof: { text: string; stat?: { value: number; prefix?: string; suffix?: string; label?: string } };
  cta: string;
  media?: { src: string; kind: "image" | "video" }; // real product footage preferred
  split?: [number, number, number, number]; // share of time per beat, default tuned per length
};

export const Ad: React.FC<AdProps> = (p) => {
  const { fps, durationInFrames } = useVideoConfig();
  const { unit, vertical } = useLayout();
  const shares = p.split ?? (p.durationInSeconds <= 7 ? [0.3, 0.2, 0.25, 0.25] : [0.18, 0.22, 0.35, 0.25]);
  const bounds: number[] = [0];
  shares.forEach((s) => bounds.push(bounds[bounds.length - 1] + Math.round(s * durationInFrames)));
  bounds[4] = durationInFrames;
  const beat = (i: number, el: React.ReactNode, t: Transition) => (
    <Sequence from={bounds[i]} durationInFrames={bounds[i + 1] - bounds[i]}>
      <SceneIn type={t}>{el}</SceneIn>
    </Sequence>
  );
  const textTop = vertical ? "32%" : "36%";
  return (
    <AbsoluteFill>
      <Background brand={p.brand} />
      {beat(0, <AbsoluteFill style={{ alignItems: "center", paddingTop: textTop }}><KineticText text={p.hook} brand={p.brand} size={124 * unit} stagger={2} /></AbsoluteFill>, "scale-blur")}
      {beat(
        1,
        <AbsoluteFill>
          {p.media ? (
            <KenBurns frames={bounds[2] - bounds[1]}>
              {p.media.kind === "image" ? <Img src={src(p.media.src)} style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.45 }} /> : <OffthreadVideo src={src(p.media.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.45 }} />}
            </KenBurns>
          ) : null}
          <AbsoluteFill style={{ alignItems: "center", paddingTop: textTop }}>
            <KineticText text={p.problem} brand={p.brand} size={92 * unit} />
          </AbsoluteFill>
        </AbsoluteFill>,
        "whip",
      )}
      {beat(
        2,
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40 * unit }}>
          {p.proof.stat ? <Counter {...p.proof.stat} brand={p.brand} size={210 * unit} /> : null}
          <KineticText text={p.proof.text} brand={p.brand} size={(p.proof.stat ? 56 : 92) * unit} delay={p.proof.stat ? 14 : 0} />
        </AbsoluteFill>,
        "mask-wipe",
      )}
      {beat(3, <><Background brand={p.brand} /><EndCard brand={p.brand} cta={p.cta} /></>, "scale-blur")}
      {p.captions?.pages?.length ? <CaptionTrack pages={p.captions.pages} brand={p.brand} style={p.captions.style} /> : null}
      <AudioLayer audio={p.audio} />
    </AbsoluteFill>
  );
};
