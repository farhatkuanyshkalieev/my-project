import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Grain } from "../components/Kit";
import { DropScene } from "./DropScene";
import { IngredientsScene } from "./IngredientsScene";
import { MorphScene } from "./MorphScene";
import { SerumCtaScene } from "./SerumCtaScene";

// Idea #2 «Сертификат-сыворотка». 120 BPM: 1 beat = 15 frames; every hit sits on a beat.
export const SERUM_SCENES = [
  { name: "Serum-Drop", component: DropScene, durationInFrames: 75 },
  { name: "Serum-Ingredients", component: IngredientsScene, durationInFrames: 180 },
  { name: "Serum-Morph", component: MorphScene, durationInFrames: 165 },
  { name: "Serum-Cta", component: SerumCtaScene, durationInFrames: 150 },
];
const OVERLAP = 12;
export const SERUM_TOTAL = SERUM_SCENES.reduce((s, x) => s + x.durationInFrames, 0);

const kickBump = (f: number) => {
  const drums = (f >= 60 && f < 300) || (f >= 330 && f < 540);
  return drums ? 1 + 0.02 * Math.exp(-(f % 30) / 4) : 1;
};

export const SerumGift: React.FC = () => {
  const frame = useCurrentFrame();
  let from = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#1F1716" }}>
      <AbsoluteFill style={{ scale: String(kickBump(frame)) }}>
        {SERUM_SCENES.map((s, i) => {
          const C = s.component;
          const start = from;
          from += s.durationInFrames;
          const last = i === SERUM_SCENES.length - 1;
          return (
            <Sequence key={s.name} name={s.name} from={start} durationInFrames={s.durationInFrames + (last ? 0 : OVERLAP)}>
              <C />
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <Grain />
      <Audio src={staticFile("audio/serum_music.wav")} />
      <Audio src={staticFile("audio/serum_sfx.wav")} />
    </AbsoluteFill>
  );
};
