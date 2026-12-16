import { AbsoluteFill, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { measureText } from "@remotion/layout-utils";
import { Watermark } from "../components/Watermark";
import { easeInOut, easeOut, ip } from "../theme";
import { Caps, TrackIn } from "../gift/lux";
import { AIR, CONTACT, P, RibbonPolys, SATIN_RED, spline, spring, sway } from "../gift/ribbon";
import { BlackEnvelope, IgGlyph, LogoMark, MK, MonkeCert, NeonIcon, NeonSanta, PinGlyph, RedBow, WaGlyph, Wood, mkFonts } from "./kit";

// «MONKE Barbershop — подарочный сертификат на Новый год», 30 s, same story as the SENSES film:
// question → the sleeve tied with a ribbon → the certificate pulled out and filled in → the services,
// threaded on the ribbon → who it is for, on gift tags → three branches, the product, Instagram + WhatsApp.
// Music: mixkit_818 conformed to 120 BPM, beats every 30 frames (half-time groove), lift at 22 s.
// VO (Maxim, ElevenLabs) is premixed in public/audio/monke_mix.wav (audio/mix_gift.py).
export const MONKE_TOTAL = 900;
const SAFE = { top: 270, bottom: 1248 };
const RED = SATIN_RED;

// Headline / caption helpers in the MONKE type.
const Head: React.FC<{ text: string; at: number; size: number; color?: string; out?: number; track?: number; glow?: boolean }> = ({ text, at, size, color = MK.white, out, track = 0.12, glow }) => (
  <TrackIn
    text={text}
    at={at}
    size={size}
    dur={18}
    out={out}
    track={track}
    font={mkFonts.head}
    weight={600}
    color={color}
    style={glow ? { textShadow: `0 0 18px rgba(255,35,53,0.75), 0 0 42px rgba(255,35,53,0.45)` } : undefined}
  />
);
const Small: React.FC<{ text: string; at: number; size?: number; color?: string }> = ({ text, at, size = 28, color = MK.white }) => <Caps text={text} at={at} size={size} color={color} />;

const TopTitle: React.FC<{ l1: string; l2: string; at: number; out?: number; c2?: string }> = ({ l1, l2, at, out, c2 = MK.redLight }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
    <Head text={l1} at={at} size={58} out={out} />
    <Head text={l2} at={at + 6} size={58} out={out} color={c2} />
  </div>
);

// ───────────────────────── 1. Hook: the neon Santa switches on over the question ─────────────────────────
const HOOK_CTRL: P[] = [
  { x: 1260, y: 760 },
  { x: 900, y: 840 },
  { x: 540, y: 860 },
  { x: 170, y: 930 },
  { x: 80, y: 1110 },
  { x: 210, y: 1330 },
  { x: 540, y: 1400 },
  { x: 875, y: 1340 },
  { x: 1000, y: 1160 },
  { x: 930, y: 1480 },
  { x: 480, y: 1660 },
  { x: -260, y: 1780 },
];
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const path = spline(HOOK_CTRL.map((p, i) => ({ x: p.x, y: p.y + Math.sin(f * 0.06 + i * 0.9) * 7 })), 280);
  const to = ip(f, [8, 74], [0, 1], Easing.bezier(0.42, 0, 0.2, 1));
  const from = ip(f, [60, 104], [0, 1], Easing.bezier(0.6, 0, 0.85, 0.6));
  const tw = (u: number) => 0.35 + 1.25 * Math.sin(u * 3.3 + f * 0.035) + 0.45 * Math.sin(u * 8.1 - f * 0.05);
  const depth = (u: number) => path[Math.round(u * (path.length - 1))].y - 1010;
  const ribbon = (layer: "front" | "back") => (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <RibbonPolys id={`mh-${layer}`} path={path} width={74} twist={tw} from={from} to={to} depth={depth} layer={layer} satin={RED} />
    </svg>
  );
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 540 - 190, top: 300, scale: String(ip(f, [0, 100], [1, 1.04], (t) => t)) }}>
        <NeonSanta at={3} off={84} width={380} />
      </div>
      {ribbon("back")}
      <div style={{ position: "absolute", left: 0, right: 0, top: 830, display: "flex", flexDirection: "column", alignItems: "center", gap: 0 }}>
        {["НЕ ЗНАЕШЬ,", "ЧТО ПОДАРИТЬ ЕМУ", "НА НОВЫЙ ГОД?"].map((l, i) => (
          <Head key={l} text={l} at={2 + i * 4} size={i === 1 ? 92 : 96} out={88} track={0.14} color={i === 1 ? MK.white : MK.white} />
        ))}
      </div>
      {ribbon("front")}
    </AbsoluteFill>
  );
};

