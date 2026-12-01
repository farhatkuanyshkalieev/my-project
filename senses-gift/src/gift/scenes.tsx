import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { measureText } from "@remotion/layout-utils";
import { easeInOut, easeOut, fonts, ip } from "../theme";
import { Bow, Caps, CertCard, Envelope, GoldFlecks, NY, TrackIn } from "./lux";
import { AIR, CONTACT, P, RibbonPolys, spline, spring, sway } from "./ribbon";

// Instagram safe area for Reels and Stories ads (Meta: keep 14% top, 35% bottom, 6% sides clear):
// x 65–1015, y 270–1248 at 1080×1920. Every message, offer and CTA lives inside it.
export const SAFE = { top: 270, bottom: 1248, left: 65, right: 1015 };

// Scene windows (global frames). Events are pinned to the music's real accents, measured with onset
// detection on gift_music.wav: bar downbeats at 6, 85, 164, 243, 323, 402, 481, 560, 639, 719, 798
// and strong beats between them (26, 46, 105, 184, 214, 362, 442, 501, 521, 599, 680, 699).
export const T = {
  hook: [0, 100],
  envelope: [100, 214],
  card: [214, 316],
  words: [316, 455],
  tags: [455, 560],
  finale: [560, 880],
} as const;

const useG = (from: number) => useCurrentFrame() + from; // global frame inside a scene

// ───────────────────────── 1. Hook: the question, whole within the first second ─────────────────────────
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
  const path = spline(
    HOOK_CTRL.map((p, i) => ({ x: p.x, y: p.y + Math.sin(f * 0.06 + i * 0.9) * 7 * ip(f, [0, 60], [1, 0.4]) })),
    280,
  );
  // the ribbon starts a beat after the words so the question is read first
  const to = ip(f, [6, 74], [0, 1], Easing.bezier(0.42, 0, 0.2, 1));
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
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 4, scale: String(ip(f, [0, 100], [1.05, 1], (t) => t)) }}>
        {["НЕ ЗНАЕШЬ,", "ЧТО ПОДАРИТЬ", "НА НОВЫЙ ГОД?"].map((l, i) => (
          <TrackIn key={l} text={l} at={2 + i * 4} size={88} dur={18} out={86} track={0.18} />
        ))}
      </AbsoluteFill>
      {ribbon("front")}
    </AbsoluteFill>
  );
};

// ───────────────────────── Shared stage: envelope → ribbon → bow → sleeve off → card ─────────────────────────
// One function drives the whole envelope/card story from a timing table, so the 29 s and 15 s cuts share
// the exact same objects and physics, and the hard cut between scenes 2 and 3 is invisible.
export type OpenTiming = {
  envIn: number; // envelope rises in
  bandA: number; // ribbon starts to wrap
  bandB: number; // ribbon fully laid
  bowAt: number; // bow spring starts (settles ~16 frames later)
  sweep: number; // foil glint
  camA: number;
  camB: number;
  untie: number; // bow loosens, band pulled away
  pull: number; // sleeve slides off to the left
  lift: number; // card lifts toward camera
  fill: number; // handwriting starts
  exit: number; // card leaves the stage
};
const ENV_W = 760;
const ENV_CY = 880;
export const ENV = { x: 540 - ENV_W / 2, y: ENV_CY - (ENV_W * 0.66) / 2, w: ENV_W, h: ENV_W * 0.66 };
const BAND_X = ENV.x + ENV.w * 0.17; // clear of the foil monogram and SENSES wordmark
const bandPath = (slack: number) =>
  spline(
    [
      { x: -260, y: 470 },
      { x: 50, y: 520 + slack },
      { x: BAND_X - 40, y: 560 + slack * 0.4 },
      { x: BAND_X, y: ENV.y },
      { x: BAND_X, y: ENV.y + ENV.h },
      { x: BAND_X - 6, y: ENV.y + ENV.h + 40 },
    ],
    220,
  );
const BAND_ON = 0.5; // where the band touches the envelope

