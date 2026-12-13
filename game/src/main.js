// main.js — the game itself: cast, wait, read the bite, fight the fish,
// count the catch, spend it on tackle, and do it again at a better hour.
// Spots and phases change what bites; gear changes what you can land.

import { PHASES, SPOTS, GEAR, SPECIES, rollBite, rollWeight, catchValue, speciesById, spotById, tideForDay, depthBandName } from './data.js';
import { drawScene, WATER_Y, H } from './scene.js';
import { drawFish } from './fish-art.js';
import { renderHud, renderLog, renderShop, showPanel, banner } from './panels.js';
import { wakeAudio, sfx } from './audio.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const PHASE_SECONDS = 80;

const s = {
  day: 1, phaseIndex: 0, phase: PHASES[0], phaseClock: 0,
  spot: SPOTS[0], spots: SPOTS,
  coins: 120, earnedToday: 0, log: [], seen: new Set(), bestCatch: null,
  quest: { goal: 300, bonus: 80, done: false },
  gearTier: { rods: 0, lines: 0, lures: 0 },
  owned: { rods: new Set([0]), lines: new Set([0]), lures: new Set([0]) },
  state: 'idle', power: 0, powerDir: 1, castSwing: 0,
  bobber: null, hookY: WATER_Y + 90, biteSpecies: null, biteTimer: 0, nibbleTimer: 0,
  hooked: null, tension: 0, surging: false, telegraph: 0, surgeClock: 3,
  redClock: 0, slackClock: 0, staminaFrac: 1, streak: 0,
  ambient: [], particles: [], message: 'Hold mouse or Space to charge your cast',
  holding: false, demo: false, tide: tideForDay(1), hookDepth: 0.5, shadow: 0, perfects: 0,
  onSpot: (id) => chooseSpot(id),
  onBuy: (kind, tier) => buyGear(kind, tier),
};

const rod = () => GEAR.rods[s.gearTier.rods];
const line = () => GEAR.lines[s.gearTier.lines];
const lure = () => GEAR.lures[s.gearTier.lures];
const rand = (a, b) => a + Math.random() * (b - a);

// ---------- ambient life ----------
function stockAmbient() {
  s.ambient = [];
  const locals = SPECIES.filter((sp) => sp.spots.includes(s.spot.id) && sp.activity[s.phaseIndex] > 0
    && sp.shape !== 'boot' && sp.shape !== 'chest');
  for (let i = 0; i < 8 && locals.length; i++) {
    const species = locals[i % locals.length];
    s.ambient.push({
      species, x: rand(360, 1180), dir: Math.random() < 0.5 ? 1 : -1,
      y: WATER_Y + 40 + species.band * (H - WATER_Y - 110) + rand(-16, 16),
      size: rand(34, 74), speed: rand(14, 34), phase: rand(0, 9),
    });
  }
}

function splash(x, big = false) {
  s.particles.push({ kind: 'ring', x, age: 0, life: 1.1 });
  const drops = big ? 26 : 12;
  for (let i = 0; i < drops; i++) {
    s.particles.push({
      kind: 'drop', x: x + rand(-8, 8), y: WATER_Y - 2,
      vx: rand(-70, 70), vy: rand(-190, -60) * (big ? 1.35 : 1),
      r: rand(1.6, 3.6), age: 0, life: rand(0.45, 0.8),
    });
  }
  sfx.splash(big);
}

function bubbles(x, y, n = 5) {
  for (let i = 0; i < n; i++) {
    s.particles.push({ kind: 'bubble', x: x + rand(-14, 14), y: y + rand(-6, 10),
      vx: rand(-6, 6), vy: rand(-34, -16), r: rand(2, 5), age: 0, life: rand(0.8, 1.6) });
  }
}

function syncHookY() { s.hookY = WATER_Y + 26 + s.hookDepth * (H - WATER_Y - 86); }
function adjustDepth(dir) {
  if (s.state !== 'waiting' && s.state !== 'idle') return;
  s.hookDepth = Math.min(0.97, Math.max(0.1, s.hookDepth + dir * 0.09));
  syncHookY();
  if (s.state === 'waiting') {
    // re-deal who is down there: the new band calls its own fish
    s.biteSpecies = rollBite(s.spot.id, s.phaseIndex, lure(), s.bobber.reach ?? 0.6, Math.random, s.hookDepth);
    s.shadow = Math.max(0, s.shadow - 0.35);
    s.message = `Hook ${(s.hookDepth * 14).toFixed(1)} m — ${depthBandName(s.hookDepth)}`;
    bubbles(s.bobber.x, s.hookY, 4);
  }
}