// ───────────────────────── 2–3. Sleeve → ribbon → bow → sleeve off → certificate ─────────────────────────
type OpenTiming = { envIn: number; bandA: number; bandB: number; bowAt: number; sweep: number; camA: number; camB: number; untie: number; pull: number; lift: number; fill: number; exit: number };
const OPEN: OpenTiming = { envIn: 100, bandA: 108, bandB: 150, bowAt: 148, sweep: 180, camA: 100, camB: 330, untie: 222, pull: 234, lift: 251, fill: 282, exit: 306 };
const ENV_W = 760;
const ENV_CY = 900;
const ENV = { x: 540 - ENV_W / 2, y: ENV_CY - (ENV_W * 0.72) / 2, w: ENV_W, h: ENV_W * 0.72 };
const CARD_W = 860;
const CARD_H = (CARD_W * 1055) / 1490;
const BAND_X = ENV.x + ENV.w * 0.17;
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
const BAND_ON = 0.5;

const OpenStage: React.FC<{ g: number; t: OpenTiming }> = ({ g, t }) => {
  const cam = { scale: ip(g, [t.camA, t.camB], [0.96, 1.03], (x) => x), float: Math.sin(g * 0.05) * 6 };
  const enter = ip(g, [t.envIn, t.envIn + 16], [0, 1]);
  const rise = ip(g, [t.envIn, t.envIn + 30], [60, 0], easeOut);
  const slack = 80 * (1 - spring(g - (t.bowAt - 2), 0.32, 7));
  const untie = ip(g, [t.untie, t.untie + 18], [0, 1], Easing.bezier(0.5, 0, 0.75, 0.6));
  const pullE = Easing.bezier(0.55, 0, 0.3, 1);
  const envX = ip(g, [t.pull, t.pull + 32], [0, -1000], pullE);
  const envY = ip(g, [t.pull, t.pull + 32], [0, 120], pullE);
  const envR = ip(g, [t.pull, t.pull + 32], [0, -7], pullE);
  const lift = ip(g, [t.lift, t.lift + 30], [0, 1], easeInOut);
  const inner = ENV.w - 40;
  const cardW = inner + (CARD_W - inner) * lift;
  const baseX = ENV.x + 20 + ip(g, [t.pull, t.pull + 26], [0, 70], easeInOut);
  const baseY = ENV.y + 4;
  const cardX = baseX + (540 - CARD_W / 2 - baseX) * lift;
  const cardY = baseY + (ENV_CY - CARD_H / 2 - baseY) * lift;
  const hidden = Math.max(0, ENV.x + ENV.w + envX - cardX);
  const exit = ip(g, [t.exit, t.exit + 22], [0, 1], Easing.bezier(0.5, 0, 0.75, 0.6));
  const unwrapped = g >= t.untie;
  const lf = useCurrentFrame();
  const toLocal = (gf: number) => gf - g + lf;
  const tw = (u: number) => (u < BAND_ON ? Math.sin(u * 7 - g * 0.09) * 0.85 + 0.28 : 0.1);
  const path = bandPath(unwrapped ? 0 : slack);
  const to = ip(g, [t.bandA, t.bandB], [0, 1], easeInOut);
  return (
    <AbsoluteFill style={{ opacity: enter * (1 - exit), translate: `0px ${rise + exit * 50}px` }}>
      <AbsoluteFill style={{ scale: String(cam.scale), translate: `0px ${cam.float}px` }}>
        <div style={{ position: "absolute", left: ENV.x + envX, top: ENV.y + envY, rotate: `${envR}deg` }}>
          <BlackEnvelope width={ENV.w} sweepAt={toLocal(t.sweep)} />
        </div>
        {unwrapped && (
          <div style={{ position: "absolute", left: cardX, top: cardY, rotate: `${ip(lift, [0, 1], [0, -1.5])}deg`, clipPath: hidden > 0 ? `inset(-60px -60px -80px ${hidden}px)` : undefined }}>
            <MonkeCert width={cardW} fillAt={toLocal(t.fill)} />
          </div>
        )}
        <div style={{ position: "absolute", inset: 0, opacity: 1 - untie, translate: `${-700 * untie}px ${-160 * untie}px` }}>
          <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
            <RibbonPolys id="mb-air" path={path} width={66} twist={tw} to={Math.min(to, BAND_ON + 0.01)} shadow={AIR} satin={RED} />
            {to > BAND_ON && <RibbonPolys id="mb-on" path={path} width={66} twist={tw} from={BAND_ON} to={to} shadow={CONTACT} satin={RED} />}
          </svg>
        </div>
        <div style={{ position: "absolute", left: BAND_X - 140, top: ENV.y - 107, opacity: 1 - ip(g, [t.untie, t.untie + 12], [0, 1]) }}>
          <RedBow
            size={280}
            p={unwrapped ? 1 - ip(g, [t.untie, t.untie + 12], [0, 1], easeInOut) * 0.7 : spring(g - t.bowAt)}
            sway={unwrapped ? -6 * ip(g, [t.untie, t.untie + 12], [0, 1]) : sway(g - t.bowAt - 12, 9, 0.25, 18)}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// One scene for the whole envelope/card story (global frames 100–330).
const OpenScene: React.FC = () => {
  const l = useCurrentFrame();
  const g = l + 100;
  return (
    <AbsoluteFill>
      <OpenStage g={g} t={OPEN} />
      <TopTitle l1="ПОДАРОЧНЫЙ СЕРТИФИКАТ" l2="MONKE BARBERSHOP" at={4} out={118} />
      <TopTitle l1="СТИЛЬНЫЙ ПОДАРОК" l2="ДЛЯ НАСТОЯЩЕГО МУЖЧИНЫ" at={132} out={206} c2={MK.white} />
    </AbsoluteFill>
  );
};

// ───────────────────────── 4. Services, threaded on the ribbon, each with its neon sign ─────────────────────────
const WORDS: { w: string; at: number; pre?: string; icon: "scissors" | "beard" | "care"; max?: number }[] = [
  { w: "СТРИЖКА", at: 6, icon: "scissors" },
  { w: "БОРОДЫ", at: 54, pre: "ОФОРМЛЕНИЕ", icon: "beard" },
  { w: "ЛИЦОМ", at: 102, pre: "УХОД ЗА", icon: "care" },
];
const SAFE_W = 820;
const LS_REST = 0.03;
const LS_IN = 0.1;
const CY = 990;
const layoutWord = (w: string, max = 230) => {
  const font = { fontFamily: mkFonts.head, fontWeight: "600" as const };
  const unit = measureText({ text: w, fontSize: 100, ...font }).width / 100;
  const size = Math.min(max, SAFE_W / (1.035 * (unit + LS_REST * (w.length - 1))));
  const x = w.split("").map((_, i) => (i === 0 ? 0 : measureText({ text: w.slice(0, i), fontSize: size, ...font }).width));
  const adv = w.split("").map((_, i) => measureText({ text: w.slice(0, i + 1), fontSize: size, ...font }).width - x[i]);
  return { size, x, adv };
};

const WordWeave: React.FC<{ w: string; at: number; until: number; pre?: string; icon: "scissors" | "beard" | "care"; max?: number }> = ({ w, at, until, pre, icon, max }) => {
  const f = useCurrentFrame();
  const { size, x, adv } = layoutWord(w, max);
  const ls = ip(f, [at, at + 26], [LS_IN, LS_REST], easeOut) * size;
  const total = x[x.length - 1] + adv[adv.length - 1] + ls * (w.length - 1);
  const left = 540 - total / 2;
  const lx = x.map((v, i) => left + v + ls * i);
  const inA = ip(f, [at, at + 16], [0, 1], easeOut);
  const outA = ip(f, [until, until + 10], [1, 0], easeInOut);
  const push = ip(f, [at, until + 10], [1.0, 1.03], (t) => t);
  const ry = CY + size * 0.2;
  const path = spline(Array.from({ length: 8 }).map((_, i) => ({ x: -260 + i * 228, y: ry + Math.sin(i * 1.15 + at * 0.05) * 14 })), 240);
  const to = ip(f, [at - 6, at + 16], [0, 1], Easing.bezier(0.42, 0, 0.25, 1));
  const from = ip(f, [at + 6, at + 27], [0, 1], Easing.bezier(0.55, 0, 0.6, 1));
  const tw = (u: number) => 0.3 + 0.55 * Math.sin(u * 3.1 + f * 0.04) + 0.25 * Math.sin(u * 7.3 - f * 0.03);
  const depth = (u: number) => {
    const px = path[Math.round(u * (path.length - 1))].x;
    let idx = -1;
    for (let i = 0; i < lx.length; i++) if (px >= lx[i] - ls / 2) idx = i;
    return idx < 0 || idx % 2 === 0 ? 1 : -1;
  };
  if (f < at - 4 || f > until + 12) return null;
  const top = CY - size * 0.62; // Oswald caps: optical centre on the ribbon line
  const ribbon = (layer: "front" | "back") => (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {layer === "back" && <RibbonPolys id={`mw-${at}-sh`} path={path} width={48} twist={tw} from={from} to={to} paint="shadow" shadow={{ dx: 6, dy: 14, blur: 8, opacity: 0.55 }} satin={RED} />}
      <RibbonPolys id={`mw-${at}-${layer}`} path={path} width={48} twist={tw} from={from} to={to} depth={depth} layer={layer} paint="ribbon" satin={RED} />
    </svg>
  );
  const letters = (shadow: boolean) =>
    w.split("").map((ch, i) => (
      <div
        key={`${shadow ? "s" : "l"}${i}`}
        style={{
          position: "absolute",
          left: lx[i],
          top,
          fontFamily: mkFonts.head,
          fontWeight: 600,
          fontSize: size,
          lineHeight: 1.2,
          color: shadow ? "transparent" : MK.white,
          textShadow: shadow ? "0 16px 30px rgba(0,0,0,0.7)" : undefined,
          opacity: inA * ip(f, [at + i * 0.8, at + 10 + i * 0.8], [0, 1]),
        }}
      >
        {ch}
      </div>
    ));
  const preTop = top - 6 - 84;
  const iconTop = (pre ? preTop : top + 10) - 170;
  return (
    <AbsoluteFill style={{ opacity: outA, translate: `0px ${ip(f, [until, until + 10], [0, -14])}px` }}>
      <AbsoluteFill style={{ scale: String(push) }}>
        <div style={{ position: "absolute", left: 540 - 75, top: iconTop }}>
          <NeonIcon name={icon} at={at - 4} width={150} />
        </div>
        {pre && (
          <div style={{ position: "absolute", left: 0, right: 0, top: preTop, display: "flex", justifyContent: "center" }}>
            <Head text={pre} at={at - 2} size={76} track={0.14} />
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

const WordsScene: React.FC = () => (
  <AbsoluteFill>
    {WORDS.map((w, i) => (
      <WordWeave key={w.w} {...w} until={i < WORDS.length - 1 ? WORDS[i + 1].at - 6 : 140} />
    ))}
  </AbsoluteFill>
);

// ───────────────────────── 5. Who it is for: tags on the red garland ─────────────────────────
const TAGS: { word: string; x: number; len: number; red?: boolean }[] = [
  { word: "папы", x: 200, len: 210 },
  { word: "брата", x: 420, len: 330 },
  { word: "друга", x: 640, len: 190 },
  { word: "любимого", x: 862, len: 340, red: true },
];
const tagScript = (word: string, W: number, max: number) => Math.min(max, (W - 36) / (measureText({ text: word, fontSize: 100, fontFamily: mkFonts.script, fontWeight: "400" }).width / 100));

const TagsScene: React.FC<{ lands: number[]; pull: number; captionAt: number }> = ({ lands, pull, captionAt }) => {
  const f = useCurrentFrame();
  const garlandY = (x: number) => {
    const base = 480 + 70 * (1 - Math.pow((x - 540) / 680, 2));
    let dip = 0;
    TAGS.forEach((t, i) => (dip += 22 * spring(f - lands[i], 0.35, 7) * Math.exp(-Math.pow((x - t.x) / 210, 2))));
    return base + dip;
  };
  const pts: P[] = [];
  for (let x = -140; x <= 1220; x += 10) pts.push({ x, y: garlandY(x) });
  const up = ip(f, [pull, pull + 20], [0, 1], Easing.bezier(0.55, 0, 0.8, 0.5));
  return (
    <AbsoluteFill style={{ translate: `0px ${-540 * up}px`, opacity: 1 - ip(f, [pull + 6, pull + 20], [0, 1]) }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <Small text="ДЛЯ САМЫХ ВАЖНЫХ" at={captionAt} size={30} />
        <Small text="МУЖЧИН В ТВОЕЙ ЖИЗНИ" at={captionAt + 4} size={30} color={MK.redLight} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <RibbonPolys id="mgar" path={pts} width={46} twist={(u) => Math.sin(u * 6 + f * 0.05) * 0.5 + 0.25} to={ip(f, [captionAt - 6, captionAt + 12], [0, 1], easeInOut)} satin={RED} />
      </svg>
      {TAGS.map((t, i) => {
        const tt = f - lands[i];
        if (tt < -10) return null;
        const ay = garlandY(t.x) - 4;
        const fall = tt < 0 ? -320 * Math.pow(-tt / 10, 2) : 0;
        const bounce = tt >= 0 ? 14 * Math.exp(-tt / 7) * Math.sin(tt * 0.55) : 0;
        const len = t.len + fall + bounce;
        const ang = sway(tt, i % 2 ? 4 : -4, 0.22, 24);
        const W = t.red ? 236 : 210;
        const H = t.red ? 316 : 290;
        const slack = Math.max(0, -fall);
        return (
          <div key={t.word} style={{ position: "absolute", left: t.x, top: ay, width: 0, height: 0, rotate: `${ang}deg`, transformOrigin: "0 0", opacity: ip(tt, [-10, -6], [0, 1]) }}>
            <svg width={200} height={Math.max(10, t.len + 40)} style={{ position: "absolute", left: -100, top: 0, overflow: "visible" }}>
              <path d={`M100,0 Q${100 + slack * 0.25},${Math.max(4, len) / 2} 100,${Math.max(4, len)}`} stroke="#D8D4CE" strokeWidth={2.4} fill="none" />
            </svg>
            <div
              style={{
                position: "absolute",
                left: -W / 2,
                top: len,
                width: W,
                height: H,
                borderRadius: `${W * 0.12}px ${W * 0.12}px 14px 14px`,
                background: t.red ? `linear-gradient(150deg, #FF4A50, ${MK.red} 50%, ${MK.redDeep})` : "linear-gradient(170deg, #2A2A2E, #19191C 60%, #101012)",
                boxShadow: "0 26px 44px rgba(0,0,0,0.65), 0 3px 8px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.12)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <div style={{ position: "absolute", top: 20, width: 20, height: 20, borderRadius: 10, background: MK.black, boxShadow: `inset 0 0 0 4px ${t.red ? "#FF8A86" : "#55555A"}` }} />
              <div style={{ fontFamily: mkFonts.sans, fontWeight: 600, fontSize: 24, letterSpacing: "0.3em", color: t.red ? "#FFE3E0" : MK.grey, marginTop: 30 }}>ДЛЯ</div>
              <div style={{ fontFamily: mkFonts.script, fontSize: tagScript(t.word, W, t.red ? 72 : 70), lineHeight: 1.15, color: MK.white, whiteSpace: "nowrap" }}>{t.word}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ───────────────────────── 6. Finale: branches, the bow on the lift, slogan, Instagram + WhatsApp ─────────────────────────
const E2 = { x: 140, y: 440, w: 520, h: 520 * 0.72 };
const BX = E2.x + E2.w * 0.17;
const finPath = (slack: number) =>
  spline(
    [
      { x: -260, y: 520 },
      { x: 20, y: 450 + slack },
      { x: BX - 50, y: 380 + slack * 0.35 },
      { x: BX, y: E2.y },
      { x: BX, y: E2.y + E2.h },
      { x: BX - 4, y: E2.y + E2.h + 26 },
    ],
    220,
  );
const FIN_ON = 0.5;
const BRANCHES = ["БУХАР ЖЫРАУ, 40", "АХМЕТ БАЙТУРСЫНУЛЫ, 32/4", "КАЙЫМ МУХАМЕДХАНОВ, 20"];

const Finale: React.FC<{ c: number; branches: [number, number]; slogan: [number, number]; cta: number; pulses: [number, number] }> = ({ c, branches, slogan, cta, pulses }) => {
  const l = useCurrentFrame();
  const rib = 4;
  const slack = 100 * (1 - spring(l - (rib + 10), 0.3, 7));
  const path = finPath(slack);
  const to = ip(l, [rib, rib + 26], [0, 1], easeInOut);
  const tw = (u: number) => (u < FIN_ON ? Math.sin(u * 7 - l * 0.08) * 0.8 + 0.28 : 0.1);
  const cam = ip(l, [10, c + 200], [1.0, 1.04], easeInOut);
  const brOut = ip(l, [branches[1], branches[1] + 12], [1, 0], easeInOut);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.top + 2, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <Small text="ПОДАРОЧНЫЙ СЕРТИФИКАТ" at={10} size={30} />
        <Small text="MONKE BARBERSHOP" at={16} size={26} color={MK.redLight} />
      </div>
      <AbsoluteFill style={{ scale: String(cam), transformOrigin: "540px 720px", opacity: ip(l, [0, 16], [0, 1]), translate: `0px ${ip(l, [0, 30], [60, 0], easeOut)}px` }}>
        <div style={{ position: "absolute", left: E2.x, top: E2.y }}>
          <BlackEnvelope width={E2.w} sweepAt={c + 12} />
        </div>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <RibbonPolys id="mf-air" path={path} width={54} twist={tw} to={Math.min(to, FIN_ON + 0.01)} shadow={AIR} satin={RED} />
          {to > FIN_ON && <RibbonPolys id="mf-on" path={path} width={54} twist={tw} from={FIN_ON} to={to} shadow={CONTACT} satin={RED} />}
        </svg>
        <div style={{ position: "absolute", left: BX - 105, top: E2.y - 80 }}>
          <RedBow size={210} p={spring(l - (c - 14))} sway={sway(l - (c - 2), 10, 0.25, 18)} />
        </div>
        <div style={{ position: "absolute", left: 430, top: 640 + ip(l, [0, 30], [40, 0], easeOut), rotate: "3deg" }}>
          <MonkeCert width={480} fillAt={-400} />
        </div>
      </AbsoluteFill>
      {/* three branches, while the voice names them; then the slogan takes their place */}
      {l < branches[1] + 14 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1030, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: brOut }}>
          <Head text="3 ФИЛИАЛА ПО ГОРОДУ" at={branches[0]} size={64} track={0.12} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, marginTop: 8 }}>
            {BRANCHES.map((b, i) => (
              <div key={b} style={{ display: "flex", alignItems: "center", gap: 14, opacity: ip(l, [branches[0] + 8 + i * 5, branches[0] + 20 + i * 5], [0, 1]), translate: `${ip(l, [branches[0] + 8 + i * 5, branches[0] + 24 + i * 5], [-24, 0], easeOut)}px 0px` }}>
                <PinGlyph size={30} color={MK.neonRed} />
                <span style={{ fontFamily: mkFonts.sans, fontWeight: 500, fontSize: 30, letterSpacing: "0.12em", color: MK.white }}>{b}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1010, display: "flex", flexDirection: "column", alignItems: "center", gap: 0 }}>
        <Head text="ПОДАРИ СТИЛЬ" at={slogan[0]} size={78} track={0.14} />
        <Head text="ПОДАРИ MONKE" at={slogan[1]} size={78} track={0.14} color={MK.redLight} glow />
      </div>
      <Cta at={cta} pulses={pulses} />
    </AbsoluteFill>
  );
};

// Instagram (the order channel) and the WhatsApp number of the Мухамедханова branch, side by side.
// Each pill swells, glows and is swept with light when the voice names it.
const Pill: React.FC<{ at: number; pulse: number; label: string; value: string; icon: React.ReactNode; red?: boolean }> = ({ at, pulse, label, value, icon, red }) => {
  const f = useCurrentFrame();
  const a = ip(f, [at, at + 14], [0, 1], easeOut);
  const swell = spring(f - pulse, 0.3, 6) * (1 - ip(f, [pulse + 40, pulse + 58], [0, 0.6], easeInOut));
  const breath = f > pulse + 40 ? 0.01 * Math.sin(((f - pulse - 40) / 45) * Math.PI * 2) : 0;
  const glow = Math.max(0, swell) * (0.75 + 0.25 * Math.sin((f - pulse) * 0.25));
  const sx = ip(f, [pulse, pulse + 22], [-0.4, 1.4], easeInOut);
  const glowC = red ? "255,35,53" : "255,255,255";
  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 22px 12px 16px",
        borderRadius: 999,
        background: red ? `linear-gradient(160deg, #FF4A50, ${MK.red} 55%, ${MK.redDeep})` : "linear-gradient(160deg, #FFFFFF, #ECEAE6)",
        boxShadow: `0 14px 30px rgba(0,0,0,0.55), 0 0 ${16 + 34 * glow}px ${3 + 8 * glow}px rgba(${glowC},${0.5 * glow})`,
        opacity: a,
        translate: `0px ${(1 - a) * 18}px`,
        scale: String(1 + 0.1 * swell + breath),
      }}
    >
      {f >= pulse && f <= pulse + 24 && (
        <div style={{ position: "absolute", top: 0, bottom: 0, left: `${sx * 100}%`, width: "40%", translate: "-50% 0", background: "linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0) 100%)" }} />
      )}
      {icon}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span style={{ fontFamily: mkFonts.sans, fontWeight: 600, fontSize: 17, letterSpacing: "0.14em", color: red ? "#FFE3E0" : "#55555A" }}>{label}</span>
        <span style={{ fontFamily: mkFonts.sans, fontWeight: 700, fontSize: 26, letterSpacing: "0.01em", color: red ? MK.white : MK.black, marginTop: 2 }}>{value}</span>
      </div>
    </div>
  );
};

const Cta: React.FC<{ at: number; pulses: [number, number] }> = ({ at, pulses }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1196, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      <div style={{ display: "flex", gap: 14 }}>
        <Pill at={at} pulse={pulses[0]} label="ПИШИТЕ В INSTAGRAM" value="@monke__barbershop" icon={<IgGlyph size={38} color={MK.white} />} red />
        <Pill at={at + 6} pulse={pulses[1]} label="WHATSAPP" value="+7 702 359 81 20" icon={<WaGlyph size={38} color="#1FAF57" />} />
      </div>
      <div style={{ fontFamily: mkFonts.sans, fontWeight: 500, fontSize: 22, letterSpacing: "0.2em", color: MK.grey, opacity: ip(f, [at + 14, at + 26], [0, 1]) }}>3 ФИЛИАЛА ПО ГОРОДУ</div>
    </div>
  );
};

// ───────────────────────── Timeline ─────────────────────────
// VO phrase starts (global frames): hook 5, offer 104, «стильный подарок» 231, services 336 / 384 / 432,
// tags line 489 (папы 499, брата 518, друга 540), «и для любимого» 563 (572), branches 618,
// «Подари стиль» 672, «Подари Монки» 708, CTA 756 («Инстаграм» 805, «Ватсап» 834).
const Dissolve: React.FC<{ dur: number; inF?: number; outF?: number; children: React.ReactNode }> = ({ dur, inF = 0, outF = 0, children }) => {
  const f = useCurrentFrame();
  const a = (inF ? ip(f, [0, inF], [0, 1], easeInOut) : 1) * (outF ? ip(f, [dur - outF, dur], [1, 0], easeInOut) : 1);
  return <AbsoluteFill style={{ opacity: a }}>{children}</AbsoluteFill>;
};

export const MonkeGift: React.FC<{ watermark?: boolean }> = ({ watermark = true }) => {
  const f = useCurrentFrame();
  // the neon's red spill follows the Santa in the hook, then settles behind the product
  const glowA = f < 100 ? 0.16 * ip(f, [3, 12], [0, 1]) * (1 - ip(f, [84, 96], [0, 0.6])) : 0.08;
  return (
    <AbsoluteFill style={{ backgroundColor: MK.black }}>
      <Wood glow={f < 100 ? [540, 520] : [540, 900]} glowA={glowA} />
      <LogoMark />
      <Sequence name="Hook" from={0} durationInFrames={110}>
        <Dissolve dur={110} outF={14}>
          <Hook />
        </Dissolve>
      </Sequence>
      <Sequence name="Open" from={100} durationInFrames={230}>
        <OpenScene />
      </Sequence>
      <Sequence name="Services" from={330} durationInFrames={162}>
        <Dissolve dur={162} outF={14}>
          <WordsScene />
        </Dissolve>
      </Sequence>
      <Sequence name="Tags" from={478} durationInFrames={140}>
        <Dissolve dur={140} inF={14}>
          <TagsScene lands={[21, 40, 62, 94]} pull={118} captionAt={4} />
        </Dissolve>
      </Sequence>
      <Sequence name="Finale" from={600} durationInFrames={300}>
        <Finale c={60} branches={[16, 66]} slogan={[72, 108]} cta={148} pulses={[205, 234]} />
      </Sequence>
      {watermark && <Watermark />}
      <Audio src={staticFile("audio/monke_mix.wav")} />
    </AbsoluteFill>
  );
};
