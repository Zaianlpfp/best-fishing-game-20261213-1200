// data.js — the whole almanac: phases of the day, fishing spots, species, tackle.
// Everything the other modules need to know about *what* can be caught, where,
// and when. No drawing and no game state lives here.

export const PHASES = [
  { id: 'dawn',  name: 'Dawn',  icon: '◑', sky: ['#2e4a7a', '#e88ca0', '#ffd98a'], sun: 0.16, sea: ['#2f7d8c', '#14425e'], glow: '#ffb454' },
  { id: 'noon',  name: 'Noon',  icon: '☀', sky: ['#3a9ad9', '#8fd4f2', '#e8fbff'], sun: 0.52, sea: ['#35a8b8', '#17617e'], glow: '#fff3c4' },
  { id: 'dusk',  name: 'Dusk',  icon: '◐', sky: ['#3b2a63', '#c65d7b', '#ffab5e'], sun: 0.86, sea: ['#2a6b7d', '#102f4a'], glow: '#ff9a4d' },
  { id: 'night', name: 'Night', icon: '☾', sky: ['#060d24', '#12264d', '#1d3a63'], sun: -1,   sea: ['#14425e', '#081c30'], glow: '#cfe6ff' },
];

export const SPOTS = [
  { id: 'pier', name: 'Sunny Pier', key: '1', depth: 0.42, floor: 'sand',
    blurb: 'Shallow and forgiving. Small fish, quick bites.' },
  { id: 'reef', name: 'Coral Reef', key: '2', depth: 0.66, floor: 'coral',
    blurb: 'Snapper and grouper hide in the coral heads.' },
  { id: 'deep', name: 'The Deep Drop', key: '3', depth: 0.9, floor: 'rock', needsRod: 1,
    blurb: 'Past the shelf. Tuna by day, stranger things by night.' },
];

