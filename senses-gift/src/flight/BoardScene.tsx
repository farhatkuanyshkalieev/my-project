import { useCurrentFrame } from "remotion";
import { Line, SceneFrame } from "../components/Kit";
import { colors, easeOut, fonts, ip } from "../theme";
import { Flap } from "./Flap";

// Departures board. Rows land on beats (local 15/45/75/105); the cancelled flight is struck at 115.
const ROWS: { code: string; dest: string; gate: string; status: string; tone: "go" | "ok" | "no" }[] = [
  { code: "SN01", dest: "СИЯНИЕ", gate: "3", status: "ПОСАДКА", tone: "go" },
  { code: "SN02", dest: "ЛЁГКОСТЬ", gate: "1", status: "ВОВРЕМЯ", tone: "ok" },
  { code: "SN03", dest: "СВЕЖЕСТЬ", gate: "2", status: "ВОВРЕМЯ", tone: "ok" },
  { code: "SN04", dest: "УСТАЛОСТЬ", gate: "–", status: "ОТМЕНЁН", tone: "no" },
];

export const BoardScene: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <SceneFrame bg={colors.wine} enter="up">
      <div style={{ position: "absolute", left: 70, right: 70, top: 220 }}>
        <Line at={2}>
          <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 60, color: colors.powder }}>вылеты сегодня</div>
        </Line>
        <Line at={6}>
          <div style={{ fontFamily: fonts.display, fontWeight: 900, fontSize: 104, color: colors.cream, lineHeight: 1.05 }}>DEPARTURES</div>
        </Line>
      </div>
      <div
        style={{
          position: "absolute",
          left: 50,
          right: 50,
          top: 560,
          padding: "34px 26px",
          borderRadius: 28,
          background: colors.ink,
          boxShadow: "18px 22px 0 rgba(20,8,10,0.35)",
          translate: `0px ${ip(f, [0, 12], [120, 0], easeOut)}px`,
        }}
      >
        <div style={{ display: "flex", gap: 18, fontFamily: fonts.display, fontSize: 22, letterSpacing: 3, color: "#9C8C80", padding: "0 6px 18px" }}>
          <span style={{ width: 168 }}>РЕЙС</span>
          <span style={{ flex: 1 }}>НАПРАВЛЕНИЕ</span>
          <span style={{ width: 70 }}>ГЕЙТ</span>
        </div>
        {ROWS.map((r, i) => {
          const at = 15 + i * 30;
          const color = r.tone === "no" ? "#8C7B74" : colors.butter;
          const blink = r.tone === "go" && f > at + 20 && Math.floor(f / 8) % 2 === 0;
          return (
            <div key={r.code} style={{ position: "relative", padding: "26px 6px", borderTop: "2px solid rgba(255,255,255,0.06)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div style={{ width: 168 }}><Flap text={r.code} at={at} size={34} stagger={0.8} gap={3} color={color} /></div>
                <div style={{ flex: 1 }}><Flap text={r.dest} at={at} size={50} stagger={0.9} gap={3} color={color} /></div>
                <div style={{ width: 70 }}><Flap text={r.gate} at={at} size={50} color={color} /></div>
              </div>
              <div style={{ marginTop: 12, marginLeft: 186, display: "inline-block", padding: "6px 16px", borderRadius: 10, fontFamily: fonts.display, fontWeight: 700, fontSize: 28, letterSpacing: 3,
                background: r.tone === "go" ? (blink ? colors.coral : "transparent") : "transparent",
                color: r.tone === "go" ? (blink ? colors.cream : colors.coral) : r.tone === "no" ? colors.coral : "#9C8C80",
                border: r.tone === "go" ? `2px solid ${colors.coral}` : "2px solid transparent",
                opacity: f >= at + 14 ? 1 : 0 }}>
                {r.status}
              </div>
              {r.tone === "no" && (
                <div style={{ position: "absolute", left: 0, top: "38%", height: 8, borderRadius: 4, background: colors.coral, width: `${ip(f, [at + 20, at + 28], [0, 100], easeOut)}%`, rotate: "-2deg" }} />
              )}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, top: 1530 }}>
        <Line at={122}>
          <div style={{ fontFamily: fonts.display, fontSize: 40, color: colors.cream }}>
            рейс <span style={{ background: colors.coral, borderRadius: 12, padding: "0 14px", fontWeight: 700 }}>«Усталость»</span> отменён
          </div>
        </Line>
      </div>
    </SceneFrame>
  );
};
