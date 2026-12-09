// Test scene 01 (10 s, 9:16): "Tasks pile up while the hero scrolls his phone".
// Usage: node scene-test01.mjs <out.mp4-without-audio> [--still t1,t2,...]
import { createCanvas } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { makeDesign, drawHero, INK, PAPER } from './rig.mjs';

const W = 1080, H = 1920, FPS = 24, DUR = 10, N = FPS * DUR;
const BG = '#f6f3ec', FLOOR_LINE = '#dcd6ca', SHADOW = 'rgba(40,30,10,0.09)', GRAY = '#cfc9bd';
const D = 170, dz = makeDesign(D), lw = dz.lw;
const FLOOR = 1430;
const HERO_X = 0.62 * W;
const STACK_X = 0.25 * W;
const footSpread = 0.2 * D;
const legReach = dz.thigh + dz.shin - 2;
const standY = FLOOR - lw * 0.6 - Math.sqrt(legReach ** 2 - (footSpread - dz.hipHalf) ** 2);

// ---------- keyframe tracks ----------
const ease = {
  l: (t) => t,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  o: (t) => 1 - (1 - t) ** 3,
  i: (t) => t * t * t,
  g: (t) => t * t,
  back: (t) => { const c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
};
function track(keys) { // keys: [t, value, easeToThisKey]
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e = 'io'] = keys[i], [t0, v0] = keys[i - 1];
      if (t <= t1) { const u = ease[e]((t - t0) / (t1 - t0)); return v0 + (v1 - v0) * u; }
    }
    return keys[keys.length - 1][1];
  };
}
const T = {
  hipX: track([[0, 0], [3.5, 0], [4.0, 0.06 * D], [7.25, 0.06 * D], [7.85, 0.62 * D, 'o']]),
  hipLift: track([[0, 0], [7.2, 0], [7.3, 0.08 * D, 'o'], [7.55, -0.42 * D, 'o'], [7.85, 0.0, 'i'], [8.0, 0.14 * D, 'o'], [8.35, 0.03 * D, 'io'], [10, 0.02 * D]]),
  feetShift: track([[0, 0], [7.35, 0], [7.85, 0.62 * D, 'o']]),
  feetLift: track([[0, 0], [7.3, 0], [7.5, 0.32 * D, 'o'], [7.85, 0, 'i']]),
  lean: track([[0, 0], [2.2, 0], [2.5, 0.05], [3.0, 0.03], [3.3, 0], [3.7, 0.09], [4.1, 0.07], [4.6, 0.02], [7.0, 0.02], [7.15, -0.1, 'o'], [7.6, -0.05], [8.0, -0.02], [10, -0.03]]),
  tilt: track([[0, 0], [0.75, 0], [1.0, -0.12], [1.8, -0.02], [2.1, 0.05], [2.4, -0.06], [3.1, -0.04], [3.3, 0.08, 'o'], [4.0, 0.06], [4.6, 0.16], [6.9, 0.14], [7.05, -0.08, 'o'], [7.5, -0.1], [8.5, -0.06], [9.2, -0.02], [10, -0.05]]),
  turn: track([[0, 0], [0.8, 0], [1.0, -0.25], [2.3, -0.2], [3.2, -0.2], [3.35, 0.3, 'o'], [4.3, 0.2], [6.95, 0.2], [7.07, -0.55, 'o'], [8.4, -0.45], [8.8, -0.05], [9.3, -0.4], [10, -0.3]]),
  browRaise: track([[0, 0], [0.7, 0], [0.85, 0.5], [1.9, 0.3], [2.1, 0.1], [3.2, 0.1], [3.35, 0.8, 'o'], [4.4, 0.3], [6.95, 0.3], [7.07, 1.3, 'o'], [8.4, 1.1], [9.0, 0.7], [10, 0.7]]),
  browTilt: track([[0, 0], [1.9, 0], [2.2, 0.9], [3.1, 0.9], [3.3, 0], [6.95, 0], [7.07, 0.2], [8.3, 0.4], [8.8, 1.0], [10, 1.0]]),
  mouthC: track([[0, 0], [2.0, 0], [2.3, -0.4], [3.1, -0.4], [3.4, 0.7, 'o'], [5.3, 0.8], [5.4, 1], [5.95, 1], [6.1, 0.8], [6.95, 0.8], [7.05, 0], [10, -0.2]]),
  mouthO: track([[0, 0], [5.35, 0], [5.45, 0.55, 'o'], [5.6, 0.35], [5.72, 0.55], [5.85, 0.35], [6.0, 0, 'io'], [7.0, 0], [7.1, 0.9, 'o'], [8.5, 0.8], [8.8, 0.35], [9.2, 0.0], [10, 0]]),
  mouthW: track([[0, 1], [7.0, 1], [7.1, 0.75], [8.6, 0.8], [9.2, 1], [10, 1]]),
  wavy: track([[0, 0], [2.1, 0], [2.35, 0.9], [3.1, 0.9], [3.3, 0], [9.1, 0], [9.3, 1.0], [10, 1.0]]),
  eyeScale: track([[0, 1], [3.2, 1], [3.35, 1.12, 'o'], [3.8, 1], [7.0, 1], [7.1, 1.35, 'o'], [8.6, 1.3], [9.2, 1.12], [10, 1.12]]),
  camS: track([[0, 1.0], [7.0, 1.06, 'l'], [8.0, 1.08], [9.2, 1.85, 'io'], [10, 1.9]]),
  camFx: track([[0, 0.47 * W], [7.0, 0.48 * W], [8.0, 0.5 * W], [9.2, HERO_X + 0.52 * D, 'io'], [10, HERO_X + 0.52 * D]]),
  camFy: track([[0, 0.53 * H], [7.0, 0.52 * H], [8.0, 0.52 * H], [9.2, standY - 1.3 * D - 0.5 * D - 0.15 * D, 'io'], [10, standY - 1.3 * D - 0.62 * D]]),
};
const blinks = [0.35, 2.55, 3.95, 5.05, 6.45, 8.95, 9.75];
const eyeOpenAt = (t) => { let o = 1; for (const b of blinks) { const d = Math.abs(t - b); if (d < 0.07) o = Math.min(o, d / 0.07 * 0.9); } return o; };

