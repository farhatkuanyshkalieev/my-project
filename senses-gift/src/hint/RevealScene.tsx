import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { Certificate } from "../components/Certificate";
import { Line, SceneFrame } from "../components/Kit";
import { IgBox, IgWord } from "./IgText";
import { colors, easeOut, fonts, ip } from "../theme";
import { HEART } from "./Heart";

// Card arrives at centre (same spot the chat scene left it), wine field irises out from it on the hit.
export const RevealScene: React.FC = () => {
  const f = useCurrentFrame();
  const shake = f < 9 ? Math.sin(f * 2.2) * ip(f, [0, 9], [16, 0], (t) => t) : 0;
  return (
    <SceneFrame bg={colors.wine} enter="circle" origin={[540, 1010]}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[0, 1].map((k) => {
          const r = ip(f, [k * 4, 30 + k * 4], [0, 760]);
          return r > 0 && r < 759 ? <circle key={k} cx={540} cy={1010} r={r} fill="none" stroke={k ? colors.coral : colors.powder} strokeWidth={ip(r, [0, 760], [24, 1])} /> : null;
        })}
        {Array.from({ length: 16 }).map((_, i) => {
          const start = 4 + random(`h${i}`) * 60;
          const t = f - start;
          if (t < 0) return null;
          const x = 120 + random(`x${i}`) * 840 + Math.sin(t * 0.08 + i) * 30;
          const y = 1700 - t * (6 + random(`v${i}`) * 5);
          const s = 0.5 + random(`s${i}`) * 0.9;
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${Math.sin(t * 0.1 + i) * 15})`} opacity={ip(t, [0, 8, 60, 90], [0, 0.9, 0.9, 0])}>
              <path d={HEART} fill={i % 3 ? colors.coral : colors.powder} />
            </g>
          );
        })}
      </svg>
      <div style={{ position: "absolute", left: 90, top: 210 }}>
        <IgWord text="ЛУЧШИЙ" at={6} size={150} color={colors.cream} />
        <div style={{ height: 14 }} />
        <IgBox text="НАМЁК" at={12} size={150} bg={colors.coral} color={colors.cream} />
      </div>
      <AbsoluteFill style={{ perspective: 1600, translate: `${shake}px 0px` }}>
        <div style={{ position: "absolute", left: 110, top: 750, rotate: `y ${Math.sin(f * 0.05) * 6}deg`, translate: `0px ${Math.sin(f * 0.07) * 10}px` }}>
          <Certificate />
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1430 }}>
        <Line at={20}>
          <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 70, lineHeight: 1.15, color: colors.powder }}>на любую сумму</div>
        </Line>
        <Line at={26}>
          <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 70, lineHeight: 1.15, color: colors.powder, translate: `0px ${ip(f, [26, 34], [0, 0], easeOut)}px` }}>и без лишних слов</div>
        </Line>
      </div>
    </SceneFrame>
  );
};