const Band: React.FC<{ g: number; to: number; slack: number; id: string }> = ({ g, to, slack, id }) => {
  const path = bandPath(slack);
  const tw = (u: number) => (u < BAND_ON ? Math.sin(u * 7 - g * 0.09) * 0.85 + 0.28 : 0.1);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RibbonPolys id={`${id}-air`} path={path} width={66} twist={tw} to={Math.min(to, BAND_ON + 0.01)} shadow={AIR} />
      {to > BAND_ON && <RibbonPolys id={`${id}-on`} path={path} width={66} twist={tw} from={BAND_ON} to={to} shadow={CONTACT} />}
    </svg>
  );
};

export const OpenStage: React.FC<{ g: number; t: OpenTiming; id: string }> = ({ g, t, id }) => {
  const cam = { scale: ip(g, [t.camA, t.camB], [0.96, 1.03], (x) => x), float: Math.sin(g * 0.05) * 6 };
  const enter = ip(g, [t.envIn, t.envIn + 16], [0, 1]);
  const rise = ip(g, [t.envIn, t.envIn + 30], [60, 0], easeOut);
  const slack = 80 * (1 - spring(g - (t.bowAt - 2), 0.32, 7));
  const untie = ip(g, [t.untie, t.untie + 18], [0, 1], Easing.bezier(0.5, 0, 0.75, 0.6));
  const envX = ip(g, [t.pull, t.pull + 32], [0, -1000], Easing.bezier(0.55, 0, 0.3, 1));
  const envY = ip(g, [t.pull, t.pull + 32], [0, 120], Easing.bezier(0.55, 0, 0.3, 1));
  const envR = ip(g, [t.pull, t.pull + 32], [0, -7], Easing.bezier(0.55, 0, 0.3, 1));
  const lift = ip(g, [t.lift, t.lift + 30], [0, 1], easeInOut);
  const inner = ENV.w - 40;
  const cardW = inner + (820 - inner) * lift;
  const baseX = ENV.x + 20 + ip(g, [t.pull, t.pull + 26], [0, 70], easeInOut);
  const baseY = ENV.y + 14;
  const cardX = baseX + (540 - 410 - baseX) * lift;
  const cardY = baseY + (ENV_CY - (820 * 0.66) / 2 - baseY) * lift;
  const hidden = Math.max(0, ENV.x + ENV.w + envX - cardX); // part of the card still inside the sleeve
  const exit = ip(g, [t.exit, t.exit + 22], [0, 1], Easing.bezier(0.5, 0, 0.75, 0.6));
  const unwrapped = g >= t.untie;
  const lf = useCurrentFrame(); // local frame of the enclosing scene (child timelines are local)
  const toLocal = (gf: number) => gf - g + lf;
  return (
    <AbsoluteFill style={{ opacity: enter * (1 - exit), translate: `0px ${rise + exit * 50}px` }}>
      <AbsoluteFill style={{ scale: String(cam.scale), translate: `0px ${cam.float}px` }}>
        <div style={{ position: "absolute", left: ENV.x + envX, top: ENV.y + envY, rotate: `${envR}deg` }}>
          <Envelope width={ENV.w} sweepAt={toLocal(t.sweep)} />
        </div>
        {unwrapped && (
          <div style={{ position: "absolute", left: cardX, top: cardY, rotate: `${ip(lift, [0, 1], [0, -1.5])}deg`, clipPath: hidden > 0 ? `inset(-60px -60px -80px ${hidden}px)` : undefined }}>
            <CertCard width={cardW} fillAt={toLocal(t.fill)} />
          </div>
        )}
        <div style={{ position: "absolute", inset: 0, opacity: 1 - untie, translate: `${-700 * untie}px ${-160 * untie}px` }}>
          <Band g={g} to={ip(g, [t.bandA, t.bandB], [0, 1], easeInOut)} slack={unwrapped ? 0 : slack} id={`${id}-band`} />
        </div>
        <div style={{ position: "absolute", left: BAND_X - 140, top: ENV.y - 107, opacity: 1 - ip(g, [t.untie, t.untie + 12], [0, 1]) }}>
          <Bow size={280} p={unwrapped ? 1 - ip(g, [t.untie, t.untie + 12], [0, 1], easeInOut) * 0.7 : spring(g - t.bowAt)} sway={unwrapped ? -6 * ip(g, [t.untie, t.untie + 12], [0, 1]) : sway(g - t.bowAt - 12, 9, 0.25, 18)} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Two-line headline in the top of the safe area.
export const TopTitle: React.FC<{ l1: string; l2: string; at: number; out?: number; size?: number; sub?: string }> = ({ l1, l2, at, out, size = 54, sub }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 30, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
    <TrackIn text={l1} at={at} size={size} dur={20} out={out} track={0.12} />
    <TrackIn text={l2} at={at + 6} size={size} dur={20} out={out} track={0.12} color={NY.goldLight} />
    {sub && <SubLine text={sub} at={at + 12} out={out} />}
  </div>
);

// What the place is, for people who don't know SENSES: a quiet caps line under the offer.
export const COSMETOLOGY = "КЛИНИКА КОСМЕТОЛОГИИ";
export const SubLine: React.FC<{ text: string; at: number; out?: number }> = ({ text, at, out }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ marginTop: 10, opacity: out === undefined ? 1 : ip(f, [out, out + 12], [1, 0]) }}>
      <Caps text={text} at={at} size={28} color={NY.ivory} />
    </div>
  );
};

