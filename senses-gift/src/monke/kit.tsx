import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from "remotion";
import { fonts, ip } from "../theme";

// MONKE Barbershop New Year look, taken from their gift certificate: black wood, red satin ribbon,
// a neon Santa (red hat, white beard), white brush script. Headlines in a condensed grotesk.
export const MK = {
  black: "#0A0A0B",
  char: "#161618",
  red: "#E3141F",
  redDeep: "#8E0A12",
  redLight: "#FF5A5F",
  white: "#F6F4F1",
  grey: "#A3A3A8",
  neonRed: "#FF2335",
  neonPink: "#FF6B7C",
  pen: "#1C1C1E",
};
export const mkFonts = {
  head: "'Oswald', sans-serif",
  script: "'Lobster', cursive", // closest free Cyrillic face to the script on their certificate
  sans: fonts.sans,
  pen: fonts.serif, // handwriting on the certificate
};

// Black wood: long vertical grain, fine scratches, a faint red spill from the neon, vignette.
export const Wood: React.FC<{ glow?: [number, number]; glowA?: number }> = ({ glow = [300, 520], glowA = 0.12 }) => {
  const f = useCurrentFrame();
  const sheen = -500 + ((f * 2.4) % 2600);
  return (
    <AbsoluteFill style={{ background: MK.black }}>
      <AbsoluteFill style={{ opacity: 0.62 }}>
        <svg width="100%" height="100%">
          <filter id="mk-grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.11 0.0028" numOctaves={3} seed={11} />
            <feColorMatrix type="matrix" values="0 0 0 0 0.15  0 0 0 0 0.15  0 0 0 0 0.16  1.5 0 0 0 -0.62" />
          </filter>
          <filter id="mk-scratch" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="turbulence" baseFrequency="0.9 0.018" numOctaves={2} seed={4} />
            <feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.3  0 0 0 0 0.31  2.2 0 0 0 -1.7" />
          </filter>
          <rect width="100%" height="100%" filter="url(#mk-grain)" />
          <rect width="100%" height="100%" filter="url(#mk-scratch)" opacity={0.35} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 900px 1100px at ${glow[0]}px ${glow[1]}px, rgba(255,35,53,${glowA}), transparent 70%)` }} />
      <AbsoluteFill style={{ background: `linear-gradient(115deg, transparent ${sheen - 260}px, rgba(255,255,255,0.025) ${sheen}px, transparent ${sheen + 260}px)` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    </AbsoluteFill>
  );
};

// Small logo at the top of every scene, like a watermark-free brand stamp.
export const LogoMark: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <Img src={staticFile("brand/monke/logo.png")} style={{ position: "absolute", top: 70, left: 540 - 85, width: 170, opacity: 0.95 * opacity }} />
);

// ───────────────────────── Neon ─────────────────────────
// A sign switching on: a few stutters, then a steady tube with a faint hum. `off` switches it back off.
const ON = [0, 1, 0, 0, 1, 1, 0.15, 1, 1, 1, 0.45, 1, 1, 1, 1];
export const neon = (t: number, seed: string, off?: number) => {
  if (t < 0) return 0;
  const on = t >= ON.length ? 0.965 + 0.035 * Math.sin(t * 0.9 + random(seed) * 6) : ON[Math.floor(t)];
  if (off === undefined || t < off) return on;
  const k = Math.floor(t - off);
  return k >= 8 ? 0 : on * [1, 0.2, 1, 0, 0.6, 0, 0, 0][k];
};

type Tube = { d: string; color: string; core: string; delay?: number };
// Three passes per tube: wide bloom, tight glow, bright core.
export const NeonSvg: React.FC<{ id: string; tubes: Tube[]; at: number; off?: number; w: number; h: number; vb: string; width: number; style?: React.CSSProperties }> = ({
  id,
  tubes,
  at,
  off,
  w,
  h,
  vb,
  width,
  style,
}) => {
  const f = useCurrentFrame();
  return (
    <svg width={width} height={(width * h) / w} viewBox={vb} style={{ overflow: "visible", ...style }}>
      <defs>
        <filter id={`${id}-b1`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={14} />
        </filter>
        <filter id={`${id}-b2`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={4} />
        </filter>
      </defs>
      {tubes.map((t, i) => {
        const o = neon(f - at - (t.delay ?? 0), `${id}${i}`, off === undefined ? undefined : off - at - (t.delay ?? 0));
        // the unlit tube is still visible as dark glass
        return (
          <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={t.d} stroke="#3A2A2C" strokeWidth={7} opacity={0.5 * (1 - o)} />
            <path d={t.d} stroke={t.color} strokeWidth={22} opacity={0.55 * o} filter={`url(#${id}-b1)`} />
            <path d={t.d} stroke={t.color} strokeWidth={11} opacity={0.9 * o} filter={`url(#${id}-b2)`} />
            <path d={t.d} stroke={t.core} strokeWidth={5} opacity={o} />
          </g>
        );
      })}
    </svg>
  );
};

