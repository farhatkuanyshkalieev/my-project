import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from "remotion";
import { easeBack, easeOut, fonts, ip } from "../theme";

// SENSES New Year palette: client's burgundy for all holiday content, gold foil, ivory card stock.
export const NY = {
  burgundy: "#4B0404",
  burgundyDeep: "#2A0101",
  burgundyLift: "#6E0B0E",
  envelope: "#8E1A20", // their sleeve: deeper red with a saffiano grain
  gold: "#D6B87C",
  goldLight: "#F3E2B8",
  goldDeep: "#8C6A35",
  ivory: "#F7F2E6",
  ink: "#3B2A22",
  penInk: "#5A0A0E",
};

export const BEAT = 20; // 90 BPM at 30 fps

// Burgundy velvet: radial light falloff, fine fibre noise, and a slow sheen moving across the nap.
export const Velvet: React.FC<{ light?: [number, number] }> = ({ light = [540, 700] }) => {
  const f = useCurrentFrame();
  const sheen = -600 + ((f * 3) % 2400);
  return (
    <AbsoluteFill style={{ background: NY.burgundyDeep }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 900px 1300px at ${light[0]}px ${light[1]}px, ${NY.burgundyLift} 0%, ${NY.burgundy} 45%, ${NY.burgundyDeep} 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `linear-gradient(115deg, transparent ${sheen - 300}px, rgba(255,170,150,0.06) ${sheen}px, transparent ${sheen + 300}px)`,
        }}
      />
      <AbsoluteFill style={{ opacity: 0.16, mixBlendMode: "overlay" }}>
        <svg width="100%" height="100%">
          <filter id="velvet-fibre">
            <feTurbulence type="fractalNoise" baseFrequency="1.6 0.35" numOctaves={2} seed={3} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#velvet-fibre)" />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45) 100%)" }} />
    </AbsoluteFill>
  );
};

// Luxury title: letters fade in while tracking tightens (no bounce, no blur).
export const TrackIn: React.FC<{
  text: string;
  at: number;
  size: number;
  color?: string;
  weight?: number;
  dur?: number;
  out?: number;
  font?: string;
  track?: number; // starting letter-spacing (em); long lines start tighter so they never leave the safe area
  style?: React.CSSProperties;
}> = ({ text, at, size, color = NY.ivory, weight = 500, dur = 26, out, font = fonts.title, track = 0.32, style }) => {
  const f = useCurrentFrame();
  const o = ip(f, [at, at + dur * 0.7], [0, 1], easeOut) * (out === undefined ? 1 : ip(f, [out, out + 12], [1, 0]));
  return (
    <div
      style={{
        fontFamily: font,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 1.04,
        color,
        whiteSpace: "nowrap",
        letterSpacing: `${ip(f, [at, at + dur], [track, 0.04], easeOut)}em`,
        opacity: o,
        translate: `0px ${ip(f, [at, at + dur], [size * 0.18, 0], easeOut) + (out === undefined ? 0 : ip(f, [out, out + 12], [0, -size * 0.2]))}px`,
        ...style,
      }}
    >
      {text}
    </div>
  );
};

export const Caps: React.FC<{ text: string; at: number; size?: number; color?: string; style?: React.CSSProperties }> = ({
  text,
  at,
  size = 24,
  color = NY.goldLight,
  style,
}) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: fonts.sans,
        fontWeight: 400,
        fontSize: size,
        letterSpacing: `${ip(f, [at, at + 30], [0.5, 0.24])}em`,
        color,
        opacity: ip(f, [at, at + 18], [0, 1]),
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {text}
    </div>
  );
};

// Anything masked by a PNG, filled with moving gold foil (the sheen sweeps every `period` frames).
export const Foil: React.FC<{ src: string; width: number; height: number; sweepAt?: number; style?: React.CSSProperties }> = ({
  src,
  width,
  height,
  sweepAt = 0,
  style,
}) => {
  const f = useCurrentFrame();
  const x = ip(f, [sweepAt, sweepAt + 40], [-60, 160]);
  const url = `url(${staticFile(src)})`;
  return (
    <div
      style={{
        width,
        height,
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskSize: "100% 100%",
        maskSize: "100% 100%",
        background: `linear-gradient(105deg, ${NY.goldDeep} 0%, ${NY.gold} 30%, ${NY.goldLight} ${x - 6}%, #FFF8E4 ${x}%, ${NY.goldLight} ${x + 6}%, ${NY.gold} 70%, ${NY.goldDeep} 100%)`,
        ...style,
      }}
    />
  );
};

