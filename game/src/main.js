// main.js — the game itself: drill a hole, drop the jig, read the shadow
// on the sonar, strike on the bite, and fight the fish up through the ice.
//
// The loop: hold & release to drop the jig to a depth, work it with the
// arrow keys while a shadow closes in, strike fast on the "!", then hold
// to reel and let go when the fish telegraphs its surge. Spots and hours
// change what bites; gear changes what you can land; the log counts the
// day and the shop spends it.

import { SPECIES, SPOTS, HOURS, GEAR, huntForDay, weatherForDay, pickSpecies, rollWeight }
  from './species-and-spots.js';
import { drawFish } from './fish-silhouettes.js';
import { W, H, ICE_Y, WATER_Y, HOLE_X, depthToY, drawLake, drawFisher }
  from './frozen-lake-scene.js';
import { renderLog, renderShop, starsFor } from './catch-log-and-shop.js';
import { sfx } from './sound-synth.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

const s = {
  phase: 'idle',            // idle | charging | waiting | fight | caught | dayend
  day: 1, hourIdx: 2, spotIdx: 0,
  coins: 120, dayCoins: 0, log: [], combo: 0,
  gear: { rod: 0, line: 0, jig: 0, sonar: 1 },
  hunt: huntForDay(1), huntCaught: 0, huntDone: false,
  weather: weatherForDay(1),
  holding: false, charge: 0, jigDepth: 2.2,
  shadow: null, biteIn: 0, biteWindow: 0, nibble: 0, perfect: false,
  fight: null, splash: 0, demo: false, panel: null, mouthPos: null,
  calloutUntil: 0,
};

const spot = () => SPOTS[s.spotIdx];
const hour = () => HOURS[s.hourIdx];
const snapPoint = () => [1.0, 1.25, 1.5][s.gear.line];
const greenHalf = () => 0.17 * [1, 1.35, 1.7][s.gear.rod];
const comboMult = () => Math.min(2, 1 + 0.2 * Math.max(0, s.combo - 1));

// ---------- HUD ----------
function refreshHud() {
  $('hud-day').textContent = 'Day ' + s.day;
  $('hud-hour').textContent = hour().name;
  $('hud-coins').textContent = s.coins + ' coins';
  $('hud-weather').textContent = s.weather.name;
  $('hud-hunt').textContent =
    `Hunt: ${s.hunt.name} ${Math.min(s.huntCaught, s.hunt.quota)}/${s.hunt.quota} · +${s.hunt.bonus}`;
  const combo = $('hud-combo');
  combo.hidden = s.combo < 2;
  combo.textContent = 'COMBO ×' + s.combo;
  document.querySelectorAll('.spot-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === s.spotIdx);
  });
}

function buildSpotButtons() {
  $('spots').innerHTML = SPOTS.map((sp, i) =>
    `<button class="spot-btn" data-spot="${i}" type="button">${i + 1} · ${sp.name}<small>${sp.blurb}</small></button>`
  ).join('');
  document.querySelectorAll('.spot-btn').forEach((btn) => {
    btn.addEventListener('click', () => chooseSpot(Number(btn.dataset.spot)));
  });
}

let bannerTimer = 0;
function banner(html, ms = 1900) {
  const el = $('banner');
  el.innerHTML = html;
  el.hidden = false;
  clearTimeout(bannerTimer);
  if (!s.demo) bannerTimer = setTimeout(() => { el.hidden = true; }, ms);
}
function callout(html, danger = false) {
  const el = $('callout');
  el.innerHTML = html;
  el.className = danger ? 'danger' : '';
  el.hidden = !html;
}

// ---------- panels ----------
function openPanel(which) {
  s.panel = which;
  $('panel').hidden = !which;
  if (!which) return;
  $('panel-log').hidden = which !== 'log';
  $('panel-shop').hidden = which !== 'shop';
  $('tab-log').classList.toggle('active', which === 'log');
  $('tab-shop').classList.toggle('active', which === 'shop');
  if (which === 'log') renderLog($('panel-log'), panelState());
  else renderShop($('panel-shop'), panelState(), buyGear);
}
function panelState() {
  return { day: s.day, log: s.log, dayCoins: s.dayCoins, hunt: s.hunt,
           huntCaught: s.huntCaught, huntDone: s.huntDone, gear: s.gear, coins: s.coins };
}
function buyGear(id) {
  const line = GEAR.find((g) => g.id === id);
  const next = line.tiers[s.gear[id] + 1];
  if (!next || s.coins < next.price) return;
  s.coins -= next.price;
  s.gear[id] += 1;
  sfx.coin();
  banner(next.name.toUpperCase() + '<small>' + next.effect + '</small>');
  refreshHud();
  openPanel('shop');
}

