// Style presets. One word sets fonts, text motion, transitions, camera, background, look and pacing.
// Scenes can override any part (transition, textFx, camera, bg). Props can override the look.
import type { CaptionStyle, Transition } from "../types";
import type { CameraMove } from "./Camera";
import type { BgKind, LookSpec } from "./Looks";
import type { TextFxMode } from "./TextFx";

export type StyleName = "clean" | "hype" | "cinematic" | "editorial" | "retro" | "playful" | "minimal";

export type StyleDef = {
  font?: string; // display font from fx/fonts.ts; undefined = brand font
  weight: number;
  upper?: boolean;
  sizeScale: number;
  textFx: TextFxMode;
  hookFx: TextFxMode;
  italicEm?: boolean;
  transitions: Transition[]; // cycled scene to scene
  endTransition: Transition;
  camera: CameraMove; // text scenes
  mediaCamera: CameraMove; // image/video/screen scenes
  bg: BgKind;
  bgCycle?: string[]; // solid backgrounds cycle through these colours ("primary", "accent", "ink", "paper" or hex)
  look: LookSpec;
  captionStyle: CaptionStyle;
  punchOnCut: boolean;
  accents: boolean; // burst rings on scene starts
  motionBlur: boolean;
  music: string;
};

export const STYLES: Record<StyleName, StyleDef> = {
  clean: {
    weight: 800, sizeScale: 1, textFx: "rise", hookFx: "rise",
    transitions: ["whip", "scale-blur", "mask-wipe", "push-up"], endTransition: "scale-blur",
    camera: "push", mediaCamera: "push", bg: "glow", look: { grain: 0.3, vignette: 0.3 },
    captionStyle: "highlight", punchOnCut: false, accents: false, motionBlur: false, music: "music/calm-pad.m4a",
  },
  hype: {
    font: "Anton", weight: 400, upper: true, sizeScale: 1.35, textFx: "slam", hookFx: "slam",
    transitions: ["zoom-through", "whip", "flash", "glitch", "spin", "whip-up"], endTransition: "flash",
    camera: "crash", mediaCamera: "handheld", bg: "grid", look: { grade: "punchy", grain: 0.5, vignette: 0.5, chroma: 2 },
    captionStyle: "block", punchOnCut: true, accents: true, motionBlur: true, music: "music/drive-pulse.m4a",
  },
  cinematic: {
    font: "Instrument Serif", weight: 400, sizeScale: 1.15, textFx: "mask-up", hookFx: "mask-up", italicEm: true,
    transitions: ["fade", "light-leak", "film-burn", "fade"], endTransition: "fade",
    camera: "drift", mediaCamera: "orbit", bg: "spotlight", look: { grade: "teal-orange", grain: 0.7, vignette: 0.8, letterbox: true, leaks: true, film: true },
    captionStyle: "minimal", punchOnCut: false, accents: false, motionBlur: false, music: "music/calm-pad.m4a",
  },
  editorial: {
    font: "Fraunces", weight: 700, sizeScale: 1, textFx: "highlight", hookFx: "mask-up", italicEm: true,
    transitions: ["push-left", "stack", "diagonal", "blinds"], endTransition: "stack",
    camera: "tilt", mediaCamera: "push", bg: "paper", look: { grain: 0.4, grade: "faded" },
    captionStyle: "minimal", punchOnCut: false, accents: false, motionBlur: false, music: "music/calm-pad.m4a",
  },
  retro: {
    font: "JetBrains Mono", weight: 700, upper: true, sizeScale: 0.9, textFx: "scramble", hookFx: "glitch",
    transitions: ["glitch", "split", "blinds", "glitch"], endTransition: "glitch",
    camera: "handheld", mediaCamera: "handheld", bg: "grid", look: { vhs: true, chroma: 3, grain: 0.6, vignette: 0.6, grade: "night" },
    captionStyle: "block", punchOnCut: true, accents: false, motionBlur: false, music: "music/drive-pulse.m4a",
  },
  playful: {
    font: "Syne", weight: 800, sizeScale: 1.1, textFx: "pop", hookFx: "wave",
    transitions: ["iris", "stack", "spin", "push-up"], endTransition: "iris",
    camera: "float", mediaCamera: "float", bg: "solid", bgCycle: ["primary", "accent", "paper", "ink"], look: { grain: 0.25 },
    captionStyle: "karaoke", punchOnCut: true, accents: true, motionBlur: false, music: "music/drive-pulse.m4a",
  },
  minimal: {
    font: "Space Grotesk", weight: 700, sizeScale: 0.95, textFx: "stroke", hookFx: "typewriter",
    transitions: ["fade", "mask-wipe", "fade", "split"], endTransition: "fade",
    camera: "none", mediaCamera: "push", bg: "dots", look: { grain: 0.15 },
    captionStyle: "minimal", punchOnCut: false, accents: false, motionBlur: false, music: "music/calm-pad.m4a",
  },
};