// activity: how likely the species is to bite in each phase (dawn/noon/dusk/night).
// fight: stamina (seconds of reeling), surge (how hard it runs), temper (surge rate).
export const SPECIES = [
  { id: 'anchovy', name: 'Silver Anchovy', spots: ['pier'], band: 0.25, kg: [0.1, 0.4], coins: 6,
    rarity: 1, activity: [3, 4, 3, 1], fight: { stamina: 2.2, surge: 0.5, temper: 0.5 },
    body: '#cfe3ea', back: '#7fa8bc', fin: '#a9c8d6', shape: 'slim', marks: 'plain',
    note: 'A flash of silver. The pier cats approve.' },
  { id: 'mackerel', name: 'Mackerel', spots: ['pier', 'reef'], band: 0.35, kg: [0.4, 1.4], coins: 14,
    rarity: 1, activity: [4, 3, 4, 1], fight: { stamina: 3.4, surge: 0.8, temper: 0.8 },
    body: '#9fd0d8', back: '#2e6b7d', fin: '#5e97a8', shape: 'slim', marks: 'tiger',
    note: 'Tiger stripes, sprinter heart.' },
  { id: 'snapper', name: 'Red Snapper', spots: ['reef'], band: 0.55, kg: [1.2, 4.5], coins: 38,
    rarity: 2, activity: [3, 2, 4, 2], fight: { stamina: 5.5, surge: 1.0, temper: 0.7 },
    body: '#f28b82', back: '#c94f4f', fin: '#e0655f', shape: 'deep', marks: 'plain',
    note: 'It sulked in the coral, then charged.' },
  { id: 'grouper', name: 'Reef Grouper', spots: ['reef', 'deep'], band: 0.75, kg: [3, 11], coins: 64,
    rarity: 3, activity: [2, 3, 3, 2], fight: { stamina: 8.5, surge: 1.25, temper: 0.55 },
    body: '#8a7a5c', back: '#5f5138', fin: '#6f6046', shape: 'bulky', marks: 'spots',
    note: 'A boulder with opinions. It nearly won.' },
  { id: 'mahi', name: 'Mahi-mahi', spots: ['reef', 'deep'], band: 0.3, kg: [2.5, 9], coins: 72,
    rarity: 3, activity: [3, 4, 4, 0], fight: { stamina: 7.5, surge: 1.45, temper: 1.1 },
    body: '#b8e356', back: '#2e9e7d', fin: '#ffd94d', shape: 'deep', marks: 'spots',
    note: 'A green-gold sprinter. It jumped twice.' },
  { id: 'tuna', name: 'Bluefin Tuna', spots: ['deep'], band: 0.5, kg: [9, 38], coins: 150,
    rarity: 4, activity: [3, 4, 3, 0], fight: { stamina: 12, surge: 1.7, temper: 0.9 },
    body: '#7fb2d9', back: '#1d4a7a', fin: '#ffd94d', shape: 'torpedo', marks: 'plain',
    note: 'The line sang. Your arms will remember this.' },
  { id: 'koi', name: 'Golden Koi', spots: ['reef'], band: 0.45, kg: [1.5, 3.5], coins: 220,
    rarity: 5, activity: [2.2, 0, 0.5, 0], fight: { stamina: 6.5, surge: 1.1, temper: 1.0 },
    body: '#ffcf3d', back: '#e08a1e', fin: '#ffb454', shape: 'deep', marks: 'spots',
    note: 'Dawn only, and only for the patient. Luck, landed.' },
  { id: 'eel', name: 'Moon Eel', spots: ['deep', 'reef'], band: 0.85, kg: [2, 7], coins: 180,
    rarity: 5, activity: [0, 0, 0.6, 3], fight: { stamina: 9.5, surge: 1.35, temper: 1.25 },
    body: '#b8c8ff', back: '#4a5aa8', fin: '#8fd4f2', shape: 'eel', marks: 'glow',
    note: 'It glows faintly, like it swallowed the moon.' },
  { id: 'boot', name: 'Old Boot', spots: ['pier', 'reef', 'deep'], band: 0.95, kg: [0.8, 1.2], coins: 1,
    rarity: 1, activity: [1, 1, 1, 1], fight: { stamina: 1.2, surge: 0.2, temper: 0.2 },
    body: '#7a5a33', back: '#5c4020', fin: '#5c4020', shape: 'boot', marks: 'plain',
    note: 'Size 10. Someone, somewhere, hops.' },
  { id: 'chest', name: 'Sunken Chest', spots: ['deep'], band: 0.95, kg: [14, 20], coins: 400,
    rarity: 5, activity: [1, 1, 1, 1], fight: { stamina: 10, surge: 0.7, temper: 0.3 },
    body: '#8a5a2e', back: '#6b421e', fin: '#ffd94d', shape: 'chest', marks: 'plain',
    note: 'Heavy, barnacled, and full of old coin.' },
];

export const GEAR = {
  rods: [
    { id: 'bamboo', name: 'Bamboo Rod', price: 0, cast: 0.72, reel: 1.0,
      desc: 'Near water only. Honest, bendy.' },
    { id: 'carbon', name: 'Carbon Rod', price: 180, cast: 0.92, reel: 1.25,
      desc: 'Reaches The Deep Drop, +25% reel.' },
    { id: 'titan', name: 'Titan Rod', price: 520, cast: 1.08, reel: 1.55,
      desc: 'Past the shelf edge, +55% reel.' },
  ],
  lines: [
    { id: 'twine', name: 'Hemp Twine', price: 0, tension: 1.0,
      desc: 'Snaps if you bully a big fish.' },
    { id: 'braid', name: 'Braided Line', price: 140, tension: 1.35,
      desc: 'Holds 35% more tension.' },
    { id: 'silk', name: 'Spider Silk Line', price: 420, tension: 1.8,
      desc: 'Nearly unbreakable. Nearly.' },
  ],
  lures: [
    { id: 'worm', name: 'Garden Worm', price: 0, favors: [],
      desc: 'Everything nibbles.' },
    { id: 'spoon', name: 'Shiny Spoon', price: 90, favors: ['mackerel', 'mahi', 'tuna'],
      desc: 'Fast fish cannot ignore the flash.' },
    { id: 'crab', name: 'Crab Bait', price: 110, favors: ['snapper', 'grouper'],
      desc: 'Reef fish lose their manners.' },
    { id: 'glow', name: 'Glow Worm', price: 160, favors: ['eel', 'koi'],
      desc: 'Night things come to look.' },
  ],
};

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const spotById = (id) => SPOTS.find((s) => s.id === id);