// SENSES monogram: a leaf (rounded top-left and bottom-right corners) with the brand "S".
export const Monogram: React.FC<{ size: number; sweepAt?: number; color?: "foil" | string }> = ({ size, sweepAt = 0, color = "foil" }) => {
  const f = useCurrentFrame();
  const r = size * 0.42;
  const s = size;
  const leaf = `M${r},0 L${s},0 L${s},${s - r} Q${s},${s} ${s - r},${s} L0,${s} L0,${r} Q0,0 ${r},0 Z`;
  const x = ip(f, [sweepAt, sweepAt + 40], [-0.6, 1.6]);
  const gid = `mono-${Math.round(size)}`;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox={`${-s * 0.06} ${-s * 0.06} ${s * 1.12} ${s * 1.12}`} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="0.3">
            <stop offset={0} stopColor={NY.goldDeep} />
            <stop offset={Math.max(0, x - 0.12)} stopColor={NY.gold} />
            <stop offset={Math.min(1, Math.max(0, x))} stopColor="#FFF8E4" />
            <stop offset={Math.min(1, x + 0.12)} stopColor={NY.gold} />
            <stop offset={1} stopColor={NY.goldDeep} />
          </linearGradient>
        </defs>
        <path d={leaf} fill="none" stroke={color === "foil" ? `url(#${gid})` : color} strokeWidth={s * 0.045} strokeLinejoin="round" />
      </svg>
      {color === "foil" ? (
        <Foil src="brand/ny/S-glyph.png" width={size * 0.42} height={size * 0.42 * (138 / 101)} sweepAt={sweepAt} style={{ position: "absolute", left: size * 0.29, top: size * 0.21 }} />
      ) : (
        <Img src={staticFile("brand/ny/S-glyph.png")} style={{ position: "absolute", left: size * 0.29, top: size * 0.21, width: size * 0.42 }} />
      )}
    </div>
  );
};

// Small wordmark at the top, like every post in their feed.
export const BrandMark: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <Img src={staticFile("brand/ny/wordmark-cream.png")} style={{ position: "absolute", top: 92, left: 540 - 130, width: 260, opacity: 0.9 * opacity }} />
);

// Their sleeve: red saffiano-grain stock, gold-foil monogram + SENSES, thumb notch on the right.
export const Envelope: React.FC<{ width?: number; sweepAt?: number; children?: React.ReactNode }> = ({ width = 860, sweepAt = 0, children }) => {
  const h = width * 0.66;
  const notch = width * 0.085;
  return (
    <div
      style={{
        position: "relative",
        width,
        height: h,
        filter: "drop-shadow(0 40px 50px rgba(10,0,0,0.55)) drop-shadow(0 8px 14px rgba(10,0,0,0.4))",
      }}
    >
      {children}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: width * 0.012,
          background: `linear-gradient(140deg, #A82730 0%, ${NY.envelope} 45%, #6C0F15 100%)`,
          boxShadow: "inset 0 2px 0 rgba(255,215,205,0.28), inset 0 -3px 0 rgba(0,0,0,0.28), inset 2px 0 0 rgba(255,215,205,0.12)",
          WebkitMaskImage: `radial-gradient(circle ${notch}px at ${width}px ${h * 0.32}px, transparent ${notch - 0.5}px, #000 ${notch}px)`,
          maskImage: `radial-gradient(circle ${notch}px at ${width}px ${h * 0.32}px, transparent ${notch - 0.5}px, #000 ${notch}px)`,
          overflow: "hidden",
        }}
      >
        <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: 0.22, mixBlendMode: "multiply" }}>
          <defs>
            <pattern id="saffiano" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0 L0 7 M3.5 0 L3.5 7" stroke="#3A0006" strokeWidth={1.1} />
              <path d="M0 0 L7 0 M0 3.5 L7 3.5" stroke="#3A0006" strokeWidth={0.6} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#saffiano)" />
        </svg>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, rgba(255,210,200,0.16), transparent 40%, rgba(0,0,0,0.18))" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.2, display: "flex", flexDirection: "column", alignItems: "center", gap: width * 0.03 }}>
          <Monogram size={width * 0.14} sweepAt={sweepAt} />
          <Foil src="brand/ny/senses-gold.png" width={width * 0.36} height={width * 0.36 * (135 / 700)} sweepAt={sweepAt + 6} />
        </div>
      </div>
    </div>
  );
};

