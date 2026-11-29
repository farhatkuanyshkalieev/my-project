import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Certificate } from "../components/Certificate";
import { Marquee, PopWord, SceneFrame, fitSize } from "../components/Kit";
import { colors, easeBack, easeInOut, easeOut, fonts, ip, tones } from "../theme";
import { Heart } from "./Heart";

// A (generic, unbranded) messenger on a floating phone. Every message lands on a beat.
// Local frames: him 30, her 60 (typed in the input 45–60), him 90, her card 120 (typed 105–120),
// heart 150, reply 165; 180–240 the card lifts out of the chat and flies to centre.
type Msg = { at: number; me: boolean; text?: string; card?: boolean; h: number };
const MSGS: Msg[] = [
  { at: 30, me: false, text: "Что тебе подарить на Новый год?", h: 150 },
  { at: 60, me: true, text: "Ничего не надо", h: 100 },
  { at: 90, me: false, text: "Ну серьёзно", h: 100 },
  { at: 120, me: true, card: true, text: "Вот. Это намёк", h: 330 },
  { at: 165, me: false, text: "Понял. Уже заказываю", h: 100 },
];
const ECHO: [number, string, string][] = [
  [30, "ПОДАРИТЬ?", colors.wine],
  [60, "НИЧЕГО", colors.wine],
  [90, "СЕРЬЁЗНО?", colors.wine],
  [120, "НАМЁК", colors.coralDeep],
  [165, "ПОНЯЛ!", colors.wine],
];
const TYPING_HIM: [number, number][] = [[15, 30], [75, 90], [150, 165]];
const TYPING_ME: [number, number, string][] = [[45, 60, "Ничего не надо"], [105, 120, "Вот. Это намёк"]];

const Dots: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ display: "flex", gap: 10, padding: "26px 30px", background: "#fff", borderRadius: 34, borderBottomLeftRadius: 8, width: "fit-content" }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ width: 14, height: 14, borderRadius: 7, background: colors.ink, opacity: 0.55, translate: `0px ${Math.sin(f * 0.5 - i * 0.9) * 6}px` }} />
    ))}
  </div>
);

