// frozen-lake-scene.js — painting the place: aurora sky, snowfield, the
// ice slab in cross-section, and the dark green world underneath it.
//
// The whole game is one cutaway: you sit on the ice at the top of the
// frame and watch your jig, the sonar cone and the fish below it. Nothing
// in the interface is allowed to cover that water.

import { drawFish } from './fish-silhouettes.js';

export const W = 1280, H = 720;
export const ICE_Y = 262;          // top surface of the ice
export const WATER_Y = 300;        // underside of the ice slab
export const HOLE_X = 572;         // the drilled hole
export const FISHER_X = 428;       // where you sit
const PX_PER_METRE = 55;

export function depthToY(metres) { return WATER_Y + metres * PX_PER_METRE; }
export function yToDepth(y) { return (y - WATER_Y) / PX_PER_METRE; }

const SKIES = {
  dawn:   { top: '#2c3a6e', mid: '#8a5a8c', low: '#f2a56b', snow: '#e8e4f0', aurora: 0.25, stars: 0.35 },
  midday: { top: '#7d94a8', mid: '#a8bcc8', low: '#d8e2e2', snow: '#eef2f2', aurora: 0.0,  stars: 0.0 },
  aurora: { top: '#060d2e', mid: '#0d2447', low: '#17456b', snow: '#cdd9ea', aurora: 1.0,  stars: 1.0 },
};

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function drawSky(ctx, hour, t) {
  const sky = SKIES[hour];
  const g = ctx.createLinearGradient(0, 0, 0, ICE_Y);
  g.addColorStop(0, sky.top); g.addColorStop(0.6, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, ICE_Y + 2);
  if (sky.stars > 0) {
    const rng = seeded(4242);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 190; i++) {
      const x = rng() * W, y = rng() * 210, r = rng() * 1.5 + 0.4;
      ctx.globalAlpha = sky.stars * (0.35 + rng() * 0.65);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (sky.aurora > 0) drawAurora(ctx, t, sky.aurora);
  // low polar sun / moon
  ctx.save();
  if (hour === 'aurora') {
    ctx.fillStyle = '#f2ecd8';
    ctx.beginPath(); ctx.arc(1130, 74, 30, 0, 7); ctx.fill();
    ctx.fillStyle = SKIES.aurora.top;
    ctx.beginPath(); ctx.arc(1144, 64, 26, 0, 7); ctx.fill();
  } else {
    const sun = ctx.createRadialGradient(1080, 216, 4, 1080, 216, 90);
    sun.addColorStop(0, 'rgba(255,214,150,0.95)');
    sun.addColorStop(0.35, 'rgba(255,170,110,0.55)');
    sun.addColorStop(1, 'rgba(255,170,110,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(960, 110, 240, 160);
    ctx.fillStyle = '#ffe3b0';
    ctx.beginPath(); ctx.arc(1080, 216, 26, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// Three translucent ribbons that slowly breathe. This is the mood of the
// whole game, so it gets the top third of every frame.
function drawAurora(ctx, t, strength) {
  const ribbons = [
    { y: 46, amp: 34, hue: 'rgba(64,255,170,', width: 58, speed: 0.16, phase: 0 },
    { y: 92, amp: 44, hue: 'rgba(52,220,200,', width: 74, speed: 0.11, phase: 2.1 },
    { y: 132, amp: 38, hue: 'rgba(150,110,255,', width: 46, speed: 0.08, phase: 4.0 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const r of ribbons) {
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 32) {
      const y = r.y + Math.sin(x * 0.004 + t * r.speed + r.phase) * r.amp
              + Math.sin(x * 0.011 - t * r.speed * 0.7) * 12;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 32) {
      const y = r.y + r.width + Math.sin(x * 0.004 + t * r.speed + r.phase) * r.amp
              + Math.sin(x * 0.011 - t * r.speed * 0.7) * 12;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, r.y - 20, 0, r.y + r.width + 30);
    g.addColorStop(0, r.hue + (0.34 * strength) + ')');
    g.addColorStop(1, r.hue + '0)');
    ctx.fillStyle = g;
    ctx.fill();
    // curtain rays
    ctx.strokeStyle = r.hue + (0.16 * strength) + ')';
    ctx.lineWidth = 5;
    for (let x = 30; x < W; x += 46) {
      const sway = Math.sin(x * 0.004 + t * r.speed + r.phase) * r.amp;
      ctx.beginPath();
      ctx.moveTo(x, r.y + sway);
      ctx.lineTo(x + 10, r.y + sway + r.width + 26);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTreeline(ctx, hour) {
  const dark = hour === 'midday' ? '#4a6070' : '#12263c';
  // far ridge
  ctx.fillStyle = hour === 'midday' ? '#93a9b8' : '#1d3a5c';
  ctx.beginPath();
  ctx.moveTo(0, ICE_Y);
  const ridge = [[0, 196], [150, 158], [320, 190], [520, 148], [720, 184], [920, 152], [1120, 188], [1280, 166]];
  ridge.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(W, ICE_Y);
  ctx.closePath(); ctx.fill();
  // snow caps
  ctx.fillStyle = 'rgba(240,246,252,0.85)';
  for (const [x, y] of [[150, 158], [520, 148], [920, 152]]) {
    ctx.beginPath();
    ctx.moveTo(x - 46, y + 22); ctx.lineTo(x, y); ctx.lineTo(x + 46, y + 22);
    ctx.lineTo(x + 16, y + 14); ctx.lineTo(x, y + 24); ctx.lineTo(x - 18, y + 13);
    ctx.closePath(); ctx.fill();
  }
  // pine forest silhouette
  const rng = seeded(777);
  ctx.fillStyle = dark;
  for (let x = -10; x < W + 10; x += 17) {
    const h = 34 + rng() * 44, w = 13 + rng() * 9, base = ICE_Y - 2 - rng() * 8;
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.lineTo(x, base - h);
    ctx.lineTo(x + w, base);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, base - 6, 4, 8);
  }
}

function drawSnowfield(ctx, hour) {
  const sky = SKIES[hour];
  const g = ctx.createLinearGradient(0, ICE_Y - 6, 0, WATER_Y);
  g.addColorStop(0, sky.snow);
  g.addColorStop(1, hour === 'aurora' ? '#9fb4d4' : '#c4d2dc');
  ctx.fillStyle = g;
  ctx.fillRect(0, ICE_Y - 4, W, WATER_Y - ICE_Y + 4);
  // wind drifts
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  const rng = seeded(99);
  for (let i = 0; i < 14; i++) {
    const x = rng() * W, y = ICE_Y + 6 + rng() * 22;
    ctx.beginPath(); ctx.ellipse(x, y, 40 + rng() * 70, 5 + rng() * 4, 0, 0, 7); ctx.fill();
  }
  // ice slab front face: blue-white with trapped bubbles and cracks
  const slab = ctx.createLinearGradient(0, WATER_Y - 16, 0, WATER_Y + 6);
  slab.addColorStop(0, 'rgba(190,224,238,0.95)');
  slab.addColorStop(1, 'rgba(110,170,200,0.9)');
  ctx.fillStyle = slab;
  ctx.fillRect(0, WATER_Y - 14, W, 16);
  ctx.strokeStyle = 'rgba(240,252,255,0.75)';
  ctx.lineWidth = 1.6;
  const rng2 = seeded(31337);
  for (let i = 0; i < 22; i++) {
    const x = rng2() * W;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y - 13);
    ctx.lineTo(x + (rng2() - 0.5) * 46, WATER_Y + 1);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 60; i++) {
    ctx.beginPath();
    ctx.arc(rng2() * W, WATER_Y - 12 + rng2() * 12, 1 + rng2() * 1.8, 0, 7);
    ctx.fill();
  }
}

function drawUnderIce(ctx, spotId, hour, t) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  if (hour === 'midday') { g.addColorStop(0, '#2e6d7d'); g.addColorStop(1, '#0d2f42'); }
  else if (hour === 'dawn') { g.addColorStop(0, '#27606e'); g.addColorStop(1, '#0a2a3e'); }
  else { g.addColorStop(0, '#14505e'); g.addColorStop(0.5, '#0b3648'); g.addColorStop(1, '#051e30'); }
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light shaft falling from the hole
  const shaft = ctx.createLinearGradient(0, WATER_Y, 0, H);
  shaft.addColorStop(0, 'rgba(190,240,230,0.30)');
  shaft.addColorStop(1, 'rgba(190,240,230,0)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(HOLE_X - 26, WATER_Y);
  ctx.lineTo(HOLE_X + 26, WATER_Y);
  ctx.lineTo(HOLE_X + 190, H);
  ctx.lineTo(HOLE_X - 190, H);
  ctx.closePath(); ctx.fill();
  // caustic shimmer bands
  ctx.strokeStyle = 'rgba(170,230,220,0.10)';
  ctx.lineWidth = 7;
  for (let i = 0; i < 5; i++) {
    const y = WATER_Y + 46 + i * 74 + Math.sin(t * 0.5 + i) * 5;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 64) {
      const yy = y + Math.sin(x * 0.01 + t * 0.7 + i * 2) * 7;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  drawSpotDressing(ctx, spotId, t);
  // distant cruising silhouettes
  const cruisers = [
    { id: 'whitefish', x: 180 + Math.sin(t * 0.11) * 60, y: depthToY(2.4), len: 120, dir: 1 },
    { id: 'char', x: 1060 + Math.sin(t * 0.09 + 3) * 70, y: depthToY(3.9), len: 150, dir: -1 },
    { id: 'burbot', x: 300 + Math.sin(t * 0.07 + 5) * 50, y: depthToY(5.6), len: 190, dir: 1 },
  ];
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (const c of cruisers) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.dir, 1);
    drawFish(ctx, c.id, c.len, { shadow: true });
    ctx.restore();
  }
  ctx.restore();
  // rising bubbles
  const rng = seeded(2024);
  ctx.strokeStyle = 'rgba(210,245,240,0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const x = rng() * W;
    const y = WATER_Y + ((rng() * 420 + t * (14 + rng() * 22)) % 420);
    ctx.beginPath(); ctx.arc(x, y, 1.6 + rng() * 3, 0, 7); ctx.stroke();
  }
  // lake bed
  ctx.fillStyle = '#0a2432';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 26);
  ctx.quadraticCurveTo(320, H - 48, 640, H - 30);
  ctx.quadraticCurveTo(960, H - 14, W, H - 38);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
}

function drawSpotDressing(ctx, spotId, t) {
  if (spotId === 'reeds') {
    // reed stems rising from the bed, swaying
    for (let i = 0; i < 22; i++) {
      const x = 36 + i * 58 + (i % 3) * 13;
      const sway = Math.sin(t * 0.8 + i * 1.3) * 9;
      ctx.strokeStyle = i % 2 ? 'rgba(64,120,74,0.85)' : 'rgba(44,94,62,0.85)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x, H - 24);
      ctx.quadraticCurveTo(x + sway * 0.4, H - 190, x + sway, WATER_Y + 30 + (i % 5) * 34);
      ctx.stroke();
      ctx.fillStyle = 'rgba(110,170,110,0.7)';
      ctx.beginPath();
      ctx.ellipse(x + sway, WATER_Y + 44 + (i % 5) * 34, 4.5, 14, sway * 0.02, 0, 7);
      ctx.fill();
    }
  } else if (spotId === 'timber') {
    // drowned pines leaning in the gloom
    const trunks = [[150, 0.24], [330, -0.16], [980, 0.19], [1150, -0.27]];
    for (const [x, lean] of trunks) {
      ctx.save();
      ctx.translate(x, H - 20);
      ctx.rotate(lean);
      ctx.fillStyle = '#23343a';
      ctx.fillRect(-13, -330, 26, 330);
      ctx.strokeStyle = '#23343a';
      ctx.lineWidth = 8;
      for (let i = 0; i < 5; i++) {
        const y = -90 - i * 52, dir = i % 2 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.quadraticCurveTo(dir * 60, y - 18, dir * 104, y - 52);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(90,150,110,0.5)';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.arc((i % 3 - 1) * 12, -60 - i * 24, 7, 0, 7);
        ctx.fill();
      }
      ctx.restore();
    }
  } else {
    // trench: rock walls closing in, deeper and darker
    ctx.fillStyle = '#122e3e';
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y); ctx.lineTo(210, WATER_Y);
    ctx.lineTo(120, H); ctx.lineTo(0, H);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W, WATER_Y); ctx.lineTo(W - 230, WATER_Y);
    ctx.lineTo(W - 130, H); ctx.lineTo(W, H);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1b4156';
    const rng = seeded(555);
    for (let i = 0; i < 34; i++) {
      const left = i % 2 === 0;
      const x = left ? rng() * 170 : W - rng() * 190;
      const y = WATER_Y + 30 + rng() * 380;
      ctx.beginPath();
      ctx.ellipse(x, y, 18 + rng() * 34, 12 + rng() * 20, rng(), 0, 7);
      ctx.fill();
    }
  }
}

// Sonar cone from the hole: depth rings the fish crosses as it approaches.
export function drawSonarCone(ctx, strength) {
  if (strength <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.55 * strength;
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H - 30);
  g.addColorStop(0, 'rgba(90,255,190,0.20)');
  g.addColorStop(1, 'rgba(90,255,190,0.02)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(HOLE_X, WATER_Y + 4);
  ctx.lineTo(HOLE_X - 300, H - 36);
  ctx.lineTo(HOLE_X + 300, H - 36);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,255,205,0.5)';
  ctx.lineWidth = 1.6;
  ctx.fillStyle = 'rgba(190,255,230,0.9)';
  ctx.font = 'bold 17px system-ui, sans-serif';
  for (const m of [2, 4, 6]) {
    const y = depthToY(m), half = 300 * (y - WATER_Y) / (H - 36 - WATER_Y);
    ctx.beginPath(); ctx.moveTo(HOLE_X - half, y); ctx.lineTo(HOLE_X + half, y); ctx.stroke();
    ctx.fillText(m + ' m', HOLE_X + half + 10, y + 6);
  }
  ctx.restore();
}

function drawCamp(ctx, hour, caughtCount) {
  // orange tent, left
  ctx.save();
  ctx.translate(118, ICE_Y);
  ctx.fillStyle = '#d8542a';
  ctx.beginPath();
  ctx.moveTo(-86, 0); ctx.lineTo(0, -96); ctx.lineTo(86, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b23e1e';
  ctx.beginPath();
  ctx.moveTo(0, -96); ctx.lineTo(86, 0); ctx.lineTo(24, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = hour === 'midday' ? '#5d2c18' : '#ffd98a';
  ctx.beginPath();
  ctx.moveTo(-24, 0); ctx.lineTo(0, -58); ctx.lineTo(24, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(-30, -70); ctx.lineTo(0, -96); ctx.lineTo(30, -70);
  ctx.lineTo(12, -76); ctx.lineTo(0, -66); ctx.lineTo(-14, -77);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // sled with auger and tackle box, right of the fisher
  ctx.save();
  ctx.translate(742, ICE_Y);
  ctx.strokeStyle = '#6d4a2c';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-58, -4); ctx.lineTo(66, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(66, -4); ctx.quadraticCurveTo(86, -8, 88, -24); ctx.stroke();
  ctx.fillStyle = '#8a5f36';
  ctx.fillRect(-52, -26, 104, 20);
  ctx.fillStyle = '#c23b2a';                       // tackle box
  ctx.fillRect(-44, -52, 52, 27);
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(-44, -52, 52, 7);
  ctx.strokeStyle = '#3c4650';                     // ice auger leaning
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(34, -24); ctx.lineTo(66, -96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(52, -96); ctx.lineTo(84, -96); ctx.stroke();
  ctx.strokeStyle = '#7d8a94';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(40 + i * 5, -34 - i * 14, 13, 5, -0.5, 0, 7);
    ctx.stroke();
  }
  ctx.restore();
  // catch bucket beside the hole: tails up, the day counted at a glance
  ctx.save();
  ctx.translate(664, ICE_Y);
  ctx.fillStyle = '#2e6d8c';
  ctx.beginPath();
  ctx.moveTo(-30, -44); ctx.lineTo(30, -44); ctx.lineTo(24, 0); ctx.lineTo(-24, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d4e66';
  ctx.fillRect(-32, -50, 64, 9);
  const tails = Math.min(caughtCount, 5);
  for (let i = 0; i < tails; i++) {
    ctx.save();
    ctx.translate(-18 + i * 10, -46);
    ctx.rotate(-0.5 + i * 0.24);
    ctx.fillStyle = ['#7d968a', '#c9a83c', '#5d8a8a', '#6d8440', '#b9cdd4'][i];
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(-9, -26); ctx.lineTo(0, -19); ctx.lineTo(9, -26);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// The fisher: red parka, fur hood, seated on a bucket, rod bent by tension.
// Returns the rod tip so the line can be drawn to the jig or the fish.
export function drawFisher(ctx, tension, lean) {
  const x = FISHER_X, y = ICE_Y;
  ctx.save();
  ctx.translate(x, y);
  // shadow on snow
  ctx.fillStyle = 'rgba(70,100,140,0.35)';
  ctx.beginPath(); ctx.ellipse(16, 3, 86, 10, 0, 0, 7); ctx.fill();
  // bucket seat
  ctx.fillStyle = '#37505e';
  ctx.beginPath();
  ctx.moveTo(-24, -40); ctx.lineTo(24, -40); ctx.lineTo(20, 0); ctx.lineTo(-20, 0);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.rotate(-lean * 0.16);
  // legs in snow pants, boots toward the hole
  ctx.strokeStyle = '#2c3e50';
  ctx.lineWidth = 21;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, -44); ctx.lineTo(52, -34); ctx.lineTo(78, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, -42); ctx.lineTo(34, -26); ctx.lineTo(56, -4); ctx.stroke();
  ctx.fillStyle = '#1d2733';
  ctx.fillRect(68, -16, 30, 13);
  ctx.fillRect(48, -12, 28, 12);
  // parka body
  const parka = ctx.createLinearGradient(0, -140, 0, -36);
  parka.addColorStop(0, '#d63c2a');
  parka.addColorStop(1, '#a8261a');
  ctx.fillStyle = parka;
  ctx.beginPath();
  ctx.moveTo(-34, -38);
  ctx.quadraticCurveTo(-44, -104, -18, -132);
  ctx.quadraticCurveTo(16, -146, 34, -122);
  ctx.quadraticCurveTo(46, -84, 36, -38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';        // fur hem
  ctx.fillRect(-34, -46, 70, 9);
  // head inside fur hood
  ctx.fillStyle = '#f0e6d4';
  ctx.beginPath(); ctx.arc(12, -140, 27, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(16, -138, 18, 0, 7); ctx.fill();
  ctx.fillStyle = '#274b63';                       // knit hat
  ctx.beginPath(); ctx.arc(14, -148, 18, Math.PI, 0); ctx.fill();
  ctx.fillRect(-4, -152, 36, 8);
  ctx.fillStyle = '#10181a';                       // eye, fixed on the hole
  ctx.beginPath(); ctx.arc(26, -138, 2.6, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,40,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(24, -128, 6, 0.2, 1.6); ctx.stroke();
  // breath puff
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(44, -130, 13, 7, 0, 0, 7); ctx.fill();
  // arms reaching to the rod handle
  ctx.strokeStyle = '#c03324';
  ctx.lineWidth = 19;
  ctx.beginPath(); ctx.moveTo(26, -108); ctx.lineTo(74, -84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, -88); ctx.lineTo(62, -68); ctx.stroke();
  ctx.fillStyle = '#274b63';                       // mittens
  ctx.beginPath(); ctx.arc(76, -83, 11, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(64, -67, 10, 0, 7); ctx.fill();
  ctx.restore();
  // ice rod: short, bent hard when a fish pulls
  const gripX = 72, gripY = -82;
  const bend = tension * 46;
  const tipX = gripX + 96 - bend * 0.55, tipY = gripY - 52 + bend;
  ctx.strokeStyle = '#2c343c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 9);
  ctx.quadraticCurveTo(gripX + 52, gripY - 40 + bend * 0.4, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#c8a24a';                     // reel
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(gripX + 6, gripY + 2, 11, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(gripX + 6, gripY + 2, 4, 0, 7); ctx.stroke();
  ctx.restore();
  return { x: x + tipX, y: y + tipY };
}

function drawHole(ctx, splash) {
  ctx.save();
  // dark water in the hole, ringed with slush and ice chips
  ctx.fillStyle = '#0b3548';
  ctx.beginPath(); ctx.ellipse(HOLE_X, ICE_Y - 2, 44, 11, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(190,235,245,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(HOLE_X, ICE_Y - 2, 44, 11, 0, 0, 7); ctx.stroke();
  const rng = seeded(8080);
  ctx.fillStyle = 'rgba(235,248,252,0.95)';
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2, r = 48 + rng() * 26;
    const x = HOLE_X + Math.cos(a) * r, y = ICE_Y - 2 + Math.sin(a) * r * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y - 5 - rng() * 5); ctx.lineTo(x + 7, y); ctx.lineTo(x - 6, y + 2);
    ctx.closePath(); ctx.fill();
  }
  if (splash > 0) {
    ctx.strokeStyle = 'rgba(220,250,255,0.9)';
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.12 + i * 0.095);
      const len = (26 + (i % 3) * 15) * splash;
      ctx.beginPath();
      ctx.moveTo(HOLE_X + Math.cos(a) * 16, ICE_Y - 4);
      ctx.lineTo(HOLE_X + Math.cos(a) * (16 + len), ICE_Y - 4 + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(230,252,255,0.95)';
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI * rng(), r = (30 + rng() * 66) * splash;
      ctx.beginPath();
      ctx.arc(HOLE_X + Math.cos(a) * r, ICE_Y - 6 + Math.sin(a) * r * 0.8, 2 + rng() * 3, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Full frame: sky, camp, ice, under-ice world. Actors (line, jig, fish,
// fisher) are drawn by main.js on top so it owns the action.
export function drawLake(ctx, state, t) {
  drawSky(ctx, state.hour, t);
  drawTreeline(ctx, state.hour);
  drawSnowfield(ctx, state.hour);
  drawUnderIce(ctx, state.spot, state.hour, t);
  if (state.sonarTier > 0) drawSonarCone(ctx, state.sonarTier >= 2 ? 1 : 0.7);
  drawCamp(ctx, state.hour, state.caughtToday);
  drawHole(ctx, state.splash || 0);
  if (state.weather === 'snow') {
    const rng = seeded(60606);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 130; i++) {
      const x = (rng() * W + t * 26) % W;
      const y = (rng() * ICE_Y + t * 44) % ICE_Y;
      ctx.beginPath(); ctx.arc(x, y, 1.4 + rng() * 2, 0, 7); ctx.fill();
    }
  }
}
