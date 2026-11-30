import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { measureText } from "@remotion/layout-utils";
import { easeInOut, easeOut, fonts, ip } from "../theme";
import { Bow, Caps, CertCard, Envelope, GoldFlecks, NY, TrackIn } from "./lux";
import { AIR, CONTACT, P, RibbonPolys, spline, spring, sway } from "./ribbon";

// Scene windows (global frames). Events are pinned to the music's real accents, measured with onset
// detection on gift_music.wav: bar downbeats at 6, 85, 164, 243, 323, 402, 481, 560, 639, 719, 798
// and strong beats between them (26, 46, 105, 184, 214, 362, 442, 501, 521, 599, 680, 699).
export const T = {
  hook: [0, 100],
  envelope: [100, 214],
  card: [214, 323],
  words: [323, 461],
  tags: [461, 639],
  finale: [639, 880],
} as const;

const useG = (from: number) => useCurrentFrame() + from; // global frame inside a scene

// One shared camera for the envelope across scenes 2 → 3, so the hard cut between them is invisible.
const envCam = (g: number) => ({
  scale: g < 214 ? ip(g, [100, 214], [0.95, 1.0], (t) => t) : ip(g, [214, 323], [1.0, 1.035], (t) => t),
  float: Math.sin(g * 0.05) * 7,
});

// ───────────────────────── 1. Hook: the ribbon circles the question ─────────────────────────
const HOOK_CTRL: P[] = [
  { x: 1260, y: 600 },
  { x: 900, y: 690 },
  { x: 540, y: 715 },
  { x: 170, y: 790 },
  { x: 85, y: 980 },
  { x: 210, y: 1210 },
  { x: 540, y: 1285 },
  { x: 875, y: 1225 },
  { x: 1000, y: 1040 },
  { x: 930, y: 1360 },
  { x: 480, y: 1540 },
  { x: -260, y: 1660 },
];

export const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  // secondary motion: the loop breathes slightly while it is laid, like fabric with inertia
  const path = spline(
    HOOK_CTRL.map((p, i) => ({ x: p.x, y: p.y + Math.sin(f * 0.06 + i * 0.9) * 7 * ip(f, [0, 60], [1, 0.4]) })),
    280,
  );
  const to = ip(f, [0, 72], [0, 1], Easing.bezier(0.42, 0, 0.2, 1));
  const from = ip(f, [58, 104], [0, 1], Easing.bezier(0.6, 0, 0.85, 0.6));
  const tw = (u: number) => 0.35 + 1.25 * Math.sin(u * 3.3 + f * 0.035) + 0.45 * Math.sin(u * 8.1 - f * 0.05);
  const depth = (u: number) => path[Math.round(u * (path.length - 1))].y - 880; // top of the loop passes behind the words
  const ribbon = (layer: "front" | "back") => (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RibbonPolys id={`hook-${layer}`} path={path} width={74} twist={tw} from={from} to={to} depth={depth} layer={layer} />
    </svg>
  );
  return (
    <AbsoluteFill>
      {ribbon("back")}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 4 }}>
        {["НЕ ЗНАЕШЬ,", "ЧТО ПОДАРИТЬ", "НА НОВЫЙ ГОД?"].map((l, i) => (
          <TrackIn key={l} text={l} at={6 + i * 20} size={88} dur={28} out={86} />
        ))}
      </AbsoluteFill>
      {ribbon("front")}
    </AbsoluteFill>
  );
};

// ───────────────────────── 2. The envelope, wrapped and bowed ─────────────────────────
const ENV_W = 820;
const ENV = { x: 540 - ENV_W / 2, y: 1000 - (ENV_W * 0.66) / 2, w: ENV_W, h: ENV_W * 0.66 };
const BAND_X = ENV.x + ENV.w * 0.17; // clear of the foil monogram and SENSES wordmark
const bandPath = (slack: number) =>
  spline(
    [
      { x: -260, y: 420 },
      { x: 60, y: 520 + slack },
      { x: BAND_X - 40, y: 600 + slack * 0.4 },
      { x: BAND_X, y: ENV.y },
      { x: BAND_X, y: ENV.y + ENV.h },
      { x: BAND_X - 6, y: ENV.y + ENV.h + 40 },
    ],
    220,
  );