// «Подари то, что хочется каждой» — sits just above the bottom of the safe area.
const WishLine: React.FC<{ at: number; fade?: [number, number] }> = ({ at, fade }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1232, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: fade ? ip(f, fade, [1, 0], easeInOut) : 1 }}>
      <Caps text="ПОДАРИ ТО," at={at} size={30} />
      <TrackIn text="ЧТО ХОЧЕТСЯ КАЖДОЙ" at={at + 12} size={50} />
    </div>
  );
};

export const MAIN_OPEN: OpenTiming = {
  envIn: 100, bandA: 108, bandB: 150, bowAt: 148, sweep: 186, camA: 100, camB: 316,
  untie: 214, pull: 226, lift: 243, fill: 270, exit: 294,
};

// ───────────────────────── 2. The envelope, named as the offer ─────────────────────────
export const EnvelopeScene: React.FC = () => {
  const g = useG(T.envelope[0]);
  return (
    <AbsoluteFill>
      <OpenStage g={g} t={MAIN_OPEN} id="main" />
      <TopTitle l1="ПОДАРОЧНЫЙ СЕРТИФИКАТ" l2="SENSES" at={4} sub={COSMETOLOGY} />
      <WishLine at={152 - T.envelope[0]} />
    </AbsoluteFill>
  );
};

// ───────────────────────── 3. Untie; the sleeve is pulled away; the card is handwritten ─────────────────────────
export const CardScene: React.FC = () => {
  const g = useG(T.card[0]);
  return (
    <AbsoluteFill>
      <OpenStage g={g} t={MAIN_OPEN} id="main" />
      <TopTitle l1="ПОДАРОЧНЫЙ СЕРТИФИКАТ" l2="SENSES" at={4 - (T.card[0] - T.envelope[0])} out={10} sub={COSMETOLOGY} />
      <WishLine at={152 - T.card[0]} fade={[6, 26]} />
      <TopTitle l1="ВРЕМЯ, ПОСВЯЩЁННОЕ" l2="ТОЛЬКО СЕБЕ" at={243 - T.card[0]} out={294 - T.card[0]} />
    </AbsoluteFill>
  );
};

// ───────────────────────── 4. Words: the ribbon threads through each word ─────────────────────────
// Each word is laid out letter by letter from real font metrics, so (a) its size is fitted to the
// safe area and (b) the ribbon can weave exactly: over one letter, under the next. The ribbon is
// pulled through from left to right while the word tracks in, then leaves; the next word follows
// on the next accent.
const WORDS: { w: string; at: number; pre?: string; max?: number }[] = [
  { w: "КРАСОТУ", at: 7 }, // 323 bar
  { w: "ЗАБОТУ", at: 46 }, // 362 strong beat
  { w: "РОСКОШИ", at: 86, pre: "ОЩУЩЕНИЕ", max: 165 }, // 402 bar — «подари ощущение роскоши»
];
const SAFE_W = 880; // widest the word may be at rest (incl. tracking and camera push)
const LS_REST = 0.03;
const LS_IN = 0.1;
const CY = 960; // optical centre of the caps
const RY = (size: number) => CY + size * 0.17; // the ribbon threads the lower third, keeping the tops of the letters legible

