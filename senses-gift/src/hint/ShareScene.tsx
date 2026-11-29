import { useCurrentFrame } from "remotion";
import { Caption, Marquee, SceneFrame } from "../components/Kit";
import { IgWord } from "./IgText";
import { colors, easeBack, easeInOut, easeOut, fonts, ip, tones } from "../theme";

// The share mechanic: big "ПЕРЕШЛИ", word-by-word line, a paper plane loops across leaving a dashed trail.
const SEGS: [number, number][][] = [
  [[-80, 1000], [200, 800], [380, 1180], [560, 980]],
  [[560, 980], [740, 780], [900, 780], [1180, 880]],
];
const PLANE_PATH = "M -80 1000 C 200 800, 380 1180, 560 980 C 740 780, 900 780, 1180 880";

// Point + heading along the two cubic segments, u in [0, 1].
const along = (u: number) => {
  const k = Math.min(Math.floor(u * 2), 1);
  const t = u * 2 - k;
  const [a, b, c, d] = SEGS[k];
  const mt = 1 - t;
  const pt = (i: 0 | 1) => mt ** 3 * a[i] + 3 * mt * mt * t * b[i] + 3 * mt * t * t * c[i] + t ** 3 * d[i];
  const dv = (i: 0 | 1) => 3 * mt * mt * (b[i] - a[i]) + 6 * mt * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return { x: pt(0), y: pt(1), angle: (Math.atan2(dv(1), dv(0)) * 180) / Math.PI };
};

export const ShareScene: React.FC = () => {
  const f = useCurrentFrame();
  const p = ip(f, [15, 48], [0, 1], easeInOut);
  const bounce = f >= 60 ? Math.exp(-((f - 60) % 30) / 6) : 0;
  return (
    <SceneFrame bg={colors.powder} enter="up">
      <Marquee text="ПЕРЕШЛИ" color={tones.onPowder} y={1560} size={200} />
      <div style={{ position: "absolute", left: 90, right: 90, top: 230 }}>
        <IgWord text="ПЕРЕШЛИ" at={3} size={150} color={colors.wine} />
        <div style={{ height: 34 }} />
        <div style={{ fontSize: 40 }}>
          <Caption text="это видео *тому,* кто ещё не знает, что тебе подарить" at={9} color={colors.ink} hiBg={colors.coral} hiFg={colors.cream} font={fonts.ig} weight={500} size={46} />
        </div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <path id="plane-path" d={PLANE_PATH} fill="none" stroke={colors.wine} strokeWidth={5} strokeDasharray="4 18" strokeLinecap="round" mask="url(#trail-mask)" />
        <defs>
          <mask id="trail-mask">
            <path d={PLANE_PATH} fill="none" stroke="#fff" strokeWidth={14} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
          </mask>
        </defs>
        {f >= 15 && (() => {
          const q = along(p);
          return (
            <g transform={`translate(${q.x} ${q.y}) rotate(${q.angle + 20}) scale(4.5) translate(-12 -12)`}>
              <path d="M2 12 L22 3 L15 21 L12 14 Z" fill={colors.wine} />
              <path d="M12 14 L22 3" stroke={colors.cream} strokeWidth={1.2} />
            </g>
          );
        })()}
      </svg>
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 1390,
          padding: "30px 60px",
          borderRadius: 999,
          background: colors.wine,
          color: colors.cream,
          fontFamily: fonts.ig,
          fontSize: 40,
          fontWeight: 700,
          scale: String(ip(f, [60, 68], [0, 1], easeBack) * (1 + 0.05 * bounce)),
          translate: `0px ${ip(f, [60, 68], [30, 0], easeOut)}px`,
          transformOrigin: "left center",
        }}
      >
        Заказать в WhatsApp →
      </div>
    </SceneFrame>
  );
};