// ---------- flow ----------
function chooseSpot(id) {
  const spot = spotById(id);
  if (spot.needsRod && s.gearTier.rods < spot.needsRod) {
    s.message = 'The Deep Drop needs the Carbon Rod — see the Tackle Shop (B)';
    showPanel('shop'); refresh();
    return;
  }
  if (s.state !== 'idle') { s.message = 'Reel in first, then move spots'; return; }
  s.spot = spot;
  s.message = `${spot.name}: ${spot.blurb}`;
  stockAmbient(); refresh();
}

function buyGear(kind, tier) {
  const item = GEAR[kind][tier];
  if (!s.owned[kind].has(tier)) {
    if (s.coins < item.price) return;
    s.coins -= item.price;
    s.owned[kind].add(tier);
    sfx.coin();
    banner(item.name, 'bought and equipped');
  }
  s.gearTier[kind] = tier;
  save(); refresh();
}

function refresh() { renderHud(s); renderLog(s); renderShop(s); }

function startCharge() {
  if (s.state !== 'idle') return;
  s.state = 'charging';
  s.power = 0; s.powerDir = 1;
  s.message = '';
}

function releaseCast() {
  if (s.state !== 'charging') return;
  const reach = s.power * rod().cast;
  const targetX = Math.min(910, 400 + reach * 500);
  s.state = 'casting';
  s.castSwing = 1;
  s.bobber = { x: 400, y: 150, fromX: 400, fromY: 150, toX: targetX, t: 0, reach };
  sfx.cast();
}

function landCast() {
  const reach = s.bobber.reach;
  s.state = 'waiting';
  s.bobber.y = WATER_Y + 2;
  s.hookDepth = Math.min(0.97, Math.max(0.12, s.spot.depth * (0.45 + reach * 0.62)));
  syncHookY();
  s.biteSpecies = rollBite(s.spot.id, s.phaseIndex, lure(), reach, Math.random, s.hookDepth);
  s.shadow = 0;
  const eagerness = s.biteSpecies.activity[s.phaseIndex];
  s.biteTimer = rand(2.4, 6.5) * (3.2 / Math.max(1, eagerness)) / s.tide.bite;
  s.nibbleTimer = rand(0.9, 1.8);
  splash(s.bobber.x);
  s.message = `Hook at ${(s.hookDepth * 14).toFixed(1)} m — ${depthBandName(s.hookDepth)} · ↑↓ to move it`;
}

function startBite() {
  s.state = 'bite';
  s.biteTimer = 0.9;
  s.bobber.y = WATER_Y + 13;
  splash(s.bobber.x, true);
  sfx.bite();
  s.message = 'NOW! Press to hook it!';
}

function hookFish(perfect) {
  if (perfect) s.perfects += 1;
  const species = s.biteSpecies;
  const kg = rollWeight(species);
  s.hooked = {
    species, kg, x: s.bobber.x, y: s.hookY, dir: -1,
    size: Math.min(158, 52 + Math.sqrt(kg) * 17),
    stamina: species.fight.stamina * (0.8 + kg / species.kg[1] * 0.5),
    distance: Math.max(120, s.bobber.x - 336),
  };
  s.hooked.staminaMax = s.hooked.stamina;
  s.state = 'fighting';
  s.tension = perfect ? 0.34 : 0.5;
  s.surging = false; s.telegraph = 0;
  s.surgeClock = rand(2.0, 3.4) / species.fight.temper;
  s.redClock = 0; s.slackClock = 0;
  splash(s.bobber.x, true);
  bubbles(s.hooked.x, s.hooked.y, 9);
  sfx.hook();
  banner(perfect ? 'PERFECT HOOK!' : 'HOOKED!', `something ${kg > 6 ? 'heavy' : 'lively'} is on the line`, 1100);
  s.message = 'Hold to reel — let go when it surges';
}

function loseFish(why) {
  sfx[why === 'snap' ? 'snap' : 'escape']();
  banner(why === 'snap' ? 'LINE SNAPPED!' : 'IT SLIPPED THE HOOK',
    why === 'snap' ? 'ease off in the red — or buy a stronger line' : 'keep some tension on, always', 1900);
  s.streak = 0;
  endCast();
}

