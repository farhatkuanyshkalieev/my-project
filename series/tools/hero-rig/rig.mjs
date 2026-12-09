// Procedural 2D rig of the series hero, built strictly from the character passport
// (series/characters/hero/character.md, table 2.1). Every frame is drawn from the same
// fixed geometry; animation only changes pose and facial parameters, never the design.

export const INK = '#111111';
export const PAPER = '#ffffff';

const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// Fixed design (LOCKED): proportions relative to head diameter D.
export function makeDesign(D) {
  return {
    D,
    lw: Math.round(D * 0.062),        // one line weight for head, torso, arms, legs
    torsoLen: 1.3 * D,                // head 1 : torso 1.3 : legs 1.7  => ~4 head heights
    torsoTopW: 0.66 * D,              // head slightly wider than top of torso
    torsoBotW: 0.34 * D,              // tapers downward, never wider at the bottom
    upperArm: 0.62 * D, foreArm: 0.6 * D,
    thigh: 0.85 * D, shin: 0.85 * D,
    hipHalf: 0.11 * D,
    footW: 0.15 * D,                  // short rounded foot pointing toward the viewer
  };
}

// Two-bone IK. bend = +1 / -1 picks the side the middle joint goes to.
function ik(ax, ay, tx, ty, l1, l2, bend) {
  let dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const dmax = l1 + l2 - 0.001, dmin = Math.abs(l1 - l2) + 0.001;
  const dc = Math.min(dmax, Math.max(dmin, d));
  const a = Math.atan2(dy, dx);
  const cosA = (l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc);
  const al = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const jx = ax + l1 * Math.cos(a + bend * al), jy = ay + l1 * Math.sin(a + bend * al);
  return { j: [jx, jy], e: [ax + dc * Math.cos(a), ay + dc * Math.sin(a)] };
}

function stroke(ctx, pts, lw) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = INK; ctx.stroke();
}

function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill(); }

// Pose parameters (all optional):
// hip:[x,y] lean(rad) tilt(rad) turn(-1..1)
// lHand,rHand:[x,y] world targets; lFoot,rFoot:[x,y] world ankle positions
// gaze:[-1..1,-1..1] eyeOpen(0..1) eyeScale browRaise browTilt mouthC mouthO mouthW wavy
export function computeSkeleton(dz, p) {
  const { D } = dz;
  const [hx, hy] = p.hip;
  const lean = p.lean || 0;
  const up = rot(0, -1, lean), side = rot(1, 0, lean);
  const S = [hx + up[0] * dz.torsoLen, hy + up[1] * dz.torsoLen];
  const tilt = lean + (p.tilt || 0);
  const hu = rot(0, -1, tilt);
  const headR = D / 2;
  const neck = headR - dz.lw * 0.15;
  const C = [S[0] + hu[0] * neck, S[1] + hu[1] * neck];
  const shoulderDrop = 0.16 * D, shoulderOut = dz.torsoTopW / 2 - (dz.torsoTopW - dz.torsoBotW) / 2 * (0.16 * D / dz.torsoLen) - dz.lw * 0.15;
  const sh = (s) => [S[0] - up[0] * shoulderDrop + side[0] * s * shoulderOut, S[1] - up[1] * shoulderDrop + side[1] * s * shoulderOut];
  const hipJ = (s) => [hx + side[0] * s * dz.hipHalf, hy + side[1] * s * dz.hipHalf];
  const lS = sh(-1), rS = sh(1), lH = hipJ(-1), rH = hipJ(1);
  // elbows always point away from the body: flip the bend when the hand is raised above the shoulder
  const lArm = ik(lS[0], lS[1], p.lHand[0], p.lHand[1], dz.upperArm, dz.foreArm, p.lArmBend ?? (p.lHand[1] < lS[1] ? -1 : 1));
  const rArm = ik(rS[0], rS[1], p.rHand[0], p.rHand[1], dz.upperArm, dz.foreArm, p.rArmBend ?? (p.rHand[1] < rS[1] ? 1 : -1));
  const lLeg = ik(lH[0], lH[1], p.lFoot[0], p.lFoot[1], dz.thigh, dz.shin, p.lLegBend ?? 1);
  const rLeg = ik(rH[0], rH[1], p.rFoot[0], p.rFoot[1], dz.thigh, dz.shin, p.rLegBend ?? -1);
  return { S, C, tilt, up, side, lS, rS, lH, rH, lArm, rArm, lLeg, rLeg };
}

