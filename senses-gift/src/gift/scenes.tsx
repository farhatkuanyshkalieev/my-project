import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { easeInOut, easeOut, fonts, ip } from "../theme";
import { Bow, BrandMark, Caps, CertCard, Envelope, GoldFlecks, Monogram, NY, TrackIn, Velvet, popIn } from "./lux";
import { P, RibbonPolys, spline } from "./ribbon";

// Scene timings sit on the 90 BPM grid (1 beat = 20 frames). One gold satin ribbon runs through
// every scene: it draws the question, wraps the envelope, threads through the words, becomes the
// garland for the tags and finally ties the bow.

const fadeIn = (f: number, d = 12) => ip(f, [0, d], [0, 1], easeOut);

const yAt = (path: P[]) => (u: number) => path[Math.round(u * (path.length - 1))].y;
const xAt = (path: P[]) => (u: number) => path[Math.round(u * (path.length - 1))].x;

// ───────────────────────── 1. Hook: the ribbon circles the question ─────────────────────────
const HOOK_PATH = spline(
  [
    { x: 1260, y: 520 },
    { x: 960, y: 640 },
    { x: 540, y: 640 },
    { x: 140, y: 760 },
    { x: 110, y: 1010 },
    { x: 300, y: 1250 },
    { x: 560, y: 1290 },
    { x: 880, y: 1230 },
    { x: 1000, y: 1040 },
    { x: 860, y: 880 },
    { x: 640, y: 1150 },
    { x: 560, y: 1600 },
    { x: 540, y: 2150 },
  ],
  260,
);

export const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  const to = ip(f, [0, 62], [0, 1], Easing.bezier(0.45, 0, 0.25, 1));
  const from = ip(f, [52, 100], [0, 1], Easing.bezier(0.6, 0, 0.8, 1));
  const tw = (u: number) => u * 4.5 + f * 0.03 + 0.4;
  const y = yAt(HOOK_PATH);
  const depth = (u: number) => (y(u) > 1000 && u < 0.86 ? 1 : u >= 0.86 ? 1 : -1);
  const lift = ip(f, [78, 100], [0, -160], Easing.bezier(0.6, 0, 0.9, 0.5));
  const lines = ["НЕ ЗНАЕШЬ,", "ЧТО ПОДАРИТЬ", "НА НОВЫЙ ГОД?"];
  const ribbon = (layer: "front" | "back") => (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RibbonPolys id={`hook-${layer}`} path={HOOK_PATH} width={74} twist={tw} from={from} to={to} depth={depth} layer={layer} />
    </svg>
  );
  return (
    <AbsoluteFill>
      <Velvet light={[540, 900]} />
      <BrandMark opacity={ip(f, [6, 24], [0, 1])} />
      {ribbon("back")}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", translate: `0px ${lift}px` }}>
        {lines.map((l, i) => (
          <TrackIn key={l} text={l} at={10 + i * 9} size={96} out={80} />
        ))}
      </AbsoluteFill>
      {ribbon("front")}
    </AbsoluteFill>
  );
};

// ───────────────────────── 2. The envelope, wrapped and bowed ─────────────────────────
const ENV_W = 820;
const ENV = { x: 540 - ENV_W / 2, y: 1000 - (ENV_W * 0.66) / 2, w: ENV_W, h: ENV_W * 0.66 };
const BAND_X = ENV.x + ENV.w * 0.3;
const BAND_PATH = spline(
  [
    { x: -260, y: 420 },
    { x: 60, y: 520 },
    { x: BAND_X - 40, y: 600 },
    { x: BAND_X, y: ENV.y },
    { x: BAND_X, y: ENV.y + ENV.h },
    { x: BAND_X - 6, y: ENV.y + ENV.h + 40 },
  ],
  200,
);

const Wrapped: React.FC<{ f: number; bandTo: number; bow: number; bandOut?: number; sweepAt: number; float?: number }> = ({
  f,
  bandTo,
  bow,
  bandOut = 0,
  sweepAt,
  float = 0,
}) => {
  const tw = (u: number) => (u < 0.62 ? Math.sin(u * 8 - f * 0.1) * 0.9 + 0.25 : 0.12);
  return (
    <>
      <div style={{ position: "absolute", left: ENV.x, top: ENV.y + float }}>
        <Envelope width={ENV.w} sweepAt={sweepAt} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, translate: `0px ${float - bandOut}px`, opacity: 1 - ip(bandOut, [0, 400], [0, 1]) }}>
        <RibbonPolys id="band" path={BAND_PATH} width={70} twist={tw} to={bandTo} />
      </svg>
      <div style={{ position: "absolute", left: BAND_X - 150, top: ENV.y - 115 + float - bandOut }}>
        <Bow size={300} p={bow} />
      </div>
    </>
  );
};

