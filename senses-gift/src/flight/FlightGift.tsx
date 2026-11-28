import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Grain } from "../components/Kit";
import { FlightHookScene } from "./HookScene";
import { BoardScene } from "./BoardScene";
import { PassScene } from "./PassScene";
import { FlightCtaScene } from "./CtaScene";

// Idea #4 «Посадочный билет». 120 BPM grid: 1 beat = 15 frames.
export const FLIGHT_SCENES = [
  { name: "Flight-Hook", component: FlightHookScene, durationInFrames: 60 },
  { name: "Flight-Board", component: BoardScene, durationInFrames: 150 },
  { name: "Flight-Pass", component: PassScene, durationInFrames: 210 },
  { name: "Flight-Cta", component: FlightCtaScene, durationInFrames: 150 },
];
const OVERLAP = 12;
export const FLIGHT_TOTAL = FLIGHT_SCENES.reduce((s, x) => s + x.durationInFrames, 0);

const kickBump = (f: number) => {
  const on = (f >= 60 && f < 330) || (f >= 390 && f < 540);
  return on ? 1 + 0.018 * Math.exp(-(f % 30) / 4) : 1;
};

export const FlightGift: React.FC = () => {
  const frame = useCurrentFrame();
  let from = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#1F1716" }}>
      <AbsoluteFill style={{ scale: String(kickBump(frame)) }}>
        {FLIGHT_SCENES.map((s, i) => {
          const C = s.component;
          const start = from;
          from += s.durationInFrames;
          const last = i === FLIGHT_SCENES.length - 1;
          return (
            <Sequence key={s.name} name={s.name} from={start} durationInFrames={s.durationInFrames + (last ? 0 : OVERLAP)}>
              <C />
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <Grain />
      <Audio src={staticFile("audio/flight_music.wav")} />
      <Audio src={staticFile("audio/flight_sfx.wav")} />
    </AbsoluteFill>
  );
};