function landFish() {
  const { species, kg } = s.hooked;
  const value = catchValue(species, kg, s.streak) + (s.perfects > 1 ? s.perfects * 2 : 0);
  const isNew = !s.seen.has(species.id);
  s.seen.add(species.id);
  s.streak += 1;
  s.coins += value;
  s.earnedToday += value;
  const entry = {
    name: species.name, kg, value, rarity: species.rarity, isNew,
    spotName: s.spot.name, phaseName: s.phase.name,
  };
  s.log.push(entry);
  if (!s.bestCatch || value > s.bestCatch.value) s.bestCatch = entry;
  if (!s.quest.done && s.earnedToday >= s.quest.goal) {
    s.quest.done = true;
    s.coins += s.quest.bonus;
    banner('TARGET MET!', `+${s.quest.bonus} bonus coins`, 2000);
    sfx.coin();
  }
  splash(352, true);
  sfx.catchJingle(species.rarity);
  showCatchCard(species, kg, value, isNew);
  s.state = 'caught';
  s.hooked = null; s.bobber = null;
  s.message = '';
  save(); refresh();
}

function showCatchCard(species, kg, value, isNew) {
  document.getElementById('catch-rarity').textContent =
    '★'.repeat(species.rarity) + '☆'.repeat(5 - species.rarity) + (isNew ? '  NEW SPECIES!' : '');
  document.getElementById('catch-name').textContent = species.name;
  document.getElementById('catch-meta').textContent =
    `${kg.toFixed(1)} kg · ${s.spot.name} · ${s.phase.name}` + (s.streak > 1 ? ` · streak ×${s.streak}` : '');
  document.getElementById('catch-value').textContent = `+${value} coins`;
  document.getElementById('catch-note').textContent = species.note;
  const art = document.getElementById('catch-art').getContext('2d');
  art.clearRect(0, 0, 360, 170);
  drawFish(art, species, 180, 88, Math.min(210, 90 + Math.sqrt(kg) * 22), 1, 0.6, 0);
  document.getElementById('catch-card').hidden = false;
}

function endCast() {
  s.state = 'idle';
  s.hooked = null; s.bobber = null; s.biteSpecies = null;
  s.tension = 0; s.surging = false;
  s.message = 'Hold mouse or Space to charge your cast';
  refresh();
}

function advancePhase() {
  s.phaseIndex += 1;
  s.phaseClock = 0;
  if (s.phaseIndex >= PHASES.length) { endDay(); return; }
  s.phase = PHASES[s.phaseIndex];
  banner(`${s.phase.icon} ${s.phase.name}`, phaseHint(s.phase.id), 1700);
  stockAmbient(); refresh();
}

function phaseHint(id) {
  return { dawn: 'koi rise over the reef', noon: 'tuna hunt the deep',
    dusk: 'everything feeds now', night: 'the moon eel glows below' }[id];
}

function endDay() {
  s.state = 'dayend';
  document.getElementById('day-title').textContent = `Day ${s.day} — the ledger`;
  const rows = s.log.slice(-6).reverse().map((c) => `
    <div class="log-row"><span><span class="what">${c.name}</span>
    <span class="where">${c.kg.toFixed(1)} kg · ${c.spotName} · ${c.phaseName}</span></span>
    <span class="worth">+${c.value} 🪙</span></div>`).join('');
  document.getElementById('day-lines').innerHTML = rows +
    `<div class="log-total" style="color:#40260a"><span>Earned</span><span>${s.earnedToday} 🪙</span></div>
     <div class="log-total" style="color:#40260a"><span>Wallet</span><span>${s.coins} 🪙</span></div>`;
  document.getElementById('day-card').hidden = false;
  refresh();
}

function startNextDay() {
  document.getElementById('day-card').hidden = true;
  s.day += 1;
  s.tide = tideForDay(s.day); s.perfects = 0;
  s.phaseIndex = 0; s.phase = PHASES[0]; s.phaseClock = 0;
  s.log = []; s.earnedToday = 0; s.streak = 0;
  s.quest = { goal: 300 + (s.day - 1) * 150, bonus: 80 + (s.day - 1) * 40, done: false };
  banner('◑ Dawn', `Day ${s.day} · ${s.tide.icon} ${s.tide.name} — ${s.tide.hint}`, 2100);
  stockAmbient();
  endCast();
}

