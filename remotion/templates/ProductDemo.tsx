// ProductDemo and Walkthrough: title card, auto-camera screen take, callouts, chapters, outro.
import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import type { BaseProps, DemoTake } from "../types";
import { AudioLayer } from "../components/AudioLayer";
import { CaptionTrack } from "../components/Captions";
import { DemoStage, type DemoCallout, type Redact } from "../components/DemoStage";
import { Background, KineticText, ProgressBar, SceneIn } from "../components/Motion";
import { ChapterPill, EndCard } from "../components/Overlays";
import { fontFamily, useLayout } from "../components/theme";

export type DemoProps = BaseProps & {
  title: string;
  subtitle?: string;
  demo: DemoTake;
  zoom?: number;
  callouts?: DemoCallout[];
  redact?: Redact[];
  chapters?: { at: number; title: string }[]; // at = raw recording seconds
  introSeconds?: number;
  outroSeconds?: number;
  cta?: string;
  endLine?: string;
};

export const ProductDemo: React.FC<DemoProps> = (p) => {
  const { fps } = useVideoConfig();
  const { width, height, vertical, unit } = useLayout();
  const intro = Math.round((p.introSeconds ?? 2.4) * fps);
  const stage = Math.round(p.demo.duration * fps);
  const outro = Math.round((p.outroSeconds ?? 3) * fps);
  const trim = p.demo.trimStart ?? 0;
  const hasChapters = (p.chapters?.length ?? 0) > 0;
  const displayWidth = vertical ? width * 0.94 : width * (hasChapters ? 0.8 : 0.86);
  const total = intro + stage + outro;
  const ticks = (p.chapters ?? []).map((c) => (intro + (c.at - trim) * fps) / total);
  const clickSfx = p.audio?.autoSfx
    ? p.demo.events.filter((e) => e.type === "click").map((e) => ({ at: intro / fps + (e.t - trim), src: "sfx/click.m4a", volume: 0.5 }))
    : [];
  const audio = p.audio ? { ...p.audio, sfx: [...(p.audio.sfx ?? []), ...clickSfx] } : undefined;

  return (
    <AbsoluteFill>
      <Background brand={p.brand} />
      <Sequence durationInFrames={intro + 8}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 28 * unit }}>
          <KineticText text={p.title} brand={p.brand} size={(vertical ? 104 : 96) * unit} exitAt={intro - 6} />
          {p.subtitle ? (
            <div style={{ fontFamily: fontFamily(p.brand), fontSize: 40 * unit, color: p.brand.colors.muted, fontWeight: 600 }}>
              <KineticText text={p.subtitle} brand={p.brand} size={40 * unit} weight={600} color={p.brand.colors.muted} delay={8} exitAt={intro - 6} />
            </div>
          ) : null}
        </AbsoluteFill>
      </Sequence>
      <Sequence from={intro} durationInFrames={stage}>
        <SceneIn type="scale-blur" durationFrames={18}>
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: vertical ? height * 0.12 : 0, paddingTop: !vertical && hasChapters ? height * 0.07 : 0 }}>
            <DemoStage brand={p.brand} take={p.demo} displayWidth={displayWidth} zoom={p.zoom ?? (vertical ? 2.2 : 1.8)} callouts={p.callouts} redact={p.redact} />
          </AbsoluteFill>
        </SceneIn>
        {(p.chapters ?? []).map((c, i) => (
          <Sequence key={i} from={Math.round((c.at - trim) * fps)} durationInFrames={Math.round(3.2 * fps)}>
            <ChapterPill brand={p.brand} index={i + 1} title={c.title} durationFrames={Math.round(3.2 * fps)} />
          </Sequence>
        ))}
      </Sequence>
      <Sequence from={intro + stage}>
        <SceneIn type="scale-blur">
          <Background brand={p.brand} />
          <EndCard brand={p.brand} cta={p.cta ?? p.brand.cta} line={p.endLine} />
        </SceneIn>
      </Sequence>
      {p.captions?.pages?.length ? <CaptionTrack pages={p.captions.pages} brand={p.brand} style={p.captions.style ?? "minimal"} y={vertical ? 0.82 : 0.92} /> : null}
      {p.showProgress || p.chapters?.length ? <ProgressBar brand={p.brand} ticks={ticks} /> : null}
      <AudioLayer audio={audio} />
    </AbsoluteFill>
  );
};

export const Walkthrough: React.FC<DemoProps> = (p) => <ProductDemo {...p} showProgress />;
