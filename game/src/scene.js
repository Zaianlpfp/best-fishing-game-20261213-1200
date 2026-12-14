// scene.js — painting the place: layered sky and headlands per phase, the
// cross-section sea with sun glitter and god rays, a textured pier, a
// properly-proportioned angler, weather (wind chop, drizzle), and the
// meters a player reads mid-fight. Game logic lives in main.js.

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
    // foam crown where a leaping fish breaks the surface
    if (f.y < WATER_Y + 26) drawFoam(ctx, f.x, Math.min(1, (WATER_Y + 26 - f.y) / 60), t);
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, t * 1.6, f.y < WATER_Y ? 0 : 0.18);
  }
  drawLineAndBobber(ctx, s, t);
  drawParticles(ctx, s);
  drawWeather(ctx, s, t);
  if (s.state === 'charging') drawPowerMeter(ctx, s);
  if (s.state === 'fighting') drawTensionMeter(ctx, s);
  if (s.state === 'bite') drawBiteMark(ctx, s, t);
  if (s.state === 'fighting' && s.streak >= 2) drawComboBadge(ctx, s, t);
  if (s.message) drawMessage(ctx, s);
  drawForeground(ctx, s, t);
  // soft vignette so the eye stays on the water
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.98);
  vg.addColorStop(0, 'rgba(4,12,24,0)'); vg.addColorStop(1, 'rgba(4,12,24,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// Big, loud combo readout: consecutive catches multiply every coin.
function drawComboBadge(ctx, s, t) {
  const mult = 1 + Math.min(s.streak, 10) * 0.1;
  const pulse = 1 + Math.sin(t * 6) * 0.03;
  ctx.save();
  ctx.translate(452, 84);
  ctx.scale(pulse, pulse);
  ctx.rotate(-0.03);
  const grad = ctx.createLinearGradient(0, -26, 0, 26);
  grad.addColorStop(0, '#ffb454'); grad.addColorStop(1, '#e0655f');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(-138, -27, 276, 54, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,247,230,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(-138, -27, 276, 54, 16); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#40260a';
  ctx.font = '900 27px system-ui';
  ctx.fillText(`🔥 COMBO ×${s.streak}`, 0, 2);
  ctx.font = '800 14px system-ui';
  ctx.fillText(`every catch pays ×${mult.toFixed(1)}`, 0, 20);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawFoam(ctx, x, strength, t) {
  ctx.fillStyle = `rgba(255,255,255,${0.55 * strength})`;
  for (let i = 0; i < 16; i++) {
    const fx = x + Math.sin(i * 12.9 + t * 3) * 52 * strength;
    const fy = WATER_Y + 2 + Math.cos(i * 7.7) * 5;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 7 + (i % 4) * 4, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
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
  const isHunt = s.hunt && !s.hunt.done && s.biteSpecies.id === s.hunt.speciesId;
  ctx.save();
  ctx.globalAlpha = 0.25 + p * 0.65;
  drawFish(ctx, s.biteSpecies, x, y, 80 + p * 52, fromRight ? -1 : 1, t * 1.3,
    isHunt ? 0.5 - p * 0.34 : 0.82 - p * 0.45);
  ctx.restore();
  if (p > 0.55 && s.state === 'waiting') {
    ctx.fillStyle = isHunt ? '#ffd94d' : 'rgba(255,247,230,0.92)';
    ctx.font = '800 14px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(isHunt ? '★ the hunted one circles the hook…' : 'a shadow circles the hook…',
      s.bobber.x, WATER_Y - 26);
    ctx.textAlign = 'left';
  }
}

function drawForeground(ctx, s, t) {
  // dark reeds framing the bottom corners, swaying (harder in wind)
  const sway = s.weather?.id === 'windy' ? 2.1 : 1;
  ctx.strokeStyle = 'rgba(8,34,40,0.85)'; ctx.lineCap = 'round';
  for (const baseX of [18, 46, 78, 1196, 1228, 1258]) {
    for (let b = 0; b < 3; b++) {
      ctx.lineWidth = 6 - b;
      ctx.beginPath();
      ctx.moveTo(baseX + b * 8, H + 6);
      ctx.quadraticCurveTo(baseX + b * 8 + Math.sin(t * 1.1 + baseX + b) * 14 * sway, H - 70,
        baseX + b * 8 + Math.sin(t * 1.1 + baseX + b * 1.6) * 26 * sway, H - 128 - b * 22);
      ctx.stroke();
    }
  }
}

function drawSky(ctx, s, t) {
  const phase = s.phase;
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, phase.sky[0]);
  sky.addColorStop(0.45, phase.sky[1]);
  sky.addColorStop(0.82, phase.sky[2]);
  sky.addColorStop(1, phase.glow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y);
  // stars fade in at dusk, full at night
  const starAlpha = phase.id === 'night' ? 1 : phase.id === 'dusk' ? 0.45 : phase.id === 'dawn' ? 0.25 : 0;
  if (starAlpha > 0) {
    for (let i = 0; i < 110; i++) {
      const x = (i * 173 + 41) % W, y = (i * 97 + 13) % 210;
      ctx.globalAlpha = starAlpha * (0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 + i * 1.3))) * (1 - y / 260);
      ctx.fillStyle = '#ffffff';
      const r = i % 9 === 0 ? 2.2 : 1.3;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (phase.id === 'night') {
    const halo = ctx.createRadialGradient(948, 80, 10, 948, 80, 130);
    halo.addColorStop(0, 'rgba(207,230,255,0.4)');
    halo.addColorStop(1, 'rgba(207,230,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(816, -44, 264, 264);
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath(); ctx.arc(948, 80, 33, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(190,180,160,0.5)';
    for (const [cx, cy, cr] of [[936, 68, 6], [958, 90, 8], [944, 96, 4]]) {
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = phase.sky[0];
    ctx.beginPath(); ctx.arc(930, 70, 29, 0, Math.PI * 2); ctx.fill();
  } else {
    const sunX = 180 + phase.sun * 820;
    const sunY = WATER_Y - 46 - Math.sin(phase.sun * Math.PI) * 150;
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
    halo.addColorStop(0, phase.glow + 'd9');
    halo.addColorStop(0.35, phase.glow + '55');
    halo.addColorStop(1, phase.glow + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 250, sunY - 250, 500, 500);
    const core = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 36);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.75, '#fff7e6');
    core.addColorStop(1, phase.glow);
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  drawClouds(ctx, s, t);
  drawHeadlands(ctx, s, t);
  // gulls
  ctx.strokeStyle = phase.id === 'night' ? 'rgba(180,200,230,0.5)' : 'rgba(40,60,90,0.65)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const gx = ((i * 331 + t * (s.weather?.id === 'windy' ? 44 : 22)) % (W + 120)) - 60;
    const gy = 78 + i * 30 + Math.sin(t * 1.3 + i * 2) * 7;
    const flap = Math.sin(t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
}

// Small, translucent, layered puffs — never the giant flat ovals of v2.
function drawClouds(ctx, s, t) {
  const phase = s.phase;
  const tint = {
    dawn: ['255,214,196', '255,170,160'],
    noon: ['255,255,255', '214,238,250'],
    dusk: ['255,196,168', '198,120,150'],
    night: ['70,95,140', '40,60,100'],
  }[phase.id];
  const grey = s.weather?.id === 'drizzle';
  const speed = s.weather?.id === 'windy' ? 2.6 : 1;
  const layers = [
    { n: 7, y: 34, r: 17, a: 0.34, v: 5 },
    { n: 6, y: 78, r: 25, a: 0.5, v: 8 },
    { n: 4, y: 128, r: 32, a: 0.62, v: 12 },
  ];
  for (const [li, layer] of layers.entries()) {
    for (let i = 0; i < layer.n; i++) {
      const span = W + 320;
      const cx = ((i * 271 + li * 137 + t * layer.v * speed) % span) - 160;
      const cy = layer.y + ((i * 53 + li * 29) % 34);
      const r = layer.r * (0.8 + ((i * 37) % 10) / 22);
      cloudPuff(ctx, cx, cy, r, grey ? '150,165,185' : tint[li % 2], layer.a * (grey ? 1.25 : 1));
    }
  }
}

function cloudPuff(ctx, x, y, r, rgb, alpha) {
  const puffs = [[0, 0, 1], [-0.85, 0.14, 0.66], [0.85, 0.12, 0.72], [-0.4, -0.22, 0.62], [0.42, -0.26, 0.68]];
  for (const [dx, dy, dr] of puffs) {
    const g = ctx.createRadialGradient(x + dx * r, y + dy * r * 0.6, 1, x + dx * r, y + dy * r * 0.6, r * dr * 1.25);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x + dx * r, y + dy * r * 0.6, r * dr * 1.3, r * dr * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // lit underside
  ctx.fillStyle = `rgba(${rgb},${alpha * 0.5})`;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.3, r * 1.35, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeadlands(ctx, s, t) {
  const phase = s.phase;
  const night = phase.id === 'night';
  // far ridge
  ctx.fillStyle = night ? 'rgba(22,44,80,0.75)' : 'rgba(96,120,168,0.38)';
  ctx.beginPath(); ctx.moveTo(240, WATER_Y);
  ctx.quadraticCurveTo(470, WATER_Y - 132, 700, WATER_Y - 58);
  ctx.quadraticCurveTo(880, WATER_Y - 116, 1060, WATER_Y);
  ctx.closePath(); ctx.fill();
  // mid headland with a pine crest
  ctx.fillStyle = night ? 'rgba(14,32,60,0.9)' : 'rgba(58,92,128,0.55)';
  ctx.beginPath(); ctx.moveTo(560, WATER_Y);
  ctx.quadraticCurveTo(760, WATER_Y - 96, 960, WATER_Y - 40);
  ctx.quadraticCurveTo(1090, WATER_Y - 12, W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = night ? 'rgba(8,24,44,0.95)' : 'rgba(34,70,84,0.75)';
  for (let i = 0; i < 15; i++) {
    const px = 640 + i * 34 + (i % 3) * 7;
    const py = WATER_Y - 62 + Math.sin(i * 0.85) * 17 + i * 2.4;
    const ph = 17 + (i % 4) * 4;
    ctx.beginPath();
    ctx.moveTo(px, py - ph); ctx.lineTo(px - 6, py); ctx.lineTo(px + 6, py);
    ctx.closePath(); ctx.fill();
  }
  // lighthouse on the point, striped, lamp lit at dusk/night
  const lx = 918, ly = WATER_Y - 58;
  ctx.fillStyle = night ? '#12283f' : 'rgba(52,84,116,0.8)';
  ctx.beginPath();
  ctx.moveTo(lx - 26, WATER_Y); ctx.quadraticCurveTo(lx, ly + 6, lx + 34, WATER_Y);
  ctx.closePath(); ctx.fill();
  if (night || phase.id === 'dusk') {
    const sweep = Math.sin(t * 0.4) * 30;
    const beam = ctx.createLinearGradient(lx + 8, ly - 62, 540, ly - 10 + sweep);
    beam.addColorStop(0, 'rgba(255,243,196,0.45)');
    beam.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx + 8, ly - 64);
    ctx.lineTo(540, ly - 44 + sweep);
    ctx.lineTo(540, ly + 16 + sweep);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.moveTo(lx - 2, ly); ctx.lineTo(lx + 1, ly - 56); ctx.lineTo(lx + 15, ly - 56); ctx.lineTo(lx + 18, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(lx, ly - 42, 16, 11);
  ctx.fillRect(lx - 1, ly - 20, 18, 11);
  ctx.fillStyle = '#40260a';
  ctx.fillRect(lx - 1, ly - 66, 18, 11);
  ctx.beginPath();
  ctx.moveTo(lx - 4, ly - 66); ctx.lineTo(lx + 8, ly - 78); ctx.lineTo(lx + 20, ly - 66);
  ctx.closePath(); ctx.fill();
  const lampGlow = ctx.createRadialGradient(lx + 8, ly - 60, 1, lx + 8, ly - 60, 26);
  lampGlow.addColorStop(0, 'rgba(255,233,168,0.95)');
  lampGlow.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(lx + 8, ly - 60, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(lx + 8, ly - 60, 4.6, 0, Math.PI * 2); ctx.fill();
}

function drawSea(ctx, s, t) {
  const phase = s.phase;
  const sea = ctx.createLinearGradient(0, WATER_Y, 0, H);
  sea.addColorStop(0, phase.sea[0]);
  sea.addColorStop(0.5, phase.sea[1]);
  sea.addColorStop(1, '#06182a');
  ctx.fillStyle = sea;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun (or moon) glitter path: a shimmering column under the light
  const lightX = phase.id === 'night' ? 948 : 180 + phase.sun * 820;
  const glitter = phase.id === 'night' ? '207,230,255' : '255,233,168';
  for (let i = 0; i < 64; i++) {
    const y = WATER_Y + 5 + ((i * 37) % 170);
    const spread = 18 + (y - WATER_Y) * 0.85;
    const x = lightX + Math.sin(i * 12.9 + t * 1.7) * spread;
    const fade = 1 - (y - WATER_Y) / 190;
    ctx.fillStyle = `rgba(${glitter},${0.4 * fade})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 9 + (i % 4) * 6, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // god rays slanting into the cross-section, soft-edged
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const x = 340 + i * 190 + Math.sin(t * 0.25 + i) * 22;
    const ray = ctx.createLinearGradient(x, WATER_Y, x + 90, H);
    const a = phase.id === 'night' ? 0.035 : 0.11;
    ray.addColorStop(0, `rgba(255,247,230,${a})`);
    ray.addColorStop(1, 'rgba(255,247,230,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 58, WATER_Y);
    ctx.lineTo(x + 168, H);
    ctx.lineTo(x + 46, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // caustic light webbing + drifting plankton motes
  if (phase.id !== 'night') {
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const cx = (i * 173 + Math.sin(t * 0.7 + i) * 30 + W) % W;
      const cy = WATER_Y + 26 + (i * 61) % 210;
      ctx.beginPath(); ctx.ellipse(cx, cy, 34 + (i % 4) * 12, 7, 0.25, 0, Math.PI * 2); ctx.stroke();
    }
  }
  for (let i = 0; i < 70; i++) {
    const px = (i * 149 + t * (3 + (i % 5))) % W;
    const py = WATER_Y + 18 + ((i * 83) % (H - WATER_Y - 40)) + Math.sin(t + i) * 5;
    ctx.globalAlpha = 0.14 + 0.3 * Math.abs(Math.sin(t * 0.9 + i * 1.7));
    ctx.fillStyle = 'rgba(220,245,255,0.5)';
    ctx.beginPath(); ctx.arc(px, py, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // surface wave line, choppier in wind, ringed by rain in drizzle
  const chop = s.weather?.id === 'windy' ? 2 : 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = WATER_Y + Math.sin(x * 0.028 + t * 2.1 * chop) * 3.2 * chop;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (s.weather?.id === 'windy') { // whitecaps
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 22; i++) {
      const x = ((i * 211 + t * 130) % (W + 80)) - 40;
      const y = WATER_Y + 4 + (i * 29) % 46;
      ctx.beginPath(); ctx.ellipse(x, y, 13 + (i % 3) * 6, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // depth ruler: the spot's band is where the hook sinks
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 12px system-ui';
  for (const [label, frac] of [['2 m', 0.3], ['6 m', 0.58], ['12 m', 0.86]]) {
    const y = WATER_Y + frac * (H - WATER_Y);
    ctx.fillText(label, 14, y);
    ctx.fillRect(46, y - 1, 26, 1.4);
  }
  if ((s.state === 'waiting' || s.state === 'bite') && s.hookDepth !== undefined) {
    const y = WATER_Y + 26 + s.hookDepth * (H - WATER_Y - 86);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.moveTo(78, y); ctx.lineTo(92, y - 7); ctx.lineTo(92, y + 7); ctx.closePath(); ctx.fill();
    ctx.font = '900 14px system-ui';
    ctx.fillText(`${(s.hookDepth * 14).toFixed(1)} m`, 96, y + 5);
  }
}

function drawWeather(ctx, s, t) {
  if (!s.weather) return;
  if (s.weather.id === 'drizzle') {
    ctx.strokeStyle = 'rgba(200,228,250,0.5)';
    ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 167 + t * 260) % (W + 120)) - 60;
      const y = (i * 113 + t * 620) % (WATER_Y + 30);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
    // rain rings on the surface
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 26; i++) {
      const x = (i * 197 + 60) % W;
      const age = (t * 0.9 + i * 0.37) % 1;
      ctx.globalAlpha = 0.5 * (1 - age);
      ctx.beginPath();
      ctx.ellipse(x, WATER_Y + 5 + (i * 31) % 34, 3 + age * 15, 1 + age * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (s.weather.id === 'windy') {
    ctx.strokeStyle = 'rgba(255,247,230,0.35)';
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const x = ((i * 293 + t * 340) % (W + 260)) - 130;
      const y = 60 + (i * 47) % 200;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 44, y - 7, x + 96, y);
      ctx.stroke();
    }
  }
}

function drawFloor(ctx, s, t) {
  const floorY = H - 44;
  if (s.spot.floor === 'sand') {
    const sand = ctx.createLinearGradient(0, floorY - 16, 0, H);
    sand.addColorStop(0, '#e3c894'); sand.addColorStop(1, '#a98a58');
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, floorY + 16);
    ctx.quadraticCurveTo(420, floorY - 14, 820, floorY + 8);
    ctx.quadraticCurveTo(1080, floorY + 22, W, floorY + 4);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(122,90,51,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) { // sand ripples
      ctx.beginPath();
      ctx.ellipse(360 + i * 92, floorY + 26 + (i % 3) * 7, 34, 5, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    rocks(ctx, [[452, floorY + 16, 30], [742, floorY + 22, 22], [968, floorY + 14, 36]]);
    seaweed(ctx, t, [420, 560, 700, 860], floorY);
    shells(ctx, floorY);
  } else if (s.spot.floor === 'coral') {
    const bed = ctx.createLinearGradient(0, floorY - 10, 0, H);
    bed.addColorStop(0, '#9a7680'); bed.addColorStop(1, '#5c4250');
    ctx.fillStyle = bed;
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, floorY + 22);
    ctx.quadraticCurveTo(500, floorY - 6, W, floorY + 16);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    rocks(ctx, [[392, floorY + 18, 40], [716, floorY + 22, 30], [918, floorY + 16, 46], [1080, floorY + 24, 26]]);
    coralHead(ctx, 470, floorY + 10, 1.2, '#f28b82');
    coralHead(ctx, 640, floorY + 18, 0.9, '#ffb454');
    coralHead(ctx, 812, floorY + 8, 1.35, '#e0659b');
    coralHead(ctx, 330, floorY + 22, 0.75, '#b8e356');
    coralHead(ctx, 1010, floorY + 20, 0.85, '#8fd4f2');
    fanCoral(ctx, 560, floorY + 16, '#c65d7b');
    fanCoral(ctx, 890, floorY + 18, '#e8a13c');
    anemone(ctx, t, 600, floorY + 24, '#7fe0c3');
    anemone(ctx, t, 760, floorY + 26, '#f2a7c3');
    seaweed(ctx, t, [540, 730, 900], floorY);
  } else {
    const rock = ctx.createLinearGradient(0, floorY - 6, 0, H);
    rock.addColorStop(0, '#3d5470'); rock.addColorStop(1, '#16283e');
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, floorY + 30);
    ctx.lineTo(360, floorY + 6); ctx.lineTo(560, floorY + 30);
    ctx.lineTo(760, floorY - 2); ctx.lineTo(980, floorY + 26);
    ctx.lineTo(W, floorY + 10); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    rocks(ctx, [[480, floorY + 20, 44], [700, floorY + 26, 30], [940, floorY + 18, 52], [1140, floorY + 28, 30]]);
    // glow crystals in the deep
    for (let i = 0; i < 9; i++) {
      const x = 400 + i * 96 + (i % 3) * 18, y = floorY + 26;
      const hgt = 15 + (i % 4) * 6;
      ctx.fillStyle = `rgba(143,212,242,${0.5 + 0.35 * Math.abs(Math.sin(t * 1.4 + i * 2.2))})`;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + 5, y - hgt); ctx.lineTo(x + 11, y);
      ctx.closePath(); ctx.fill();
    }
    seaweed(ctx, t, [450, 880], floorY);
  }
}

function rocks(ctx, list) {
  for (const [x, y, r] of list) {
    ctx.fillStyle = '#4a5a6a';
    ctx.beginPath();
    ctx.moveTo(x - r, y + r * 0.4);
    ctx.quadraticCurveTo(x - r * 0.7, y - r * 0.55, x - r * 0.1, y - r * 0.6);
    ctx.quadraticCurveTo(x + r * 0.75, y - r * 0.5, x + r, y + r * 0.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.34, r * 0.42, r * 0.16, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(46,158,125,0.5)'; // algae cap
    ctx.beginPath();
    ctx.ellipse(x + r * 0.3, y - r * 0.4, r * 0.3, r * 0.1, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function fanCoral(ctx, x, y, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.21;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * 22, y + Math.sin(a) * 26, x + Math.cos(a) * 40, y + Math.sin(a) * 46);
    ctx.stroke();
  }
  ctx.strokeStyle = color + '88';
  for (const rr of [16, 28, 40]) {
    ctx.beginPath(); ctx.arc(x, y, rr, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  }
}

function anemone(ctx, t, x, y, color) {
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = 3;
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + (i - 5) * 0.24 + Math.sin(t * 2 + i) * 0.08;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 10, x + Math.cos(a) * 16, y + Math.sin(a) * 18);
    ctx.stroke();
  }
}

function seaweed(ctx, t, xs, floorY) {
  ctx.lineCap = 'round';
  for (const x of xs) {
    for (let b = 0; b < 5; b++) {
      ctx.strokeStyle = b % 2 ? 'rgba(46,158,125,0.85)' : 'rgba(32,122,96,0.9)';
      ctx.lineWidth = 5.5 - b * 0.7;
      ctx.beginPath();
      ctx.moveTo(x + b * 9 - 17, floorY + 18);
      ctx.quadraticCurveTo(
        x + b * 9 - 17 + Math.sin(t * 1.2 + b + x) * 13, floorY - 28,
        x + b * 9 - 17 + Math.sin(t * 1.2 + b * 1.4 + x) * 22, floorY - 62 - b * 10);
      ctx.stroke();
      // leaf nubs
      ctx.fillStyle = 'rgba(70,190,145,0.8)';
      ctx.beginPath();
      ctx.ellipse(x + b * 9 - 17 + Math.sin(t * 1.2 + b * 1.4 + x) * 22, floorY - 62 - b * 10, 4.5, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function shells(ctx, floorY) {
  ctx.fillStyle = '#fff3e0';
  for (const x of [380, 620, 760, 920]) {
    ctx.beginPath(); ctx.ellipse(x, floorY + 24, 11, 6, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#e0b48a'; ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x, floorY + 24); ctx.lineTo(x + i * 4.4, floorY + 19); ctx.stroke();
    }
  }
  ctx.strokeStyle = '#e0655f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(540, floorY + 26);
    ctx.lineTo(540 + Math.cos(a) * 16, floorY + 26 + Math.sin(a) * 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffb4a2';
  ctx.beginPath(); ctx.arc(540, floorY + 26, 4.4, 0, Math.PI * 2); ctx.fill();
}

function coralHead(ctx, x, y, scale, color) {
  ctx.lineCap = 'round';
  const branch = (bx, by, len, angle, width, depth) => {
    if (depth === 0 || len < 7) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(bx, by, width * 0.62, 0, Math.PI * 2); ctx.fill();
      return;
    }
    const ex = bx + Math.cos(angle) * len, ey = by + Math.sin(angle) * len;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = Math.max(1, width * 0.3);
    ctx.beginPath(); ctx.moveTo(bx - width * 0.18, by); ctx.lineTo(ex - width * 0.18, ey); ctx.stroke();
    branch(ex, ey, len * 0.74, angle - 0.42, width * 0.72, depth - 1);
    branch(ex, ey, len * 0.74, angle + 0.38, width * 0.72, depth - 1);
  };
  branch(x, y, 46 * scale, -Math.PI / 2, 11 * scale, 4);
}

function drawPier(ctx, s, t) {
  const deckY = ANGLER.deckY;
  // posts into the water, cross-braced, barnacled at the waterline
  for (const x of [36, 150, 264]) {
    const post = ctx.createLinearGradient(x, 0, x + 18, 0);
    post.addColorStop(0, '#6b4a26'); post.addColorStop(0.5, '#54381a'); post.addColorStop(1, '#3d2810');
    ctx.fillStyle = post;
    ctx.fillRect(x, deckY, 18, 200);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.4;
    for (const gx of [4, 9, 14]) {
      ctx.beginPath(); ctx.moveTo(x + gx, deckY + 6); ctx.lineTo(x + gx + Math.sin(gx) * 2, deckY + 190); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(220,230,225,0.75)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x + 3 + (i * 7) % 13, WATER_Y + 12 + (i * 11) % 26, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x - 2, WATER_Y + 4 + Math.sin(t * 2 + x) * 2, 22, 3);
  }
  ctx.strokeStyle = '#4a3319'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(45, deckY + 26); ctx.lineTo(159, deckY + 128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(159, deckY + 26); ctx.lineTo(273, deckY + 128); ctx.stroke();
  // deck: individual planks with grain, gaps and nail heads, side beam
  ctx.fillStyle = '#6b421e';
  ctx.fillRect(0, deckY - 2, 322, 12);
  for (let x = 0; x < 322; x += 36) {
    const plank = ctx.createLinearGradient(x, deckY - 14, x, deckY);
    plank.addColorStop(0, '#b07a3e'); plank.addColorStop(1, '#8a5a2e');
    ctx.fillStyle = plank;
    ctx.fillRect(x + 1.5, deckY - 14, 33, 13);
    ctx.strokeStyle = 'rgba(92,64,32,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 5, deckY - 9 + (x % 3));
    ctx.quadraticCurveTo(x + 18, deckY - 11 + (x % 4), x + 31, deckY - 8);
    ctx.stroke();
    ctx.fillStyle = '#3d2810';
    ctx.beginPath(); ctx.arc(x + 6, deckY - 7, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 29, deckY - 7, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  // bucket with a tail sticking out, crate, coiled rope
  ctx.fillStyle = '#2e7d6b';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 14); ctx.lineTo(102, deckY - 46); ctx.lineTo(134, deckY - 46); ctx.lineTo(140, deckY - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(106, deckY - 44, 6, 28);
  ctx.fillStyle = '#bfe8d8'; ctx.fillRect(102, deckY - 49, 32, 5);
  ctx.fillStyle = '#9fd0d8';
  ctx.beginPath();
  ctx.moveTo(122, deckY - 47);
  ctx.quadraticCurveTo(136, deckY - 66, 144, deckY - 58);
  ctx.quadraticCurveTo(134, deckY - 54, 130, deckY - 47);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a2e'; ctx.fillRect(18, deckY - 46, 40, 32);
  ctx.strokeStyle = '#5c4020'; ctx.lineWidth = 3;
  ctx.strokeRect(18, deckY - 46, 40, 32);
  ctx.beginPath(); ctx.moveTo(18, deckY - 46); ctx.lineTo(58, deckY - 14); ctx.stroke();
  ctx.strokeStyle = '#d9bd8a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(74, deckY - 15, 17, 5.4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(74, deckY - 19, 12, 4, 0, 0, Math.PI * 2); ctx.stroke();
  // lantern on its post, glowing at dusk and night
  ctx.fillStyle = '#4a3319'; ctx.fillRect(289, deckY - 92, 7, 80);
  if (s.phase.id === 'night' || s.phase.id === 'dusk') {
    const flicker = 0.9 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04;
    const halo = ctx.createRadialGradient(292, deckY - 104, 4, 292, deckY - 104, 110 * flicker);
    halo.addColorStop(0, 'rgba(255,217,138,0.8)');
    halo.addColorStop(0.4, 'rgba(255,180,84,0.32)');
    halo.addColorStop(1, 'rgba(255,180,84,0)');
    ctx.fillStyle = halo; ctx.fillRect(176, deckY - 220, 232, 232);
  }
  ctx.fillStyle = '#40260a';
  ctx.beginPath();
  ctx.moveTo(280, deckY - 118); ctx.lineTo(292, deckY - 130); ctx.lineTo(305, deckY - 118);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(283, deckY - 118, 19, 30);
  const lamp = ctx.createRadialGradient(292, deckY - 103, 1, 292, deckY - 103, 12);
  lamp.addColorStop(0, '#fff7e6'); lamp.addColorStop(1, '#ffb454');
  ctx.fillStyle = lamp; ctx.fillRect(286, deckY - 115, 13, 24);
  ctx.strokeStyle = '#40260a'; ctx.lineWidth = 2;
  ctx.strokeRect(283, deckY - 118, 19, 30);
  ctx.beginPath(); ctx.moveTo(292, deckY - 118); ctx.lineTo(292, deckY - 88); ctx.stroke();
  drawAngler(ctx, s, t);
}

function drawAngler(ctx, s, t) {
  const { x, deckY } = ANGLER;
  const fighting = s.state === 'fighting';
  const lean = fighting ? -0.1 - s.tension * 0.1 : s.state === 'charging' ? -0.14 : 0.02;
  const bob = Math.sin(t * 1.7) * 1.6;
  const ground = deckY - 14;
  // soft shadow on the planks
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(x + 4, ground + 3, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, ground + bob * 0.25);
  ctx.rotate(lean);
  // wader legs in a braced stance, knees bent when fighting
  const brace = fighting ? 7 : 2;
  ctx.fillStyle = '#2c4a63';
  ctx.beginPath(); // back leg
  ctx.moveTo(-12, -56); ctx.lineTo(0, -56); ctx.lineTo(-4 - brace, -26); ctx.lineTo(-13 - brace, -4);
  ctx.lineTo(-23 - brace, -4); ctx.lineTo(-18, -28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33506e';
  ctx.beginPath(); // front leg
  ctx.moveTo(2, -56); ctx.lineTo(15, -56); ctx.lineTo(19 + brace, -27); ctx.lineTo(24 + brace, -4);
  ctx.lineTo(13 + brace, -4); ctx.lineTo(7, -28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e7d6b'; // wader tops
  ctx.fillRect(-14, -30, 13, 9); ctx.fillRect(8, -30, 13, 9);
  ctx.fillStyle = '#33200c'; // boots
  ctx.beginPath(); ctx.roundRect(-25 - brace, -8, 21, 8, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(11 + brace, -8, 22, 8, 3); ctx.fill();
  // jacket with shading, zip, pocket, reflective band
  const jacket = ctx.createLinearGradient(-20, 0, 22, 0);
  jacket.addColorStop(0, '#c94f4f'); jacket.addColorStop(0.55, '#e0655f'); jacket.addColorStop(1, '#f28b82');
  ctx.fillStyle = jacket;
  ctx.beginPath(); ctx.roundRect(-20, -108, 42, 58, 14); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(-20, -68, 42, 7);
  ctx.strokeStyle = 'rgba(64,38,10,0.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(8, -106); ctx.lineTo(8, -54); ctx.stroke();
  ctx.fillStyle = 'rgba(64,38,10,0.28)';
  ctx.beginPath(); ctx.roundRect(-15, -86, 15, 13, 3); ctx.fill();
  ctx.fillStyle = '#2e7d6b'; // scarf
  ctx.beginPath(); ctx.roundRect(-9, -114, 26, 10, 5); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -106); ctx.lineTo(-16 - Math.sin(t * 3) * 3, -82); ctx.lineTo(-4, -84); ctx.lineTo(0, -104);
  ctx.closePath(); ctx.fill();
  // head: ear, nose, beard in layers, brow, hat with band
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(-11, -122, 5, 0, Math.PI * 2); ctx.fill(); // ear
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(3, -122, 16.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); // nose
  ctx.moveTo(17, -124); ctx.lineTo(23, -118); ctx.lineTo(16, -115);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ddd5c2'; // beard
  ctx.beginPath();
  ctx.moveTo(-9, -116);
  ctx.quadraticCurveTo(-6, -94, 6, -92);
  ctx.quadraticCurveTo(19, -94, 19, -112);
  ctx.quadraticCurveTo(12, -106, 4, -107);
  ctx.quadraticCurveTo(-5, -107, -9, -116);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#efe9da';
  ctx.beginPath(); ctx.ellipse(9, -108, 8, 5, 0.15, 0, Math.PI * 2); ctx.fill(); // moustache
  ctx.fillStyle = '#10222e'; // eye + brow
  ctx.beginPath(); ctx.arc(12, -124, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(7, -130); ctx.lineTo(16, fighting ? -128 : -130); ctx.stroke();
  ctx.fillStyle = 'rgba(242,139,130,0.55)'; // cheek
  ctx.beginPath(); ctx.arc(9, -116, 4.6, 0, Math.PI * 2); ctx.fill();
  const hat = ctx.createLinearGradient(0, -156, 0, -130);
  hat.addColorStop(0, '#ffc46b'); hat.addColorStop(1, '#f29c3c');
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(2, -136, 29, 7.5, -0.07, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-14, -156, 33, 22, 9); ctx.fill();
  ctx.fillStyle = '#2e7d6b'; ctx.fillRect(-14, -141, 33, 7);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(16, -137, 3.2, 0, Math.PI * 2); ctx.fill(); // hat badge
  ctx.restore();
  // both arms to the rod handle, then the rod itself, bending with the load
  const bend = fighting ? 0.25 + s.tension * 0.75
    : s.state === 'charging' ? s.power * 0.55
    : s.state === 'bite' ? 0.5 : 0.08;
  const { hand, tip } = rodTip(bend, s.castSwing || 0);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#c94f4f'; ctx.lineWidth = 10; // far arm
  ctx.beginPath(); ctx.moveTo(x + 4, deckY - 104); ctx.quadraticCurveTo(x + 22, deckY - 84, hand.x - 8, hand.y + 6); ctx.stroke();
  ctx.strokeStyle = '#e0655f'; ctx.lineWidth = 11.5; // near arm
  ctx.beginPath(); ctx.moveTo(x + 14, deckY - 100); ctx.quadraticCurveTo(x + 30, deckY - 88, hand.x, hand.y); ctx.stroke();
  ctx.fillStyle = '#f2c79b'; // hands gripping
  ctx.beginPath(); ctx.arc(hand.x - 7, hand.y + 6, 5.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.x + 1, hand.y, 6, 0, Math.PI * 2); ctx.fill();
  const mid = {
    x: hand.x + (tip.x - hand.x) * 0.55,
    y: hand.y + (tip.y - hand.y) * 0.55 + bend * 20,
  };
  ctx.strokeStyle = '#4a3319'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(hand.x - 18, hand.y + 10); ctx.lineTo(hand.x + 6, hand.y - 3); ctx.stroke(); // cork grip
  ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.moveTo(hand.x - 16, hand.y + 9);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,138,0.8)'; ctx.lineWidth = 1.6; // guides
  for (const f of [0.3, 0.55, 0.8, 1]) {
    const gx = hand.x + (tip.x - hand.x) * f;
    const gy = hand.y + (tip.y - hand.y) * f + bend * 20 * Math.sin(f * Math.PI);
    ctx.beginPath(); ctx.arc(gx, gy + 3, 3.4 - f, 0, Math.PI * 2); ctx.stroke();
  }
  // reel with spool and handle
  ctx.fillStyle = '#8aa5b5';
  ctx.beginPath(); ctx.arc(hand.x - 3, hand.y + 14, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5e7a8c';
  ctx.beginPath(); ctx.arc(hand.x - 3, hand.y + 14, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9d6de'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(hand.x - 3, hand.y + 14);
  ctx.lineTo(hand.x - 3 + Math.cos(t * (fighting && s.holding ? 14 : 1)) * 11,
    hand.y + 14 + Math.sin(t * (fighting && s.holding ? 14 : 1)) * 11);
  ctx.stroke();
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
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(s.bobber.x, s.bobber.y + 6);
    ctx.lineTo(s.bobber.x + Math.sin(t * 1.4) * 5, s.hookY); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(s.bobber.x + Math.sin(t * 1.4) * 5, s.hookY, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBobber(ctx, x, y, scale) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const body = ctx.createRadialGradient(-3, -3, 1, 0, 0, 10);
  body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#d8cbb2');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0655f';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 9);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(0, -18, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, s) {
  for (const p of s.particles) {
    const fade = 1 - p.age / p.life;
    if (p.kind === 'ring') {
      ctx.strokeStyle = `rgba(255,255,255,${0.75 * fade})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(p.x, WATER_Y + 3, 8 + p.age * 66, 3 + p.age * 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(220,245,255,${0.9 * fade})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,217,77,${0.95 * fade})`;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.age * 9);
      ctx.fillRect(-p.r, -1.2, p.r * 2, 2.4);
      ctx.fillRect(-1.2, -p.r, 2.4, p.r * 2);
      ctx.restore();
    } else if (p.kind === 'bubble') {
      ctx.strokeStyle = `rgba(220,245,255,${0.55 * fade})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${0.5 * fade})`;
      ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.28, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function meterFrame(ctx, x, y, w, h, label) {
  ctx.fillStyle = 'rgba(8,22,38,0.78)';
  ctx.beginPath(); ctx.roundRect(x - 14, y - 32, w + 28, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x - 14, y - 32, w + 28, h, 14); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 13.5px system-ui';
  ctx.fillText(label, x, y - 13);
}

function drawPowerMeter(ctx, s) {
  const x = 380, y = 622, w = 420;
  meterFrame(ctx, x, y, w, 62, 'CAST POWER — release in the gold to reach the deep band');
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
  const x = 330, y = 612, w = 520;
  const label = s.surging ? 'IT SURGES — LET GO!' : s.tension < 0.16 ? 'TOO SLACK — REEL!' : 'LINE TENSION — hold to reel, ease off in the red';
  meterFrame(ctx, x, y, w, 88, label);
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
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '800 12px system-ui';
  ctx.fillText('FISH STAMINA', x, y + 40);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath(); ctx.roundRect(x + 108, y + 30, w - 108, 11, 5); ctx.fill();
  ctx.fillStyle = '#8fd4f2';
  ctx.beginPath(); ctx.roundRect(x + 108, y + 30, Math.max(11, (w - 108) * s.staminaFrac), 11, 5); ctx.fill();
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
  const y = s.state === 'fighting' ? 522 : 552;
  ctx.fillStyle = 'rgba(8,22,38,0.78)';
  ctx.beginPath(); ctx.roundRect(590 - w / 2, y, w, 42, 21); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(590 - w / 2, y, w, 42, 21); ctx.stroke();
  ctx.fillStyle = '#fff7e6';
  ctx.fillText(s.message, 590, y + 28);
  ctx.textAlign = 'left';
}
