import { useCurrentFrame } from "remotion";
import { Certificate } from "../components/Certificate";
import { Line, Marquee, PopWord, SceneFrame } from "../components/Kit";
import { colors, easeBack, easeOut, fonts, ip, tones } from "../theme";
import { GooFilter, teardrop } from "./liquid";

// A last drop lands on the card on the beat (frame 30), then the button pops (frame 45).
const HIT = 30;

export const SerumCtaScene: React.FC = () => {
  const f = useCurrentFrame();
  const dropY = ip(f, [16, HIT], [-120, 520], (t) => t * t);
  const squash = f >= HIT ? ip(f, [HIT, HIT + 4, HIT + 10], [1, 1.04, 1]) : 1;
  const bounce = f >= 45 ? Math.exp(-((f - 45) % 30) / 6) : 0;
  return (
    <SceneFrame bg={colors.powder} enter="up">
      <Marquee text="КАПЛЯ ЗАБОТЫ" color={tones.onPowder} y={1560} size={200} />
      <div
        style={{
          position: "absolute",
          left: 240,
          top: 330,
          rotate: `${-7 + Math.sin(f * 0.08) * 2}deg`,
          translate: `0px ${ip(f, [1, 12], [-800, 0], easeBack) + Math.sin(f * 0.09) * 8}px`,
          scale: String(squash),
        }}
      >
        <Certificate width={600} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <GooFilter id="goo-cta" blur={8} />
        </defs>
        <g filter="url(#goo-cta)" fill={colors.butter}>
          {f < HIT && <path d={teardrop(640, dropY, 26)} />}
          {f >= HIT &&
            Array.from({ length: 7 }).map((_, i) => {
              const t = f - HIT;
              if (t > 18) return null;
              const vx = (i - 3) * 3.2;
              const vy = -(9 + (i % 3) * 4);
              return <circle key={i} cx={640 + vx * t} cy={520 + vy * t + 1.1 * t * t} r={8 + (i % 3) * 3} />;
            })}
        </g>
        {f >= HIT && <ellipse cx={640} cy={520} rx={ip(f, [HIT, HIT + 16], [0, 160])} ry={ip(f, [HIT, HIT + 16], [0, 40])} fill="none" stroke={colors.butter} strokeWidth={5} opacity={ip(f, [HIT, HIT + 16], [1, 0])} />}
      </svg>
      <div style={{ position: "absolute", left: 90, right: 90, top: 860 }}>
        <PopWord text="ПОДАРИ" at={5} size={150} color={colors.ink} stagger={1.2} />
        <Line at={12}>
          <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontWeight: 600, fontSize: 112, lineHeight: 1.05, color: colors.wine }}>каплю заботы</div>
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
