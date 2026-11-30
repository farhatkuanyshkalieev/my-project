import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { Watermark } from "../components/Watermark";
import { CardScene, EnvelopeScene, FinaleScene, HookScene, TagsScene, WordsScene } from "./scenes";

// «SENSES — The Gift of Beauty» (client's script, graphic version). 90 BPM grid, 1 beat = 20 frames.
export const GIFT_SCENES = [
  { name: "Gift-Hook", component: HookScene, from: 0, durationInFrames: 100 },
  { name: "Gift-Envelope", component: EnvelopeScene, from: 100, durationInFrames: 120 },
  { name: "Gift-Card", component: CardScene, from: 220, durationInFrames: 100 },
  { name: "Gift-Words", component: WordsScene, from: 320, durationInFrames: 180 },
  { name: "Gift-Tags", component: TagsScene, from: 500, durationInFrames: 140 },
  { name: "Gift-Finale", component: FinaleScene, from: 640, durationInFrames: 240 },
];
export const GIFT_TOTAL = 880;
const OVERLAP = 12; // the outgoing scene stays underneath while the next one fades in

export const GiftOfBeauty: React.FC<{ watermark?: boolean }> = ({ watermark = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#2A0101" }}>
    {GIFT_SCENES.map((s, i) => {
      const C = s.component;
      const last = i === GIFT_SCENES.length - 1;
      return (
        <Sequence key={s.name} name={s.name} from={s.from} durationInFrames={s.durationInFrames + (last ? 0 : OVERLAP)}>
          <C />
        </Sequence>
      );
    })}
    {watermark && <Watermark />}
    <Audio src={staticFile("audio/gift_music.wav")} />
    <Audio src={staticFile("audio/gift_sfx.wav")} />
  </AbsoluteFill>
);
