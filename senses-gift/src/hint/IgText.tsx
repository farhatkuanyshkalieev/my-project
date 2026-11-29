import { useCurrentFrame } from "remotion";
import { PopWord } from "../components/Kit";
import { easeBack, fonts, ip } from "../theme";

// Instagram-story style text for the chat video: Onest ExtraBold, tight tracking.
export const IgWord: React.FC<{ text: string; at: number; size: number; color: string; stagger?: number }> = ({ text, at, size, color, stagger = 0.8 }) => (
  <PopWord text={text} at={at} size={size} color={color} stagger={stagger} weight={800} style={{ fontFamily: fonts.ig, letterSpacing: "-0.025em", lineHeight: 1.02 }} />
);

// A line on a rounded background box, like Instagram's "Classic + background" story text.
export const IgBox: React.FC<{ text: string; at: number; size: number; bg: string; color: string }> = ({ text, at, size, bg, color }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        display: "inline-block",
        background: bg,
        color,
        fontFamily: fonts.ig,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: "-0.025em",
        lineHeight: 1.1,
        padding: `${size * 0.08}px ${size * 0.22}px ${size * 0.12}px`,
        borderRadius: size * 0.22,
        transformOrigin: "left center",
        scale: String(ip(f, [at, at + 8], [0, 1], easeBack)),
        rotate: `${ip(f, [at, at + 8], [-4, 0])}deg`,
      }}
    >
      {text}
    </div>
  );
};

// Onest needs ~0.78em per uppercase glyph at ExtraBold with tight tracking.
export const igFit = (word: string, max = 160) => Math.min(max, 900 / (word.length * 0.8));
