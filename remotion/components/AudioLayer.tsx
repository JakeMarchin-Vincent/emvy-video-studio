// Voice, music bed with automatic ducking under speech, and timed SFX.
import React from "react";
import { Audio, Sequence, interpolate, useVideoConfig } from "remotion";
import type { AudioProps } from "../types";
import { src } from "./theme";

export const AudioLayer: React.FC<{ audio?: AudioProps }> = ({ audio }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (!audio) return null;
  const bed = audio.musicVolume ?? 0.35;
  const duck = audio.duckTo ?? 0.1;
  const voiceOffset = audio.voiceOffset ?? 0; // beats are already in timeline seconds
  const beats = audio.voiceBeats ?? [];
  const fadeOut = durationInFrames - Math.round(fps * 1.2);

  const musicVolume = (f: number) => {
    const t = f / fps;
    // Distance-based duck with 0.25 s attack and 0.5 s release.
    let level = bed;
    for (const b of beats) {
      if (t >= b.start - 0.25 && t <= b.end + 0.5) {
        const a = t < b.start ? (b.start - t) / 0.25 : t > b.end ? (t - b.end) / 0.5 : 0;
        level = Math.min(level, duck + (bed - duck) * Math.min(1, a));
      }
    }
    const fadeIn = interpolate(f, [0, fps * 0.6], [0, 1], { extrapolateRight: "clamp" });
    const out = interpolate(f, [fadeOut, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return level * fadeIn * out;
  };

  return (
    <>
      {audio.voice ? (
        <Sequence from={Math.round(voiceOffset * fps)} layout="none">
          <Audio src={src(audio.voice)} />
        </Sequence>
      ) : null}
      {audio.music ? <Audio src={src(audio.music)} volume={musicVolume} loop /> : null}
      {(audio.sfx ?? []).map((s, i) => (
        <Sequence key={i} from={Math.round(s.at * fps)} layout="none">
          <Audio src={src(s.src)} volume={s.volume ?? 0.5} />
        </Sequence>
      ))}
    </>
  );
};
