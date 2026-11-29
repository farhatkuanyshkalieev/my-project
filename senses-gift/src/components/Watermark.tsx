import { useCurrentFrame } from "remotion";
import { easeBack, fonts, ip } from "../theme";

// Author credit for client previews: a small glass pill "made by frht.work" at the bottom centre,
// with a shimmer running through "frht.work" and a spinning sparkle. Off for the paid delivery: --props='{"watermark":false}'.
const STAR = "M0,-12 C1.5,-3 3,-1.5 12,0 C3,1.5 1.5,3 0,12 C-1.5,3 -3,1.5 -12,0 C-3,-1.5 -1.5,-3 0,-12 Z";

export const Watermark: React.FC = () => {
  const f = useCurrentFrame();
  const shine = ((f % 75) / 75) * 260 - 80; // % across the word, loops every 2.5 s
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: 56, // very bottom, centred: clear of titles, captions and buttons
        translate: `-50% ${Math.sin(f * 0.06) * 6}px`,
        scale: String(ip(f, [4, 14], [0.6, 1], easeBack)),
        opacity: ip(f, [4, 10], [0, 1]),
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "14px 28px 14px 22px",
        borderRadius: 999,
        background: "rgba(25,15,10,0.42)",
        border: "1.5px solid rgba(255,255,255,0.28)",
        backdropFilter: "blur(8px)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
        fontFamily: fonts.ig,
        color: "rgba(255,255,255,0.92)",
        whiteSpace: "nowrap",
        pointerEvents: "none",
      }}
    >
      <svg width={30} height={30} viewBox="-15 -15 30 30" style={{ rotate: `${f * 3}deg` }}>
        <path d={STAR} fill="#F3DDB3" />
      </svg>
      <span style={{ fontWeight: 400, fontSize: 28, opacity: 0.85 }}>made by</span>
      <span
        style={{
          fontWeight: 800,
          fontSize: 32,
          letterSpacing: "-0.01em",
          backgroundImage: `linear-gradient(100deg, #fff 0%, #fff ${shine - 20}%, #F3DDB3 ${shine}%, #fff ${shine + 20}%, #fff 100%)`,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
        }}
      >
        frht.work
      </span>
    </div>
  );
};
