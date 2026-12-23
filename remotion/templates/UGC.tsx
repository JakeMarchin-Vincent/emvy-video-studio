// UGC: creator-style talking head from real phone footage.
// `vs ugc` cuts silences, flubs and retakes into `segments`; this template plays them back to back
// with alternating punch-ins (jump cuts that feel intentional), b-roll cutaways, text pops, captions.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { BaseProps } from "../types";
import { AudioLayer } from "../components/AudioLayer";
import { CaptionTrack } from "../components/Captions";
import { KineticText, ProgressBar } from "../components/Motion";
import { EndCard } from "../components/Overlays";
import { Background } from "../components/Motion";
import { ease, fontFamily, src, useLayout } from "../components/theme";

export type UGCSegment = { start: number; end: number }; // seconds in the raw footage
export type UGCBroll = { at: number; duration: number; src: string; kind: "image" | "video"; mode?: "full" | "split" | "pip" };
export type UGCProps = BaseProps & {
  footage: { src: string; segments: UGCSegment[]; faceY?: number }; // faceY 0-1, where the face sits
  punchIn?: number; // extra scale on alternate cuts, e.g. 0.12
  hook?: string; // big text over the first seconds
  hookSeconds?: number;
  pops?: { at: number; duration: number; text: string }[];
  broll?: UGCBroll[];
  cta?: string;
  endLine?: string;
  endCardSeconds?: number;
  grade?: "natural" | "warm" | "punchy";
};

const GRADES: Record<string, string> = {
  natural: "contrast(1.04) saturate(1.04)",
  warm: "contrast(1.06) saturate(1.1) sepia(0.08) brightness(1.02)",
  punchy: "contrast(1.14) saturate(1.2)",
};

const Speaker: React.FC<{ p: UGCProps }> = ({ p }) => {
  const { fps } = useVideoConfig();
  let cursor = 0;
  return (
    <>
      {p.footage.segments.map((seg, i) => {
        const len = Math.max(1, Math.round((seg.end - seg.start) * fps));
        const from = cursor;
        cursor += len;
        // Alternate framing every cut; every third cut goes tighter. Hides jump cuts and adds energy.
        const scale = 1 + (i % 2 === 1 ? (p.punchIn ?? 0.12) : 0) + (i % 3 === 2 ? 0.06 : 0);
        return (
          <Sequence key={i} from={from} durationInFrames={len}>
            <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: `50% ${(p.footage.faceY ?? 0.35) * 100}%`, filter: GRADES[p.grade ?? "natural"] }}>
              <OffthreadVideo src={src(p.footage.src)} startFrom={Math.round(seg.start * fps)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </>
  );
};

const BrollShot: React.FC<{ b: UGCBroll; frames: number }> = ({ b, frames }) => {
  const frame = useCurrentFrame();
  const { height } = useLayout();
  const inP = interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp", easing: ease.out });
  const outP = interpolate(frame, [frames - 6, frames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const media =
    b.kind === "image" ? (
      <Img src={src(b.src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + 0.06 * (frame / frames)})` }} />
    ) : (
      <OffthreadVideo src={src(b.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    );
  if (b.mode === "split")
    return <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: height * 0.5, overflow: "hidden", opacity: inP * outP, borderBottom: "6px solid #0008" }}>{media}</div>;
  if (b.mode === "pip")
    return <div style={{ position: "absolute", right: "6%", top: "12%", width: "42%", aspectRatio: "4 / 5", borderRadius: 28, overflow: "hidden", opacity: outP, transform: `scale(${0.8 + 0.2 * inP})`, boxShadow: "0 20px 60px #0009" }}>{media}</div>;
  return <AbsoluteFill style={{ opacity: inP * outP }}>{media}</AbsoluteFill>;
};

export const UGC: React.FC<UGCProps> = (p) => {
  const { fps, durationInFrames } = useVideoConfig();
  const { unit } = useLayout();
  const hookF = Math.round((p.hookSeconds ?? 2.2) * fps);
  const endF = p.cta || p.endLine ? Math.round((p.endCardSeconds ?? 2.2) * fps) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Speaker p={p} />
      {(p.broll ?? []).map((b, i) => {
        const f = Math.round(b.duration * fps);
        return (
          <Sequence key={i} from={Math.round(b.at * fps)} durationInFrames={f}>
            <BrollShot b={b} frames={f} />
          </Sequence>
        );
      })}
      {p.hook ? (
        <Sequence durationInFrames={hookF}>
          <AbsoluteFill style={{ alignItems: "center", paddingTop: "16%" }}>
            <div style={{ background: p.brand.colors.paper, padding: `${18 * unit}px ${30 * unit}px`, borderRadius: 24 * unit, maxWidth: "86%" }}>
              <KineticText text={p.hook} brand={p.brand} size={64 * unit} color={p.brand.colors.ink} stagger={2} exitAt={hookF - 8} maxWidth="100%" />
            </div>
          </AbsoluteFill>
        </Sequence>
      ) : null}
      {(p.pops ?? []).map((t, i) => (
        <Sequence key={i} from={Math.round(t.at * fps)} durationInFrames={Math.round(t.duration * fps)}>
          <AbsoluteFill style={{ alignItems: "center", paddingTop: "22%" }}>
            <div style={{ fontFamily: fontFamily(p.brand), transform: "rotate(-3deg)", background: p.brand.colors.primary, padding: `${10 * unit}px ${24 * unit}px`, borderRadius: 16 * unit }}>
              <KineticText text={t.text} brand={p.brand} size={58 * unit} color={p.brand.colors.ink} stagger={2} maxWidth="100%" />
            </div>
          </AbsoluteFill>
        </Sequence>
      ))}
      {endF ? (
        <Sequence from={durationInFrames - endF}>
          <Background brand={p.brand} />
          <EndCard brand={p.brand} cta={p.cta} line={p.endLine} />
        </Sequence>
      ) : null}
      {p.captions?.pages?.length ? (
        <Sequence durationInFrames={Math.max(1, durationInFrames - endF)} layout="none">
          <CaptionTrack pages={p.captions.pages} brand={p.brand} style={p.captions.style ?? p.brand.captionStyle} />
        </Sequence>
      ) : null}
      {p.showProgress ? <ProgressBar brand={p.brand} /> : null}
      <AudioLayer audio={p.audio} />
    </AbsoluteFill>
  );
};
