import React from "react";
import { Composition, type CalculateMetadataFunction } from "remotion";
import { DIMS, type BaseProps } from "./types";
import { Short } from "./templates/Short";
import { ProductDemo, Walkthrough } from "./templates/ProductDemo";
import { UGC } from "./templates/UGC";
import { Ad, Explainer, KineticType } from "./templates/Graphics";
import { TEMPLATE_DEFAULTS } from "./defaults";

const FPS = 30;
const EMVY = {
  name: "EMVY",
  colors: { primary: "#08dad1", ink: "#062b25", paper: "#faf9f4", accent: "#f5b544", muted: "#7fa39d" },
  font: "Manrope",
  captionStyle: "highlight" as const,
  cta: "emvyai.com",
};

// Size and length come from props, so one composition serves every format.
const meta: CalculateMetadataFunction<any> = ({ props }) => {
  const d = DIMS[(props as BaseProps).format ?? "9x16"];
  return { width: d.width, height: d.height, durationInFrames: Math.max(1, Math.round(((props as BaseProps).durationInSeconds || 5) * FPS)) };
};

const TEMPLATES: Record<string, React.FC<any>> = { Short, ProductDemo, Walkthrough, UGC, KineticType, Explainer, Ad };

export const Root: React.FC = () => (
  <>
    {Object.entries(TEMPLATES).map(([id, C]) => {
      const def = TEMPLATE_DEFAULTS[id];
      return (
        <Composition
          key={id}
          id={id}
          component={C}
          fps={FPS}
          width={DIMS[def.format].width}
          height={DIMS[def.format].height}
          durationInFrames={150}
          defaultProps={{ format: def.format, brand: EMVY, durationInSeconds: def.durationInSeconds || 5, ...def.props } as any}
          calculateMetadata={meta}
        />
      );
    })}
  </>
);