// ---------- per-frame updates ----------
function update(dt, t) {
  for (const f of s.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 330) f.dir = 1;
  }
  s.particles = s.particles.filter((p) => (p.age += dt) < p.life);
  for (const p of s.particles) {
    if (p.kind === 'drop') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
    if (p.kind === 'bubble') { p.x += p.vx * dt; p.y += p.vy * dt; }
  }
  if (s.demo) return;
  s.castSwing = Math.max(0, s.castSwing - dt * 2.6);

  if (s.state !== 'dayend' && s.state !== 'caught') {
    s.phaseClock += dt;
    if (s.phaseClock > PHASE_SECONDS && s.state === 'idle') advancePhase();
  }

  if (s.state === 'charging') {
    s.power += s.powerDir * dt * 1.05;
    if (s.power > 1) { s.power = 1; s.powerDir = -1; }
    if (s.power < 0) { s.power = 0; s.powerDir = 1; }
  } else if (s.state === 'casting') {
    const b = s.bobber;
    b.t += dt / 0.72;
    b.x = b.fromX + (b.toX - b.fromX) * b.t;
    b.y = b.fromY + (WATER_Y - b.fromY) * b.t - Math.sin(b.t * Math.PI) * 120;
    if (b.t >= 1) landCast();
  } else if (s.state === 'waiting') {
    s.bobber.y = WATER_Y + 2 + Math.sin(t * 2.4) * 2.4;
    s.bobber.x = Math.min(940, Math.max(360, s.bobber.x + s.tide.drift * dt));
    const affinity = s.biteSpecies
      ? Math.exp(-Math.pow((s.biteSpecies.band - s.hookDepth) / 0.24, 2)) : 0.5;
    s.shadow = Math.min(1, s.shadow + dt * (0.1 + affinity * 0.22) * s.tide.bite);
    s.biteTimer -= dt * (0.55 + affinity * 0.9);
    s.nibbleTimer -= dt;
    if (s.nibbleTimer <= 0 && s.biteTimer > 0.7) {
      s.nibbleTimer = rand(1.0, 2.2);
      s.particles.push({ kind: 'ring', x: s.bobber.x, age: 0, life: 0.9 });
      bubbles(s.bobber.x, s.hookY, 3);
      sfx.nibble();
      s.message = 'A nibble… not yet. Wait for the !';
    }
    if (s.biteTimer <= 0) startBite();
  } else if (s.state === 'bite') {
    s.biteTimer -= dt;
    s.bobber.y = WATER_Y + 13 + Math.sin(t * 16) * 3;
    if (s.biteTimer <= 0) {
      banner('TOO SLOW', 'it felt the hook and left', 1400);
      s.streak = 0;
      endCast();
    }
  } else if (s.state === 'fighting') {
    updateFight(dt, t);
  }
}

function updateFight(dt, t) {
  const f = s.hooked;
  const fight = f.species.fight;
  // surge rhythm: telegraph, then the run. Reading it is the whole game.
  s.surgeClock -= dt;
  if (!s.surging && s.telegraph <= 0 && s.surgeClock <= 0.5 && f.stamina > 0.4) {
    s.telegraph = 0.5;
    s.message = 'It gathers itself…';
    splash(f.x);
  }
  if (s.telegraph > 0) {
    s.telegraph -= dt;
    if (s.telegraph <= 0) {
      s.surging = true;
      s.surgeClock = rand(0.9, 1.4);
      sfx.surge();
      splash(f.x, true);
    }
  } else if (s.surging) {
    if (s.surgeClock <= 0) {
      s.surging = false;
      s.surgeClock = rand(2.2, 4.2) / fight.temper;
      s.message = 'Now — reel!';
    }
  }
  const surgeLoad = s.surging ? fight.surge : 0.32;
  if (s.holding) {
    s.tension += dt * (0.34 + surgeLoad * 0.42) / line().tension;
    const reelRate = 58 * rod().reel * (s.surging ? 0.25 : 1) * (1.12 - s.tension * 0.5);
    f.distance -= reelRate * dt;
    f.stamina -= dt * (s.tension > 0.16 && s.tension < 0.84 ? 1.25 : 0.55);
    if (Math.random() < dt * 9) sfx.reelClick();
    if (Math.random() < dt * 2.4) bubbles(f.x, f.y, 2);
  } else {
    s.tension -= dt * 0.85;
    f.distance += dt * (s.surging ? 34 * fight.surge : 7);
    f.stamina -= dt * 0.12;
  }
  s.tension = Math.max(0, Math.min(1.12, s.tension));
  s.staminaFrac = Math.max(0, f.stamina / f.staminaMax);
  if (s.tension > 0.92) {
    s.redClock += dt;
    if (s.redClock > 0.55) return loseFish('snap');
  } else s.redClock = Math.max(0, s.redClock - dt * 2);
  if (s.tension < 0.05 && !s.holding && f.stamina > f.staminaMax * 0.3) {
    s.slackClock += dt;
    if (s.slackClock > 2.4) return loseFish('escape');
  } else s.slackClock = 0;

  // the fish comes up as it comes in, and jumps when close and surging
  f.x = 336 + f.distance;
  const depthFrac = Math.min(1, f.distance / 520);
  const cruiseY = WATER_Y + 46 + f.species.band * 250 * depthFrac;
  f.y += (cruiseY - f.y) * dt * 1.6;
  if (s.surging && f.distance < 190) {
    f.y = WATER_Y - 34 - Math.sin(t * 7) * 16;
    if (Math.random() < dt * 6) splash(f.x);
  }
  f.dir = s.surging ? 1 : -1;
  if (f.distance <= 8 || (f.stamina <= 0 && f.distance < 150)) landFish();
}

