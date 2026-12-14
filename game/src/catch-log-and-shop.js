// catch-log-and-shop.js — the two panels that prove the day counted.
//
// The log lists every fish landed today with its weight and coins and a
// running day total. The shop sells the four gear lines, each tier naming
// exactly how it changes the next cast. Both render as large, high-contrast
// rows that stay readable when the contact sheet shrinks them.

import { GEAR } from './species-and-spots.js';

const STARS = { 1: '★', 2: '★★', 3: '★★★', 4: '★★★★', 5: '★★★★★' };
export function starsFor(kg, species) {
  const t = (kg - species.kg[0]) / (species.kg[1] - species.kg[0]);
  return STARS[Math.max(1, Math.min(5, 1 + Math.floor(t * 5)))];
}

export function renderLog(el, state) {
  const rows = state.log.slice(-7).reverse().map((c) => `
    <div class="log-row">
      <span class="log-fish">${c.name}</span>
      <span class="log-kg">${c.kg.toFixed(1)} kg</span>
      <span class="log-coins">+${c.coins}</span>
    </div>`).join('');
  el.innerHTML = `
    <h3>Day ${state.day} catch log</h3>
    ${rows || '<p class="panel-empty">Nothing yet. The hole is waiting.</p>'}
    <div class="day-total">
      <span>${state.log.length} fish today</span>
      <b>${state.dayCoins} coins</b>
    </div>
    <p class="hunt-line">Hunt: ${state.hunt.name} ${Math.min(state.huntCaught, state.hunt.quota)}/${state.hunt.quota}
      · bonus +${state.hunt.bonus}${state.huntDone ? ' · PAID' : ''}</p>`;
}

export function renderShop(el, state, onBuy) {
  el.innerHTML = '<h3>Tackle shop — gear changes the cast</h3>' + GEAR.map((line) => {
    const tier = state.gear[line.id];
    const next = line.tiers[tier + 1];
    const current = line.tiers[tier];
    return `
    <div class="shop-row">
      <div class="shop-main">
        <span class="shop-name">${line.name}: ${current.name}</span>
        <span class="shop-effect">${current.effect}</span>
        ${next ? `<span class="shop-next">Next: ${next.name} · ${next.effect}</span>` : '<span class="shop-next">Top tier owned</span>'}
      </div>
      ${next
        ? `<button class="buy-btn" data-gear="${line.id}" ${state.coins < next.price ? 'disabled' : ''}>${next.price} coins</button>`
        : '<span class="owned">OWNED</span>'}
    </div>`;
  }).join('') + `
    <div class="day-total"><span>Wallet</span><b>${state.coins} coins</b></div>`;
  el.querySelectorAll('.buy-btn').forEach((btn) => {
    btn.addEventListener('click', () => onBuy(btn.dataset.gear));
  });
}