// ---------- choosing where and when ----------
function chooseSpot(i) {
  if (s.phase === 'fight' || s.demo) return;
  s.spotIdx = i;
  resetToIdle();
  banner(spot().name.toUpperCase() + '<small>' + spot().blurb + '</small>');
  refreshHud();
}
function cycleHour() {
  if (s.phase === 'fight' || s.demo) return;
  s.hourIdx = (s.hourIdx + 1) % HOURS.length;
  resetToIdle();
  banner(hour().name.toUpperCase() + '<small>' + hour().blurb + '</small>');
  refreshHud();
}
function resetToIdle() {
  s.phase = 'idle';
  s.shadow = null;
  s.fight = null;
  s.biteWindow = 0;
  $('tension-wrap').hidden = true;
  $('spots').style.visibility = '';
  callout('');
}

// ---------- the cast: drop the jig ----------
function pressDown() {
  if (s.demo) return;
  if (s.phase === 'caught') { closeCatchCard(); return; }
  if (s.phase === 'dayend') { startNextDay(); return; }
  s.holding = true;
  if (s.phase === 'idle') { s.phase = 'charging'; s.charge = 0; }
  else if (s.phase === 'waiting' && s.biteWindow > 0) strike();
}
function pressUp() {
  s.holding = false;
  if (s.demo) return;
  if (s.phase === 'charging') dropJig();
}
function dropJig() {
  const maxDepth = spot().depthMax;
  s.jigDepth = Math.max(0.8, Math.min(maxDepth, 0.8 + s.charge * (maxDepth - 0.8)));
  s.phase = 'waiting';
  s.splash = 0.7;
  sfx.plip();
  scheduleBite();
}
function scheduleBite() {
  const species = pickSpecies(spot(), hour().id, s.gear.jig, Math.random);
  const depthFit = Math.max(0.25, 1 - Math.abs(species.depth - s.jigDepth) / 3.2);
  const speed = hour().bite * s.weather.bite * depthFit * [1, 1.3, 1.55][s.gear.jig];
  s.biteIn = (2.6 + Math.random() * 3.4) / speed;
  s.shadow = { species, kg: rollWeight(species, Math.random), approach: 0, side: Math.random() < 0.5 ? -1 : 1 };
  s.biteWindow = 0;
  s.nibble = 0;
}

// ---------- the strike ----------
function strike() {
  const sinceBite = 0.9 - s.biteWindow;
  s.perfect = sinceBite < 0.35;
  const { species, kg } = s.shadow;
  s.phase = 'fight';
  s.fight = {
    species, kg, dist: 0.72, tension: 0.42,
    surgeState: 'rest', surgeIn: 1.6 + Math.random() * 1.8, slack: 0,
    x: HOLE_X + 330, y: depthToY(Math.min(species.depth, spot().depthMax)),
  };
  s.shadow = null;
  s.biteWindow = 0;
  s.splash = 1;
  sfx.hook();
  if (s.perfect) banner('PERFECT HOOK!<small>coin bonus armed</small>', 1300);
  $('tension-wrap').hidden = false;
  $('spots').style.visibility = 'hidden';
  callout(`${species.name.toUpperCase()} · ${kg.toFixed(1)} kg<small>hold to reel — let go on the surge</small>`);
}

