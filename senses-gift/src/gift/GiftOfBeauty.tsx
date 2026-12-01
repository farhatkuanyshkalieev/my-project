import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Watermark } from "../components/Watermark";
import { easeInOut, ip } from "../theme";
import { BrandMark, Velvet } from "./lux";
import { CardScene, EnvelopeScene, FinaleScene, HookScene, T, TagsScene, WordsScene } from "./scenes";

// «SENSES — The Gift of Beauty» (client's script, graphic version), 29.3 s.
// The velvet and the wordmark are one continuous layer under every scene, so nothing restarts at a cut.
// Transitions are motivated by motion (ribbon passes, pulls, exits); only hook → envelope and
// words → tags dissolve. Envelope → card is a hard cut on an identical frame.
const S = [
  { name: "Gift-Hook", component: HookScene, w: T.hook, fadeIn: false },
  { name: "Gift-Envelope", component: EnvelopeScene, w: T.envelope, fadeIn: true },
  { name: "Gift-Card", component: CardScene, w: T.card, fadeIn: false },
  { name: "Gift-Words", component: WordsScene, w: T.words, fadeIn: false }, // stage is cleared by the card exit; the ribbon opens it
  { name: "Gift-Tags", component: TagsScene, w: T.tags, fadeIn: true },
  { name: "Gift-Finale", component: FinaleScene, w: T.finale, fadeIn: false }, // tags are pulled out of frame; the ribbon pulls taut
];
export const GIFT_SCENES = S.map((s) => ({ name: s.name, component: s.component, durationInFrames: s.w[1] - s.w[0] }));
export const GIFT_TOTAL = 880;
const XF = 14; // cross-dissolve length

const Fade: React.FC<{ dur: number; fadeIn: boolean; fadeOut: boolean; children: React.ReactNode }> = ({ dur, fadeIn, fadeOut, children }) => {
  const f = useCurrentFrame();
  const a = (fadeIn ? ip(f, [0, XF], [0, 1], easeInOut) : 1) * (fadeOut ? ip(f, [dur, dur + XF], [1, 0], easeInOut) : 1);
  return <AbsoluteFill style={{ opacity: a }}>{children}</AbsoluteFill>;
};

export const GiftOfBeauty: React.FC<{ watermark?: boolean }> = ({ watermark = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#2A0101" }}>
    <Velvet light={[540, 900]} />
    <BrandMark />
    {S.map((s, i) => {
      const C = s.component;
      const next = S[i + 1];
      const fadeOut = !!next && next.fadeIn; // a hard cut ends exactly on the boundary
      const dur = s.w[1] - s.w[0];
      return (
        <Sequence key={s.name} name={s.name} from={s.w[0]} durationInFrames={dur + (fadeOut ? XF : 0)}>
          <Fade dur={dur} fadeIn={s.fadeIn} fadeOut={fadeOut}>
            <C />
          </Fade>
        </Sequence>
      );
    })}
    {watermark && <Watermark />}
    {/* music + pack SFX, premixed with ducking (audio/mix_gift.py) */}
    <Audio src={staticFile("audio/gift_mix.wav")} />
  </AbsoluteFill>
);