export const ChatScene: React.FC = () => {
  const f = useCurrentFrame();
  const phoneIn = ip(f, [0, 12], [1400, 0], easeOut);
  const lift = ip(f, [180, 240], [0, 1], easeInOut);
  const echo = [...ECHO].reverse().find(([at]) => f >= at);
  const himTyping = TYPING_HIM.find(([a, b]) => f >= a && f < b);
  const meTyping = TYPING_ME.find(([a, b]) => f >= a && f < b);
  const strike = ip(f, [70, 78], [0, 100], easeOut);
  return (
    <SceneFrame bg={colors.powder} enter="up">
      <Marquee text="НАМЁК" color={tones.onPowder} y={760} size={300} />
      {/* giant echo of the latest message */}
      {echo && (
        <div key={echo[1]} style={{ position: "absolute", left: 90, top: 235, opacity: 1 - lift }}>
          <div style={{ position: "relative", display: "inline-block" }}>
            <PopWord text={echo[1]} at={echo[0]} size={fitSize(echo[1], 150)} color={echo[2]} stagger={0.8} />
            {echo[1] === "НИЧЕГО" && (
              <div style={{ position: "absolute", left: -10, top: "48%", height: 16, width: `${strike + 3}%`, background: colors.coral, borderRadius: 8, rotate: "-4deg" }} />
            )}
          </div>
        </div>
      )}
      {/* phone */}
      <AbsoluteFill style={{ perspective: 1800 }}>
        <div
          style={{
            position: "absolute",
            left: 220,
            top: 410,
            width: 640,
            height: 1240,
            borderRadius: 92,
            background: colors.ink,
            boxShadow: "30px 40px 0 rgba(58,14,25,0.25)",
            translate: `0px ${phoneIn + lift * 120}px`,
            rotate: `y ${-8 + Math.sin(f * 0.04) * 4}deg`,
            scale: String(1 - lift * 0.12),
            opacity: 1 - ip(f, [200, 236], [0, 1]),
          }}
        >
          <div style={{ position: "absolute", inset: 18, borderRadius: 76, background: colors.cream, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ position: "absolute", top: 18, left: "50%", translate: "-50% 0", width: 150, height: 36, borderRadius: 18, background: colors.ink }} />
            {/* header */}
            <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "78px 36px 22px", borderBottom: "2px solid rgba(31,23,22,0.08)" }}>
              <div style={{ width: 84, height: 84, borderRadius: 42, background: colors.coral, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fonts.display, fontWeight: 700, fontSize: 36, color: colors.cream }}>Л</div>
              <div>
                <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 32, color: colors.ink, display: "flex", alignItems: "center", gap: 10 }}>
                  Любимый <Heart size={30} color={colors.coral} />
                </div>
                <div style={{ fontFamily: himTyping ? fonts.serif : fonts.sans, fontStyle: himTyping ? "italic" : "normal", fontSize: 26, color: himTyping ? colors.coralDeep : "#8A7A70" }}>
                  {himTyping ? "печатает…" : "в сети"}
                </div>
              </div>
            </div>
            {/* messages, anchored to the bottom like a real chat */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "0 26px 16px", overflow: "hidden" }}>
              {MSGS.map((m) => {
                if (f < m.at) return null;
                const p = ip(f, [m.at, m.at + 8], [0, 1], easeBack);
                const isCard = m.card;
                return (
                  <div key={m.at} style={{ height: ip(f, [m.at, m.at + 6], [0, m.h], easeOut), display: "flex", justifyContent: m.me ? "flex-end" : "flex-start", alignItems: "flex-end", flexShrink: 0 }}>
                    <div
                      style={{
                        position: "relative",
                        maxWidth: 440,
                        padding: isCard ? 14 : "22px 30px",
                        borderRadius: 34,
                        [m.me ? "borderBottomRightRadius" : "borderBottomLeftRadius"]: 8,
                        background: m.me ? colors.wine : "#fff",
                        color: m.me ? colors.cream : colors.ink,
                        fontFamily: fonts.sans,
                        fontWeight: 500,
                        fontSize: 34,
                        lineHeight: 1.3,
                        scale: String(p),
                        transformOrigin: m.me ? "bottom right" : "bottom left",
                        marginBottom: 14,
                      }}
                    >
                      {isCard && (
                        <div style={{ opacity: 1 - ip(f, [180, 184], [0, 1]), marginBottom: 12 }}>
                          <Certificate width={392} />
                        </div>
                      )}
                      <div style={{ padding: isCard ? "0 14px 6px" : 0 }}>{m.text}</div>
                      {isCard && f >= 150 && (
                        <div style={{ position: "absolute", left: -26, bottom: -18, background: "#fff", borderRadius: 30, padding: "8px 12px", boxShadow: "0 4px 12px rgba(0,0,0,0.12)", scale: String(ip(f, [150, 158], [0, 1], easeBack)) }}>
                          <Heart size={34} color={colors.coral} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {himTyping && <div style={{ marginBottom: 14 }}><Dots f={f} /></div>}
            </div>
            {/* input bar */}
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 22px 40px" }}>
              <div style={{ flex: 1, height: 76, borderRadius: 38, background: "#EFE5D8", display: "flex", alignItems: "center", padding: "0 28px", fontFamily: fonts.sans, fontSize: 30, color: meTyping ? colors.ink : "#9C8C80", whiteSpace: "nowrap", overflow: "hidden" }}>
                {meTyping ? meTyping[2].slice(0, Math.ceil(ip(f, [meTyping[0], meTyping[1] - 2], [0, meTyping[2].length], (t) => t))) + (f % 10 < 5 ? "|" : " ") : "Сообщение"}
              </div>
              <div style={{ width: 76, height: 76, borderRadius: 38, background: colors.wine, display: "flex", alignItems: "center", justifyContent: "center", scale: String(TYPING_ME.some(([, b]) => f >= b && f < b + 4) ? 0.85 : 1) }}>
                <svg width={34} height={34} viewBox="0 0 24 24"><path d="M4 12 L20 4 L14 20 L11 13 Z" fill={colors.cream} /></svg>
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      {/* the certificate leaves the chat and flies to the centre */}
      {f >= 180 && (
        <AbsoluteFill style={{ perspective: 1600 }}>
          <div
            style={{
              position: "absolute",
              left: 540,
              top: 1010,
              translate: `${ip(f, [180, 240], [CARD_FROM.x - 540, 0], easeInOut) - 430}px ${ip(f, [180, 240], [CARD_FROM.y - 1010, 0], easeInOut) - 260}px`,
              scale: String(ip(f, [180, 240], [392 / 860, 1], easeInOut)),
              rotate: `y ${ip(f, [180, 215, 240], [0, -25, 0], easeInOut)}deg`,
            }}
          >
            <Certificate />
          </div>
        </AbsoluteFill>
      )}
    </SceneFrame>
  );
};

// Screen-space centre of the card inside its chat bubble at frame 180 (measured from a still).
export const CARD_FROM = { x: 645, y: 1180 };
