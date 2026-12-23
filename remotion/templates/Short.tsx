// Short: the universal scene engine. Any format (9x16, 16x9, 1x1, 4x5), any style preset.
// Scenes overlap by TX_FRAMES so outgoing scenes play real exits. Each scene owns its background.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraMotionBlur } from "@remotion/motion-blur";
import type { BaseProps, Brand, Transition } from "../types";
import { AudioLayer } from "../components/AudioLayer";
import { CaptionTrack } from "../components/Captions";
import { Counter, ProgressBar } from "../components/Motion";
import { EndCard } from "../components/Overlays";
import { fontFamily, useLayout } from "../components/theme";
import { MockVisual, ScreenVisual, VisualStage } from "../components/Visuals";
import type { MockScene, ScreenScene } from "../components/Visuals";
import { Burst, Camera, Punches } from "../fx/Camera";
import type { CameraMove } from "../fx/Camera";
import { FONTS, fontFor } from "../fx/fonts";
import { isLight, LookOverlays, LookWrap, SceneBg } from "../fx/Looks";
import type { BgKind, LookSpec } from "../fx/Looks";
import { Attribution, BeforeAfter, Device3D, GridWall, ListNumber, LogoReveal, Media, QuoteMark, Stickers } from "../fx/Scenes";
import type { Sticker, Visual } from "../fx/Scenes";
import { STYLES } from "../fx/styles";
import type { StyleName } from "../fx/styles";
import { FxText } from "../fx/TextFx";
import type { TextFxMode } from "../fx/TextFx";
import { MOVING, SceneTx, TX_FRAMES } from "../fx/Transitions";

export type ShortScene = {
  kind: "hook" | "text" | "bigword" | "stat" | "image" | "video" | "mock" | "screen" | "list" | "split" | "quote" | "device" | "grid" | "logo";
  start: number; // seconds
  end: number;
  text?: string; // *word* = emphasis
  src?: string;
  stat?: { value: number; prefix?: string; suffix?: string; decimals?: number; label?: string };
  transition?: Transition;
  zoom?: "in" | "out" | "none";
  dim?: number;
  mock?: MockScene;
  screen?: ScreenScene;
  camera?: CameraMove;
  textFx?: TextFxMode;
  bg?: BgKind;
  bgColor?: string; // "primary" | "accent" | "ink" | "paper" | hex
  n?: number; // list number
  before?: Visual & { label?: string };
  after?: Visual & { label?: string };
  by?: string; // quote attribution
  role?: string;
  device?: { type: "phone" | "laptop" } & Visual;
  items?: Visual[]; // grid tiles
  speed?: number; // video playback rate (0.5 = slow-mo)
  startFrom?: number; // seconds into the source video
  motionBlur?: boolean;
};

export type ShortProps = BaseProps & {
  scenes: ShortScene[];
  style?: StyleName;
  font?: string;
  look?: Partial<LookSpec>;
  punches?: number[]; // seconds: zoom punch + shake (beat hits)
  stickers?: Sticker[];
  cta?: string;
  endLine?: string;
  endCardSeconds?: number;
  captionY?: number;
};

const colorOf = (c: string | undefined, b: Brand) => (c && c in b.colors ? (b.colors as Record<string, string>)[c] : c);
const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

const SFX: Partial<Record<Transition, string>> = {
  whip: "sfx/whip.m4a", "whip-up": "sfx/whip.m4a", "push-left": "sfx/whip.m4a", "push-up": "sfx/whip.m4a", stack: "sfx/whip.m4a", spin: "sfx/whip.m4a",
  flash: "sfx/impact.m4a", glitch: "sfx/click.m4a", cut: "",
};

const BlurWindow: React.FC<{ on: boolean; len: number; enterMoves: boolean; exitMoves: boolean; children: React.ReactNode }> = ({ on, len, enterMoves, exitMoves, children }) => {
  const frame = useCurrentFrame();
  const active = on && ((enterMoves && frame < TX_FRAMES) || (exitMoves && frame >= len));
  return active ? <CameraMotionBlur samples={6} shutterAngle={200}>{children}</CameraMotionBlur> : <>{children}</>;
};

