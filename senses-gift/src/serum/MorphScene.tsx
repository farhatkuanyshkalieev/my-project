import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Certificate } from "../components/Certificate";
import { Line, PopWord, SceneFrame, fitSize } from "../components/Kit";
import { colors, easeBack, easeInOut, fonts, ip } from "../theme";
import { GooFilter, SerumGradient } from "./liquid";

// Liquid drops swirl in a vortex, then flow into a grid and fuse (gooey) into the
// card's silhouette; on the downbeat (frame 75 = 11.0 s) the real certificate appears.
const CX = 540;
const CY = 1010;
const COLS = 8;
const ROWS = 5;
const W = 860;
const H = 516;
const N = COLS * ROWS;
const SOLID = 75;

const blob = (i: number, f: number) => {
  const ang = i * 2.39996 + f * 0.07 * (1 + (i % 3) * 0.35);
  const rad = 110 + (i % 7) * 42 + 30 * Math.sin(f * 0.06 + i);
  const sx = CX + Math.cos(ang) * rad;
  const sy = CY + Math.sin(ang) * rad * 1.15;
  const gx = CX - W / 2 + (W / COLS) * ((i % COLS) + 0.5);
  const gy = CY - H / 2 + (H / ROWS) * (Math.floor(i / COLS) + 0.5);
  const t = ip(f, [36 + (i % 8) * 2, 70], [0, 1], easeInOut);
  const r0 = 40 + (i % 5) * 11;
  return { x: sx + (gx - sx) * t, y: sy + (gy - sy) * t, r: r0 + (62 - r0) * t };
};

export const MorphScene: React.FC = () => {
  const f = useCurrentFrame();
  const blobs = Array.from({ length: N }).map((_, i) => blob(i, f));
  const liquidOpacity = ip(f, [SOLID, SOLID + 6], [1, 0]);
  const shake = f >= SOLID && f < SOLID + 9 ? Math.sin(f * 2.2) * ip(f, [SOLID, SOLID + 9], [16, 0], (t) => t) : 0;
  return (
    <SceneFrame bg={colors.wine} enter="circle" origin={[540, 1000]}>
      <div style={{ position: "absolute", left: 90, top: 210 }}>
        <PopWord text="ВСЁ ЭТО" at={4} size={fitSize("ВСЁ ЭТО")} color={colors.cream} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: liquidOpacity }}>
        <defs>
          <GooFilter id="goo-morph" blur={22} />
          <GooFilter id="goo-morph-hi" blur={10} />
          <SerumGradient id="serum-morph" />
        </defs>
        <g filter="url(#goo-morph)">
          {blobs.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="url(#serum-morph)" />
          ))}
        </g>
        {/* one glossy streak over the whole liquid mass, not per-drop dots */}
        <g filter="url(#goo-morph-hi)" opacity={0.35}>
          {blobs.filter((_, i) => i % 3 === 0).map((b, i) => (
            <ellipse key={i} cx={b.x - b.r * 0.2} cy={b.y - b.r * 0.45} rx={b.r * 0.8} ry={b.r * 0.22} fill="#fff" />
          ))}
        </g>
      </svg>
      {/* ring burst on the solidify hit */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[0, 1].map((k) => {
          const r = ip(f, [SOLID + k * 4, SOLID + 30 + k * 4], [0, 760]);
          return r > 0 && r < 759 ? (
            <circle key={k} cx={CX} cy={CY} r={r} fill="none" stroke={k ? colors.coral : colors.butter} strokeWidth={ip(r, [0, 760], [24, 1])} />
          ) : null;
        })}
        {f > SOLID + 4 &&
          Array.from({ length: 7 }).map((_, i) => {
            const a = (f - SOLID) * 0.03 + (i / 7) * Math.PI * 2;
            return <circle key={i} cx={CX + Math.cos(a) * 520} cy={CY + Math.sin(a) * 340} r={8 + (i % 3) * 5} fill={colors.butter} opacity={ip(f, [SOLID + 4, SOLID + 14], [0, 1])} />;
          })}
      </svg>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingTop: 100, perspective: 1600, translate: `${shake}px 0px` }}>
        <div
          style={{
            opacity: ip(f, [SOLID, SOLID + 3], [0, 1]),
            scale: String(ip(f, [SOLID, SOLID + 12], [1.06, 1], easeBack)),
            rotate: `y ${f > SOLID ? Math.sin((f - SOLID) * 0.05) * 6 : 0}deg`,
            translate: `0px ${f > SOLID ? Math.sin((f - SOLID) * 0.07) * 10 : 0}px`,
          }}
        >
          <Certificate />
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1430 }}>
        <Line at={SOLID + 8}>
          <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 74, color: colors.powder }}>в одном сертификате</div>
        </Line>
      </div>
    </SceneFrame>
  );
};