// ---------- props ----------
const BOX_H = 0.6 * D, BOX_W = 1.02 * D;
const boxes = [
  { t0: 0.65, t1: 1.9, h: BOX_H, w: BOX_W, rot: -0.03 },
  { t0: 4.45, t1: 4.9, h: BOX_H, w: BOX_W * 0.96, rot: 0.025 },
  { t0: 5.15, t1: 5.6, h: BOX_H, w: BOX_W, rot: -0.02 },
  { t0: 5.85, t1: 6.3, h: BOX_H, w: BOX_W * 0.94, rot: 0.03 },
  { t0: 6.55, t1: 7.0, h: 1.1 * D, w: BOX_W * 1.08, rot: -0.015 },
];
{ let y = FLOOR; for (const b of boxes) { b.restY = y - b.h / 2; y -= b.h - lw * 0.5; } }
function boxState(b, t) {
  if (t < b.t0) return null;
  const startY = -0.12 * D;
  if (t >= b.t1) {
    const k = t - b.t1, bounce = k < 0.25 ? Math.sin(k / 0.25 * Math.PI) * 0.06 * D * (1 - k / 0.25) : 0;
    return { x: STACK_X, y: b.restY - bounce, r: b.rot };
  }
  const u = ease.g((t - b.t0) / (b.t1 - b.t0));
  return { x: STACK_X + Math.sin((t - b.t0) * 5) * 0.08 * D * (1 - u), y: startY + (b.restY - startY) * u, r: b.rot + (1 - u) * 0.35 * Math.sin((t - b.t0) * 3) };
}
function drawBox(ctx, s, b) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r);
  const w = b.w, h = b.h, r = 0.06 * D;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, r);
  ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  // icon-only task card: empty checkbox + two blank bars (no text)
  const cb = 0.2 * D, cx = -w / 2 + 0.14 * D;
  ctx.beginPath(); ctx.roundRect(cx, -cb / 2, cb, cb, 0.03 * D); ctx.lineWidth = lw * 0.7; ctx.stroke();
  ctx.lineCap = 'round'; ctx.strokeStyle = GRAY; ctx.lineWidth = lw * 0.9;
  const bx = cx + cb + 0.1 * D;
  ctx.beginPath(); ctx.moveTo(bx, -0.05 * D); ctx.lineTo(w / 2 - 0.12 * D, -0.05 * D); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx, 0.06 * D); ctx.lineTo(w / 2 - 0.26 * D, 0.06 * D); ctx.stroke();
  ctx.restore();
}
const PHONE_T = 3.15, GRAB_T = 4.05;
function drawPhone(ctx, x, y, sc, rot) {
  const w = 0.36 * D * sc, h = 0.62 * D * sc;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 0.07 * D * sc);
  ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.roundRect(-w / 2 + lw * 0.7 * sc, -h / 2 + lw * 0.9 * sc, w - lw * 1.4 * sc, h - lw * 1.8 * sc, 0.035 * D * sc);
  ctx.fillStyle = '#eeeae2'; ctx.fill();
  // bell icon
  ctx.fillStyle = INK; ctx.beginPath();
  const bs = 0.09 * D * sc;
  ctx.moveTo(-bs, bs * 0.6); ctx.quadraticCurveTo(-bs, -bs * 1.1, 0, -bs * 1.1); ctx.quadraticCurveTo(bs, -bs * 1.1, bs, bs * 0.6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, bs * 0.85, bs * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- pose solver for a given time ----------
function pose(t) {
  const breath = Math.sin(t * 2 * Math.PI / 2.6);
  const laugh = t > 5.35 && t < 6.0 ? Math.sin((t - 5.35) * 2 * Math.PI * 4) * 0.025 * D : 0;
  const hx = HERO_X + T.hipX(t);
  const hy = standY + T.hipLift(t) + breath * 1.6 + laugh;
  const feetX = HERO_X + T.feetShift(t);
  const fy = FLOOR - lw * 0.6 - T.feetLift(t);
  const lean = T.lean(t) + breath * 0.006;
  const S = [hx + Math.sin(lean) * dz.torsoLen, hy - Math.cos(lean) * dz.torsoLen];
  const headC = [S[0], S[1] - D / 2];
  // hands
  const restL = [hx - 0.56 * D, hy + 0.03 * D + breath * 1.5];
  const restR = [hx + 0.56 * D, hy + 0.03 * D - breath * 1.5];
  const scratch = [headC[0] - 0.47 * D, headC[1] - 0.22 * D];
  const phoneFloat = [HERO_X + 1.05 * D, standY - 0.55 * D + Math.sin(t * 4) * 6];
  const hold = [hx + 0.58 * D, S[1] + 0.34 * D];
  const armsUpL = [hx - 0.95 * D, S[1] - 0.45 * D], armsUpR = [hx + 0.95 * D, S[1] - 0.5 * D];
  const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const seg = (t0, t1, e = 'io') => ease[e](Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  let lHand = restL;
  lHand = mix(lHand, scratch, seg(2.3, 2.6) * (1 - seg(3.0, 3.3)));
  if (t > 2.6 && t < 3.0) lHand = [lHand[0] + Math.sin(t * 40) * 6, lHand[1] + Math.cos(t * 40) * 4];
  lHand = mix(lHand, armsUpL, seg(7.1, 7.35, 'o') * (1 - seg(7.9, 8.5)));
  let rHand = restR;
  rHand = mix(rHand, phoneFloat, seg(3.55, GRAB_T));
  rHand = mix(rHand, hold, seg(GRAB_T, 4.55));
  const tap = [4.85, 5.25, 6.15, 6.6].some((k) => t > k && t < k + 0.12) ? 6 : 0;
  rHand = [rHand[0], rHand[1] - tap];
  rHand = mix(rHand, armsUpR, seg(7.1, 7.35, 'o') * (1 - seg(7.9, 8.6)));
  // gaze: follows the falling box, the phone, then the stack
  let gaze = [0, 0];
  const look = (p) => { const dx = p[0] - headC[0], dy = p[1] - headC[1], d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  const b0 = boxState(boxes[0], t);
  if (t > 0.75 && t < 2.3 && b0) gaze = look([b0.x, b0.y]);
  else if (t >= 2.3 && t < 3.2) gaze = look([STACK_X, boxes[0].restY]);
  else if (t >= 3.2 && t < GRAB_T) gaze = look(phoneFloat);
  else if (t >= GRAB_T && t < 7.0) gaze = [0.85, 0.35];
  else if (t >= 7.0 && t < 8.6) gaze = look([STACK_X, boxes[4].restY - boxes[4].h / 2]);
  else if (t >= 8.6 && t < 9.1) gaze = [0.05, -0.1];
  else if (t >= 9.1) gaze = look([STACK_X, boxes[4].restY - boxes[4].h / 2]);
  return {
    hip: [hx, hy], lean, tilt: T.tilt(t) + breath * 0.01, turn: T.turn(t),
    lHand, rHand, rArmBend: t >= GRAB_T ? 1 : undefined, lFoot: [feetX - footSpread, fy], rFoot: [feetX + footSpread, fy],
    gaze, eyeOpen: eyeOpenAt(t), eyeScale: T.eyeScale(t),
    browRaise: T.browRaise(t), browTilt: T.browTilt(t),
    mouthC: T.mouthC(t), mouthO: T.mouthO(t), mouthW: T.mouthW(t), wavy: T.wavy(t),
  };
}

// ---------- frame ----------
function render(ctx, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const s = T.camS(t);
  let sx = 0, sy = 0;
  if (t > 7.0 && t < 7.35) { const k = (7.35 - t) / 0.35; sx = Math.sin(t * 90) * 14 * k; sy = Math.cos(t * 77) * 10 * k; }
  ctx.setTransform(s, 0, 0, s, W / 2 - T.camFx(t) * s + sx, H * 0.5 - T.camFy(t) * s + sy);
  // floor
  ctx.strokeStyle = FLOOR_LINE; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-2000, FLOOR + 10); ctx.lineTo(3000, FLOOR + 10); ctx.stroke();
  // shadows
  const p = pose(t);
  const lift = T.hipLift(t) < 0 ? -T.hipLift(t) : 0;
  ctx.fillStyle = SHADOW;
  ctx.beginPath(); ctx.ellipse((p.lFoot[0] + p.rFoot[0]) / 2, FLOOR + 8, 0.5 * D * (1 - lift / (1.2 * D)), 0.065 * D, 0, 0, Math.PI * 2); ctx.fill();
  if (t > boxes[0].t1 - 0.2) { ctx.beginPath(); ctx.ellipse(STACK_X, FLOOR + 8, 0.62 * D, 0.065 * D, 0, 0, Math.PI * 2); ctx.fill(); }
  // stack
  for (const b of boxes) { const st = boxState(b, t); if (st) drawBox(ctx, st, b); }
  // hero
  const k = drawHero(ctx, dz, p);
  // phone
  if (t >= PHONE_T) {
    const pop = Math.min(1, (t - PHONE_T) / 0.25);
    const sc = t < GRAB_T ? ease.back(pop) : 1;
    let px, py, pr;
    if (t < GRAB_T) { px = HERO_X + 1.05 * D; py = standY - 0.55 * D + Math.sin(t * 4) * 6; pr = Math.sin(t * 3) * 0.08; }
    else { px = k.rArm.e[0] + 0.02 * D; py = k.rArm.e[1] - 0.22 * D; pr = -0.25 + (t > 7.1 && t < 8.6 ? 0.45 : 0); }
    drawPhone(ctx, px, py, sc, pr);
    // redraw the holding hand on top of the phone
    if (t >= GRAB_T) { ctx.beginPath(); ctx.arc(k.rArm.e[0], k.rArm.e[1], lw * 0.95, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); }
  }
  // notification ping rings
  if (t > PHONE_T && t < PHONE_T + 0.6) {
    const u = (t - PHONE_T) / 0.6;
    ctx.strokeStyle = `rgba(17,17,17,${1 - u})`; ctx.lineWidth = lw * 0.6;
    ctx.beginPath(); ctx.arc(HERO_X + 1.05 * D, standY - 0.55 * D, 0.3 * D + u * 0.4 * D, 0, Math.PI * 2); ctx.stroke();
  }
}

// ---------- main ----------
const out = process.argv[2];
const stills = process.argv.indexOf('--still');
const c = createCanvas(W, H), ctx = c.getContext('2d');
if (stills > 0) {
  const ts = process.argv[stills + 1].split(',').map(Number);
  for (const t of ts) { render(ctx, t); fs.writeFileSync(`${out}-${t.toFixed(2)}.png`, c.toBuffer('image/png')); }
} else {
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', `${W}x${H}`, '-framerate', String(FPS), '-i', 'pipe:0',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < N; i++) {
    render(ctx, i / FPS);
    const img = ctx.getImageData(0, 0, W, H);
    if (!ff.stdin.write(Buffer.from(img.data.buffer))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('video written', out);
}