// Weighted pick of what bites: spot, phase and lure all move the odds,
// and a longer cast reaches the deeper, richer band of water.
export const TIDES = [
  { id:'spring', name:'Spring tide', icon:'🌊', bite:1.35, drift:14, hint:'the water is alive — bites come fast' },
  { id:'rising', name:'Rising tide', icon:'↗', bite:1.15, drift:7, hint:'fish push in with the water' },
  { id:'slack', name:'Slack tide', icon:'〰', bite:0.85, drift:0, hint:'still water, patient fish' },
  { id:'falling', name:'Falling tide', icon:'↘', bite:1.0, drift:-9, hint:'the current carries your bait out' },
];
export const tideForDay = (day) => TIDES[(day * 7 + 2) % TIDES.length];

// Daily weather: bite speed, bobber drift, and what the sky is doing.
export const WEATHER = [
  { id:'clear', name:'Clear', icon:'☀', bite:1.0, drift:0, hint:'glass water — sight-fish the shadows' },
  { id:'windy', name:'Windy', icon:'🌬', bite:1.18, drift:16, hint:'chop on the surface — fish feed bold' },
  { id:'drizzle', name:'Drizzle', icon:'🌦', bite:1.32, drift:5, hint:'rain rings the surface — bites come quick' },
];
export const weatherForDay = (day) => WEATHER[(day * 5 + 1) % WEATHER.length];

// The Legendary Hunt: one rare species named each dawn. Land the quota
// before night ends for a fat bonus; the hunted species also bites more
// often that day (it is *around*, and everyone on the pier knows it).
const HUNT_POOL = [
  { speciesId:'koi', need:1, bonus:300 },
  { speciesId:'eel', need:1, bonus:300 },
  { speciesId:'tuna', need:2, bonus:350 },
  { speciesId:'mahi', need:2, bonus:220 },
  { speciesId:'chest', need:1, bonus:400 },
];
export function huntForDay(day) {
  const h = HUNT_POOL[(day * 3 + 1) % HUNT_POOL.length];
  return { ...h, species: speciesById(h.speciesId), caught:0, done:false };
}
export function huntHint(hunt) {
  return {
    koi:'dawn over the Coral Reef, mid band',
    eel:'night in The Deep Drop, deep band — Glow Worm helps',
    tuna:'noon in The Deep Drop, mid band',
    mahi:'dusk over reef or deep, surface band',
    chest:'the very bottom of The Deep Drop, any hour',
  }[hunt.speciesId] || '';
}

// Combo: consecutive landed fish multiply every catch. Losing one resets it.
export const comboMult = (streak) => 1 + Math.min(streak, 10) * 0.1;
export function depthBandName(frac) {
  return frac < 0.34 ? 'surface band — mackerel & mahi water'
    : frac < 0.62 ? 'mid band — snapper & tuna water'
    : 'deep band — grouper, eel & chest country';
}
export function rollBite(spotId, phaseIndex, lure, castReach, rng = Math.random, hookDepth = null, huntId = null) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    let w = sp.activity[phaseIndex];
    if (w <= 0) continue;
    if (lure.favors.includes(sp.id)) w *= 3.2;
    if (sp.id === huntId) w *= 2.6; // today's legendary is around
    if (sp.id === 'chest' || sp.id === 'boot') w *= 0.16;
    if (sp.rarity >= 4) w *= 0.35 + castReach * 0.9; // big fish live far out
    if (hookDepth !== null) { // fish your depth: species bite hardest in their own band
      const off = (sp.band - hookDepth) / 0.24;
      w *= 0.3 + 1.9 * Math.exp(-off * off);
    }
    pool.push([sp, w]);
  }
  let total = pool.reduce((a, [, w]) => a + w, 0);
  let r = rng() * total;
  for (const [sp, w] of pool) { r -= w; if (r <= 0) return sp; }
  return pool[pool.length - 1][0];
}

export function rollWeight(species, rng = Math.random) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.6); // most fish are modest; trophies are rare
  return lo + (hi - lo) * t;
}

export function catchValue(species, kg, streak) {
  const sizeBonus = 0.7 + 0.6 * ((kg - species.kg[0]) / (species.kg[1] - species.kg[0] || 1));
  return Math.max(1, Math.round(species.coins * sizeBonus * comboMult(streak)));
}