const BAND_ON = 0.52; // where the band touches the envelope

const Band: React.FC<{ g: number; to: number; slack: number; id: string }> = ({ g, to, slack, id }) => {
  const path = bandPath(slack);
  const tw = (u: number) => (u < BAND_ON ? Math.sin(u * 7 - g * 0.09) * 0.85 + 0.28 : 0.1);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RibbonPolys id={`${id}-air`} path={path} width={70} twist={tw} to={Math.min(to, BAND_ON + 0.01)} shadow={AIR} />
      {to > BAND_ON && <RibbonPolys id={`${id}-on`} path={path} width={70} twist={tw} from={BAND_ON} to={to} shadow={CONTACT} />}
    </svg>
  );
};

export const EnvelopeScene: React.FC = () => {
  const l = useCurrentFrame();
  const g = useG(T.envelope[0]);
  const cam = envCam(g);
  const slack = 80 * (1 - spring(g - 146, 0.32, 7));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ scale: String(cam.scale), opacity: ip(l, [0, 18], [0, 1]), translate: `0px ${ip(l, [0, 34], [70, 0], easeOut) + cam.float}px` }}>
        <div style={{ position: "absolute", left: ENV.x, top: ENV.y }}>
          <Envelope width={ENV.w} sweepAt={190 - T.envelope[0]} />
        </div>
        <Band g={g} to={ip(g, [108, 150], [0, 1], easeInOut)} slack={slack} id="band" />
        <div style={{ position: "absolute", left: BAND_X - 150, top: ENV.y - 115 }}>
          <Bow size={300} p={spring(g - 148)} sway={sway(g - 160, 9, 0.25, 18)} />
        </div>
      </AbsoluteFill>
      <WishLine at={152 - T.envelope[0]} />
    </AbsoluteFill>
  );
};

// «Подари то, что хочется каждой» — shown from 152, held across the hard cut, fades out in scene 3.
const WishLine: React.FC<{ at: number; fade?: [number, number] }> = ({ at, fade }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1405, display: "flex", flexDirection: "column", alignItems: "center", gap: 20, opacity: fade ? ip(f, fade, [1, 0], easeInOut) : 1 }}>
      <Caps text="ПОДАРИ ТО," at={at} size={30} />
      <TrackIn text="ЧТО ХОЧЕТСЯ КАЖДОЙ" at={at + 12} size={70} />
    </div>
  );
};

