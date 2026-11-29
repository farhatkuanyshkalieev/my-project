import { useCurrentFrame } from "remotion";
import { Certificate } from "../components/Certificate";
import { Line, Marquee, PopWord, SceneFrame } from "../components/Kit";
import { colors, easeBack, easeInOut, easeOut, fonts, ip, tones } from "../theme";
import { Plane } from "./Flap";

export const FlightCtaScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = ip(f, [15, 45], [0, 1], easeInOut);
  const px = -120 + p * 1320;
  const py = 760 - Math.sin(p * Math.PI) * 220;
  const bounce = f >= 45 ? Math.exp(-((f - 45) % 30) / 6) : 0;
  return (
    <SceneFrame bg={colors.powder} enter="up">
      <Marquee text="ВЫЛЕТ" color={tones.onPowder} y={1560} size={200} />
      <div style={{ position: "absolute", left: 240, top: 300, rotate: `${-7 + Math.sin(f * 0.08) * 2}deg`, translate: `0px ${ip(f, [1, 12], [-800, 0], easeBack) + Math.sin(f * 0.09) * 8}px` }}>
        <Certificate width={600} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <path d={`M -120 760 Q 540 320 ${Math.max(-120, px)} ${py}`} fill="none" stroke={colors.wine} strokeWidth={5} strokeDasharray="4 18" strokeLinecap="round" opacity={f >= 15 ? 0.7 : 0} />
      </svg>
      {f >= 15 && f <= 47 && (
        <div style={{ position: "absolute", left: px - 50, top: py - 50, rotate: `${-Math.cos(p * Math.PI) * 30}deg` }}>
          <Plane size={100} color={colors.wine} />
        </div>
      )}
      <div style={{ position: "absolute", left: 90, right: 90, top: 860 }}>
        <PopWord text="ПОДАРИ" at={5} size={150} color={colors.ink} stagger={1.2} />
        <Line at={12}>
          <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontWeight: 600, fontSize: 104, lineHeight: 1.05, color: colors.wine }}>отпуск за 1 час</div>
        </Line>
        <div style={{ height: 24 }} />
        <Line at={20}>
          <div style={{ fontFamily: fonts.display, fontSize: 38, color: colors.ink }}>сертификат на любую сумму</div>
        </Line>
        <div
          style={{
            display: "inline-block",
            marginTop: 46,
            padding: "30px 60px",
            borderRadius: 999,
            background: colors.wine,
            color: colors.cream,
            fontFamily: fonts.display,
            fontSize: 38,
            fontWeight: 700,
            scale: String(ip(f, [45, 53], [0, 1], easeBack) * (1 + 0.05 * bounce)),
            translate: `0px ${ip(f, [45, 53], [30, 0], easeOut)}px`,
          }}
        >
          Заказать в WhatsApp →
        </div>
      </div>
    </SceneFrame>
  );
};