// Their certificate card (ivory), with fields that can be "handwritten" in.
export const CertCard: React.FC<{ width?: number; fillAt?: number; fills?: [string, string, string] }> = ({
  width = 860,
  fillAt = 99999,
  fills = ["Вам", "любую", "31 / 12 / 2026"],
}) => {
  const f = useCurrentFrame();
  const s = width / 860;
  const h = width * 0.66;
  const field = (label: string, value: string, i: number, lineFrom: number) => {
    const at = fillAt + i * 14;
    const p = ip(f, [at, at + 16], [0, 100], (t) => t);
    return (
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14 * s, height: 70 * s }}>
        <span style={{ fontFamily: fonts.title, fontWeight: 500, fontSize: 40 * s, color: NY.ink, whiteSpace: "nowrap" }}>{label}</span>
        <div style={{ position: "relative", flex: 1, marginLeft: lineFrom * s, height: 60 * s, borderBottom: `${1.4 * s}px solid #9A8B7E` }}>
          <span
            style={{
              position: "absolute",
              left: 18 * s,
              bottom: -6 * s,
              fontFamily: fonts.serif,
              fontSize: 64 * s,
              color: NY.penInk,
              whiteSpace: "nowrap",
              clipPath: `inset(-40% ${100 - p}% -40% 0)`,
            }}
          >
            {value}
          </span>
        </div>
      </div>
    );
  };
  return (
    <div
      style={{
        position: "relative",
        width,
        height: h,
        background: `linear-gradient(170deg, #FBF8EF, ${NY.ivory} 60%, #EFE8D8)`,
        borderRadius: 6 * s,
        boxShadow: "0 30px 60px rgba(10,0,0,0.45), 0 4px 10px rgba(10,0,0,0.25)",
        padding: `${34 * s}px ${52 * s}px`,
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", right: 46 * s, top: 30 * s, fontFamily: fonts.title, fontWeight: 600, fontSize: 24 * s, color: NY.ink }}>№ 100</div>
      <Foil
        src="brand/ny/title-mask.png"
        width={700 * s}
        height={700 * s * 0.081}
        sweepAt={fillAt - 20}
        style={{ marginTop: 50 * s }}
      />
      <div style={{ marginTop: 30 * s }}>
        {field("КОМУ:", fills[0], 0, 0)}
        {field("НА СУММУ", fills[1], 1, 0)}
        {field("ДАТА ВЫДАЧИ:", fills[2], 2, 0)}
      </div>
      <div style={{ marginTop: 18 * s, fontFamily: fonts.title, fontWeight: 500, fontSize: 21 * s, color: NY.ink }}>Срок действия сертификата 3 месяца с даты продажи</div>
      <div style={{ position: "absolute", left: 52 * s, bottom: 34 * s, display: "flex", alignItems: "center", gap: 12 * s }}>
        <Monogram size={40 * s} sweepAt={fillAt} />
        <Foil src="brand/ny/wordmark-gold.png" width={220 * s} height={220 * s * (85 / 713)} sweepAt={fillAt + 4} />
      </div>
      <div style={{ position: "absolute", right: 46 * s, bottom: 30 * s, textAlign: "right", fontFamily: fonts.title, fontWeight: 500, fontSize: 21 * s, color: NY.ink, lineHeight: 1.3 }}>
        +7 777 155 35 35
        <br />
        Пр. Мангилик Ел 35, НП 12
      </div>
    </div>
  );
};

// Satin bow (two loops, knot, tails) drawn in the ribbon's gold; `p` grows it from the knot.
// p: loop growth (a spring value, may overshoot 1); sway: tail swing in degrees (inertia after the pull).
export const Bow: React.FC<{ size: number; p: number; sway?: number }> = ({ size, p, sway = 0 }) => {
  const sc = Math.max(0.001, p);
  const tails = Math.min(1, Math.max(0.001, p * 1.15));
  return (
    <svg width={size} height={size * 0.75} viewBox="-130 -110 260 195" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="bow-l" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF3D6" />
          <stop offset="0.35" stopColor="#E3C287" />
          <stop offset="1" stopColor="#8C6A35" />
        </linearGradient>
        <linearGradient id="bow-r" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7E3B6" />
          <stop offset="0.5" stopColor="#C9A464" />
          <stop offset="1" stopColor="#6E4F22" />
        </linearGradient>
        <filter id="bow-sh">
          <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#160000" floodOpacity="0.45" />
        </filter>
      </defs>
      <g filter="url(#bow-sh)">
        <g transform={`rotate(${sway}) scale(${tails} ${Math.min(1.08, tails)})`}>
          <path d="M-8,6 C-30,40 -48,62 -62,84 L-38,74 L-26,92 C-18,62 -10,36 -2,10 Z" fill="url(#bow-r)" />
          <path d="M8,6 C30,40 48,62 62,84 L38,74 L26,92 C18,62 10,36 2,10 Z" fill="url(#bow-l)" />
        </g>
        <g transform={`scale(${sc} ${0.92 + 0.08 * sc})`}>
          <path d="M-4,0 C-40,-96 -128,-86 -118,-22 C-112,14 -54,18 -4,6 Z" fill="url(#bow-l)" />
          <path d="M-14,-4 C-44,-60 -96,-62 -98,-28 C-96,-8 -60,-4 -20,0 Z" fill="#7A5A2B" opacity={0.35} />
          <path d="M4,0 C40,-96 128,-86 118,-22 C112,14 54,18 4,6 Z" fill="url(#bow-r)" />
          <path d="M14,-4 C44,-60 96,-62 98,-28 C96,-8 60,-4 20,0 Z" fill="#5A3F18" opacity={0.35} />
          <path d="M-12,-8 C-40,-74 -104,-74 -110,-34" fill="none" stroke="#FFF6DC" strokeWidth={5} strokeLinecap="round" opacity={0.45} />
          <path d="M12,-8 C40,-74 104,-74 110,-34" fill="none" stroke="#FFF6DC" strokeWidth={4} strokeLinecap="round" opacity={0.3} />
        </g>
        <rect x={-17} y={-17} width={34} height={30} rx={9} fill="#B8925A" transform={`scale(${Math.min(1, sc * 1.5)})`} />
        <rect x={-10} y={-14} width={8} height={24} rx={4} fill="#F3E2B8" opacity={0.6} transform={`scale(${Math.min(1, sc * 1.5)})`} />
      </g>
    </svg>
  );
};

// Gold leaf: small torn fragments of leaf (irregular 6–7 point outlines with a crease) drifting down,
// flipping as they fall and catching the light only when they face it.
export const GoldFlecks: React.FC<{ start: number; count?: number }> = ({ start, count = 18 }) => {
  const f = useCurrentFrame() - start;
  if (f < 0) return null;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const delay = random(`d${i}`) * 90;
        const t = f - delay;
        if (t < 0) return null;
        const x = 60 + random(`x${i}`) * 960 + Math.sin(t * 0.035 + i) * 46;
        const y = -30 + t * (1.6 + random(`v${i}`) * 1.6);
        if (y > 1960) return null;
        const spin = t * (0.05 + random(`s${i}`) * 0.07) + i;
        const face = Math.cos(spin);
        const r = 5 + random(`w${i}`) * 7;
        const n = 6 + Math.floor(random(`n${i}`) * 2);
        const pts = Array.from({ length: n })
          .map((_, k) => {
            const a = (k / n) * Math.PI * 2;
            const rr = r * (0.55 + random(`p${i}-${k}`) * 0.6);
            return `${Math.cos(a) * rr},${Math.sin(a) * rr * 0.8}`;
          })
          .join(" ");
        const lit = Math.pow(Math.max(0, face), 6);
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${random(`r${i}`) * 360 + t * 0.9}) scale(${Math.max(0.12, Math.abs(face))} 1)`} opacity={0.85}>
            <polygon points={pts} fill={face > 0 ? NY.gold : NY.goldDeep} />
            <polygon points={pts} fill="#FFF3D4" opacity={lit * 0.8} />
            <path d={`M${-r * 0.5},${-r * 0.1} L${r * 0.45},${r * 0.15}`} stroke="#8C6A35" strokeWidth={0.8} opacity={0.6} />
          </g>
        );
      })}
    </svg>
  );
};

// Quick helper to pop something in with a little overshoot.
export const popIn = (f: number, at: number, d = 14) => ip(f, [at, at + d], [0, 1], easeBack);