// ───────────────────────── 3. Untie; the sleeve is pulled away; the card is handwritten ─────────────────────────
export const CardScene: React.FC = () => {
  const g = useG(T.card[0]);
  const cam = envCam(g);
  const untie = ip(g, [214, 232], [0, 1], Easing.bezier(0.5, 0, 0.75, 0.6));
  // the sleeve slides off to the left (as if pulled by a hand); the card stays and lifts toward camera
  const envX = ip(g, [226, 258], [0, -1000], Easing.bezier(0.55, 0, 0.3, 1));
  const envY = ip(g, [226, 258], [0, 120], Easing.bezier(0.55, 0, 0.3, 1));
  const envR = ip(g, [226, 258], [0, -7], Easing.bezier(0.55, 0, 0.3, 1));
  const lift = ip(g, [243, 274], [0, 1], easeInOut);
  const cardW = 780 + 80 * lift;
  const baseX = ENV.x + 20 + ip(g, [226, 252], [0, 70], easeInOut);
  const baseY = ENV.y + 18;
  const cardX = baseX + (110 - baseX) * lift;
  const cardY = baseY + (1000 - (860 * 0.66) / 2 - baseY) * lift;
  const envRight = ENV.x + ENV.w + envX;
  const hidden = Math.max(0, envRight - cardX); // part of the card still inside the sleeve
  const exit = ip(g, [300, 321], [0, 1], Easing.bezier(0.5, 0, 0.75, 0.6));
  return (
    <AbsoluteFill style={{ opacity: 1 - exit, translate: `0px ${exit * 50}px` }}>
      <AbsoluteFill style={{ scale: String(cam.scale), translate: `0px ${cam.float}px` }}>
        <div style={{ position: "absolute", left: ENV.x + envX, top: ENV.y + envY, rotate: `${envR}deg` }}>
          <Envelope width={ENV.w} sweepAt={-200} />
        </div>
        <div
          style={{
            position: "absolute",
            left: cardX,
            top: cardY,
            rotate: `${ip(lift, [0, 1], [0, -1.5])}deg`,
            clipPath: hidden > 0 ? `inset(-60px -60px -80px ${hidden}px)` : undefined,
          }}
        >
          <CertCard width={cardW} fillAt={270 - T.card[0]} />
        </div>
        {/* the bow loosens and the band is drawn back out of frame */}
        <div style={{ position: "absolute", inset: 0, opacity: 1 - untie, translate: `${-700 * untie}px ${-160 * untie}px` }}>
          <Band g={g} to={1} slack={0} id="band-out" />
        </div>
        <div style={{ position: "absolute", left: BAND_X - 150, top: ENV.y - 115, opacity: 1 - ip(g, [214, 226], [0, 1]) }}>
          <Bow size={300} p={1 - ip(g, [214, 226], [0, 1], easeInOut) * 0.7} sway={-6 * ip(g, [214, 226], [0, 1])} />
        </div>
      </AbsoluteFill>
      <WishLine at={152 - T.card[0]} fade={[8, 30]} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <TrackIn text="ВРЕМЯ, ПОСВЯЩЁННОЕ" at={243 - T.card[0]} size={68} />
        <TrackIn text="ТОЛЬКО СЕБЕ" at={255 - T.card[0]} size={68} color={NY.goldLight} />
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── 4. Words: the ribbon threads through each word ─────────────────────────
// Each word is laid out letter by letter from real font metrics, so (a) its size is fitted to the
// safe area and (b) the ribbon can weave exactly: over one letter, under the next. The ribbon is
// pulled through from left to right while the word tracks in, then leaves; the next word follows
// on the next accent.
const WORDS: { w: string; at: number }[] = [
  { w: "КРАСОТУ", at: 0 }, // 323 bar
  { w: "ЗАБОТУ", at: 39 }, // 362 strong beat
  { w: "УДОВОЛЬСТВИЕ", at: 79 }, // 402 bar
];
const SAFE_W = 880; // widest the word may be at rest (incl. tracking and camera push)
const LS_REST = 0.03;
const LS_IN = 0.1;
const CY = 960; // optical centre of the caps
const RY = (size: number) => CY + size * 0.17; // the ribbon threads the lower third, keeping the tops of the letters legible

const layoutWord = (w: string) => {
  const font = { fontFamily: fonts.title, fontWeight: "600" as const };
  const unit = measureText({ text: w, fontSize: 100, ...font }).width / 100; // width per px of font size
  const size = Math.min(190, SAFE_W / (1.035 * (unit + LS_REST * (w.length - 1))));
  // advance of each prefix → left edge of each letter (no tracking)
  const x = w.split("").map((_, i) => (i === 0 ? 0 : measureText({ text: w.slice(0, i), fontSize: size, ...font }).width));
  const adv = w.split("").map((_, i) => measureText({ text: w.slice(0, i + 1), fontSize: size, ...font }).width - x[i]);
  return { size, x, adv };
};

const WordWeave: React.FC<{ w: string; at: number; until: number }> = ({ w, at, until }) => {
  const f = useCurrentFrame();
  const { size, x, adv } = layoutWord(w);
  const ls = ip(f, [at, at + 26], [LS_IN, LS_REST], easeOut) * size;
  const total = x[x.length - 1] + adv[adv.length - 1] + ls * (w.length - 1);
  const left = 540 - total / 2;
  const lx = x.map((v, i) => left + v + ls * i); // letter left edges on screen
  const inA = ip(f, [at, at + 16], [0, 1], easeOut);
  const outA = ip(f, [until, until + 10], [1, 0], easeInOut);
  const push = ip(f, [at, until + 10], [1.0, 1.03], (t) => t);
  // ribbon: a gentle wave through the cap-height centre, pulled through from left to right
  const path = spline(
    Array.from({ length: 8 }).map((_, i) => ({ x: -260 + i * 228, y: RY(size) + Math.sin(i * 1.15 + at * 0.05) * 14 })),
    240,
  );
  const to = ip(f, [at - 6, at + 16], [0, 1], Easing.bezier(0.42, 0, 0.25, 1));
  const from = ip(f, [at + 6, at + 27], [0, 1], Easing.bezier(0.55, 0, 0.6, 1));
  const tw = (u: number) => 0.3 + 0.55 * Math.sin(u * 3.1 + f * 0.04) + 0.25 * Math.sin(u * 7.3 - f * 0.03);
  // over / under alternates letter by letter (ribbon and letters share the same camera layer)
  const depth = (u: number) => {
    const px = path[Math.round(u * (path.length - 1))].x;
    let idx = -1;
    for (let i = 0; i < lx.length; i++) if (px >= lx[i] - ls / 2) idx = i;
    return idx < 0 || idx % 2 === 0 ? 1 : -1;
  };
  if (f < at - 2 || f > until + 12) return null;
  // Layers: ribbon shadow on the velvet → ribbon behind letters → letters → ribbon in front.
  const ribbon = (layer: "front" | "back") => (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {layer === "back" && (
        <RibbonPolys id={`ww-${at}-sh`} path={path} width={46} twist={tw} from={from} to={to} paint="shadow" shadow={{ dx: 6, dy: 14, blur: 8, opacity: 0.4 }} />
      )}
      <RibbonPolys id={`ww-${at}-${layer}`} path={path} width={46} twist={tw} from={from} to={to} depth={depth} layer={layer} paint="ribbon" />
    </svg>
  );
  const letters = (shadow: boolean) =>
    w.split("").map((ch, i) => (
      <div
        key={`${shadow ? "s" : "l"}${i}`}
        style={{
          position: "absolute",
          left: lx[i],
          top: CY - size * 0.47, // caps' optical centre sits on the ribbon line
          fontFamily: fonts.title,
          fontWeight: 600,
          fontSize: size,
          lineHeight: 1,
          color: shadow ? "transparent" : NY.ivory,
          textShadow: shadow ? "0 16px 30px rgba(20,0,0,0.5)" : undefined,
          opacity: inA * ip(f, [at + i * 0.8, at + 10 + i * 0.8], [0, 1]),
        }}
      >
        {ch}
      </div>
    ));
  return (
    <AbsoluteFill style={{ opacity: outA, translate: `0px ${ip(f, [until, until + 10], [0, -14])}px` }}>
      <AbsoluteFill style={{ scale: String(push) }}>
        {/* letters' shadow sits under the ribbon, so it never darkens the ribbon in blocks */}
        {letters(true)}
        {ribbon("back")}
        {letters(false)}
        {ribbon("front")}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const WordsScene: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 760, display: "flex", justifyContent: "center", opacity: ip(f, [128, 138], [1, 0]) }}>
        <Caps text="ПОДАРИ" at={2} size={30} />
      </div>
      {WORDS.map((w, i) => (
        <WordWeave key={w.w} w={w.w} at={w.at} until={i < WORDS.length - 1 ? WORDS[i + 1].at - 6 : 130} />
      ))}
    </AbsoluteFill>
  );
};