// ---------- input ----------
function press() {
  wakeAudio();
  if (s.demo) return;
  s.holding = true;
  if (s.state === 'idle') startCharge();
  else if (s.state === 'bite') hookFish(s.biteTimer > 0.58);
  else if (s.state === 'waiting') {
    s.message = 'You lifted too soon — the shadow drifts away';
    s.streak = 0;
    endCast();
  } else if (s.state === 'caught') dismissCatch();
  else if (s.state === 'dayend') startNextDay();
}

function release() {
  s.holding = false;
  if (s.state === 'charging') releaseCast();
}

function dismissCatch() {
  document.getElementById('catch-card').hidden = true;
  endCast();
}

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.key >= '1' && e.key <= '3') chooseSpot(SPOTS[Number(e.key) - 1].id);
  else if (e.key === 't' || e.key === 'T') { if (s.state === 'idle') advancePhase(); }
  else if (e.key === 'b' || e.key === 'B') showPanel('shop');
  else if (e.key === 'l' || e.key === 'L') showPanel('log');
  else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); adjustDepth(1); }
  else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); adjustDepth(-1); }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });
document.getElementById('tab-log').addEventListener('click', () => showPanel('log'));
document.getElementById('tab-shop').addEventListener('click', () => showPanel('shop'));
document.getElementById('catch-ok').addEventListener('click', dismissCatch);
document.getElementById('day-ok').addEventListener('click', startNextDay);

// ---------- save ----------
function save() {
  if (s.demo) return;
  try {
    localStorage.setItem('duskpier', JSON.stringify({
      coins: s.coins, day: s.day, seen: [...s.seen],
      gearTier: s.gearTier,
      owned: { rods: [...s.owned.rods], lines: [...s.owned.lines], lures: [...s.owned.lures] },
    }));
  } catch { /* private mode: the day still fishes fine */ }
}

function load() {
  try {
    const raw = localStorage.getItem('duskpier');
    if (!raw) return;
    const data = JSON.parse(raw);
    s.coins = data.coins ?? s.coins;
    s.day = data.day ?? 1;
    s.seen = new Set(data.seen || []);
    s.gearTier = data.gearTier || s.gearTier;
    for (const kind of ['rods', 'lines', 'lures']) {
      s.owned[kind] = new Set(data.owned?.[kind] || [0]);
    }
    s.quest = { goal: 300 + (s.day - 1) * 150, bonus: 80 + (s.day - 1) * 40, done: false };
  } catch { /* a fresh pier */ }
}

