// panels.js — the two side panels: the catch log (what the day was worth)
// and the tackle shop (gear that changes the cast). DOM, rebuilt on change.

import { GEAR, PHASES, SPECIES } from './data.js';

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
  $('hud-catches').textContent = `🐟 ${s.log.length} caught`;
  if ($('hud-tide') && s.tide) $('hud-tide').textContent = `${s.tide.icon} ${s.tide.name}`;
  const quest = s.quest;
  $('hud-quest').textContent = quest.done
    ? `Target met ✓ +${quest.bonus} bonus`
    : `Target: earn ${quest.goal} today (${s.earnedToday}/${quest.goal})`;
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

export function renderLog(s) {
  const el = $('panel-log');
  const rows = [...s.log].slice(-5).reverse().map((c) => `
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
    <p class="panel-title">Today's ledger — Day ${s.day}</p>
    ${rows || '<p class="log-empty">Nothing yet. Hold to charge a cast, release to throw, and watch the bobber. Dawn and dusk bite best; the reef pays better than the pier.</p>'}
    <div class="log-total"><span>Earned today</span><span>${s.earnedToday} 🪙</span></div>
    <div class="log-total"><span>Species found</span><span>${s.seen.size} / 10</span></div>
    ${best}
    <div class="collection">${SPECIES.map((sp) =>
      `<span class="${s.seen.has(sp.id) ? 'found' : ''}" title="${s.seen.has(sp.id) ? sp.name : 'not yet caught'}">${sp.shape === 'boot' ? '🥾' : sp.shape === 'chest' ? '🧰' : sp.rarity >= 5 ? '✨' : '🐟'}</span>`).join('')}</div>
    <p class="panel-foot">↑ ↓ while waiting fishes a depth band — species bite hardest at home depth. Tide: ${s.tide ? s.tide.hint : ''}.</p>`;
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
    <p class="panel-title">Tackle shop — you have ${s.coins} 🪙</p>
    ${group('Rods — cast farther, reel faster', 'rods')}
    ${group('Lines — survive a surge', 'lines')}
    ${group('Lures — choose your fish', 'lures')}`;
  el.querySelectorAll('.buy-btn').forEach((btn) => {
    btn.addEventListener('click', () => s.onBuy(btn.dataset.kind, Number(btn.dataset.tier)));
  });
}

function phaseTip(phaseId) {
  return {
    dawn: 'the Golden Koi only rises at dawn, over the reef.',
    noon: 'tuna and mahi hunt the deep water at noon.',
    dusk: 'everything feeds at dusk — the richest hour.',
    night: 'the Moon Eel glows in the deep. Bring a Glow Worm.',
  }[phaseId] || '';
}

export function banner(main, sub = '', ms = 1600) {
  const el = $('banner');
  el.innerHTML = sub ? `${main}<small>${sub}</small>` : main;
  el.hidden = false;
  clearTimeout(banner._timer);
  banner._timer = setTimeout(() => { el.hidden = true; }, ms);
}

export { PHASES };