// ───────────────────────── 5. Gift tags on the ribbon garland ─────────────────────────
// The garland sags under each tag: every landing adds a local dip that settles with a spring.
// Tags fall, the string snaps taut, they bounce and swing with damping. Strings stay attached
// to the moving garland.
const TAGS: { word: string; x: number; len: number; land: number; gold?: boolean }[] = [
  { word: "мамы", x: 178, len: 330, land: 20 }, // 481 bar   (all tags ≥ 60 px inside the frame)
  { word: "любимой", x: 410, len: 560, land: 60 }, // 521
  { word: "подруги", x: 645, len: 300, land: 99 }, // 560 bar
  { word: "себя", x: 886, len: 640, land: 138, gold: true }, // 599
];

// script size that fits the tag with a 22 px margin each side (measured, not guessed)
const tagScript = (word: string, W: number, max: number) =>
  Math.min(max, (W - 44) / (measureText({ text: word, fontSize: 100, fontFamily: fonts.serif, fontWeight: "400" }).width / 100));

const garlandY = (x: number, f: number) => {
  const base = 470 + 80 * (1 - Math.pow((x - 540) / 680, 2));
  let dip = 0;
  for (const t of TAGS) dip += 24 * spring(f - t.land, 0.35, 7) * Math.exp(-Math.pow((x - t.x) / 210, 2));
  return base + dip;
};

