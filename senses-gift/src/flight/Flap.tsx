import { random, useCurrentFrame } from "remotion";
import { colors, fonts, ip } from "../theme";

// Split-flap ("departures board") text. Each tile shuffles random letters, then lands on its
// character at `at + 8 + i * stagger`. Spaces stay blank tiles.
const POOL = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ0123456789";

export const Flap: React.FC<{
  text: string;
  at: number;
  size: number;
  color?: string;
  tile?: string;
  stagger?: number;
  gap?: number;
  hideEmpty?: boolean;
}> = ({ text, at, size, color = colors.butter, tile = "#2A201E", stagger = 1.2, gap = 6, hideEmpty = false }) => {
  const f = useCurrentFrame();
  const w = size * 0.82;
  const h = size * 1.28;
  return (
    <div style={{ display: "flex", gap }}>
      {text.split("").map((ch, i) => {
        const settle = at + 8 + i * stagger;
        const started = f >= at;
        const done = f >= settle;
        const blank = ch === " ";
        const shown = done ? ch : started && !blank ? POOL[Math.floor(random(`${text}${i}${Math.floor(f / 2)}`) * POOL.length)] : "";
        const flip = started && !done && !blank ? (f % 2) / 2 : 0;
        if (hideEmpty && blank) return <div key={i} style={{ width: w * 0.5 }} />;
        return (
          <div
            key={i}
            style={{
              position: "relative",
              width: w,
              height: h,
              borderRadius: size * 0.12,
              background: tile,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              opacity: started || done ? 1 : 0.35,
            }}
          >
            <span style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: size, lineHeight: 1, color, scale: `1 ${1 - flip * 0.6}`, opacity: blank ? 0 : 1 }}>{shown}</span>
            <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: Math.max(2, size * 0.04), background: "rgba(0,0,0,0.55)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "50%", background: "rgba(255,255,255,0.04)" }} />
            {done && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: ip(f, [settle, settle + 4], [0.25, 0]) }} />}
          </div>
        );
      })}
    </div>
  );
};

export const Plane: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="-12 -12 24 24">
    <path d="M11 0 L-3 -2 L-7 -9 L-9 -9 L-6 -2 L-10 -1.5 L-11 -4 L-12 -4 L-11 0 L-12 4 L-11 4 L-10 1.5 L-6 2 L-9 9 L-7 9 L-3 2 Z" fill={color} />
  </svg>
);
