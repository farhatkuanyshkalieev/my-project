import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import { makeDesign, drawHero } from './rig.mjs';
const W = 1080, H = 1440, c = createCanvas(W, H), ctx = c.getContext('2d');
ctx.fillStyle = '#f6f3ec'; ctx.fillRect(0, 0, W, H);
const dz = makeDesign(200), D = 200, floor = 1250;
const poses = [
  { x: 270, face: {} },
  { x: 810, face: { browRaise: 1.2, eyeScale: 1.3, mouthO: 0.8, mouthW: 0.7, gaze: [-0.6, -0.4] } },
];
for (const { x, face } of poses) {
  const hip = [x, floor - 1.68 * D];
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.ellipse(x, floor + 8, 0.5 * D, 0.07 * D, 0, 0, Math.PI * 2); ctx.fill();
  drawHero(ctx, dz, { hip, lHand: [x - 0.6 * D, hip[1] + 0.05 * D], rHand: [x + 0.6 * D, hip[1] + 0.05 * D],
    lFoot: [x - 0.24 * D, floor - dz.lw * 0.6], rFoot: [x + 0.24 * D, floor - dz.lw * 0.6], ...face });
}
fs.writeFileSync(process.argv[2], c.toBuffer('image/png'));
