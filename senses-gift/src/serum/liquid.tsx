import { colors } from "../theme";

// "Gooey" SVG filter: blur + alpha threshold, so nearby circles fuse like liquid.
// Each scene needs its own id because overlapping scenes share one document.
export const GooFilter: React.FC<{ id: string; blur?: number }> = ({ id, blur = 16 }) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={-200} y={-200} width={1480} height={2320}>
    <feGaussianBlur in="SourceGraphic" stdDeviation={blur} />
    <feColorMatrix mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 36 -16" />
  </filter>
);

// Serum gradient used by all liquid shapes.
export const SerumGradient: React.FC<{ id: string }> = ({ id }) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={100} y1={300} x2={980} y2={1700}>
    <stop offset="0" stopColor={colors.butter} />
    <stop offset="0.55" stopColor="#F0A267" />
    <stop offset="1" stopColor={colors.coral} />
  </linearGradient>
);

export const teardrop = (cx: number, cy: number, r: number) =>
  `M${cx},${cy - r * 2.1} C${cx + r * 0.25},${cy - r * 1.2} ${cx + r},${cy - r * 0.6} ${cx + r},${cy} ` +
  `A${r},${r} 0 1 1 ${cx - r},${cy} C${cx - r},${cy - r * 0.6} ${cx - r * 0.25},${cy - r * 1.2} ${cx},${cy - r * 2.1} Z`;
