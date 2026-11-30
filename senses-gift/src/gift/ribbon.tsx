// A satin ribbon rendered as a real twisting band: a centre-line spline, a twist angle along it,
// width = |cos(twist)| (so it pinches where it turns edge-on), face/back shading with a specular
// streak, and a soft cast shadow. Optional depth split lets the same ribbon weave in front of and
// behind other layers (text, envelope).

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

// Colours are mixed numerically (mixing the "rgb()" output again would not parse).
type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const lerp = (A: RGB, B: RGB, t: number): RGB => {
  const k = Math.min(1, Math.max(0, t));
  return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
};
const css = (c: RGB) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
export const mix = (a: string, b: string, t: number) => css(lerp(hex(a), hex(b), t));

export const SATIN = { deep: "#7E5D2C", mid: "#C59E5E", light: "#E2C48A", spec: "#FFF4D8" };

type Opts = {
  width: number;
  twist: (u: number) => number; // radians along the ribbon, u in [0,1]
  from?: number; // visible portion
  to?: number;
  depth?: (u: number) => number; // >= 0 front, < 0 back
  layer?: "front" | "back" | "all";
  colors?: typeof SATIN;
};

export const RibbonPolys: React.FC<{ path: P[] } & Opts & { shadow?: boolean; id: string }> = ({
  path,
  width,
  twist,
  from = 0,
  to = 1,
  depth,
  layer = "all",
  colors = SATIN,
  shadow = true,
  id,
}) => {
  const n = path.length;
  const i0 = Math.floor(from * (n - 1));
  const i1 = Math.ceil(to * (n - 1));
  const segs: { d: string; fill: string }[] = [];
  const edge = (i: number) => {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = Math.hypot(dx, dy) || 1;
    const u = i / (n - 1);
    const c = Math.cos(twist(u));
    const hw = (width / 2) * Math.max(Math.abs(c), 0.07);
    return { nx: (-dy / L) * hw, ny: (dx / L) * hw, c, u };
  };
  for (let i = Math.max(0, i0); i < Math.min(n - 1, i1); i++) {
    const A = edge(i);
    const B = edge(i + 1);
    const u = (A.u + B.u) / 2;
    if (depth && layer !== "all") {
      const front = depth(u) >= 0;
      if ((layer === "front") !== front) continue;
    }
    const p = path[i];
    const q = path[i + 1];
    const c = (A.c + B.c) / 2;
    const s = Math.abs(c);
    const sm = Math.min(1, s / 0.55);
    let rgb = lerp(hex(colors.deep), hex(colors.mid), sm * sm * (3 - 2 * sm));
    if (s > 0.7) rgb = lerp(rgb, hex(colors.light), (s - 0.7) / 0.3);
    if (c > 0.97) rgb = lerp(rgb, hex(colors.spec), (c - 0.97) / 0.03); // satin streak on the face
    if (c < 0) rgb = lerp(rgb, hex(colors.deep), 0.22); // back side is a touch darker
    const fill = css(rgb);
    segs.push({
      d: `M${p.x + A.nx},${p.y + A.ny} L${q.x + B.nx},${q.y + B.ny} L${q.x - B.nx},${q.y - B.ny} L${p.x - A.nx},${p.y - A.ny} Z`,
      fill,
    });
  }
  return (
    <>
      {shadow && (
        <g filter={`url(#${id}-sh)`} opacity={0.38} transform="translate(10 18)">
          <defs>
            <filter id={`${id}-sh`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="9" />
            </filter>
          </defs>
          {segs.map((s, i) => (
            <path key={i} d={s.d} fill="#160000" />
          ))}
        </g>
      )}
      {segs.map((s, i) => (
        <path key={i} d={s.d} fill={s.fill} stroke={s.fill} strokeWidth={0.8} strokeLinejoin="round" />
      ))}
    </>
  );
};
