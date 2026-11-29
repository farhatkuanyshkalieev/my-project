import { colors, fonts } from "../theme";
import { Logo } from "./Kit";

// SENSES Clinic gift card: chocolate stock (their logo colour), cream wordmark,
// thin champagne frame, champagne satin band with a bow, soft studio shadow.
export const Certificate: React.FC<{ width?: number }> = ({ width = 860 }) => {
  const s = width / 860;
  const h = 520 * s;
  const band = 150 * s;
  return (
    <div style={{ position: "relative", width, height: h }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 24 * s,
          overflow: "hidden",
          background: `linear-gradient(135deg, #5E3E29 0%, ${colors.wine} 45%, #3F2819 100%)`,
          boxShadow: `0 ${40 * s}px ${80 * s}px rgba(30,15,8,0.45), 0 ${8 * s}px ${20 * s}px rgba(30,15,8,0.3)`,
        }}
      >
        <div style={{ position: "absolute", inset: 20 * s, border: `${1.5 * s}px solid ${colors.butter}`, borderRadius: 14 * s, opacity: 0.55 }} />
        {/* satin band */}
        <div style={{ position: "absolute", left: band, top: 0, width: 46 * s, height: "100%", background: `linear-gradient(90deg, #B8925F, ${colors.butter} 45%, #F6E6C6 55%, #B8925F)` }} />
        <div style={{ position: "absolute", left: 250 * s, right: 40 * s, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
          <div style={{ fontFamily: fonts.display, fontWeight: 300, fontSize: 18 * s, letterSpacing: 7 * s, color: colors.butter }}>ПОДАРОЧНЫЙ СЕРТИФИКАТ</div>
          <Logo variant="cream" width={380 * s} style={{ marginTop: 26 * s }} />
          <div style={{ fontFamily: fonts.serif, fontSize: 66 * s, lineHeight: 1, marginTop: 26 * s, color: colors.butter }}>на любую сумму</div>
        </div>
        <div style={{ position: "absolute", right: 40 * s, bottom: 34 * s, fontFamily: fonts.sans, fontWeight: 300, fontSize: 16 * s, letterSpacing: 4 * s, color: colors.butter, opacity: 0.7 }}>
          № 0001
        </div>
        <div style={{ position: "absolute", left: 230 * s, bottom: 34 * s, fontFamily: fonts.sans, fontWeight: 300, fontSize: 14 * s, letterSpacing: 4 * s, color: colors.butter, opacity: 0.7 }}>
          АСТАНА
        </div>
      </div>
      {/* bow on the top edge, outside the clipped card */}
      <svg width={260 * s} height={170 * s} viewBox="-130 -110 260 170" style={{ position: "absolute", left: band + 23 * s - 130 * s, top: -108 * s }}>
        <defs>
          <linearGradient id="bow-satin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F6E6C6" />
            <stop offset="0.5" stopColor={colors.butter} />
            <stop offset="1" stopColor="#B8925F" />
          </linearGradient>
        </defs>
        <path d="M0,0 C-30,-90 -120,-80 -105,-20 C-95,15 -40,10 0,0 Z" fill="url(#bow-satin)" />
        <path d="M0,0 C30,-90 120,-80 105,-20 C95,15 40,10 0,0 Z" fill="url(#bow-satin)" />
        <path d="M0,0 C-20,-50 -70,-50 -70,-22 C-60,-5 -30,-2 0,0 Z" fill="#9C7A4E" opacity={0.45} />
        <path d="M0,0 C20,-50 70,-50 70,-22 C60,-5 30,-2 0,0 Z" fill="#9C7A4E" opacity={0.45} />
        <path d="M-6,4 L-40,58 L-22,52 L-12,60 Z M6,4 L40,58 L22,52 L12,60 Z" fill="#B8925F" />
        <rect x={-18} y={-16} width={36} height={30} rx={8} fill="#B8925F" />
      </svg>
    </div>
  );
};
