import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Watermark } from "../components/Watermark";
import { Grain } from "../components/Kit";
import { HintHookScene } from "./HookScene";
import { ChatScene } from "./ChatScene";
import { RevealScene } from "./RevealScene";
import { ShareScene } from "./ShareScene";

// Idea #3 «Намёк». 120 BPM: 1 beat = 15 frames.
export const HINT_SCENES = [
  { name: "Hint-Hook", component: HintHookScene, durationInFrames: 60 },
  { name: "Hint-Chat", component: ChatScene, durationInFrames: 240 },
  { name: "Hint-Reveal", component: RevealScene, durationInFrames: 120 },
  { name: "Hint-Share", component: ShareScene, durationInFrames: 150 },
];
const OVERLAP = 12;
export const HINT_TOTAL = HINT_SCENES.reduce((s, x) => s + x.durationInFrames, 0);

const kickBump = (f: number) => {
  const drums = (f >= 60 && f < 270) || (f >= 300 && f < 540);
  return drums ? 1 + 0.018 * Math.exp(-(f % 30) / 4) : 1;
};

export const HintGift: React.FC<{ watermark?: boolean }> = ({ watermark = true }) => {
  const frame = useCurrentFrame();
  let from = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#1F1716" }}>
      <AbsoluteFill style={{ scale: String(kickBump(frame)) }}>
        {HINT_SCENES.map((s, i) => {
          const C = s.component;
          const start = from;
          from += s.durationInFrames;
          const last = i === HINT_SCENES.length - 1;
          return (
            <Sequence key={s.name} name={s.name} from={start} durationInFrames={s.durationInFrames + (last ? 0 : OVERLAP)}>
              <C />
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <Grain />
      {watermark && <Watermark />}
      <Audio src={staticFile("audio/hint_music.wav")} />
      <Audio src={staticFile("audio/hint_sfx.wav")} />
    </AbsoluteFill>
  );
};