export const EnvelopeScene: React.FC = () => {
  const f = useCurrentFrame();
  const float = Math.sin(f * 0.05) * 8;
  return (
    <AbsoluteFill style={{ opacity: fadeIn(f) }}>
      <Velvet light={[540, 950]} />
      <BrandMark />
      <AbsoluteFill style={{ scale: String(ip(f, [0, 120], [0.94, 1.02], (t) => t)) }}>
        <div style={{ position: "absolute", inset: 0, opacity: ip(f, [0, 20], [0, 1]), translate: `0px ${ip(f, [0, 30], [60, 0], easeOut)}px` }}>
          <Wrapped f={f} bandTo={ip(f, [4, 40], [0, 1], easeInOut)} bow={ip(f, [42, 60], [0, 1], Easing.bezier(0.34, 1.7, 0.64, 1))} sweepAt={66} float={float} />
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1400, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <Caps text="ПОДАРИ ТО," at={40} size={26} />
        <TrackIn text="ЧТО ХОЧЕТСЯ КАЖДОЙ" at={48} size={70} />
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── 3. Untie, slide the card out, handwrite it ─────────────────────────
export const CardScene: React.FC = () => {
  const f = useCurrentFrame();
  const slide = ip(f, [12, 34], [0, 640], Easing.bezier(0.5, 0, 0.2, 1));
  const lifted = f >= 34;
  const k = ip(f, [34, 58], [0, 1], easeInOut);
  const envDrop = ip(f, [30, 64], [0, 560], Easing.bezier(0.5, 0, 0.6, 1));
  const cardW = 780 + 80 * k;
  return (
    <AbsoluteFill>
      <Velvet light={[540, 950]} />
      <BrandMark />
      <div style={{ position: "absolute", left: ENV.x, top: ENV.y + envDrop, scale: String(1 - envDrop / 2800), opacity: 1 - ip(envDrop, [300, 560], [0, 0.6]) }}>
        <Envelope width={ENV.w} sweepAt={-100}>
          {!lifted && (
            <div style={{ position: "absolute", left: 20 + slide, top: 18 }}>
              <CertCard width={780} />
            </div>
          )}
        </Envelope>
      </div>
      {/* the ribbon unties: bow collapses, band slides up and away */}
      <div style={{ position: "absolute", inset: 0, opacity: 1 - ip(f, [0, 14], [0, 1]) }}>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, translate: `0px ${-ip(f, [0, 14], [0, 300], easeInOut)}px` }}>
          <RibbonPolys id="band-out" path={BAND_PATH} width={70} twist={() => 0.12} />
        </svg>
        <div style={{ position: "absolute", left: BAND_X - 150, top: ENV.y - 115 }}>
          <Bow size={300} p={1 - ip(f, [0, 12], [0, 1])} />
        </div>
      </div>
      {lifted && (
        <div
          style={{
            position: "absolute",
            left: ENV.x + 20 + 640 + (110 - (ENV.x + 20 + 640)) * k,
            top: ENV.y + 18 + (1000 - (cardW * 0.66) / 2 - (ENV.y + 18)) * k,
            rotate: `${ip(k, [0, 1], [6, -1.5])}deg`,
          }}
        >
          <CertCard width={cardW} fillAt={56} />
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <TrackIn text="ВРЕМЯ, ПОСВЯЩЁННОЕ" at={30} size={66} />
        <TrackIn text="ТОЛЬКО СЕБЕ" at={38} size={66} color={NY.goldLight} />
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── 4. Words, with the ribbon woven through the letters ─────────────────────────
const WORDS: [string, number][] = [
  ["КРАСОТУ.", 0],
  ["ЗАБОТУ.", 60],
  ["УДОВОЛЬСТВИЕ.", 120],
];

const weavePath = (phase: number) =>
  spline(
    Array.from({ length: 9 }).map((_, i) => ({ x: -200 + i * 185, y: 960 + Math.sin(i * 1.3 + phase) * 70 })),
    200,
  );

export const WordsScene: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: fadeIn(f) }}>
      <Velvet light={[540, 960]} />
      <BrandMark />
      <div style={{ position: "absolute", left: 0, right: 0, top: 790, display: "flex", justifyContent: "center" }}>
        <Caps text="ПОДАРИ" at={4} size={26} />
      </div>
      {WORDS.map(([w, at], i) => {
        const path = weavePath(i * 2.1);
        const x = xAt(path);
        const to = ip(f, [at, at + 26], [0, 1], easeInOut);
        const from = ip(f, [at + 34, at + 60], [0, 1], Easing.bezier(0.5, 0, 0.8, 1));
        const tw = (u: number) => u * 4 + i * 0.7 + 0.3;
        const depth = (u: number) => Math.sin(x(u) * 0.019 + i) ; // alternate over/under the letters
        const size = Math.min(170, 900 / (w.length * 0.66));
        if (f < at - 2 || f > at + 64) return null;
        const layer = (l: "front" | "back") => (
          <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
            <RibbonPolys id={`w${i}-${l}`} path={path} width={64} twist={tw} from={from} to={to} depth={depth} layer={l} />
          </svg>
        );
        return (
          <AbsoluteFill key={w}>
            {layer("back")}
            <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
              <TrackIn text={w} at={at} size={size} weight={500} dur={22} out={at + 46} />
            </AbsoluteFill>
            {layer("front")}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

// ───────────────────────── 5. Gift tags hanging from the ribbon garland ─────────────────────────
const GARLAND = spline(
  [
    { x: -120, y: 470 },
    { x: 200, y: 560 },
    { x: 540, y: 610 },
    { x: 880, y: 560 },
    { x: 1200, y: 470 },
  ],
  200,
);
const garlandY = (x: number) => {
  let best = GARLAND[0];
  for (const p of GARLAND) if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
  return best.y;
};
const TAGS: { word: string; x: number; len: number; at: number; gold?: boolean }[] = [
  { word: "мамы", x: 150, len: 320, at: 0 },
  { word: "любимой", x: 390, len: 540, at: 40 },
  { word: "подруги", x: 640, len: 330, at: 80 },
  { word: "себя", x: 910, len: 580, at: 120, gold: true },
];

export const TagsScene: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: fadeIn(f) }}>
      <Velvet light={[540, 900]} />
      <BrandMark />
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Caps text="ДЛЯ ТЕХ, КОГО ХОЧЕТСЯ" at={6} size={24} />
        <Caps text="ОКРУЖИТЬ ОСОБЕННОЙ ЗАБОТОЙ" at={12} size={24} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <RibbonPolys id="garland" path={GARLAND} width={46} twist={(u) => Math.sin(u * 6 + f * 0.05) * 0.6 + 0.2} to={ip(f, [0, 26], [0, 1], easeInOut)} />
      </svg>
      {TAGS.map((t) => {
        const tt = f - t.at;
        if (tt < 0) return null;
        const drop = ip(tt, [0, 12], [0, t.len], easeOut);
        const swing = 6 * Math.exp(-tt / 34) * Math.sin(tt * 0.2);
        const top = garlandY(t.x) - 6;
        const W = t.gold ? 260 : 230;
        const H = t.gold ? 370 : 330;
        return (
          <div key={t.word} style={{ position: "absolute", left: t.x, top, width: 0, height: 0, rotate: `${swing}deg`, transformOrigin: "0 0" }}>
            <div style={{ position: "absolute", left: -1.5, top: 0, width: 3, height: drop, background: `linear-gradient(${NY.goldLight}, ${NY.gold})` }} />
            <div
              style={{
                position: "absolute",
                left: -W / 2,
                top: drop,
                width: W,
                height: H,
                borderRadius: `${W * 0.12}px ${W * 0.12}px 14px 14px`,
                background: t.gold ? `linear-gradient(150deg, ${NY.goldLight}, ${NY.gold} 55%, ${NY.goldDeep})` : `linear-gradient(170deg, #FBF8EF, ${NY.ivory} 60%, #ECE3D1)`,
                boxShadow: "0 24px 40px rgba(10,0,0,0.5)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                opacity: ip(tt, [0, 6], [0, 1]),
              }}
            >
              <div style={{ position: "absolute", top: 22, width: 22, height: 22, borderRadius: 11, background: NY.burgundyDeep, boxShadow: `inset 0 0 0 4px ${t.gold ? "#B8925A" : "#D9CDB8"}` }} />
              <div style={{ fontFamily: fonts.sans, fontWeight: 300, fontSize: 22, letterSpacing: "0.4em", color: t.gold ? NY.burgundy : NY.ink, marginTop: 34 }}>ДЛЯ</div>
              <div style={{ fontFamily: fonts.serif, fontSize: t.gold ? 100 : 76, lineHeight: 1.1, color: t.gold ? NY.burgundy : NY.penInk }}>{t.word}</div>
              <div style={{ marginTop: 8 }}>
                <Monogram size={34} color={t.gold ? NY.burgundy : NY.gold} />
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ───────────────────────── 6. Finale: the last bow, gold leaf, the line ─────────────────────────
const FIN_W = 720;
const FIN = { x: 540 - FIN_W / 2, y: 830 - (FIN_W * 0.66) / 2, w: FIN_W, h: FIN_W * 0.66 };
const FIN_BAND_X = FIN.x + FIN.w * 0.3;
const FIN_BAND = spline(
  [
    { x: -260, y: FIN.y - 260 },
    { x: 40, y: FIN.y - 200 },
    { x: FIN_BAND_X - 30, y: FIN.y - 120 },
    { x: FIN_BAND_X, y: FIN.y },
    { x: FIN_BAND_X, y: FIN.y + FIN.h },
    { x: FIN_BAND_X - 4, y: FIN.y + FIN.h + 30 },
  ],
  200,
);

export const FinaleScene: React.FC = () => {
  const f = useCurrentFrame();
  const pull = ip(f, [0, 40], [1.18, 1], Easing.bezier(0.2, 0.7, 0.2, 1));
  const float = Math.sin(f * 0.05) * 6;
  const tw = (u: number) => (u < 0.55 ? Math.sin(u * 7 - f * 0.08) * 0.9 + 0.25 : 0.1);
  return (
    <AbsoluteFill style={{ opacity: fadeIn(f, 8) }}>
      <Velvet light={[540, 820]} />
      <BrandMark />
      <div style={{ position: "absolute", left: 0, right: 0, top: 168, display: "flex", justifyContent: "center", opacity: ip(f, [130, 150], [0, 1]) }}>
        <div style={{ fontFamily: fonts.serif, fontSize: 64, color: NY.goldLight }}>The Gift of Beauty</div>
      </div>
      <AbsoluteFill style={{ scale: String(pull), translate: `0px ${float}px` }}>
        <div style={{ position: "absolute", left: FIN.x, top: FIN.y }}>
          <Envelope width={FIN.w} sweepAt={50}>
            <div style={{ position: "absolute", left: 130, top: 14 }}>
              <CertCard width={FIN.w - 40} fillAt={-200} />
            </div>
          </Envelope>
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <RibbonPolys id="fin" path={FIN_BAND} width={62} twist={tw} to={ip(f, [0, 26], [0, 1], easeInOut)} />
        </svg>
        <div style={{ position: "absolute", left: FIN_BAND_X - 135, top: FIN.y - 104 }}>
          <Bow size={270} p={ip(f, [24, 42], [0, 1], Easing.bezier(0.34, 1.7, 0.64, 1))} />
        </div>
      </AbsoluteFill>
      <GoldFlecks start={4} count={70} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1270, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
        <TrackIn text="ПОДАРИ КРАСОТУ." at={60} size={76} />
        <TrackIn text="ПОДАРИ SENSES." at={80} size={76} color={NY.goldLight} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1500, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Caps text="ПОДАРОЧНЫЕ СЕРТИФИКАТЫ" at={120} size={22} />
        <Caps text="УЖЕ ДОСТУПНЫ К ПРИОБРЕТЕНИЮ" at={126} size={22} />
        <div style={{ height: 18 }} />
        <Caps text="МАНГИЛИК ЕЛ, 35  ·  +7 777 155 35 35" at={140} size={20} color={NY.ivory} />
      </div>
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: popIn(f, 9999) }} />
    </AbsoluteFill>
  );
};