// ---------- the fight: read the tension, never mash ----------
function updateFight(dt, t) {
  const f = s.fight;
  const pull = f.species.pull * (0.55 + f.kg / f.species.kg[1] * 0.75);
  f.surgeIn -= dt;
  if (f.surgeState === 'rest' && f.surgeIn <= 0) {
    f.surgeState = 'telegraph';
    f.surgeIn = 0.85;
    sfx.surge();
    callout(`${f.species.name.toUpperCase()} · ${f.kg.toFixed(1)} kg<small>it gathers itself… surge coming</small>`, true);
  } else if (f.surgeState === 'telegraph' && f.surgeIn <= 0) {
    f.surgeState = 'run';
    f.surgeIn = 1.15;
    s.splash = Math.max(s.splash, 0.55);
    callout(`${f.species.name.toUpperCase()} · ${f.kg.toFixed(1)} kg<small>SURGE — LET GO!</small>`, true);
  } else if (f.surgeState === 'run' && f.surgeIn <= 0) {
    f.surgeState = 'rest';
    f.surgeIn = (2.4 + Math.random() * 2.2) / f.species.surge;
    callout(`${f.species.name.toUpperCase()} · ${f.kg.toFixed(1)} kg<small>hold to reel — let go on the surge</small>`);
  }
  const surging = f.surgeState === 'run';
  if (s.holding) {
    const inGreen = Math.abs(f.tension - 0.55) < greenHalf();
    f.dist -= dt * (inGreen ? 0.16 : 0.085) * (1.25 - pull * 0.22);
    f.tension += dt * pull * (surging ? 1.15 : 0.42);
    f.slack = 0;
    if (Math.random() < dt * 9) sfx.reel();
  } else {
    f.tension -= dt * 0.85;
    f.dist += dt * (surging ? 0.13 : 0.028);
    f.slack += dt;
  }
  f.tension = Math.max(0.04, f.tension);
  // the fish swims its arc under the ice, closer as you win line
  const targetX = HOLE_X + 90 + f.dist * 430;
  const targetY = depthToY(0.7 + f.dist * Math.min(f.species.depth, spot().depthMax - 0.4));
  f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
  f.y += (targetY - f.y) * Math.min(1, dt * 3.2) + Math.sin(t * 6.5) * dt * 26 * (surging ? 2 : 1);
  updateTensionBar(f.tension);
  if (f.tension >= snapPoint()) return loseFish('THE LINE SNAPPED', 'Ease off when it surges — or buy stronger line.');
  if (f.dist > 1.12) return loseFish('IT SLIPPED THE HOOK', 'Too much slack. Keep the needle in the green.');
  if (f.dist <= 0.02) return landFish();
}
function updateTensionBar(tension) {
  const pct = Math.min(100, tension / 1.55 * 100);
  $('tension-needle').style.left = pct + '%';
  const green = $('tension-green');
  green.style.left = ((0.55 - greenHalf()) / 1.55 * 100) + '%';
  green.style.width = (greenHalf() * 2 / 1.55 * 100) + '%';
}
function loseFish(title, why) {
  s.combo = 0;
  sfx.snap();
  banner(title + '<small>' + why + '</small>', 2400);
  resetToIdle();
  refreshHud();
}
function landFish() {
  const f = s.fight;
  s.combo += 1;
  let coins = Math.round(f.kg * f.species.value * comboMult());
  let bonusText = '';
  if (s.perfect) { const b = Math.round(coins * 0.25); coins += b; bonusText += `Perfect hook +${b} · `; }
  if (s.combo >= 2) bonusText += `Combo ×${s.combo} · `;
  if (f.species.id === s.hunt.id && !s.huntDone) {
    s.huntCaught += 1;
    if (s.huntCaught >= s.hunt.quota) {
      s.huntDone = true;
      coins += s.hunt.bonus;
      bonusText += `HUNT COMPLETE +${s.hunt.bonus} · `;
    } else bonusText += `Hunt ${s.huntCaught}/${s.hunt.quota} · `;
  }
  s.coins += coins;
  s.dayCoins += coins;
  s.log.push({ name: f.species.name, kg: f.kg, coins });
  s.phase = 'caught';
  s.splash = 1;
  sfx.splash();
  sfx.landed();
  $('tension-wrap').hidden = true;
  callout('');
  showCatchCard(f.species, f.kg, coins, bonusText.replace(/ · $/, ''));
  s.fight = null;
  refreshHud();
}
function showCatchCard(species, kg, coins, bonusText) {
  $('catch-stars').textContent = starsFor(kg, species);
  $('catch-name').textContent = species.name;
  $('catch-meta').textContent = `${kg.toFixed(1)} kg · ${spot().name} · ${hour().name}`;
  $('catch-value').textContent = `+${coins} coins`;
  $('catch-bonus').textContent = bonusText;
  $('catch-note').textContent = species.note;
  const art = $('catch-art').getContext('2d');
  art.clearRect(0, 0, 420, 152);
  const glow = art.createRadialGradient(210, 76, 10, 210, 76, 200);
  glow.addColorStop(0, 'rgba(120,240,200,0.35)');
  glow.addColorStop(1, 'rgba(120,240,200,0)');
  art.fillStyle = glow;
  art.fillRect(0, 0, 420, 152);
  art.save();
  art.translate(212, 78);
  art.rotate(-0.06);
  drawFish(art, species.id, species.id === 'pike' || species.id === 'burbot' ? 372 : 330, { mouth: 0.5 });
  art.restore();
  $('catch-card').hidden = false;
  $('spots').style.visibility = 'hidden';
}
function closeCatchCard() {
  $('catch-card').hidden = true;
  $('spots').style.visibility = '';
  resetToIdle();
}

