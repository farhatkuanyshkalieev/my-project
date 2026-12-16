// A satin ribbon rendered as a lit twisting band.
//
// Geometry: a centre-line spline; along it the band's cross direction rotates around the tangent by
// a twist angle θ, so its projected width is |cos θ| (it pinches when it turns edge-on).
// Shading: the surface normal N = −n·sinθ + z·cosθ (n = in-plane normal) is lit by a key light from
// the upper left (Lambert + a tight Blinn highlight). Because N depends on the path direction too,
// highlights follow the bends of the fabric, not just the twist. The band is split into three strips
// across its width with a slight "cup", so each segment has a soft cross-gradient like real satin.
// The back of the ribbon is a matte, slightly darker material. Thin selvedge lines run along both
// edges. The cast shadow is configurable: soft and offset for a ribbon in the air, tight for a ribbon
// lying on the envelope.

export type P = { x: number; y: number };

// Uniform Catmull-Rom through control points, resampled by arc length to `n` points.
export const spline = (ctrl: P[], n = 220): P[] => {
  const raw: P[] = [];
  const pts = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      raw.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  raw.push(ctrl[ctrl.length - 1]);
  const len = [0];
  for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y));
  const total = len[len.length - 1];
  const out: P[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const d = (i / (n - 1)) * total;
    while (j < len.length - 2 && len[j + 1] < d) j++;
    const t = (d - len[j]) / Math.max(1e-6, len[j + 1] - len[j]);
    out.push({ x: raw[j].x + (raw[j + 1].x - raw[j].x) * t, y: raw[j].y + (raw[j + 1].y - raw[j].y) * t });
  }
  return out;
};

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const lerp = (A: RGB, B: RGB, t: number): RGB => {
  const k = Math.min(1, Math.max(0, t));
  return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
};
const css = (c: RGB) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
export const mix = (a: string, b: string, t: number) => css(lerp(hex(a), hex(b), t));

// Satin gold: shadow side, body, lit body, highlight; the back is a duller, darker weave.
export type Satin = { deep: string; mid: string; light: string; spec: string; back: string; under: string; edge: string };
export const SATIN: Satin = { deep: "#5A3614", mid: "#C48F4E", light: "#F0D094", spec: "#FFF7E0", back: "#946A3A", under: "#3A2408", edge: "#3E2A0E" };
// MONKE barbershop: red satin, as on their certificate.
export const SATIN_RED: Satin = { deep: "#3E0007", mid: "#C3121F", light: "#FF4B4F", spec: "#FFE3DF", back: "#8C0B14", under: "#2A0004", edge: "#3A0006" };

export type Shadow = { dx: number; dy: number; blur: number; opacity: number };
export const AIR: Shadow = { dx: 14, dy: 26, blur: 12, opacity: 0.42 };
export const CONTACT: Shadow = { dx: 3, dy: 5, blur: 2.5, opacity: 0.55 };

const norm3 = (v: number[]) => {
  const m = Math.hypot(v[0], v[1], v[2]) || 1;
  return v.map((x) => x / m);
};
const L = norm3([-0.3, -0.45, 0.84]); // soft key from the upper left, slightly frontal
const H = norm3([L[0], L[1], L[2] + 1]);

const shade = (nx: number, ny: number, th: number, cup: number, S: Satin = SATIN): string => {
  const s = Math.sin(th);
  const c = Math.cos(th);
  // surface normal (perpendicular to the tangent and the twisted cross direction), cupped across the width
  let N = norm3([-nx * s + nx * c * cup, -ny * s + ny * c * cup, c + s * cup]);
  const back = N[2] < 0;
  if (back) N = N.map((v) => -v);
  const diff = Math.max(0, N[0] * L[0] + N[1] * L[1] + N[2] * L[2]);
  const nh = Math.max(0, N[0] * H[0] + N[1] * H[1] + N[2] * H[2]);
  if (back) {
    let col = lerp(hex(S.deep), hex(S.back), Math.pow(diff, 0.9));
    col = lerp(col, hex(S.light), Math.pow(nh, 12) * 0.22);
    return css(col);
  }
  let col = lerp(hex(S.deep), hex(S.mid), Math.pow(diff, 0.75));
  col = lerp(col, hex(S.light), Math.pow(diff, 3) * 0.7);
  col = lerp(col, hex(S.spec), Math.pow(nh, 36) * 0.9); // long satin sheen
  return css(col);
};

type Opts = {
  width: number;
  twist: (u: number) => number; // radians along the ribbon, u in [0,1]
  from?: number;
  to?: number;
  depth?: (u: number) => number; // >= 0 front, < 0 back
  layer?: "front" | "back" | "all";
  shadow?: Shadow | false;
  paint?: "both" | "shadow" | "ribbon"; // split shadow and fabric into separate layers (for weaving)
  satin?: Satin;
};