// Mirror an absolute M/C/L path around x = ax.
const mirror = (d: string, ax: number) =>
  d.replace(/(-?\d+(?:\.\d+)?)[ ,]+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${2 * ax - parseFloat(x)} ${y}`);

const AX = 187;
const MUST = "M187 304 C170 286, 140 284, 120 298 C104 310, 98 328, 114 336 C126 342, 136 328, 125 321 C142 318, 164 322, 187 314";
const CURL = "M112 380 C126 366, 148 372, 145 392";
export const SANTA: Tube[] = [
  { d: "M72 196 C64 120, 114 64, 198 56 C284 48, 354 92, 388 158 C406 194, 410 222, 404 242", color: MK.neonRed, core: "#FFD6D6" },
  { d: "M300 188 C318 150, 354 150, 378 196 C386 212, 390 226, 394 238", color: MK.neonRed, core: "#FFD6D6", delay: 1 },
  { d: "M384 266 C384 254, 394 246, 404 246 C416 246, 424 254, 424 266 C424 278, 416 286, 404 286 C394 286, 384 278, 384 266 Z", color: MK.neonPink, core: "#FFFFFF", delay: 2 },
  { d: "M82 188 L292 188 C306 188, 318 198, 318 212 C318 226, 306 236, 292 236 L82 236 C68 236, 56 226, 56 212 C56 198, 68 188, 82 188 Z", color: MK.neonPink, core: "#FFFFFF", delay: 3 },
  { d: MUST, color: MK.neonPink, core: "#FFFFFF", delay: 5 },
  { d: mirror(MUST, AX), color: MK.neonPink, core: "#FFFFFF", delay: 5 },
  { d: "M80 262 C66 322, 76 388, 112 430 C134 456, 160 472, 187 480 C214 472, 240 456, 262 430 C298 388, 308 322, 294 262", color: MK.neonPink, core: "#FFFFFF", delay: 4 },
  { d: CURL, color: MK.neonPink, core: "#FFFFFF", delay: 6 },
  { d: mirror(CURL, AX), color: MK.neonPink, core: "#FFFFFF", delay: 6 },
  { d: "M166 352 C178 364, 196 364, 208 352", color: MK.neonPink, core: "#FFFFFF", delay: 7 },
];
export const NeonSanta: React.FC<{ at: number; off?: number; width: number; style?: React.CSSProperties }> = ({ at, off, width, style }) => (
  <NeonSvg id="santa" tubes={SANTA} at={at} off={off} w={460} h={520} vb="20 30 440 480" width={width} style={style} />
);

// Service icons, same tubes.
const W_ = MK.neonPink;
const R_ = MK.neonRed;
export const ICONS: Record<string, Tube[]> = {
  scissors: [
    { d: "M22 92 C22 82, 30 74, 40 74 C50 74, 58 82, 58 92 C58 102, 50 110, 40 110 C30 110, 22 102, 22 92 Z", color: W_, core: "#FFF" },
    { d: "M62 92 C62 82, 70 74, 80 74 C90 74, 98 82, 98 92 C98 102, 90 110, 80 110 C70 110, 62 102, 62 92 Z", color: W_, core: "#FFF", delay: 1 },
    { d: "M48 76 L90 12", color: R_, core: "#FFD6D6", delay: 2 },
    { d: "M72 76 L30 12", color: R_, core: "#FFD6D6", delay: 3 },
  ],
  beard: [
    { d: "M60 40 C50 30, 34 30, 24 38 C16 44, 16 54, 24 56 C30 58, 34 52, 30 48 C38 46, 48 48, 60 46", color: W_, core: "#FFF" },
    { d: "M60 40 C70 30, 86 30, 96 38 C104 44, 104 54, 96 56 C90 58, 86 52, 90 48 C82 46, 72 48, 60 46", color: W_, core: "#FFF" },
    { d: "M18 26 C12 60, 20 92, 42 108 C50 114, 56 116, 60 117 C64 116, 70 114, 78 108 C100 92, 108 60, 102 26", color: R_, core: "#FFD6D6", delay: 2 },
  ],
  care: [
    { d: "M60 12 C48 30, 28 54, 28 76 C28 96, 42 110, 60 110 C78 110, 92 96, 92 76 C92 54, 72 30, 60 12 Z", color: W_, core: "#FFF" },
    { d: "M44 80 C44 90, 50 96, 58 98", color: W_, core: "#FFF", delay: 2 },
    { d: "M100 10 L100 34 M88 22 L112 22", color: R_, core: "#FFD6D6", delay: 3 },
  ],
};
export const NeonIcon: React.FC<{ name: keyof typeof ICONS; at: number; off?: number; width: number }> = ({ name, at, off, width }) => (
  <NeonSvg id={`ic-${name}`} tubes={ICONS[name]} at={at} off={off} w={130} h={130} vb="-5 0 130 130" width={width} />
);

// ───────────────────────── Product ─────────────────────────
// Matte black sleeve with the logo and a white script line; a light sweep runs over it at `sweepAt`.
export const BlackEnvelope: React.FC<{ width?: number; sweepAt?: number }> = ({ width = 760, sweepAt = 0 }) => {
  const f = useCurrentFrame();
  const h = width * 0.72;
  const notch = width * 0.085;
  const sx = ip(f, [sweepAt, sweepAt + 34], [-40, 140]);
  const mask = `radial-gradient(circle ${notch}px at ${width}px ${h * 0.32}px, transparent ${notch - 0.5}px, #000 ${notch}px)`;
  return (
    <div style={{ position: "relative", width, height: h, filter: "drop-shadow(0 40px 50px rgba(0,0,0,0.7)) drop-shadow(0 8px 14px rgba(0,0,0,0.5))" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: width * 0.012,
          background: "linear-gradient(140deg, #2A2A2E 0%, #17171A 45%, #0C0C0D 100%)",
          boxShadow: "inset 0 2px 0 rgba(255,255,255,0.12), inset 0 -3px 0 rgba(0,0,0,0.5), inset 2px 0 0 rgba(255,255,255,0.05)",
          WebkitMaskImage: mask,
          maskImage: mask,
          overflow: "hidden",
        }}
      >
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.18 }}>
          <defs>
            <pattern id="mk-linen" width={4} height={4} patternUnits="userSpaceOnUse">
              <path d="M0 0 L4 0 M0 2 L4 2" stroke="#000" strokeWidth={0.7} />
              <path d="M0 0 L0 4 M2 0 L2 4" stroke="#3A3A3E" strokeWidth={0.5} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#mk-linen)" />
        </svg>
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, transparent ${sx - 14}%, rgba(255,255,255,0.12) ${sx}%, transparent ${sx + 14}%)` }} />
        <div style={{ position: "absolute", left: width * 0.3, right: 0, top: h * 0.12, display: "flex", flexDirection: "column", alignItems: "center", gap: width * 0.01 }}>
          <Img src={staticFile("brand/monke/logo.png")} style={{ width: width * 0.34 }} />
          <div style={{ fontFamily: mkFonts.script, fontSize: width * 0.07, color: MK.white, lineHeight: 1.05, textAlign: "center", marginTop: width * 0.01 }}>
            Подарочный
            <br />
            сертификат
          </div>
        </div>
      </div>
    </div>
  );
};

// Their real certificate; the "Кому" field is handwritten in at `fillAt`.
export const MonkeCert: React.FC<{ width: number; fillAt?: number; to?: string }> = ({ width, fillAt = 99999, to = "Самому стильному" }) => {
  const f = useCurrentFrame();
  const s = width / 1490;
  const p = ip(f, [fillAt, fillAt + 22], [0, 100], (t) => t);
  const sx = ip(f, [fillAt - 24, fillAt + 10], [-30, 130]);
  return (
    <div style={{ position: "relative", width, height: (width * 1055) / 1490, borderRadius: 14 * s, overflow: "hidden", boxShadow: "0 30px 60px rgba(0,0,0,0.65), 0 4px 10px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.06)" }}>
      <Img src={staticFile("brand/monke/certificate.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, transparent ${sx - 12}%, rgba(255,255,255,0.10) ${sx}%, transparent ${sx + 12}%)` }} />
      <div
        style={{
          position: "absolute",
          left: 920 * s,
          top: 419 * s,
          height: 68 * s,
          display: "flex",
          alignItems: "center",
          fontFamily: mkFonts.pen,
          fontSize: 64 * s,
          color: MK.pen,
          whiteSpace: "nowrap",
          clipPath: `inset(-40% ${100 - p}% -40% 0)`,
        }}
      >
        {to}
      </div>
    </div>
  );
};