// ---------- the day ----------
function endDay() {
  if (s.phase === 'fight' || s.demo) return;
  s.phase = 'dayend';
  $('day-title').textContent = `Day ${s.day} — the ice ledger`;
  const best = s.log.reduce((a, c) => (c.kg > (a?.kg || 0) ? c : a), null);
  $('day-lines').innerHTML =
    `${s.log.length} fish landed · <b>${s.dayCoins} coins</b> earned<br>` +
    (best ? `Best: ${best.name}, ${best.kg.toFixed(1)} kg<br>` : 'The hole kept its secrets today.<br>') +
    `Hunt ${s.hunt.name}: ${Math.min(s.huntCaught, s.hunt.quota)}/${s.hunt.quota}${s.huntDone ? ' — bonus paid' : ''}<br>` +
    `Wallet: <b>${s.coins} coins</b>`;
  $('day-card').hidden = false;
}
function startNextDay() {
  $('day-card').hidden = true;
  s.day += 1;
  s.log = [];
  s.dayCoins = 0;
  s.combo = 0;
  s.hunt = huntForDay(s.day);
  s.huntCaught = 0;
  s.huntDone = false;
  s.weather = weatherForDay(s.day);
  s.hourIdx = 0;
  resetToIdle();
  banner('DAY ' + s.day + '<small>hunt: ' + s.hunt.name + ' ×' + s.hunt.quota + ' · +' + s.hunt.bonus + '</small>', 2600);
  refreshHud();
}

// ---------- waiting: shadow, nibbles, the bite ----------
function updateWaiting(dt) {
  if (s.biteWindow > 0) {
    s.biteWindow -= dt;
    if (s.biteWindow <= 0) {
      banner('TOO SLOW<small>the shadow melts back into the dark</small>', 1600);
      s.combo = 0;
      scheduleBite();
      refreshHud();
    }
    return;
  }
  s.biteIn -= dt;
  if (s.shadow) s.shadow.approach = Math.min(1, s.shadow.approach + dt / Math.max(1.2, s.biteIn + 1.2));
  if (s.biteIn < 1.1 && Math.random() < dt * 2.4) { s.nibble = 0.22; sfx.nibble(); }
  if (s.biteIn <= 0) {
    s.biteWindow = 0.9;
    s.splash = Math.max(s.splash, 0.45);
    sfx.strike();
  }
}