export const RibbonPolys: React.FC<{ path: P[] } & Opts & { id: string }> = ({
  path,
  width,
  twist,
  from = 0,
  to = 1,
  depth,
  layer = "all",
  shadow = AIR,
  paint = "both",
  satin = SATIN,
  id,
}) => {
  const n = path.length;
  const i0 = Math.max(0, Math.floor(from * (n - 1)));
  const i1 = Math.min(n - 1, Math.ceil(to * (n - 1)));
  if (i1 - i0 < 1) return null;
  const fr = (i: number) => {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    const u = i / (n - 1);
    const th = twist(u);
    // soft fabric: the width breathes very slightly along the length; never thinner than its thickness
    const ripple = 1 + 0.025 * Math.sin(u * 37 + th * 0.7);
    const hw = Math.max((width / 2) * Math.abs(Math.cos(th)) * ripple, 2.2);
    return { p: path[i], nx: -dy / l, ny: dx / l, th, hw, u };
  };
  const F = Array.from({ length: i1 - i0 + 1 }, (_, k) => fr(i0 + k));
  const quads: { d: string; g: [number, number, number, number]; stops: string[] }[] = [];
  const shadows: string[] = [];
  const edgeA: string[] = [];
  const edgeB: string[] = [];
  const CROSS = [-1, -0.5, 0, 0.5, 1];
  for (let k = 0; k < F.length - 1; k++) {
    const A = F[k];
    const B = F[k + 1];
    const u = (A.u + B.u) / 2;
    if (depth && layer !== "all") {
      const front = depth(u) >= 0;
      if ((layer === "front") !== front) continue;
    }
    // extend each segment a hair along the tangent so neighbours overlap (no hairline seams)
    const tx = B.p.x - A.p.x;
    const ty = B.p.y - A.p.y;
    const tl = Math.hypot(tx, ty) || 1;
    const ex = (tx / tl) * 0.8;
    const ey = (ty / tl) * 0.8;
    const at = (Fm: typeof A, c: number, e: number) => ({ x: Fm.p.x + Fm.nx * Fm.hw * c + ex * e, y: Fm.p.y + Fm.ny * Fm.hw * c + ey * e });
    const a0 = at(A, -1, -1);
    const a1 = at(A, 1, -1);
    const b0 = at(B, -1, 1);
    const b1 = at(B, 1, 1);
    const nx = (A.nx + B.nx) / 2;
    const ny = (A.ny + B.ny) / 2;
    const th = (A.th + B.th) / 2;
    const mx = (A.p.x + B.p.x) / 2;
    const my = (A.p.y + B.p.y) / 2;
    const hw = (A.hw + B.hw) / 2;
    quads.push({
      d: `M${a0.x},${a0.y} L${b0.x},${b0.y} L${b1.x},${b1.y} L${a1.x},${a1.y} Z`,
      g: [mx - nx * hw, my - ny * hw, mx + nx * hw, my + ny * hw],
      stops: CROSS.map((c) => shade(nx, ny, th, c * 0.42, satin)),
    });
    shadows.push(`M${a0.x},${a0.y} L${b0.x},${b0.y} L${b1.x},${b1.y} L${a1.x},${a1.y} Z`);
    edgeA.push(`M${a0.x},${a0.y} L${b0.x},${b0.y}`);
    edgeB.push(`M${a1.x},${a1.y} L${b1.x},${b1.y}`);
  }
  return (
    <>
      {shadow && paint !== "ribbon" && (
        <g opacity={shadow.opacity} transform={`translate(${shadow.dx} ${shadow.dy})`} filter={`url(#${id}-sh)`}>
          <defs>
            <filter id={`${id}-sh`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation={shadow.blur} />
            </filter>
          </defs>
          <path d={shadows.join(" ")} fill="#140000" />
        </g>
      )}
      {paint !== "shadow" && (
      <>
      {/* thickness: a darker under-edge peeking out below the face, like the cut edge of satin */}
      <path d={shadows.join(" ")} fill={satin.under} transform="translate(0 2.2)" />
      <defs>
        {quads.map((q, i) => (
          <linearGradient key={i} id={`${id}-g${i}`} gradientUnits="userSpaceOnUse" x1={q.g[0]} y1={q.g[1]} x2={q.g[2]} y2={q.g[3]}>
            {q.stops.map((c, j) => (
              <stop key={j} offset={j / (q.stops.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        ))}
      </defs>
      {quads.map((q, i) => (
        <path key={i} d={q.d} fill={`url(#${id}-g${i})`} />
      ))}
      <path d={edgeA.join(" ")} stroke={satin.edge} strokeWidth={1} strokeOpacity={0.3} fill="none" />
      <path d={edgeB.join(" ")} stroke={satin.edge} strokeWidth={1} strokeOpacity={0.3} fill="none" />
      </>
      )}
    </>
  );
};

// Damped spring 0 → 1 with overshoot, for things that settle (bows, tags, tension).
export const spring = (t: number, freq = 0.42, decay = 6) => (t <= 0 ? 0 : 1 - Math.exp(-t / decay) * Math.cos(t * freq));
// Damped oscillation around 0 (swing).
export const sway = (t: number, amp: number, freq = 0.22, decay = 22) => (t <= 0 ? 0 : amp * Math.exp(-t / decay) * Math.sin(t * freq));