export const TagsScene: React.FC = () => {
  const f = useCurrentFrame();
  const pts: P[] = [];
  for (let x = -140; x <= 1220; x += 10) pts.push({ x, y: garlandY(x, f) });
  const pull = ip(f, [158, 178], [0, 1], Easing.bezier(0.55, 0, 0.8, 0.5)); // the ribbon is pulled up and away
  return (
    <AbsoluteFill style={{ translate: `0px ${-520 * pull}px`, opacity: 1 - ip(f, [164, 178], [0, 1]) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Caps text="ДЛЯ ТЕХ, КОГО ХОЧЕТСЯ" at={6} size={28} />
        <Caps text="ОКРУЖИТЬ ОСОБЕННОЙ ЗАБОТОЙ" at={12} size={28} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <RibbonPolys id="garland" path={pts} width={48} twist={(u) => Math.sin(u * 6 + f * 0.05) * 0.5 + 0.25} to={ip(f, [0, 20], [0, 1], easeInOut)} />
      </svg>
      {TAGS.map((t, i) => {
        const tt = f - t.land;
        if (tt < -10) return null;
        const ax = t.x;
        const ay = garlandY(t.x, f) - 4;
        const fall = tt < 0 ? -380 * Math.pow(-tt / 10, 2) : 0; // gravity: accelerates into the catch
        const bounce = tt >= 0 ? 16 * Math.exp(-tt / 7) * Math.sin(tt * 0.55) : 0;
        const len = t.len + fall + bounce;
        const ang = sway(tt, i % 2 ? 4.5 : -4.5, 0.2, 26);
        const W = t.gold ? 260 : 220;
        const H = t.gold ? 370 : 330;
        const slack = Math.max(0, -fall); // string slack while the tag is still falling
        return (
          <div key={t.word} style={{ position: "absolute", left: ax, top: ay, width: 0, height: 0, rotate: `${ang}deg`, transformOrigin: "0 0", opacity: ip(tt, [-10, -6], [0, 1]) }}>
            <svg width={200} height={Math.max(10, t.len + 40)} style={{ position: "absolute", left: -100, top: 0, overflow: "visible" }}>
              <path d={`M100,0 Q${100 + slack * 0.25},${Math.max(4, len) / 2} 100,${Math.max(4, len)}`} stroke={NY.gold} strokeWidth={2.4} fill="none" />
            </svg>
            <div
              style={{
                position: "absolute",
                left: -W / 2,
                top: len,
                width: W,
                height: H,
                borderRadius: `${W * 0.12}px ${W * 0.12}px 14px 14px`,
                background: t.gold ? `linear-gradient(150deg, ${NY.goldLight}, ${NY.gold} 55%, ${NY.goldDeep})` : `linear-gradient(170deg, #FBF8EF, ${NY.ivory} 60%, #ECE3D1)`,
                boxShadow: "0 26px 44px rgba(10,0,0,0.5), 0 3px 8px rgba(10,0,0,0.3)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <div style={{ position: "absolute", top: 22, width: 22, height: 22, borderRadius: 11, background: NY.burgundyDeep, boxShadow: `inset 0 0 0 4px ${t.gold ? "#B8925A" : "#D9CDB8"}` }} />
              <div style={{ fontFamily: fonts.sans, fontWeight: 500, fontSize: 24, letterSpacing: "0.32em", color: t.gold ? NY.burgundy : NY.ink, marginTop: 34 }}>ДЛЯ</div>
              <div style={{ fontFamily: fonts.serif, fontSize: tagScript(t.word, W, t.gold ? 104 : 80), lineHeight: 1.1, color: t.gold ? NY.burgundy : NY.penInk, whiteSpace: "nowrap" }}>{t.word}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ───────────────────────── 6. Finale: tension, the last bow, the product shot ─────────────────────────
const E2 = { x: 110, y: 500, w: 700, h: 700 * 0.66 };
const BX = E2.x + E2.w * 0.17; // clear of the foil logo
const finPath = (slack: number) =>
  spline(
    [
      { x: -260, y: 360 },
      { x: 40, y: 400 + slack },
      { x: BX - 40, y: 470 + slack * 0.35 },
      { x: BX, y: E2.y },
      { x: BX, y: E2.y + E2.h },
      { x: BX - 4, y: E2.y + E2.h + 30 },
    ],
    220,
  );
const FIN_ON = 0.5;

export const FinaleScene: React.FC = () => {
  const l = useCurrentFrame();
  const g = useG(T.finale[0]);
  const slack = 110 * (1 - spring(l - 8, 0.3, 7)); // pulled taut, settles with a small rebound
  const path = finPath(slack);
  const to = ip(l, [0, 22], [0, 1], easeInOut);
  const tw = (u: number) => (u < FIN_ON ? Math.sin(u * 7 - l * 0.08) * 0.8 + 0.28 : 0.1);
  const cam = ip(g, [650, 830], [1.0, 1.06], easeInOut);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 168, display: "flex", justifyContent: "center", opacity: ip(g, [798, 818], [0, 1]) }}>
        <div style={{ fontFamily: fonts.serif, fontSize: 70, color: NY.goldLight }}>The Gift of Beauty</div>
      </div>
      <AbsoluteFill style={{ scale: String(cam), transformOrigin: "540px 840px", opacity: ip(l, [0, 16], [0, 1]), translate: `0px ${ip(l, [0, 34], [70, 0], easeOut)}px` }}>
        <div style={{ position: "absolute", left: E2.x, top: E2.y }}>
          <Envelope width={E2.w} sweepAt={700 - T.finale[0]} />
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <RibbonPolys id="fin-air" path={path} width={62} twist={tw} to={Math.min(to, FIN_ON + 0.01)} shadow={AIR} />
          {to > FIN_ON && <RibbonPolys id="fin-on" path={path} width={62} twist={tw} from={FIN_ON} to={to} shadow={CONTACT} />}
        </svg>
        <div style={{ position: "absolute", left: BX - 135, top: E2.y - 104 }}>
          <Bow size={270} p={spring(g - 664)} sway={sway(g - 676, 10, 0.25, 18)} />
        </div>
        <div style={{ position: "absolute", left: 380, top: 800 + ip(l, [0, 30], [50, 0], easeOut), rotate: "3deg" }}>
          <CertCard width={580} fillAt={-400} />
        </div>
      </AbsoluteFill>
      <GoldFlecks start={680 - T.finale[0]} count={18} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1235, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
        <TrackIn text="ПОДАРИ КРАСОТУ." at={699 - T.finale[0]} size={78} />
        <TrackIn text="ПОДАРИ SENSES." at={719 - T.finale[0]} size={78} color={NY.goldLight} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1445, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Caps text="ПОДАРОЧНЫЕ СЕРТИФИКАТЫ" at={759 - T.finale[0]} size={28} />
        <Caps text="УЖЕ ДОСТУПНЫ К ПРИОБРЕТЕНИЮ" at={765 - T.finale[0]} size={28} />
        <div style={{ height: 22 }} />
        <Caps text="МАНГИЛИК ЕЛ, 35  ·  +7 777 155 35 35" at={778 - T.finale[0]} size={36} color={NY.ivory} style={{ letterSpacing: "0.12em", fontWeight: 500 }} />
      </div>
    </AbsoluteFill>
  );
};
