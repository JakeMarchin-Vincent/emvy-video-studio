// Shared prop types. Every template takes BaseProps plus its own fields.
export type Format = "9x16" | "16x9" | "1x1" | "4x5";
export const DIMS: Record<Format, { width: number; height: number }> = {
  "9x16": { width: 1080, height: 1920 },
  "16x9": { width: 1920, height: 1080 },
  "1x1": { width: 1080, height: 1080 },
  "4x5": { width: 1080, height: 1350 },
};

export type Brand = {
  name: string;
  colors: { primary: string; ink: string; paper: string; accent: string; muted: string };
  font: string;
  logo?: string;
  captionStyle?: CaptionStyle;
  cta?: string;
};

export type CaptionStyle = "highlight" | "karaoke" | "block" | "minimal";
export type CaptionToken = { text: string; fromMs: number; toMs: number };
export type CaptionPage = { fromMs: number; toMs: number; tokens: CaptionToken[] };

export type Transition =
  | "cut" | "fade" | "whip" | "whip-up" | "push-left" | "push-up" | "scale-blur" | "zoom-through" | "mask-wipe"
  | "iris" | "diagonal" | "split" | "blinds" | "flash" | "light-leak" | "film-burn" | "glitch" | "spin" | "flip" | "stack";

export type AudioProps = {
  voice?: string;
  voiceOffset?: number; // seconds into the timeline where the voice starts
  music?: string;
  musicVolume?: number; // bed level when nobody is talking (0-1)
  duckTo?: number; // bed level under voice (0-1)
  voiceBeats?: { start: number; end: number }[];
  sfx?: { at: number; src: string; volume?: number }[];
  autoSfx?: boolean; // add whooshes/pops/clicks from the pack in assets/sfx (copied into the project by vs new)
};

export type BaseProps = {
  format: Format;
  brand: Brand;
  durationInSeconds: number;
  audio?: AudioProps;
  captions?: { style?: CaptionStyle; pages: CaptionPage[] };
  showProgress?: boolean;
};

export type DemoEvent = { t: number; type: "move" | "click" | "scroll"; x: number; y: number };
export type DemoTake = {
  src: string;
  width: number; // recording pixel size
  height: number;
  trimStart?: number; // seconds cut from the head of the recording
  duration: number; // seconds of usable footage after trim
  url?: string;
  events: DemoEvent[];
};