const layoutWord = (w: string, max = 190) => {
  const font = { fontFamily: fonts.title, fontWeight: "600" as const };
  const unit = measureText({ text: w, fontSize: 100, ...font }).width / 100; // width per px of font size
  const size = Math.min(max, SAFE_W / (1.035 * (unit + LS_REST * (w.length - 1))));
  // advance of each prefix → left edge of each letter (no tracking)
  const x = w.split("").map((_, i) => (i === 0 ? 0 : measureText({ text: w.slice(0, i), fontSize: size, ...font }).width));
  const adv = w.split("").map((_, i) => measureText({ text: w.slice(0, i + 1), fontSize: size, ...font }).width - x[i]);
  return { size, x, adv };
};

const WordWeave: React.FC<{ w: string; at: number; until: number; pre?: string; max?: number }> = ({ w, at, until, pre, max }) => {
  const f = useCurrentFrame();
  const { size, x, adv } = layoutWord(w, max);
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
        {pre && (
          <div style={{ position: "absolute", left: 0, right: 0, top: CY - size * 0.47 - 92, display: "flex", justifyContent: "center" }}>
            <TrackIn text={pre} at={at - 2} size={70} dur={20} track={0.14} />
          </div>
        )}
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
      {/* the caps step up to make room for the middle tier of «ОЩУЩЕНИЕ РОСКОШИ» */}
      <div style={{ position: "absolute", left: 0, right: 0, top: ip(f, [WORDS[2].at - 8, WORDS[2].at + 6], [760, 690], easeInOut), display: "flex", justifyContent: "center", opacity: ip(f, [130, 140], [1, 0]) }}>
        <Caps text="ПОДАРИ" at={7} size={30} />
      </div>
      {WORDS.map((w, i) => (
        <WordWeave key={w.w} w={w.w} at={w.at} pre={w.pre} max={w.max} until={i < WORDS.length - 1 ? WORDS[i + 1].at - 6 : 130} />
      ))}
    </AbsoluteFill>
  );
};

// ───────────────────────── 5. Gift tags on the ribbon garland ─────────────────────────
// The garland sags under each tag: every landing adds a local dip that settles with a spring.
// Tags fall, the string snaps taut, they bounce and swing with damping. Sized so that every tag,
// including the gold «для себя», hangs inside the safe area.
const TAG_LAYOUT: { word: string; x: number; len: number; gold?: boolean }[] = [
  { word: "мамы", x: 200, len: 210 },
  { word: "любимой", x: 420, len: 330 },
  { word: "подруги", x: 640, len: 190 },
  { word: "себя", x: 862, len: 350, gold: true },
];
const tagScript = (word: string, W: number, max: number) =>
  Math.min(max, (W - 40) / (measureText({ text: word, fontSize: 100, fontFamily: fonts.serif, fontWeight: "400" }).width / 100));