export function drawHero(ctx, dz, p) {
  const { D, lw } = dz;
  const k = computeSkeleton(dz, p);
  const [hx, hy] = p.hip;

  // legs and feet
  for (const [H, leg, s] of [[k.lH, k.lLeg, -1], [k.rH, k.rLeg, 1]]) {
    stroke(ctx, [H, leg.j, leg.e], lw);
    ctx.save(); ctx.translate(leg.e[0], leg.e[1] + lw * 0.15);
    ctx.beginPath(); ctx.ellipse(s * dz.footW * 0.12, 0, dz.footW / 2, lw * 0.72, 0, 0, Math.PI * 2);
    ctx.fillStyle = INK; ctx.fill(); ctx.restore();
  }

  // torso: one closed tapered shape, white fill, constant outline
  const tw = dz.torsoTopW / 2, bw = dz.torsoBotW / 2, L = dz.torsoLen, r = 0.12 * D;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(p.lean || 0);
  ctx.beginPath();
  ctx.moveTo(-bw + r * 0.5, 0);
  ctx.lineTo(bw - r * 0.5, 0);
  ctx.quadraticCurveTo(bw, 0, bw + (tw - bw) * 0.08, -r * 0.6);
  ctx.lineTo(tw, -L + r);
  ctx.quadraticCurveTo(tw, -L, tw - r, -L);
  ctx.lineTo(-tw + r, -L);
  ctx.quadraticCurveTo(-tw, -L, -tw, -L + r);
  ctx.lineTo(-bw - (tw - bw) * 0.08, -r * 0.6);
  ctx.quadraticCurveTo(-bw, 0, -bw + r * 0.5, 0);
  ctx.closePath();
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();

  // head: always the same circle
  const [cx, cy] = k.C;
  ctx.beginPath(); ctx.arc(cx, cy, D / 2, 0, Math.PI * 2);
  ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
  drawFace(ctx, dz, cx, cy, k.tilt, p);

  // arms in front of torso; hands are small solid dots slightly thicker than the line
  for (const arm of [[k.lS, k.lArm], [k.rS, k.rArm]]) {
    stroke(ctx, [arm[0], arm[1].j, arm[1].e], lw);
    dot(ctx, arm[1].e[0], arm[1].e[1], lw * 0.95);
  }
  return k;
}

function drawFace(ctx, dz, cx, cy, tilt, p) {
  const { D, lw } = dz;
  const turn = p.turn || 0;
  const gx = p.gaze ? p.gaze[0] : 0, gy = p.gaze ? p.gaze[1] : 0;
  const open = p.eyeOpen ?? 1, sc = p.eyeScale ?? 1;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
  const fx = turn * 0.2 * D;
  const ex = 0.09 * D;
  // eyes: vertical solid ovals, fixed height and spacing; gaze shifts both together
  for (const s of [-1, 1]) {
    const far = (s === -1 && turn > 0) || (s === 1 && turn < 0) ? 1 - Math.abs(turn) * 0.3 : 1;
    const x = fx + s * ex * (1 - Math.abs(turn) * 0.12) + gx * 0.05 * D;
    const y = gy * 0.04 * D;
    const rx = 0.044 * D * sc * far, ry = 0.074 * D * sc;
    if (open < 0.3) {
      stroke(ctx, [[x - rx * 1.15, y], [x + rx * 1.15, y]], lw * 0.75);
    } else {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry * open, 0, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    }
  }
  // eyebrows: short strokes; raise lifts both, tilt>0 = inner ends up (worry), <0 = angry
  const by = -0.2 * D - (p.browRaise || 0) * 0.05 * D * sc;
  const bt = p.browTilt || 0;
  for (const s of [-1, 1]) {
    const cxB = fx + s * ex * (1 - Math.abs(turn) * 0.12);
    const inner = [cxB - s * 0.05 * D, by - bt * 0.04 * D];
    const outer = [cxB + s * 0.05 * D, by + bt * 0.02 * D];
    stroke(ctx, [inner, outer], lw * 0.85);
  }
  // mouth
  const mw = 0.2 * D * (p.mouthW ?? 1), my = 0.2 * D, c = p.mouthC || 0, o = p.mouthO || 0, wv = p.wavy || 0;
  const mx = fx * 1.05;
  if (o > 0.15) {
    ctx.beginPath();
    if (c > 0.35) { // open grin: flat top, round bottom
      ctx.moveTo(mx - mw / 2, my - 0.01 * D);
      ctx.lineTo(mx + mw / 2, my - 0.01 * D);
      ctx.quadraticCurveTo(mx + mw / 2, my + o * 0.2 * D, mx, my + o * 0.2 * D);
      ctx.quadraticCurveTo(mx - mw / 2, my + o * 0.2 * D, mx - mw / 2, my - 0.01 * D);
    } else { // open oval: surprise / shock
      ctx.ellipse(mx, my + 0.02 * D, mw * 0.32 * (0.6 + o * 0.5), o * 0.1 * D, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = INK; ctx.fill();
  } else if (wv > 0.05) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      pts.push([mx - mw / 2 + t * mw, my + Math.sin(t * Math.PI * 4) * wv * 0.025 * D - c * 0.06 * D * Math.sin(t * Math.PI)]);
    }
    stroke(ctx, pts, lw * 0.85);
  } else {
    ctx.beginPath();
    ctx.moveTo(mx - mw / 2, my);
    ctx.quadraticCurveTo(mx, my + c * 0.12 * D, mx + mw / 2, my);
    ctx.lineWidth = lw * 0.85; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.stroke();
  }
  ctx.restore();
}
