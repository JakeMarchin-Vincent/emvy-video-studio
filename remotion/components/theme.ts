import { Easing, staticFile, useVideoConfig } from "remotion";
import { loadFont as loadManrope } from "@remotion/google-fonts/Manrope";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import type { Brand } from "../types";

const manrope = loadManrope("normal", { weights: ["400", "600", "800"], subsets: ["latin"] });
const inter = loadInter("normal", { weights: ["400", "600", "800"], subsets: ["latin"] });

export function fontFamily(brand: Brand) {
  if (brand.font === "Manrope") return manrope.fontFamily;
  if (brand.font === "Inter") return inter.fontFamily;
  return `${brand.font}, ${manrope.fontFamily}, sans-serif`;
}

/** Resolve a project-relative asset path or pass through a URL. */
export function src(p: string) {
  return /^(https?:|data:)/.test(p) ? p : staticFile(p);
}

/** Layout helpers that scale type and spacing with the frame. */
export function useLayout() {
  const { width, height } = useVideoConfig();
  const vertical = height > width * 1.2;
  const unit = Math.min(width, height) / 1080; // 1 at 1080 short side
  return { width, height, vertical, unit };
}

// House easing curves. Fast-out, soft landing. Avoid linear motion.
export const ease = {
  out: Easing.bezier(0.16, 1, 0.3, 1), // expo-out feel: entrances
  inOut: Easing.bezier(0.65, 0, 0.35, 1), // camera moves, pans
  in: Easing.bezier(0.7, 0, 0.84, 0), // exits
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Deterministic pseudo-random so renders are repeatable. */
export function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
