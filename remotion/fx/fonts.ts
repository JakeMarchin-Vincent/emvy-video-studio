// Display fonts for styles. All Google Fonts (OFL), loaded at bundle time.
import { loadFont as anton } from "@remotion/google-fonts/Anton";
import { loadFont as archivo } from "@remotion/google-fonts/Archivo";
import { loadFont as bebas } from "@remotion/google-fonts/BebasNeue";
import { loadFont as fraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as instrument } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as jetbrains } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as marker } from "@remotion/google-fonts/PermanentMarker";
import { loadFont as spaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as syne } from "@remotion/google-fonts/Syne";

const L = ["latin"] as any;
export const FONTS: Record<string, { family: string; tight: boolean; upper?: boolean }> = {
  Anton: { family: anton("normal", { weights: ["400"], subsets: L }).fontFamily, tight: false, upper: true },
  "Bebas Neue": { family: bebas("normal", { weights: ["400"], subsets: L }).fontFamily, tight: false, upper: true },
  Archivo: { family: archivo("normal", { weights: ["800", "900"], subsets: L }).fontFamily, tight: true },
  Fraunces: { family: fraunces("normal", { weights: ["400", "700", "900"], subsets: L }).fontFamily, tight: true },
  "Instrument Serif": { family: instrument("normal", { weights: ["400"], subsets: L }).fontFamily, tight: true },
  "JetBrains Mono": { family: jetbrains("normal", { weights: ["500", "700"], subsets: L }).fontFamily, tight: false },
  "Permanent Marker": { family: marker("normal", { weights: ["400"], subsets: L }).fontFamily, tight: false },
  "Space Grotesk": { family: spaceGrotesk("normal", { weights: ["500", "700"], subsets: L }).fontFamily, tight: true },
  Syne: { family: syne("normal", { weights: ["700", "800"], subsets: L }).fontFamily, tight: true },
};

export const fontFor = (name: string | undefined, fallback: string) => (name && FONTS[name] ? FONTS[name].family : fallback);