// ---------- drawing the action ----------
function drawJig(x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.6) * 4);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, 'rgba(255,230,140,0.85)');
  glow.addColorStop(1, 'rgba(255,230,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-36, -36, 72, 72);
  ctx.fillStyle = s.gear.jig >= 2 ? '#54ffb0' : s.gear.jig === 1 ? '#ffb02e' : '#c8d4d8';
  ctx.beginPath(); ctx.ellipse(0, 0, 7, 15, 0.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e8f2f0';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(3, 16, 7, 0.4, 4.4); ctx.stroke();
  ctx.restore();
}

function drawLine(tip, target, tension) {
  ctx.save();
  ctx.strokeStyle = 'rgba(240,250,248,0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(HOLE_X, ICE_Y - 2);
  if (target) {
    const sag = (1 - Math.min(1, tension)) * 46;
    ctx.quadraticCurveTo((HOLE_X + target.x) / 2, (ICE_Y + target.y) / 2 + sag, target.x, target.y);
  }
  ctx.stroke();
  ctx.restore();
}

function fishLength(species, kg) {
  const t = (kg - species.kg[0]) / (species.kg[1] - species.kg[0]);
  return 210 + t * 330;
}

function draw(t) {
  drawLake(ctx, {
    hour: hour().id, spot: spot().id, weather: s.weather.id,
    sonarTier: s.gear.sonar, caughtToday: s.log.length, splash: s.splash,
  }, t);
  const tension = s.fight ? s.fight.tension : s.phase === 'charging' ? s.charge * 0.5 : 0.08;
  const tip = drawFisher(ctx, Math.min(1, tension), s.fight ? 1 : 0.25);
  const jigY = depthToY(s.jigDepth);

  if (s.phase === 'waiting' && s.shadow) {
    const sh = s.shadow;
    const fromX = HOLE_X + sh.side * 460;
    const x = fromX + (HOLE_X + sh.side * 96 - fromX) * sh.approach;
    const y = jigY + Math.sin(t * 1.8) * 9 + (1 - sh.approach) * 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-sh.side, 1);
    ctx.rotate(Math.sin(t * 3.2) * 0.05);
    drawFish(ctx, sh.species.id, fishLength(sh.species, sh.kg) * 0.92, { shadow: true });
    ctx.restore();
    if (s.gear.sonar >= 2 && !s.panel) {
      ctx.save();
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(170,255,220,0.95)';
      ctx.textAlign = 'center';
      ctx.fillText('SONAR: ' + sh.species.name + '?', x, y - 74);
      ctx.restore();
    }
  }

  if (s.phase === 'waiting' || s.phase === 'charging') {
    const target = s.phase === 'waiting' ? { x: HOLE_X, y: jigY } : null;
    drawLine(tip, target, 0.25);
    if (target) {
      drawJig(HOLE_X, jigY, t);
      ctx.save();
      ctx.font = '900 25px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,30,40,0.9)';
      ctx.shadowBlur = 8;
      ctx.fillText(s.jigDepth.toFixed(1) + ' m', HOLE_X + 30, jigY + 8);
      ctx.restore();
    }
    if (s.nibble > 0 || s.biteWindow > 0) {
      const big = s.biteWindow > 0;
      ctx.save();
      ctx.font = `900 ${big ? 118 : 54}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = big ? '#ffd76b' : 'rgba(255,255,255,0.85)';
      ctx.strokeStyle = 'rgba(60,30,0,0.9)';
      ctx.lineWidth = big ? 10 : 6;
      const y = ICE_Y - 64 + Math.sin(t * 14) * (big ? 5 : 2);
      ctx.strokeText('!', HOLE_X + 118, y);
      ctx.fillText('!', HOLE_X + 118, y);
      ctx.restore();
    }
  }

  if (s.phase === 'fight' && s.fight) {
    const f = s.fight;
    const len = fishLength(f.species, f.kg);
    const thrash = Math.sin(t * 7.5) * 0.10 * (f.surgeState === 'run' ? 1.8 : 1);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(-1, 1);                       // head back toward the hole
    ctx.rotate(0.38 + thrash);
    drawFish(ctx, f.species.id, len, { mouth: 0.85 });
    ctx.restore();
    // mouth position after flip+rotate, for the taut line
    s.mouthPos = { x: f.x - Math.cos(0.38 + thrash) * len * 0.50, y: f.y + Math.sin(0.38 + thrash) * len * 0.50 };
    drawLine(tip, s.mouthPos, Math.min(1, f.tension));
    // spray where the line cuts the hole
    if (f.tension > 0.75) {
      ctx.save();
      ctx.strokeStyle = 'rgba(225,250,255,0.85)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * (0.2 + i * 0.12);
        ctx.beginPath();
        ctx.moveTo(HOLE_X, ICE_Y - 4);
        ctx.lineTo(HOLE_X + Math.cos(a) * 44, ICE_Y - 4 + Math.sin(a) * 44);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (s.phase === 'idle') drawLine(tip, { x: HOLE_X, y: ICE_Y + 16 }, 0.1);
  if (s.phase === 'charging') {
    ctx.save();
    ctx.fillStyle = 'rgba(4,26,40,0.8)';
    ctx.fillRect(HOLE_X - 110, ICE_Y - 128, 220, 30);
    ctx.fillStyle = '#54ffb0';
    ctx.fillRect(HOLE_X - 104, ICE_Y - 122, 208 * s.charge, 18);
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('DEPTH ' + (0.8 + s.charge * (spot().depthMax - 0.8)).toFixed(1) + ' m', HOLE_X, ICE_Y - 140);
    ctx.restore();
  }
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = s.demo ? 12.5 : now / 1000;
  if (!s.demo) {
    if (s.phase === 'charging') s.charge = Math.min(1, s.charge + dt * 0.75);
    if (s.phase === 'waiting') updateWaiting(dt);
    if (s.phase === 'fight') updateFight(dt, t);
    s.splash = Math.max(0, s.splash - dt * 1.6);
    if (s.nibble > 0) s.nibble -= dt;
  }
  draw(t);
  requestAnimationFrame(frame);
}

// ---------- input ----------
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); pressDown(); });
window.addEventListener('pointerup', pressUp);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); pressDown(); }
  else if (e.key === '1' || e.key === '2' || e.key === '3') chooseSpot(Number(e.key) - 1);
  else if (e.key === 't' || e.key === 'T') cycleHour();
  else if (e.key === 'b' || e.key === 'B') openPanel(s.panel === 'shop' ? null : 'shop');
  else if (e.key === 'l' || e.key === 'L') openPanel(s.panel === 'log' ? null : 'log');
  else if (e.key === 'n' || e.key === 'N') endDay();
  else if (e.key === 'ArrowUp' && s.phase === 'waiting') { s.jigDepth = Math.max(0.7, s.jigDepth - 0.3); scheduleBite(); }
  else if (e.key === 'ArrowDown' && s.phase === 'waiting') { s.jigDepth = Math.min(spot().depthMax, s.jigDepth + 0.3); scheduleBite(); }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') pressUp(); });
$('tab-log').addEventListener('click', () => openPanel('log'));
$('tab-shop').addEventListener('click', () => openPanel('shop'));
$('tab-close').addEventListener('click', () => openPanel(null));
$('catch-ok').addEventListener('click', closeCatchCard);
$('day-ok').addEventListener('click', startNextDay);

// ---------- staged scenes for screenshots (?shot=cover|bite|catch|shop) ----------
// Real game states, frozen: the same renderer, the same HUD, a moment
// chosen so the contact sheet reads at a glance.
function stageShot(name) {
  s.demo = true;
  s.day = 3;
  s.coins = 612;
  s.dayCoins = 486;
  s.log = [
    { name: 'Yellow Perch', kg: 0.8, coins: 24 },
    { name: 'Lake Whitefish', kg: 1.9, coins: 63 },
    { name: 'Arctic Char', kg: 3.1, coins: 151 },
    { name: 'Yellow Perch', kg: 1.0, coins: 30 },
    { name: 'Lake Trout', kg: 4.6, coins: 218 },
  ];
  s.gear = { rod: 1, line: 1, jig: 1, sonar: 2 };
  s.hunt = { id: 'pike', name: 'Northern Pike', quota: 2, bonus: 300 };
  s.huntCaught = 1;
  s.weather = { id: 'still', name: 'Still −18°C', bite: 1 };
  if (name === 'cover') {
    s.hourIdx = 2; s.spotIdx = 0; s.combo = 3;
    s.phase = 'fight';
    const pike = SPECIES.find((x) => x.id === 'pike');
    s.fight = { species: pike, kg: 9.4, dist: 0.42, tension: 1.08,
                surgeState: 'run', surgeIn: 1, slack: 0, x: 872, y: depthToY(2.5) };
    s.splash = 1;
    $('tension-wrap').hidden = false;
    $('spots').style.visibility = 'hidden';
    updateTensionBar(1.08);
    callout('NORTHERN PIKE · 9.4 kg<small>SURGE — LET GO! · combo ×3 · hunt 1/2</small>', true);
  } else if (name === 'bite') {
    s.hourIdx = 0; s.spotIdx = 1; s.combo = 2;
    s.phase = 'waiting';
    s.jigDepth = 3.4;
    const char = SPECIES.find((x) => x.id === 'char');
    s.shadow = { species: char, kg: 3.8, approach: 0.94, side: 1 };
    s.biteWindow = 0.8;
    s.splash = 0.6;
    banner('STRIKE NOW!<small>arctic char on the sonar · 3.4 m</small>');
    callout('Sunken Timber · Polar Dawn<small>read the shadow, strike on the !</small>');
  } else if (name === 'catch') {
    s.hourIdx = 2; s.spotIdx = 1; s.combo = 3;
    s.log.push({ name: 'Arctic Char', kg: 3.8, coins: 234 });
    s.dayCoins = 720;
    s.phase = 'caught';
    s.splash = 0.8;
    const char = SPECIES.find((x) => x.id === 'char');
    showCatchCard(char, 3.8, 234, 'Combo ×3 · Perfect hook · Day 3: 6 fish · 720 coins');
  } else if (name === 'shop') {
    s.hourIdx = 2; s.spotIdx = 2; s.combo = 0;
    s.phase = 'waiting';
    s.jigDepth = 5.6;
    const sturgeon = SPECIES.find((x) => x.id === 'sturgeon');
    s.shadow = { species: sturgeon, kg: 16.5, approach: 0.55, side: -1 };
    openPanel('shop');
    callout('Today: 5 fish · 486 coins<small>the deep trench · aurora night · gear changes the cast</small>');
  }
  refreshHud();
}

buildSpotButtons();
refreshHud();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else banner('THE AURORA HOLE<small>hold &amp; release to drop the jig</small>', 3200);
requestAnimationFrame(frame);
