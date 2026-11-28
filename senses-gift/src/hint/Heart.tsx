export const HEART = "M0,8 C-14,-10 -34,2 -22,20 L0,40 L22,20 C34,2 14,-10 0,8 Z";

export const Heart: React.FC<{ size: number; color: string; style?: React.CSSProperties }> = ({ size, color, style }) => (
  <svg width={size} height={size} viewBox="-36 -14 72 60" style={style}>
    <path d={HEART} fill={color} />
  </svg>
);
