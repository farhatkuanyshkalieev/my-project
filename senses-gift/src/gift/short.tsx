import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Watermark } from "../components/Watermark";
import { BrandMark, NY, TrackIn, Velvet } from "./lux";
import { COSMETOLOGY, FinaleStage, OpenStage, OpenTiming, SAFE, SubLine, TagsStage } from "./scenes";

// «SENSES — The Gift of Beauty», 15 s ad cut. Built from the same objects as the 29 s film, re-timed:
// the envelope is already rising on frame 0 under the question, the offer is named at 1.5 s, the card
// is opened and written, who it is for, then the product and the WhatsApp CTA hold for the last 3 s.
// Music accents (gift15_music.wav, onset detection): bars 75, 155, 235, 315 (lift), beats every 20 f;
// strong hits at 47, 97, 116, 176, 196, 265, 315, 355.
export const SHORT_TOTAL = 450;
const PULSE15 = 383; // VO «Заказывайте в WhatsApp» at 12.75 s

const SHORT_OPEN: OpenTiming = {
  envIn: 0, bandA: 12, bandB: 54, bowAt: 58, sweep: 84, camA: 0, camB: 220,
  untie: 108, pull: 118, lift: 132, fill: 138, exit: 194,
};

// Two-line headline at the top of the safe area (same type as the 29 s film).
const Title: React.FC<{ l1: string; l2: string; at: number; out?: number; sub?: string }> = ({ l1, l2, at, out, sub }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 30, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
    <TrackIn text={l1} at={at} size={54} dur={16} out={out} track={0.12} />
    <TrackIn text={l2} at={at + 4} size={54} dur={16} out={out} track={0.12} color={NY.goldLight} />
    {sub && <SubLine text={sub} at={at + 8} out={out} />}
  </div>
);

const Open: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill>
      <OpenStage g={g} t={SHORT_OPEN} id="short" />
      <Title l1="НЕ ЗНАЕШЬ, ЧТО ПОДАРИТЬ" l2="НА НОВЫЙ ГОД?" at={0} out={34} />
      <Title l1="ПОДАРОЧНЫЙ СЕРТИФИКАТ" l2="SENSES" at={44} out={188} sub={COSMETOLOGY} />
    </AbsoluteFill>
  );
};

export const GiftShort: React.FC<{ watermark?: boolean }> = ({ watermark = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#2A0101" }}>
    <Velvet light={[540, 900]} />
    <BrandMark />
    <Sequence name="Short-Open" from={0} durationInFrames={218}>
      <Open />
    </Sequence>
    {/* tags land on 227 / 238 / 249 / 260, the garland is pulled up at 274 */}
    <Sequence name="Short-Tags" from={210} durationInFrames={86}>
      <TagsStage lands={[17, 28, 39, 50]} pull={64} captionAt={2} />
    </Sequence>
    {/* bow pulled tight on the 315 lift, CTA on the 355 hit, held to the end */}
    <Sequence name="Short-Finale" from={282} durationInFrames={168}>
      <FinaleStage c={33} rib={-6} pulse={PULSE15 - 282} />
    </Sequence>
    {watermark && <Watermark />}
    {/* music + pack SFX, premixed with ducking (audio/mix_gift.py) */}
    <Audio src={staticFile("audio/gift15_mix.wav")} />
  </AbsoluteFill>
);