export const TagsStage: React.FC<{ lands: number[]; pull: number; captionAt: number }> = ({ lands, pull, captionAt }) => {
  const f = useCurrentFrame();
  const garlandY = (x: number) => {
    const base = 470 + 70 * (1 - Math.pow((x - 540) / 680, 2));
    let dip = 0;
    TAG_LAYOUT.forEach((t, i) => (dip += 22 * spring(f - lands[i], 0.35, 7) * Math.exp(-Math.pow((x - t.x) / 210, 2))));
    return base + dip;
  };
  const pts: P[] = [];
  for (let x = -140; x <= 1220; x += 10) pts.push({ x, y: garlandY(x) });
  const up = ip(f, [pull, pull + 20], [0, 1], Easing.bezier(0.55, 0, 0.8, 0.5)); // the ribbon is pulled up and away
  return (
    <AbsoluteFill style={{ translate: `0px ${-520 * up}px`, opacity: 1 - ip(f, [pull + 6, pull + 20], [0, 1]) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 20, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Caps text="ДЛЯ ТЕХ, КОГО ХОЧЕТСЯ" at={captionAt} size={30} />
        <Caps text="ОКРУЖИТЬ ОСОБЕННОЙ ЗАБОТОЙ" at={captionAt + 4} size={30} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <RibbonPolys id="garland" path={pts} width={46} twist={(u) => Math.sin(u * 6 + f * 0.05) * 0.5 + 0.25} to={ip(f, [captionAt - 6, captionAt + 12], [0, 1], easeInOut)} />
      </svg>
      {TAG_LAYOUT.map((t, i) => {
        const tt = f - lands[i];
        if (tt < -10) return null;
        const ay = garlandY(t.x) - 4;
        const fall = tt < 0 ? -320 * Math.pow(-tt / 10, 2) : 0; // gravity: accelerates into the catch
        const bounce = tt >= 0 ? 14 * Math.exp(-tt / 7) * Math.sin(tt * 0.55) : 0;
        const len = t.len + fall + bounce;
        const ang = sway(tt, i % 2 ? 4 : -4, 0.22, 24);
        const W = t.gold ? 236 : 210;
        const H = t.gold ? 316 : 290;
        const slack = Math.max(0, -fall);
        return (
          <div key={t.word} style={{ position: "absolute", left: t.x, top: ay, width: 0, height: 0, rotate: `${ang}deg`, transformOrigin: "0 0", opacity: ip(tt, [-10, -6], [0, 1]) }}>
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
                gap: 4,
              }}
            >
              <div style={{ position: "absolute", top: 20, width: 20, height: 20, borderRadius: 10, background: NY.burgundyDeep, boxShadow: `inset 0 0 0 4px ${t.gold ? "#B8925A" : "#D9CDB8"}` }} />
              <div style={{ fontFamily: fonts.sans, fontWeight: 600, fontSize: 24, letterSpacing: "0.3em", color: t.gold ? NY.burgundy : NY.ink, marginTop: 30 }}>ДЛЯ</div>
              <div style={{ fontFamily: fonts.serif, fontSize: tagScript(t.word, W, t.gold ? 96 : 74), lineHeight: 1.1, color: t.gold ? NY.burgundy : NY.penInk, whiteSpace: "nowrap" }}>{t.word}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// 29 s: 3.5 s instead of 6 s; tags land on 465 / 481 / 501 / 521, pulled up into the finale at 539–559.
export const TagsScene: React.FC = () => <TagsStage lands={[10, 26, 46, 66]} pull={84} captionAt={2} />;

// ───────────────────────── 6. Finale: tension, the last bow, the product, a clear CTA ─────────────────────────
// Offer line at the top, product, then slogan, CTA pill with WhatsApp + phone and address in the lower
// part of the frame (by the client's choice the block ends ~120 px below Meta's 35% line, still above
// the caption / account row of the Reels UI). Timings are relative to the music climax `c` (local frame).
const E2 = { x: 140, y: 465, w: 520, h: 520 * 0.66 };
const BX = E2.x + E2.w * 0.17; // clear of the foil logo
const finPath = (slack: number) =>
  spline(
    [
      { x: -260, y: 530 },
      { x: 20, y: 470 + slack },
      { x: BX - 50, y: 400 + slack * 0.35 },
      { x: BX, y: E2.y },
      { x: BX, y: E2.y + E2.h },
      { x: BX - 4, y: E2.y + E2.h + 26 },
    ],
    220,
  );
const FIN_ON = 0.5;

export const FinaleStage: React.FC<{ c: number; rib?: number; pulse?: number }> = ({ c, rib = 4, pulse }) => {
  const l = useCurrentFrame();
  const slack = 100 * (1 - spring(l - (rib + 10), 0.3, 7)); // pulled taut, settles with a small rebound
  const path = finPath(slack);
  const to = ip(l, [rib, rib + 26], [0, 1], easeInOut);
  const tw = (u: number) => (u < FIN_ON ? Math.sin(u * 7 - l * 0.08) * 0.8 + 0.28 : 0.1);
  const cam = ip(l, [10, c + 180], [1.0, 1.04], easeInOut);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 2, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <Caps text="ПОДАРОЧНЫЙ СЕРТИФИКАТ" at={10} size={30} />
          <Caps text={COSMETOLOGY} at={16} size={26} color={NY.ivory} />
        </div>
      </div>
      <AbsoluteFill style={{ scale: String(cam), transformOrigin: "540px 740px", opacity: ip(l, [0, 16], [0, 1]), translate: `0px ${ip(l, [0, 30], [60, 0], easeOut)}px` }}>
        <div style={{ position: "absolute", left: E2.x, top: E2.y }}>
          <Envelope width={E2.w} sweepAt={c + 12} />
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <RibbonPolys id="fin-air" path={path} width={54} twist={tw} to={Math.min(to, FIN_ON + 0.01)} shadow={AIR} />
          {to > FIN_ON && <RibbonPolys id="fin-on" path={path} width={54} twist={tw} from={FIN_ON} to={to} shadow={CONTACT} />}
        </svg>
        <div style={{ position: "absolute", left: BX - 105, top: E2.y - 80 }}>
          <Bow size={210} p={spring(l - (c - 14))} sway={sway(l - (c - 2), 10, 0.25, 18)} />
        </div>
        <div style={{ position: "absolute", left: 445, top: 675 + ip(l, [0, 30], [40, 0], easeOut), rotate: "3deg" }}>
          <CertCard width={460} fillAt={-400} />
        </div>
      </AbsoluteFill>
      <GoldFlecks start={c} count={18} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1068, display: "flex", flexDirection: "column", alignItems: "center", gap: 0 }}>
        <TrackIn text="ПОДАРИ КРАСОТУ" at={c + 8} size={60} dur={20} track={0.16} />
        <TrackIn text="ПОДАРИ SENSES" at={c + 22} size={60} dur={20} track={0.16} color={NY.goldLight} />
      </div>
      <CtaBlock at={c + 40} pulse={pulse} />
    </AbsoluteFill>
  );
};

// CTA: WhatsApp is the clinic's own order channel (link in their bio). Pill + phone, address below.
// When the voice says «Заказывайте в WhatsApp» (`pulse`, local frame, `len` frames long) the pill swells
// with a soft spring, glows and a light sweep runs across it; afterwards it keeps a slow, calm breath.
const CtaBlock: React.FC<{ at: number; pulse?: number; len?: number }> = ({ at, pulse, len = 45 }) => {
  const f = useCurrentFrame();
  const a = ip(f, [at, at + 14], [0, 1], easeOut);
  const p = pulse ?? 1e6;
  const swell = spring(f - p, 0.3, 6) * (1 - ip(f, [p + len, p + len + 18], [0, 0.6], easeInOut)); // 0 → 1, eases to 0.4 after the phrase
  const breath = f > p + len ? 0.012 * Math.sin(((f - p - len) / 45) * Math.PI * 2) : 0;
  const scale = 1 + 0.11 * swell + breath;
  const glow = Math.max(0, swell) * (0.75 + 0.25 * Math.sin((f - p) * 0.25));
  const sweep = (t0: number) => ip(f, [t0, t0 + 22], [-0.4, 1.4], easeInOut);
  const sx = f < p + 24 ? sweep(p) : sweep(p + 26); // two sweeps: on «Заказывайте» and on «WhatsApp»
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1216, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: a, translate: `0px ${(1 - a) * 18}px` }}>
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "12px 44px 14px",
          borderRadius: 999,
          background: `linear-gradient(160deg, ${NY.goldLight}, ${NY.gold} 60%, #B8925A)`,
          boxShadow: `0 14px 30px rgba(10,0,0,0.45), 0 0 ${18 + 34 * glow}px ${4 + 8 * glow}px rgba(243,226,184,${0.45 * glow})`,
          scale: String(scale),
        }}
      >
        {f >= p && f <= p + 50 && (
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${sx * 100}%`,
              width: "38%",
              translate: "-50% 0",
              background: "linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,250,235,0.75) 50%, rgba(255,255,255,0) 100%)",
              pointerEvents: "none",
            }}
          />
        )}
        <div style={{ fontFamily: fonts.sans, fontWeight: 600, fontSize: 24, letterSpacing: "0.16em", color: NY.burgundy }}>ЗАКАЗАТЬ В WHATSAPP</div>
        <div style={{ fontFamily: fonts.sans, fontWeight: 600, fontSize: 38, letterSpacing: "0.04em", color: NY.burgundyDeep, marginTop: 2 }}>+7 777 155 35 35</div>
      </div>
      <div style={{ fontFamily: fonts.sans, fontWeight: 500, fontSize: 24, letterSpacing: "0.18em", color: NY.ivory, opacity: ip(f, [at + 12, at + 24], [0, 1]) }}>
        МАНГИЛИК ЕЛ, 35 · АСТАНА
      </div>
    </div>
  );
};

// 29 s: finale starts on the 560 bar, the bow lands on the 639 climax; end card complete from ~22.6 s.
export const FinaleScene: React.FC = () => <FinaleStage c={639 - T.finale[0]} pulse={735 - T.finale[0]} />;
