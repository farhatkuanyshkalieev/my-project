import { random, useCurrentFrame } from "remotion";
import { Line, PopWord, SceneFrame, fitSize } from "../components/Kit";
import { colors, easeOut, fonts, ip } from "../theme";
import { GooFilter } from "./liquid";

// Inside the serum: lava-lamp blobs + rising bubbles behind a cosmetics-label "INGREDIENTS" list.
// Rows land on the beat every 30 frames (local 15, 45, 75, 105, 135); the stamp slams at 165.
const ROWS: [string, number][] = [
  ["уход", 30],
  ["сияние", 25],
  ["тишина", 20],
  ["аромат", 15],
  ["время для себя", 10],
];

export const IngredientsScene: React.FC = () => {
  const f = useCurrentFrame();
  const stampAt = 165;
  const shake = f >= stampAt && f < stampAt + 8 ? Math.sin(f * 2.4) * ip(f, [stampAt, stampAt + 8], [14, 0], (t) => t) : 0;
  return (
    <SceneFrame bg={colors.coral} enter="none">
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <GooFilter id="goo-lava" blur={30} />
        </defs>
        <g filter="url(#goo-lava)" opacity={0.42}>
          {Array.from({ length: 12 }).map((_, i) => (
            <circle
              key={i}
              cx={540 + 300 * Math.sin(f * (0.011 + i * 0.002) + i * 1.7)}
              cy={1000 + 620 * Math.sin(f * (0.008 + i * 0.0015) + i * 2.3)}
              r={130 + (i % 4) * 35}
              fill={i % 3 === 0 ? colors.powder : colors.butter}
            />
          ))}
        </g>
        {Array.from({ length: 22 }).map((_, i) => {
          const speed = 4 + random(`s${i}`) * 6;
          const y = 2000 - ((f * speed + random(`o${i}`) * 2000) % 2100);
          const x = random(`x${i}`) * 1080 + Math.sin(f * 0.08 + i) * 18;
          const r = 6 + random(`r${i}`) * 18;
          return <circle key={i} cx={x} cy={y} r={r} fill={colors.cream} fillOpacity={0.18} stroke={colors.cream} strokeWidth={3} strokeOpacity={0.7} />;
        })}
      </svg>
      <div style={{ position: "absolute", left: 90, top: 210 }}>
        <PopWord text="СОСТАВ" at={2} size={fitSize("СОСТАВ")} color={colors.cream} />
        <div style={{ height: 12 }} />
        <Line at={8}>
          <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 62, color: colors.wine }}>подарочного сертификата</div>
        </Line>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 640 }}>
        {ROWS.map(([name, pct], i) => {
          const s = 15 + i * 30;
          return (
            <div
              key={name}
              style={{
                display: "flex",
                alignItems: "baseline",
                height: 128,
                opacity: f >= s ? 1 : 0,
                translate: `${ip(f, [s, s + 8], [-80, 0], easeOut)}px 0px`,
              }}
            >
              <span style={{ fontFamily: fonts.display, fontWeight: 400, fontSize: 50, color: colors.cream }}>{name}</span>
              <span style={{ flex: 1, margin: "0 18px", borderBottom: `5px dotted ${colors.cream}`, opacity: 0.6, scale: `${ip(f, [s + 2, s + 12], [0, 1], easeOut)} 1`, transformOrigin: "left" }} />
              <span style={{ fontFamily: fonts.display, fontWeight: 900, fontSize: 68, color: colors.wine, minWidth: 150, textAlign: "right" }}>
                {Math.round(ip(f, [s + 2, s + 14], [0, pct], (t) => t))}%
              </span>
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: 620,
          top: 1330,
          width: 300,
          height: 300,
          borderRadius: "50%",
          border: `7px solid ${colors.wine}`,
          outline: `3px solid ${colors.wine}`,
          outlineOffset: 10,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          color: colors.wine,
          opacity: f >= stampAt ? 1 : 0,
          scale: String(ip(f, [stampAt, stampAt + 6], [2.6, 1], easeOut)),
          rotate: "-14deg",
          translate: `${shake}px 0px`,
        }}
      >
        <div style={{ fontFamily: fonts.display, fontWeight: 900, fontSize: 86, lineHeight: 1 }}>100%</div>
        <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 30, letterSpacing: 4, marginTop: 8 }}>ЗАБОТЫ</div>
      </div>
    </SceneFrame>
  );
};
