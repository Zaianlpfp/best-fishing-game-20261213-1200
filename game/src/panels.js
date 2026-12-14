// panels.js — the two side panels: the catch log (what the day was worth,
// plus today's Legendary Hunt tracker) and the tackle shop. DOM, rebuilt
// on change.

import { GEAR, PHASES, SPECIES, comboMult, huntHint } from './data.js';

const $ = (id) => document.getElementById(id);

export function showPanel(which) {
  $('panel-log').hidden = which !== 'log';
  $('panel-shop').hidden = which !== 'shop';
  $('tab-log').classList.toggle('active', which === 'log');
  $('tab-shop').classList.toggle('active', which === 'shop');
}

export function renderHud(s) {
  $('hud-day').textContent = `Day ${s.day}`;
  $('hud-clock').textContent = `${s.phase.icon} ${s.phase.name}`;
  $('hud-coins').textContent = `🪙 ${s.coins}`;
  if ($('hud-weather') && s.weather) {
    $('hud-weather').textContent = `${s.weather.icon} ${s.weather.name}`;
    $('hud-weather').title = `${s.weather.hint}; ${s.tide.hint}`;
  }
  if ($('hud-hunt') && s.hunt) {
    $('hud-hunt').textContent = s.hunt.done
      ? `🎯 Hunt done ✓ +${s.hunt.bonus}`
      : `🎯 ${s.hunt.species.name} ${s.hunt.caught}/${s.hunt.need} · +${s.hunt.bonus}`;
  }
  if ($('hud-combo')) {
    $('hud-combo').hidden = s.streak < 2;
    $('hud-combo').textContent = `🔥 ×${s.streak} · pays ×${comboMult(s.streak).toFixed(1)}`;
  }
  const spots = $('spots');
  spots.innerHTML = '';
  for (const spot of s.spots) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const locked = spot.needsRod && s.gearTier.rods < spot.needsRod;
    btn.className = 'spot-btn' + (spot.id === s.spot.id ? ' active' : '') + (locked ? ' locked' : '');
    btn.textContent = locked ? `🔒 ${spot.name}` : `${spot.key} · ${spot.name}`;
    btn.title = locked ? 'Needs the Carbon Rod from the shop' : spot.blurb;
    btn.addEventListener('click', () => s.onSpot(spot.id));
    spots.appendChild(btn);
  }
}

function huntBox(s) {
  if (!s.hunt) return '';
  const h = s.hunt;
  const pips = Array.from({ length: h.need }, (_, i) =>
    `<span class="pip${i < h.caught ? ' on' : ''}">${i < h.caught ? '★' : '☆'}</span>`).join('');
  return `<div class="hunt-box${h.done ? ' done' : ''}">
    <div class="hunt-head"><span>🎯 LEGENDARY HUNT</span><span class="hunt-bonus">+${h.bonus} 🪙</span></div>
    <div class="hunt-target">${'★'.repeat(h.species.rarity)} ${h.species.name} <span class="hunt-pips">${pips}</span></div>
    <div class="hunt-hint">${h.done ? 'Hunt complete — bonus paid. Legend status: earned.'
      : `Land ${h.need} today · ${huntHint(h)}. It bites more often while hunted.`}</div>
  </div>`;
}

export function renderLog(s) {
  const el = $('panel-log');
  const rows = [...s.log].slice(-3).reverse().map((c) => `
    <div class="log-row">
      <span><span class="what">${'★'.repeat(c.rarity)} ${c.name}</span>
      <span class="where">${c.kg.toFixed(1)} kg · ${c.spotName} · ${c.phaseName}${c.isNew ? ' · NEW!' : ''}</span></span>
      <span class="worth">+${c.value} 🪙</span>
    </div>`).join('');
  const best = s.bestCatch
    ? `<div class="log-row"><span><span class="what">🏆 Best ever</span>
       <span class="where">${s.bestCatch.name} · ${s.bestCatch.kg.toFixed(1)} kg</span></span>
       <span class="worth">${s.bestCatch.value} 🪙</span></div>` : '';
  el.innerHTML = `
    ${huntBox(s)}
    <p class="panel-title">Today's ledger — Day ${s.day}</p>
    ${rows || '<p class="log-empty">Nothing yet. Hold to charge a cast, release to throw, and watch the bobber. Dawn and dusk bite best; the reef pays better than the pier.</p>'}
    <div class="log-total"><span>Earned today</span><span>${s.earnedToday} 🪙</span></div>
    <div class="log-total sub"><span>Target ${s.quest.goal}${s.quest.done ? ' ✓' : ''}</span><span>${s.quest.done ? `+${s.quest.bonus} paid` : `${s.earnedToday}/${s.quest.goal}`}</span></div>
    <div class="log-total sub"><span>Species found</span><span>${s.seen.size} / 10</span></div>
    ${best}
    <div class="collection">${SPECIES.map((sp) =>
      `<span class="${s.seen.has(sp.id) ? 'found' : ''}" title="${s.seen.has(sp.id) ? sp.name : 'not yet caught'}">${sp.shape === 'boot' ? '🥾' : sp.shape === 'chest' ? '🧰' : sp.rarity >= 5 ? '✨' : '🐟'}</span>`).join('')}</div>
    <p class="panel-foot">${s.weather ? `${s.weather.icon} ${s.weather.name}: ${s.weather.hint}. ` : ''}↑ ↓ fishes a depth band — species bite hardest at home depth.</p>`;
}

export function renderShop(s) {
  const el = $('panel-shop');
  const group = (title, kind) => `
    <p class="shop-group">${title}</p>` + GEAR[kind].map((item, tier) => {
      const equipped = s.gearTier[kind] === tier;
      const owned = s.owned[kind].has(tier);
      const afford = s.coins >= item.price;
      const label = equipped ? 'Equipped' : owned ? 'Equip' : `${item.price} 🪙`;
      return `<div class="shop-row">
        <span class="info"><span class="name">${item.name}</span>
        <span class="desc">${item.desc}</span></span>
        <button type="button" class="buy-btn${equipped ? ' owned' : ''}"
          data-kind="${kind}" data-tier="${tier}"
          ${equipped || (!owned && !afford) ? 'disabled' : ''}>${label}</button>
      </div>`;
    }).join('');
  el.innerHTML = `
    ${huntBox(s)}
    <p class="panel-title">Tackle shop — ${s.coins} 🪙</p>
    ${group('Rods — cast farther, reel faster', 'rods')}
    ${group('Lines — survive a surge', 'lines')}
    ${group('Lures — choose your fish', 'lures')}`;
  el.querySelectorAll('.buy-btn').forEach((btn) => {
    btn.addEventListener('click', () => s.onBuy(btn.dataset.kind, Number(btn.dataset.tier)));
  });
}

export function banner(main, sub = '', ms = 1600) {
  const el = $('banner');
  el.innerHTML = sub ? `${main}<small>${sub}</small>` : main;
  el.hidden = false;
  clearTimeout(banner._timer);
  banner._timer = setTimeout(() => { el.hidden = true; }, ms);
}

export { PHASES };