// Red satin bow (two loops, knot, tails), same construction as the gold one in the SENSES film.
export const RedBow: React.FC<{ size: number; p: number; sway?: number }> = ({ size, p, sway = 0 }) => {
  const sc = Math.max(0.001, p);
  const tails = Math.min(1, Math.max(0.001, p * 1.15));
  return (
    <svg width={size} height={size * 0.75} viewBox="-130 -110 260 195" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="rbow-l" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF8A86" />
          <stop offset="0.35" stopColor="#E3202B" />
          <stop offset="1" stopColor="#7A0610" />
        </linearGradient>
        <linearGradient id="rbow-r" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF6B6B" />
          <stop offset="0.5" stopColor="#C5121E" />
          <stop offset="1" stopColor="#5E040C" />
        </linearGradient>
        <filter id="rbow-sh">
          <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#000" floodOpacity="0.6" />
        </filter>
      </defs>
      <g filter="url(#rbow-sh)">
        <g transform={`rotate(${sway}) scale(${tails} ${Math.min(1.08, tails)})`}>
          <path d="M-8,6 C-30,40 -48,62 -62,84 L-38,74 L-26,92 C-18,62 -10,36 -2,10 Z" fill="url(#rbow-r)" />
          <path d="M8,6 C30,40 48,62 62,84 L38,74 L26,92 C18,62 10,36 2,10 Z" fill="url(#rbow-l)" />
        </g>
        <g transform={`scale(${sc} ${0.92 + 0.08 * sc})`}>
          <path d="M-4,0 C-40,-96 -128,-86 -118,-22 C-112,14 -54,18 -4,6 Z" fill="url(#rbow-l)" />
          <path d="M-14,-4 C-44,-60 -96,-62 -98,-28 C-96,-8 -60,-4 -20,0 Z" fill="#5A0008" opacity={0.4} />
          <path d="M4,0 C40,-96 128,-86 118,-22 C112,14 54,18 4,6 Z" fill="url(#rbow-r)" />
          <path d="M14,-4 C44,-60 96,-62 98,-28 C96,-8 60,-4 20,0 Z" fill="#3E0006" opacity={0.4} />
          <path d="M-12,-8 C-40,-74 -104,-74 -110,-34" fill="none" stroke="#FFE0DC" strokeWidth={5} strokeLinecap="round" opacity={0.45} />
          <path d="M12,-8 C40,-74 104,-74 110,-34" fill="none" stroke="#FFE0DC" strokeWidth={4} strokeLinecap="round" opacity={0.3} />
        </g>
        <rect x={-17} y={-17} width={34} height={30} rx={9} fill="#B0101B" transform={`scale(${Math.min(1, sc * 1.5)})`} />
        <rect x={-10} y={-14} width={8} height={24} rx={4} fill="#FF9A94" opacity={0.6} transform={`scale(${Math.min(1, sc * 1.5)})`} />
      </g>
    </svg>
  );
};

// Brand glyphs for the CTA.
export const IgGlyph: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
    <rect x={3} y={3} width={18} height={18} rx={5.2} />
    <circle cx={12} cy={12} r={4.2} />
    <circle cx={17.4} cy={6.6} r={1.1} fill={color} stroke="none" />
  </svg>
);
export const WaGlyph: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.9L2.3 21.7l4.8-1.3A9.8 9.8 0 1 0 12 2.2z" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <path
      d="M8.6 7.3c.3-.6.6-.6.9-.6h.6c.2 0 .5 0 .7.5l.9 2.1c.1.3 0 .5-.1.7l-.6.7c-.2.2-.2.4 0 .7.6 1 1.4 1.8 2.4 2.4.3.2.5.2.7 0l.7-.8c.2-.2.4-.3.7-.1l2 1c.3.1.4.3.4.6 0 .7-.3 1.5-.9 1.9-.7.5-1.6.6-2.4.4-2.7-.8-5-3-5.9-5.6-.3-.9-.2-1.8.3-2.4z"
      fill={color}
    />
  </svg>
);
export const PinGlyph: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z" fill={color} />
  </svg>
);