export const Short: React.FC<ShortProps> = (p) => {
  const { fps, durationInFrames } = useVideoConfig();
  const { unit, vertical } = useLayout();
  const st = STYLES[p.style ?? "clean"];
  const look: LookSpec = { ...st.look, ...(p.look ?? {}) };
  const fontName = p.font ?? st.font;
  const font = fontFor(fontName, fontFamily(p.brand));
  const tight = fontName ? FONTS[fontName]?.tight ?? true : true;
  const c = p.brand.colors;
  const endFrames = p.cta || p.endLine ? Math.round((p.endCardSeconds ?? 2.5) * fps) : 0;
  const tx = p.scenes.map((s, i) => s.transition ?? (i === 0 ? "cut" : st.transitions[(i - 1) % st.transitions.length]));
  const endTx = st.endTransition;
  const sizeK = unit * st.sizeScale * (vertical ? 1 : 0.8);

  const auto = p.audio?.autoSfx
    ? [
        { at: 0, src: "sfx/impact.m4a", volume: 0.5 },
        ...p.scenes.slice(1).map((s, i) => ({ at: Math.max(0, s.start - 0.1), src: SFX[tx[i + 1]] ?? "sfx/whoosh.m4a", volume: 0.35 })),
        ...p.scenes.filter((s) => s.kind === "stat" || s.kind === "list").map((s) => ({ at: s.start + 0.25, src: "sfx/pop.m4a", volume: 0.45 })),
        ...(p.stickers ?? []).map((s) => ({ at: s.at, src: "sfx/pop.m4a", volume: 0.4 })),
        ...(endFrames ? [{ at: (durationInFrames - endFrames) / fps, src: "sfx/ding.m4a", volume: 0.4 }] : []),
      ].filter((x) => x.src)
    : [];
  const audio = p.audio ? { ...p.audio, sfx: [...(p.audio.sfx ?? []), ...auto] } : undefined;
  const punchFrames = [
    ...(st.punchOnCut ? p.scenes.slice(1).map((s) => Math.round(s.start * fps)) : []),
    ...(p.punches ?? []).map((t) => Math.round(t * fps)),
  ];
  const hasVisuals = p.scenes.some((s) => ["mock", "screen", "device", "grid", "split"].includes(s.kind));

  const scene = (s: ShortScene, i: number, len: number) => {
    const bg: BgKind = s.bg ?? st.bg;
    const bgColor = colorOf(s.bgColor ?? (bg === "solid" && st.bgCycle ? st.bgCycle[i % st.bgCycle.length] : undefined), p.brand);
    const light = isLight(bg, bgColor, p.brand);
    const solidBrand = bg === "solid" && (bgColor === c.primary || bgColor === c.accent);
    const color = light ? c.ink : c.paper;
    const em = solidBrand ? c.paper : light ? mix(c.primary, c.ink, 0.38) : c.primary;
    const H = (text: string | undefined, size: number, mode?: TextFxMode, extra?: Partial<React.ComponentProps<typeof FxText>>) =>
      text ? <FxText text={text} mode={mode ?? s.textFx ?? (s.kind === "hook" ? st.hookFx : st.textFx)} font={font} size={size * sizeK} color={color} em={em} em2={c.accent} weight={st.weight} upper={st.upper} tight={tight} italicEm={st.italicEm} {...extra} /> : null;
    const cam = s.camera ?? st.camera;
    let content: React.ReactNode = null;
    switch (s.kind) {
      case "hook":
      case "text":
      case "bigword":
        content = (
          <Camera move={cam} frames={len}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: vertical ? "18%" : "6%" }}>
              {H(s.text, s.kind === "bigword" ? 230 : s.kind === "hook" ? 150 : 128, s.kind === "bigword" ? s.textFx ?? "slam" : undefined)}
            </AbsoluteFill>
          </Camera>
        );
        break;
      case "stat":
        content = (
          <Camera move={cam} frames={len}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: vertical ? "22%" : 0 }}>
              {s.stat ? <Counter {...s.stat} brand={p.brand} size={(vertical ? 240 : 200) * unit} /> : null}
            </AbsoluteFill>
          </Camera>
        );
        break;
      case "image":
      case "video":
        content = (
          <AbsoluteFill>
            <Camera move={s.camera ?? (s.zoom === "out" ? "pull" : s.zoom === "none" ? "none" : st.mediaCamera)} frames={len}>
              <Media v={{ src: s.src, kind: s.kind, speed: s.speed, startFrom: s.startFrom }} brand={p.brand} frames={len} />
            </Camera>
            <AbsoluteFill style={{ background: `linear-gradient(180deg, ${c.ink}00 30%, ${c.ink}${Math.round((s.dim ?? 0.55) * 255).toString(16).padStart(2, "0")} 100%)` }} />
            {s.text ? <AbsoluteFill style={{ alignItems: "center", paddingTop: vertical ? "18%" : "10%" }}>{H(s.text, 120)}</AbsoluteFill> : null}
          </AbsoluteFill>
        );
        break;
      case "mock":
      case "screen":
        content = (
          <Camera move={s.camera ?? "none"} frames={len}>
            <VisualStage headline={H(s.text, 84)}>
              {s.kind === "mock" && s.mock ? <MockVisual mock={s.mock} brand={p.brand} frames={len} /> : s.screen ? <ScreenVisual screen={s.screen} brand={p.brand} frames={len} /> : null}
            </VisualStage>
          </Camera>
        );
        break;
      case "list":
        content = (
          <Camera move={cam === "crash" ? "push" : cam} frames={len}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: vertical ? "column" : "row", gap: 40 * unit, paddingBottom: vertical ? "16%" : 0 }}>
              <ListNumber n={s.n ?? i + 1} font={font} color={em} size={(vertical ? 520 : 460) * unit} />
              <div style={{ maxWidth: vertical ? "90%" : "50%" }}>{H(s.text, 112, undefined, { delay: 6, maxWidth: "100%", align: vertical ? "center" : "left" })}</div>
            </AbsoluteFill>
          </Camera>
        );
        break;
      case "split":
        content = s.before && s.after ? <BeforeAfter before={s.before} after={s.after} brand={p.brand} frames={len} font={font} /> : null;
        break;
      case "quote":
        content = (
          <Camera move={cam} frames={len}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: vertical ? "16%" : 0 }}>
              <div style={{ width: "86%", display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
                <QuoteMark color={em} size={360 * unit} font={font} />
                {H(s.text, 96, s.textFx ?? "mask-up", { align: "left", maxWidth: "100%", delay: 6 })}
                {s.by ? <Attribution by={s.by} role={s.role} color={color} font={font} size={40 * unit} delay={20} /> : null}
              </div>
            </AbsoluteFill>
          </Camera>
        );
        break;
      case "device":
        content = (
          <Camera move={s.camera ?? "none"} frames={len}>
            <VisualStage headline={H(s.text, 84)}>{s.device ? <Device3D type={s.device.type} v={s.device} brand={p.brand} frames={len} /> : null}</VisualStage>
          </Camera>
        );
        break;
      case "grid":
        content = (
          <AbsoluteFill>
            <GridWall items={s.items ?? []} brand={p.brand} frames={len} font={font} />
            {s.text ? <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: `radial-gradient(ellipse at center, ${c.ink}cc 0%, transparent 60%)` }}>{H(s.text, 130, undefined, { color: c.paper, em: c.primary })}</AbsoluteFill> : null}
          </AbsoluteFill>
        );
        break;
      case "logo":
        content = <LogoReveal brand={p.brand} font={font} line={s.text} />;
        break;
    }
    return (
      <>
        <SceneBg kind={bg} brand={p.brand} color={bgColor} />
        {content}
        {st.accents && i > 0 ? <Burst color={light ? c.ink : c.primary} color2={c.accent} y={vertical ? "40%" : "45%"} size={700 * unit} /> : null}
      </>
    );
  };

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <LookWrap look={look}>
        <Punches at={punchFrames}>
          {p.scenes.map((s, i) => {
            const from = Math.round(s.start * fps);
            const len = Math.max(1, Math.round((s.end - s.start) * fps));
            const next = i < p.scenes.length - 1 ? tx[i + 1] : endFrames ? endTx : undefined;
            return (
              <Sequence key={i} from={from} durationInFrames={len + (next ? TX_FRAMES : 0)}>
                <BlurWindow on={s.motionBlur ?? st.motionBlur} len={len} enterMoves={MOVING.includes(tx[i])} exitMoves={!!next && MOVING.includes(next)}>
                  <SceneTx enter={tx[i]} next={next} len={len} id={`s${i}`}>
                    {scene(s, i, len)}
                  </SceneTx>
                </BlurWindow>
              </Sequence>
            );
          })}
          {endFrames ? (
            <Sequence from={durationInFrames - endFrames}>
              <SceneTx enter={endTx} len={endFrames} id="end">
                <SceneBg kind={["paper", "dots", "solid"].includes(st.bg) ? "glow" : st.bg} brand={p.brand} />
                <EndCard brand={p.brand} cta={p.cta} line={p.endLine} />
              </SceneTx>
            </Sequence>
          ) : null}
        </Punches>
      </LookWrap>
      <LookOverlays look={look} />
      {p.stickers?.length ? <Stickers items={p.stickers} brand={p.brand} font={font} /> : null}
      {p.captions?.pages?.length ? (
        <Sequence durationInFrames={Math.max(1, durationInFrames - endFrames)} layout="none">
          <CaptionTrack pages={p.captions.pages} brand={p.brand} style={p.style ? st.captionStyle : p.captions.style ?? p.brand.captionStyle} y={p.captionY ?? (hasVisuals && vertical ? 0.86 : undefined)} />
        </Sequence>
      ) : null}
      {p.showProgress ? <ProgressBar brand={p.brand} /> : null}
      <AudioLayer audio={audio} />
    </AbsoluteFill>
  );
};
