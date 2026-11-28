import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Certificate } from "../components/Certificate";
import { SceneFrame } from "../components/Kit";
import { colors, easeBack, easeInOut, easeOut, fonts, ip } from "../theme";
import { Plane } from "./Flap";

// Boarding pass. Local frames: slides in 0–14, fields every 15 frames from 30, plane on the route 45–75,
// barcode prints 105–120, "ПОДАРОК" stamp slams at 135, pass flips 165–180 → back side is the certificate.
const FIELDS: [string, string][] = [
  ["ПАССАЖИР", "Самая красивая"],
  ["РЕЙС", "SN 01"],
  ["ГЕЙТ", "Кабинет 3"],
  ["МЕСТО", "Кресло косметолога"],
  ["ВЫЛЕТ", "Когда удобно"],
  ["КЛАСС", "Бизнес-уход"],
];
const FLIP = 165;

const Field: React.FC<{ label: string; value: string; at: number; f: number; wide?: boolean }> = ({ label, value, at, f, wide }) => (
  <div style={{ gridColumn: wide ? "1 / span 2" : undefined, opacity: f >= at ? 1 : 0, translate: `0px ${ip(f, [at, at + 8], [24, 0], easeOut)}px` }}>
    <div style={{ fontFamily: fonts.display, fontSize: 20, letterSpacing: 4, color: "#9C8C80" }}>{label}</div>
    <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 40, color: colors.ink, marginTop: 6 }}>{value}</div>
  </div>
);

const Barcode: React.FC<{ p: number }> = ({ p }) => {
  const bars = Array.from({ length: 46 }).map((_, i) => 3 + ((i * 7919) % 5) * 2);
  return (
    <div style={{ display: "flex", gap: 5, height: 110, alignItems: "stretch", clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }}>
      {bars.map((w, i) => <div key={i} style={{ width: w, background: colors.ink }} />)}
    </div>
  );
};

const Pass: React.FC<{ f: number }> = ({ f }) => {
  const route = ip(f, [45, 75], [0, 1], easeInOut);
  return (
    <div style={{ width: 860, borderRadius: 40, background: colors.cream, overflow: "hidden", boxShadow: "22px 28px 0 rgba(58,14,25,0.3)", position: "relative" }}>
      <div style={{ background: colors.wine, padding: "30px 44px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontFamily: fonts.display, fontWeight: 900, fontSize: 46, letterSpacing: 4, color: colors.cream }}>SENSES</div>
        <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 38, color: colors.powder }}>посадочный талон</div>
      </div>
      <div style={{ padding: "40px 44px 10px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          {[["УСТ", "Усталость"], ["СИЯ", "Сияние"]].map(([code, name], i) => (
            <div key={code} style={{ textAlign: i ? "right" : "left", opacity: f >= 30 + i * 15 ? 1 : 0, scale: String(ip(f, [30 + i * 15, 38 + i * 15], [0.6, 1], easeBack)) }}>
              <div style={{ fontFamily: fonts.display, fontWeight: 900, fontSize: 118, lineHeight: 1, color: i ? colors.coral : colors.wine }}>{code}</div>
              <div style={{ fontFamily: fonts.serif, fontStyle: "italic", fontSize: 34, color: colors.ink }}>{name}</div>
            </div>
          ))}
        </div>
        <div style={{ position: "relative", height: 70, margin: "6px 0 10px" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 34, borderTop: `4px dotted ${colors.wine}`, opacity: 0.35 }} />
          <div style={{ position: "absolute", left: 0, top: 34, width: `${route * 100}%`, borderTop: `4px dotted ${colors.wine}` }} />
          <div style={{ position: "absolute", left: `calc(${route * 100}% - 35px)`, top: 0, opacity: f >= 45 ? 1 : 0 }}>
            <Plane size={70} color={colors.wine} />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 30, columnGap: 30 }}>
          {FIELDS.map(([l, v], i) => (
            <Field key={l} label={l} value={v} at={30 + i * 15} f={f} wide={l === "МЕСТО" || l === "ПАССАЖИР"} />
          ))}
        </div>
      </div>
      {/* perforation */}
      <div style={{ position: "relative", height: 60, marginTop: 20 }}>
        <div style={{ position: "absolute", left: 40, right: 40, top: 29, borderTop: "4px dashed rgba(31,23,22,0.25)" }} />
        <div style={{ position: "absolute", left: -30, top: 0, width: 60, height: 60, borderRadius: 30, background: colors.coral }} />
        <div style={{ position: "absolute", right: -30, top: 0, width: 60, height: 60, borderRadius: 30, background: colors.coral }} />
      </div>
      <div style={{ padding: "6px 44px 40px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Barcode p={ip(f, [105, 120], [0, 1], (t) => t)} />
        <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 26, color: colors.wine, textAlign: "right" }}>
          ПОСАДКА<br />
          <span style={{ fontFamily: fonts.serif, fontStyle: "italic", fontWeight: 400, fontSize: 32 }}>открыта</span>
        </div>
      </div>
      {/* rubber stamp */}
      <div
        style={{
          position: "absolute",
          right: 80,
          bottom: 96,
          padding: "16px 30px",
          border: `8px solid ${colors.coral}`,
          borderRadius: 18,
          fontFamily: fonts.display,
          fontWeight: 900,
          fontSize: 64,
          letterSpacing: 4,
          color: colors.coral,
          rotate: "-14deg",
          opacity: f >= 135 ? 0.92 : 0,
          scale: String(ip(f, [135, 141], [2.8, 1], easeOut)),
          mixBlendMode: "multiply",
        }}
      >
        ПОДАРОК
      </div>
    </div>
  );
};

export const PassScene: React.FC = () => {
  const f = useCurrentFrame();
  const rot = ip(f, [FLIP, FLIP + 15], [0, 180], easeInOut);
  const shake = (at: number) => (f >= at && f < at + 9 ? Math.sin(f * 2.3) * ip(f, [at, at + 9], [16, 0], (t) => t) : 0);
  return (
    <SceneFrame bg={colors.coral} enter="right">
      <AbsoluteFill style={{ perspective: 2000, alignItems: "center", justifyContent: "center", translate: `${shake(135) + shake(FLIP + 15)}px 0px` }}>
        <div style={{ translate: `0px ${ip(f, [0, 14], [1500, 0], easeOut)}px`, rotate: `${ip(f, [0, 14], [8, -2], easeOut)}deg` }}>
          {rot < 90 ? (
            <div style={{ rotate: `y ${rot}deg` }}>
              <Pass f={f} />
            </div>
          ) : (
            <div style={{ rotate: `y ${rot - 180}deg`, scale: String(ip(f, [FLIP + 15, FLIP + 27], [1.08, 1], easeBack)) }}>
              <Certificate />
            </div>
          )}
        </div>
      </AbsoluteFill>
      {f >= FLIP + 15 && (
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          {[0, 1].map((k) => {
            const r = ip(f, [FLIP + 15 + k * 4, FLIP + 45 + k * 4], [0, 760]);
            return r > 0 && r < 759 ? <circle key={k} cx={540} cy={960} r={r} fill="none" stroke={k ? colors.wine : colors.cream} strokeWidth={ip(r, [0, 760], [24, 1])} /> : null;
          })}
        </svg>
      )}
    </SceneFrame>
  );
};
