import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { Line, PopWord, SceneFrame } from "../components/Kit";
import { colors, easeOut, fonts, ip } from "../theme";
import { GooFilter } from "./liquid";

// A pipette slowly grows a drop, the neck stretches and snaps, the drop falls,
// splashes (crown + jet + ripples) on the downbeat (frame 60) and the liquid floods the screen.
const PX = 850;
const K = 1.25; // pipette scale
const TIP = 790 * K + 20;
const POOL = 1540;
const gravity = Easing.bezier(0.55, 0, 1, 0.45);

export const DropScene: React.FC = () => {
  const f = useCurrentFrame();
  const slide = ip(f, [0, 10], [-520, 0], easeOut);
  const r = ip(f, [6, 38], [6, 56], (t) => t);
  const sag = ip(f, [22, 40], [0, 60], (t) => t * t);
  const hangY = TIP + r * 0.9 + sag;
  const falling = f >= 40;
  const dropY = falling ? ip(f, [40, 60], [hangY, POOL], gravity) : hangY;
  const neck = (k: number) => {
    const back = ip(f, [40, 46], [0, 1]);
    const y = TIP + (dropY - TIP) * k;
    return TIP + (y - TIP) * (1 - back);
  };
  const flood = ip(f, [63, 75], [POOL, -260], Easing.bezier(0.5, 0, 0.75, 0));
  const waveTop = (() => {
    const pts: string[] = [];
    for (let x = -40; x <= 1120; x += 20) pts.push(`${x},${flood + 22 * Math.sin(x * 0.012 + f * 0.45)}`);
    return `M-40,2100 L${pts.join(" L")} L1120,2100 Z`;
  })();
  const splash = Array.from({ length: 8 }).map((_, i) => {
    const t = f - 60;
    if (t < 0 || t > 22) return null;
    const vx = (i - 3.5) * 2.6;
    const vy = -(17 + (i % 3) * 5);
    return <circle key={i} cx={PX + vx * t} cy={POOL + vy * t + 0.9 * t * t} r={9 + (i % 3) * 4} />;
  });
  const jetH = f >= 62 && f <= 80 ? 150 * Math.sin((Math.PI * (f - 62)) / 18) : 0;
  return (
    <SceneFrame bg={colors.wine} enter="none">
      <div style={{ position: "absolute", left: 90, top: 220 }}>
        <PopWord text="ОДНА" at={2} size={120} color={colors.cream} />
        <div style={{ height: 8 }} />
        <PopWord text="КАПЛЯ," at={7} size={120} color={colors.cream} />
        <div style={{ height: 18 }} />
        <Line at={18}>
          <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 66, color: colors.powder }}>которая меняет всё</div>
        </Line>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <GooFilter id="goo-drop" blur={14} />
        </defs>
        {/* ripples on the surface */}
        {[0, 1, 2].map((k) => {
          const rx = ip(f, [60 + k * 5, 85 + k * 5], [0, 520 - k * 80]);
          return rx > 0 ? (
            <ellipse key={k} cx={PX} cy={POOL} rx={rx} ry={rx * 0.15} fill="none" stroke={colors.cream} strokeWidth={4} opacity={ip(rx, [0, 520], [0.9, 0])} />
          ) : null;
        })}
        <g filter="url(#goo-drop)">
          <path d={waveTop} fill={colors.coral} />
          <rect x={-40} y={POOL} width={1160} height={600} fill={colors.coral} />
          <circle cx={PX} cy={TIP - 4} r={14} fill={colors.butter} />
          <circle cx={PX} cy={neck(0.35)} r={12} fill={colors.butter} />
          <circle cx={PX} cy={neck(0.7)} r={12} fill={colors.butter} />
          {f < 62 && <ellipse cx={PX} cy={dropY} rx={falling ? r * 0.85 : r} ry={falling ? r * 1.25 : r} fill={colors.butter} />}
          {jetH > 0 && <circle cx={PX} cy={POOL - jetH} r={20} fill={colors.butter} />}
          {jetH > 0 && <rect x={PX - 12} y={POOL - jetH} width={24} height={jetH} fill={colors.butter} />}
          <g fill={colors.butter}>{splash}</g>
        </g>
        {/* drop highlight */}
        {f < 60 && <ellipse cx={PX - r * 0.35} cy={dropY - r * 0.35} rx={r * 0.22} ry={r * 0.3} fill="#fff" opacity={0.75} />}
        {/* glass pipette */}
        <g transform={`translate(0 ${slide + 20}) translate(${PX} 0) scale(${K}) translate(${-PX} 0)`}>
          <ellipse cx={PX} cy={140} rx={64} ry={125} fill={colors.coral} />
          <ellipse cx={PX - 22} cy={95} rx={14} ry={40} fill="#fff" opacity={0.35} />
          <rect x={PX - 34} y={252} width={68} height={44} rx={10} fill={colors.coralDeep} />
          <rect x={PX - 22} y={296} width={44} height={410} rx={20} fill={colors.cream} fillOpacity={0.18} stroke={colors.cream} strokeWidth={3} />
          <rect x={PX - 13} y={500} width={26} height={200} rx={12} fill={colors.butter} />
          <path d={`M${PX - 22},700 L${PX - 7},790 L${PX + 7},790 L${PX + 22},700 Z`} fill={colors.butter} stroke={colors.cream} strokeWidth={3} strokeLinejoin="round" />
          <rect x={PX - 14} y={320} width={6} height={360} rx={3} fill="#fff" opacity={0.5} />
        </g>
      </svg>
      <AbsoluteFill style={{ pointerEvents: "none" }} />
    </SceneFrame>
  );
};