// ---------- staged scenes for screenshots (?shot=cover|bite|catch|shop) ----------
// Each stages a real moment with the game's own state and renderer.
function stageShot(name) {
  s.demo = true;
  const seedLog = [
    { name: 'Mackerel', kg: 1.1, value: 16, rarity: 1, isNew: false, spotName: 'Sunny Pier', phaseName: 'Dawn' },
    { name: 'Red Snapper', kg: 3.4, value: 44, rarity: 2, isNew: false, spotName: 'Coral Reef', phaseName: 'Noon' },
    { name: 'Reef Grouper', kg: 7.8, value: 71, rarity: 3, isNew: true, spotName: 'Coral Reef', phaseName: 'Dusk' },
    { name: 'Mackerel', kg: 0.9, value: 13, rarity: 1, isNew: false, spotName: 'Sunny Pier', phaseName: 'Dusk' },
  ];
  s.log = seedLog;
  s.seen = new Set(['anchovy', 'mackerel', 'snapper', 'grouper', 'mahi']);
  s.bestCatch = seedLog[2];
  s.earnedToday = 144;
  s.coins = 486;
  s.streak = 3; s.tide = tideForDay(1); s.perfects = 2;
  if (name === 'cover') {
    s.phaseIndex = 2; s.phase = PHASES[2];
    s.spot = spotById('reef');
    s.gearTier = { rods: 1, lines: 1, lures: 1 };
    s.owned = { rods: new Set([0, 1]), lines: new Set([0, 1]), lures: new Set([0, 1]) };
    const mahi = speciesById('mahi');
    s.state = 'fighting';
    s.hooked = { species: mahi, kg: 6.4, x: 648, y: 428, dir: -1, size: 118,
      stamina: 3.4, staminaMax: 7.5, distance: 312 };
    s.tension = 0.68; s.staminaFrac = 0.45; s.surging = false; s.hookDepth = 0.32;
    s.message = 'Mahi-mahi on! Hold to reel — let go when it surges';
    stockAmbient();
    splash(648, true); bubbles(648, 428, 8);
    showPanel('log');
  } else if (name === 'bite') {
    s.phaseIndex = 0; s.phase = PHASES[0];
    s.spot = spotById('reef');
    s.state = 'bite';
    s.bobber = { x: 632, y: WATER_Y + 13 };
    s.hookY = WATER_Y + 168;
    s.hookDepth = 0.45; s.shadow = 0.92; s.biteSpecies = speciesById('koi');
    s.message = 'NOW! Press to hook it!';
    stockAmbient();
    s.ambient.unshift({ species: speciesById('koi'), x: 590, y: s.hookY + 6, dir: 1, size: 92, speed: 0, phase: 2, shade: 0.15 });
    splash(632, true); bubbles(632, s.hookY, 6);
    showPanel('log');
  } else if (name === 'catch') {
    s.phaseIndex = 1; s.phase = PHASES[1];
    s.spot = spotById('deep');
    s.gearTier = { rods: 1, lines: 1, lures: 1 };
    s.owned = { rods: new Set([0, 1]), lines: new Set([0, 1]), lures: new Set([0, 1]) };
    s.log = [...seedLog,
      { name: 'Bluefin Tuna', kg: 21.6, value: 168, rarity: 4, isNew: true, spotName: 'The Deep Drop', phaseName: 'Noon' }];
    s.earnedToday = 312; s.coins = 654; s.quest.done = true;
    s.bestCatch = s.log[s.log.length - 1];
    s.state = 'caught';
    s.message = '';
    stockAmbient();
    showCatchCard(speciesById('tuna'), 21.6, 168, true);
    showPanel('log');
  } else if (name === 'shop') {
    s.phaseIndex = 3; s.phase = PHASES[3];
    s.spot = spotById('deep');
    s.coins = 640;
    s.gearTier = { rods: 1, lines: 0, lures: 3 };
    s.owned = { rods: new Set([0, 1]), lines: new Set([0]), lures: new Set([0, 3]) };
    s.state = 'waiting';
    s.bobber = { x: 640, y: WATER_Y + 2 };
    s.hookY = WATER_Y + 286;
    s.hookDepth = 0.88; s.shadow = 0.75; s.biteSpecies = speciesById('eel');
    s.message = 'Night over The Deep Drop — glow worm down';
    stockAmbient();
    s.ambient.unshift({ species: speciesById('eel'), x: 826, y: s.hookY + 6, dir: -1, size: 128, speed: 0, phase: 4, shade: 0.05 });
    bubbles(640, s.hookY, 7);
    showPanel('shop');
  }
  refresh();
}

// ---------- boot ----------
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else { load(); stockAmbient(); refresh(); }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now / 1000);
  drawScene(ctx, s, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
