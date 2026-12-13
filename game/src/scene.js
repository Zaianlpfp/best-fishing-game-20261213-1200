// scene.js — painting the place: sky and sun per phase, the cross-section sea,
// pier and angler, the bending rod and line, and the meters a player reads
// mid-fight (cast power, line tension). Game logic lives in main.js.

import { drawFish } from './fish-art.js';

export const W = 1280, H = 720;
export const WATER_Y = 302;
export const ANGLER = { x: 196, deckY: 296 };
export const ROD_LEN = 215;

export function rodTip(bend, castSwing = 0) {
  const angle = -0.72 + castSwing * 0.9 + bend * 0.34;
  const hand = { x: ANGLER.x + 26, y: ANGLER.deckY - 86 };
  return {
    hand,
    tip: { x: hand.x + Math.cos(angle) * ROD_LEN, y: hand.y + Math.sin(angle) * ROD_LEN + bend * 46 },
    angle,
  };
}

export function drawScene(ctx, s, t) {
  drawSky(ctx, s, t);
  drawSea(ctx, s, t);
  drawFloor(ctx, s, t);
  for (const f of s.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, t + f.phase, f.shade ?? 0.62);
  }
  drawShadowFish(ctx, s, t);
  drawPier(ctx, s, t);
  if (s.hooked) {
    const f = s.hooked;
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, t * 1.6, f.y < WATER_Y ? 0 : 0.18);
  }
  drawLineAndBobber(ctx, s, t);
  drawParticles(ctx, s);
  if (s.state === 'charging') drawPowerMeter(ctx, s);
  if (s.state === 'fighting') drawTensionMeter(ctx, s);
  if (s.state === 'bite') drawBiteMark(ctx, s, t);
  if (s.message) drawMessage(ctx, s);
  drawForeground(ctx, s, t);
  // soft vignette so the eye stays on the water
  const vg = ctx.createRadialGradient(W/2, H/2, H*0.42, W/2, H/2, H*0.95);
  vg.addColorStop(0, 'rgba(4,12,24,0)'); vg.addColorStop(1, 'rgba(4,12,24,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// The fish you cannot see yet: a silhouette that closes on the hook as the
// bite builds. Reading its approach is the tell before the !.
function drawShadowFish(ctx, s, t) {
  if ((s.state !== 'waiting' && s.state !== 'bite') || !s.biteSpecies || !s.bobber) return;
  const p = s.state === 'bite' ? 1 : (s.shadow ?? 0);
  if (p < 0.12) return;
  const fromRight = s.biteSpecies.band > 0.5;
  const startX = s.bobber.x + (fromRight ? 255 : -300);
  const x = startX + (s.bobber.x - startX) * (0.25 + p * 0.72);
  const y = s.hookY + Math.sin(t * 2.2) * 7 + (1 - p) * 26;
  ctx.save();
  ctx.globalAlpha = 0.25 + p * 0.65;
  drawFish(ctx, s.biteSpecies, x, y, 74 + p * 46, fromRight ? -1 : 1, t * 1.3, 0.82 - p * 0.45);
  ctx.restore();
  if (p > 0.55 && s.state === 'waiting') {
    ctx.fillStyle = 'rgba(255,247,230,0.9)';
    ctx.font = '800 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('a shadow circles the hook…', s.bobber.x, WATER_Y - 26);
    ctx.textAlign = 'left';
  }
}

function drawForeground(ctx, s, t) {
  // dark reeds framing the bottom corners, swaying
  ctx.strokeStyle = 'rgba(8,34,40,0.85)'; ctx.lineCap = 'round';
  for (const baseX of [18, 46, 78, 1196, 1228, 1258]) {
    for (let b = 0; b < 3; b++) {
      ctx.lineWidth = 6 - b;
      ctx.beginPath();
      ctx.moveTo(baseX + b * 8, H + 6);
      ctx.quadraticCurveTo(baseX + b * 8 + Math.sin(t * 1.1 + baseX + b) * 14, H - 70,
        baseX + b * 8 + Math.sin(t * 1.1 + baseX + b * 1.6) * 26, H - 128 - b * 22);
      ctx.stroke();
    }
  }
}

function drawSky(ctx, s, t) {
  const phase = s.phase;
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, phase.sky[0]);
  sky.addColorStop(0.62, phase.sky[1]);
  sky.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y);
  if (phase.id === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W, y = (i * 97) % 240;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i));
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath(); ctx.arc(1052, 84, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(1036, 74, 30, 0, Math.PI * 2); ctx.fill();
  } else {
    const sunX = 180 + phase.sun * 820;
    const sunY = WATER_Y - 46 - Math.sin(phase.sun * Math.PI) * 150;
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    halo.addColorStop(0, phase.glow + 'cc');
    halo.addColorStop(1, phase.glow + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  // drifting clouds, tinted by the hour
  ctx.fillStyle = phase.id === 'night' ? 'rgba(30,50,90,0.55)' : 'rgba(255,250,240,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 260)) - 130;
    const cy = 44 + (i % 3) * 42;
    cloud(ctx, cx, cy, 46 + (i % 3) * 16);
  }
  // layered headlands for depth
  ctx.fillStyle = phase.id === 'night' ? 'rgba(16,34,64,0.8)' : 'rgba(70,100,140,0.35)';
  ctx.beginPath(); ctx.moveTo(300, WATER_Y);
  ctx.quadraticCurveTo(520, WATER_Y - 118, 720, WATER_Y - 44);
  ctx.quadraticCurveTo(860, WATER_Y - 96, 1010, WATER_Y);
  ctx.closePath(); ctx.fill();
  // far island and a lighthouse, the pier's neighbours
  ctx.fillStyle = phase.id === 'night' ? '#0d2038' : 'rgba(46,74,106,0.55)';
  ctx.beginPath();
  ctx.moveTo(760, WATER_Y);
  ctx.quadraticCurveTo(900, WATER_Y - 88, 1040, WATER_Y - 30);
  ctx.quadraticCurveTo(1140, WATER_Y - 8, W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = phase.id === 'night' ? '#16304f' : 'rgba(64,96,128,0.7)';
  ctx.fillRect(918, WATER_Y - 118, 16, 62);
  ctx.fillStyle = '#f4ead8'; ctx.fillRect(918, WATER_Y - 104, 16, 12);
  if (phase.id === 'night' || phase.id === 'dusk') {
    const beam = ctx.createLinearGradient(926, WATER_Y - 122, 560, WATER_Y - 60);
    beam.addColorStop(0, 'rgba(255,243,196,0.5)');
    beam.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(926, WATER_Y - 124);
    ctx.lineTo(560, WATER_Y - 88 + Math.sin(t * 0.4) * 26);
    ctx.lineTo(560, WATER_Y - 30 + Math.sin(t * 0.4) * 26);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(926, WATER_Y - 122, 6, 0, Math.PI * 2); ctx.fill();
  // gulls
  ctx.strokeStyle = phase.id === 'night' ? 'rgba(180,200,230,0.5)' : 'rgba(40,60,90,0.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const gx = ((i * 331 + t * 22) % (W + 120)) - 60;
    const gy = 78 + i * 30 + Math.sin(t * 1.3 + i * 2) * 7;
    const flap = Math.sin(t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.7, y + r * 0.12, r * 0.9, r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.75, y + r * 0.1, r * 0.95, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSea(ctx, s, t) {
  const phase = s.phase;
  const sea = ctx.createLinearGradient(0, WATER_Y, 0, H);
  sea.addColorStop(0, phase.sea[0]);
  sea.addColorStop(1, phase.sea[1]);
  ctx.fillStyle = sea;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path on the surface
  if (phase.id !== 'night') {
    const sunX = 180 + phase.sun * 820;
    ctx.fillStyle = 'rgba(255,233,168,0.35)';
    for (let i = 0; i < 42; i++) {
      const y = WATER_Y + 4 + (i * 37) % 120;
      const spread = 26 + (y - WATER_Y) * 0.9;
      const x = sunX + Math.sin(i * 12.9 + t * 1.6) * spread;
      ctx.fillRect(x, y, 14 + (i % 4) * 7, 2.4);
    }
  }
  // god rays slanting into the cross-section
  ctx.save();
  ctx.globalAlpha = phase.id === 'night' ? 0.05 : 0.13;
  ctx.fillStyle = '#fff7e6';
  for (let i = 0; i < 5; i++) {
    const x = 340 + i * 190 + Math.sin(t * 0.25 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 54, WATER_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // caustic light webbing on the upper water + drifting plankton motes
  if (phase.id !== 'night') {
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const cx = (i * 173 + Math.sin(t * 0.7 + i) * 30 + W) % W;
      const cy = WATER_Y + 26 + (i * 61) % 210;
      ctx.beginPath(); ctx.ellipse(cx, cy, 34 + (i % 4) * 12, 7, 0.25, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  for (let i = 0; i < 70; i++) {
    const px = (i * 149 + t * (3 + (i % 5))) % W;
    const py = WATER_Y + 18 + ((i * 83) % (H - WATER_Y - 40)) + Math.sin(t + i) * 5;
    ctx.globalAlpha = 0.14 + 0.3 * Math.abs(Math.sin(t * 0.9 + i * 1.7));
    ctx.beginPath(); ctx.arc(px, py, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // surface wave line
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = WATER_Y + Math.sin(x * 0.028 + t * 2.1) * 3.2;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // depth ruler: the spot's band is where the hook sinks
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 12px system-ui';
  for (const [label, frac] of [['2 m', 0.3], ['6 m', 0.58], ['12 m', 0.86]]) {
    const y = WATER_Y + frac * (H - WATER_Y);
    ctx.fillText(label, 14, y);
    ctx.fillRect(46, y - 1, 26, 1.4);
  }
  // your hook on the ruler: gold tick + metres, while a cast is out
  if ((s.state === 'waiting' || s.state === 'bite') && s.hookDepth !== undefined) {
    const y = WATER_Y + 26 + s.hookDepth * (H - WATER_Y - 86);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.moveTo(78, y); ctx.lineTo(92, y - 7); ctx.lineTo(92, y + 7); ctx.closePath(); ctx.fill();
    ctx.font = '900 14px system-ui';
    ctx.fillText(`${(s.hookDepth * 14).toFixed(1)} m`, 96, y + 5);
  }
}

function drawFloor(ctx, s, t) {
  const floorY = H - 44;
  if (s.spot.floor === 'sand') {
    ctx.fillStyle = '#d9bd8a';
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, floorY + 16);
    ctx.quadraticCurveTo(420, floorY - 14, 820, floorY + 8);
    ctx.quadraticCurveTo(1080, floorY + 22, W, floorY + 4);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    seaweed(ctx, t, [420, 560, 700, 860], floorY);
    shells(ctx, floorY);
  } else if (s.spot.floor === 'coral') {
    ctx.fillStyle = '#8a6a72';
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, floorY + 22);
    ctx.quadraticCurveTo(500, floorY - 6, W, floorY + 16);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    coralHead(ctx, 470, floorY + 8, 1.15, '#f28b82');
    coralHead(ctx, 640, floorY + 16, 0.85, '#ffb454');
    coralHead(ctx, 810, floorY + 6, 1.3, '#e0659b');
    coralHead(ctx, 330, floorY + 20, 0.7, '#b8e356');
    seaweed(ctx, t, [540, 730, 900], floorY);
  } else {
    ctx.fillStyle = '#33465e';
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, floorY + 30);
    ctx.lineTo(360, floorY + 6); ctx.lineTo(560, floorY + 30);
    ctx.lineTo(760, floorY - 2); ctx.lineTo(980, floorY + 26);
    ctx.lineTo(W, floorY + 10); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(143,212,242,0.5)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 197) % W, y = floorY + 18 + (i * 53) % 30;
      ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.4 + i * 2.2));
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    seaweed(ctx, t, [450, 880], floorY);
  }
}

function seaweed(ctx, t, xs, floorY) {
  ctx.strokeStyle = 'rgba(46,158,125,0.85)';
  ctx.lineCap = 'round';
  for (const x of xs) {
    for (let b = 0; b < 4; b++) {
      ctx.lineWidth = 5 - b * 0.7;
      ctx.beginPath();
      ctx.moveTo(x + b * 9 - 13, floorY + 18);
      ctx.quadraticCurveTo(
        x + b * 9 - 13 + Math.sin(t * 1.2 + b + x) * 12, floorY - 26,
        x + b * 9 - 13 + Math.sin(t * 1.2 + b * 1.4 + x) * 20, floorY - 58 - b * 9);
      ctx.stroke();
    }
  }
}

function shells(ctx, floorY) {
  ctx.fillStyle = '#fff3e0';
  for (const x of [380, 620, 760, 920]) {
    ctx.beginPath(); ctx.ellipse(x, floorY + 24, 11, 6, 0, Math.PI, 0); ctx.fill();
  }
  ctx.strokeStyle = '#e0655f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(540, floorY + 26);
    ctx.lineTo(540 + Math.cos(a) * 15, floorY + 26 + Math.sin(a) * 9);
    ctx.stroke();
  }
}

function coralHead(ctx, x, y, scale, color) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const branch = (bx, by, len, angle, width, depth) => {
    if (depth === 0 || len < 7) return;
    const ex = bx + Math.cos(angle) * len, ey = by + Math.sin(angle) * len;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    branch(ex, ey, len * 0.74, angle - 0.42, width * 0.72, depth - 1);
    branch(ex, ey, len * 0.74, angle + 0.38, width * 0.72, depth - 1);
  };
  branch(x, y, 44 * scale, -Math.PI / 2, 11 * scale, 4);
}

function drawPier(ctx, s, t) {
  const deckY = ANGLER.deckY;
  // posts into the water
  ctx.fillStyle = '#5c4020';
  for (const x of [36, 150, 264]) ctx.fillRect(x, deckY, 17, 190);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (const x of [36, 150, 264]) ctx.fillRect(x, WATER_Y + 4 + Math.sin(t * 2 + x) * 2, 17, 3);
  // deck planks
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(0, deckY - 12, 318, 14);
  ctx.fillStyle = '#a06a35';
  for (let x = 4; x < 318; x += 34) ctx.fillRect(x, deckY - 12, 29, 5);
  // bucket, lantern, coiled rope: a fisherman's still life
  ctx.fillStyle = '#2e7d6b';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 12); ctx.lineTo(102, deckY - 44); ctx.lineTo(134, deckY - 44); ctx.lineTo(140, deckY - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe8d8'; ctx.fillRect(102, deckY - 47, 32, 5);
  ctx.strokeStyle = '#d9bd8a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(66, deckY - 14, 21, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(66, deckY - 18, 15, 4.6, 0, 0, Math.PI * 2); ctx.stroke();
  if (s.phase.id === 'night' || s.phase.id === 'dusk') {
    const halo = ctx.createRadialGradient(292, deckY - 40, 4, 292, deckY - 40, 86);
    halo.addColorStop(0, 'rgba(255,217,138,0.75)');
    halo.addColorStop(1, 'rgba(255,217,138,0)');
    ctx.fillStyle = halo; ctx.fillRect(200, deckY - 130, 184, 184);
  }
  ctx.fillStyle = '#40260a'; ctx.fillRect(284, deckY - 56, 16, 44);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(287, deckY - 50, 10, 26);
  drawAngler(ctx, s, t);
}

function drawAngler(ctx, s, t) {
  const { x, deckY } = ANGLER;
  const lean = s.state === 'fighting' ? -0.1 - s.tension * 0.1 : s.state === 'charging' ? -0.14 : 0.02;
  const bob = Math.sin(t * 1.7) * 1.6;
  ctx.save();
  ctx.translate(x, deckY - 12 + bob * 0.3);
  ctx.rotate(lean);
  // legs and boots
  ctx.fillStyle = '#33506e';
  ctx.fillRect(-13, -52, 11, 48); ctx.fillRect(4, -52, 11, 48);
  ctx.fillStyle = '#40260a';
  ctx.fillRect(-15, -7, 17, 7); ctx.fillRect(2, -7, 17, 7);
  // jacket
  ctx.fillStyle = '#e0655f';
  ctx.beginPath(); ctx.roundRect(-19, -104, 40, 58, 13); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(-19, -66, 40, 7);
  // head, beard, hat
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(3, -118, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.ellipse(9, -104, 11, 13, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(3, -120, 15, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(12, -120, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb454';
  ctx.beginPath(); ctx.ellipse(2, -132, 27, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-13, -150, 31, 20, 8); ctx.fill();
  ctx.fillStyle = '#2e7d6b'; ctx.fillRect(-13, -136, 31, 6);
  ctx.restore();
  // arms to the rod handle, then the rod itself, bending with the load
  const bend = s.state === 'fighting' ? 0.25 + s.tension * 0.75
    : s.state === 'charging' ? s.power * 0.55
    : s.state === 'bite' ? 0.5 : 0.08;
  const { hand, tip } = rodTip(bend, s.castSwing || 0);
  ctx.strokeStyle = '#e0655f'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 12, deckY - 96); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(hand.x - 4, hand.y + 2); ctx.lineTo(hand.x + 3, hand.y - 1); ctx.stroke();
  const mid = {
    x: hand.x + (tip.x - hand.x) * 0.55,
    y: hand.y + (tip.y - hand.y) * 0.55 + bend * 20,
  };
  ctx.strokeStyle = '#5c4020'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hand.x - 16, hand.y + 9);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#c9d6de';
  ctx.beginPath(); ctx.arc(hand.x - 2, hand.y + 12, 8, 0, Math.PI * 2); ctx.fill();
  s._tip = tip;
}

function drawLineAndBobber(ctx, s, t) {
  if (!s._tip || s.state === 'idle' || s.state === 'charging') {
    if (s._tip && s.state === 'idle') {
      const lure = { x: s._tip.x + 4, y: s._tip.y + 26 + Math.sin(t * 2) * 3 };
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(s._tip.x, s._tip.y); ctx.lineTo(lure.x, lure.y); ctx.stroke();
      drawBobber(ctx, lure.x, lure.y, 0.8);
    }
    return;
  }
  const target = s.hooked ? { x: s.hooked.x + s.hooked.dir * s.hooked.size * 0.42, y: s.hooked.y }
    : s.bobber;
  if (!target) return;
  const taut = s.state === 'fighting' ? s.tension : 0.25;
  const sag = (1 - taut) * 44;
  ctx.strokeStyle = s.state === 'fighting' && s.tension > 0.82 ? '#ff6b5e' : 'rgba(255,255,255,0.88)';
  ctx.lineWidth = s.state === 'fighting' ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(s._tip.x, s._tip.y);
  ctx.quadraticCurveTo((s._tip.x + target.x) / 2, (s._tip.y + target.y) / 2 + sag, target.x, target.y);
  ctx.stroke();
  if (!s.hooked && s.bobber) {
    drawBobber(ctx, s.bobber.x, s.bobber.y, 1);
    // the hook sinks below the bobber toward the spot's band
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(s.bobber.x, s.bobber.y + 6);
    ctx.lineTo(s.bobber.x + Math.sin(t * 1.4) * 5, s.hookY); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(s.bobber.x + Math.sin(t * 1.4) * 5, s.hookY, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBobber(ctx, x, y, scale) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0655f';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 9);
  ctx.restore();
}

function drawParticles(ctx, s) {
  for (const p of s.particles) {
    if (p.kind === 'ring') {
      ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - p.age / p.life)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(p.x, WATER_Y + 3, 8 + p.age * 66, 3 + p.age * 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(220,245,255,${0.9 * (1 - p.age / p.life)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'bubble') {
      ctx.strokeStyle = `rgba(220,245,255,${0.55 * (1 - p.age / p.life)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function meterFrame(ctx, x, y, w, label) {
  ctx.fillStyle = 'rgba(8,22,38,0.72)';
  ctx.beginPath(); ctx.roundRect(x - 12, y - 30, w + 24, 58, 13); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 13px system-ui';
  ctx.fillText(label, x, y - 12);
}

function drawPowerMeter(ctx, s) {
  const x = 380, y = 648, w = 420;
  meterFrame(ctx, x, y, w, 'CAST POWER — release in the gold to reach the deep band');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#2e7d6b'); grad.addColorStop(0.68, '#ffd94d'); grad.addColorStop(1, '#e0655f');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 17, 8); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(17, w * s.power), 17, 8); ctx.fill();
  ctx.strokeStyle = '#fff7e6'; ctx.lineWidth = 2.4;
  ctx.strokeRect(x + w * 0.66, y - 3, w * 0.2, 23);
}

function drawTensionMeter(ctx, s) {
  const x = 330, y = 648, w = 520;
  const label = s.surging ? 'IT SURGES — LET GO!' : s.tension < 0.16 ? 'TOO SLACK — REEL!' : 'LINE TENSION — hold to reel, ease off in the red';
  meterFrame(ctx, x, y, w, label);
  const zones = [[0, 0.16, '#5e97a8'], [0.16, 0.62, '#2e9e7d'], [0.62, 0.84, '#ffd94d'], [0.84, 1, '#e0655f']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + w * a, y, w * (b - a), 17);
  }
  ctx.fillStyle = '#fff7e6';
  const nx = x + w * Math.min(1, s.tension);
  ctx.beginPath();
  ctx.moveTo(nx, y - 6); ctx.lineTo(nx - 8, y - 16); ctx.lineTo(nx + 8, y - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, y - 4, 4, 25);
  // stamina: how much fight is left in the fish
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '800 12px system-ui';
  ctx.fillText('FISH STAMINA', x, y + 38);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath(); ctx.roundRect(x + 108, y + 28, w - 108, 11, 5); ctx.fill();
  ctx.fillStyle = '#8fd4f2';
  ctx.beginPath(); ctx.roundRect(x + 108, y + 28, Math.max(11, (w - 108) * s.staminaFrac), 11, 5); ctx.fill();
}

function drawBiteMark(ctx, s, t) {
  if (!s.bobber) return;
  const bounce = Math.abs(Math.sin(t * 9)) * 12;
  ctx.font = '900 64px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0655f';
  ctx.strokeStyle = '#fff7e6'; ctx.lineWidth = 7;
  const x = s.bobber.x, y = WATER_Y - 44 - bounce;
  ctx.strokeText('!', x, y);
  ctx.fillText('!', x, y);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, s) {
  ctx.font = '800 21px system-ui';
  ctx.textAlign = 'center';
  const w = ctx.measureText(s.message).width + 44;
  ctx.fillStyle = 'rgba(8,22,38,0.78)';
  ctx.beginPath(); ctx.roundRect(590 - w / 2, 566, w, 42, 21); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.fillText(s.message, 590, 594);
  ctx.textAlign = 'left';
}
