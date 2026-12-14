// species-and-spots.js — the frozen lake's cast of characters.
//
// Every fish that lives under the ice, the three holes you can drill, the
// three lights of the polar day, and the tackle that changes how a cast
// behaves. Pure data plus two tiny pickers; all drawing lives elsewhere.

// depth: metres below the ice where the species cruises (its home band).
// pull: how hard it fights. surge: how often it runs. value: coins per kg.
export const SPECIES = [
  { id: 'perch',    name: 'Yellow Perch',    depth: 1.6, kg: [0.3, 1.1],  pull: 0.55, surge: 0.25, value: 22,
    note: 'Striped, spiny, always hungry in the reeds.' },
  { id: 'whitefish',name: 'Lake Whitefish',  depth: 2.8, kg: [0.8, 2.6],  pull: 0.8,  surge: 0.4,  value: 30,
    note: 'Silver and shy. A soft mouth — ease off early.' },
  { id: 'char',     name: 'Arctic Char',     depth: 3.6, kg: [1.2, 4.4],  pull: 1.15, surge: 0.55, value: 44,
    note: 'Pink spots, orange belly. Runs in bright circles.' },
  { id: 'burbot',   name: 'Burbot',          depth: 5.2, kg: [1.5, 5.5],  pull: 1.3,  surge: 0.35, value: 38,
    note: 'The freshwater cod. One chin barbel, all muscle.' },
  { id: 'trout',    name: 'Lake Trout',      depth: 4.6, kg: [2.0, 7.5],  pull: 1.55, surge: 0.7,  value: 52,
    note: 'Pale spots, forked tail. Dives for the timber.' },
  { id: 'pike',     name: 'Northern Pike',   depth: 2.2, kg: [2.5, 11.0], pull: 1.9,  surge: 0.85, value: 58,
    note: 'A torpedo with a duckbill. It lunges, it does not nibble.' },
  { id: 'sturgeon', name: 'Lake Sturgeon',   depth: 6.0, kg: [8.0, 24.0], pull: 2.4,  surge: 0.6,  value: 90,
    note: 'Armoured, ancient, almost a rumour. The aurora fish.' },
];

export const SPOTS = [
  { id: 'reeds',  name: 'Reed Shallows', depthMax: 3.2, blurb: 'Perch & pike in 3 m of green water',
    table: { perch: 5, pike: 3, whitefish: 2, char: 1 } },
  { id: 'timber', name: 'Sunken Timber', depthMax: 5.4, blurb: 'Char & trout around the drowned pines',
    table: { char: 4, trout: 3, perch: 2, pike: 2, burbot: 1 } },
  { id: 'trench', name: 'The Deep Trench', depthMax: 7.0, blurb: 'Burbot, big trout — and the sturgeon',
    table: { burbot: 4, trout: 3, whitefish: 2, sturgeon: 1, char: 1 } },
];

export const HOURS = [
  { id: 'dawn',   name: 'Polar Dawn',   bite: 1.15, blurb: 'Pink light, feeding fish' },
  { id: 'midday', name: 'Grey Midday',  bite: 0.8,  blurb: 'Flat light, slow and deep' },
  { id: 'aurora', name: 'Aurora Night', bite: 1.35, blurb: 'The sky dances, the big ones rise' },
];

// Gear tiers. Each step visibly changes a cast: the rod widens the safe
// tension window, the line raises the snap point, the jig draws faster
// bites and favours deeper species, the sonar sharpens the shadow tell.
export const GEAR = [
  { id: 'rod',   name: 'Ice Rod',    tiers: [
    { name: 'Birch Twig Rod',   price: 0,   effect: 'Tension window 100%' },
    { name: 'Carbon Jig Rod',   price: 180, effect: 'Tension window +35%' },
    { name: 'Aurora Pro Rod',   price: 520, effect: 'Tension window +70%' } ] },
  { id: 'line',  name: 'Line',       tiers: [
    { name: 'Old Mono 4 kg',    price: 0,   effect: 'Snaps at 100% tension' },
    { name: 'Braided 9 kg',     price: 150, effect: 'Snaps at 125% tension' },
    { name: 'Fluoro Ghost 14 kg', price: 460, effect: 'Snaps at 150% tension' } ] },
  { id: 'jig',   name: 'Jig',        tiers: [
    { name: 'Tin Spoon',        price: 0,   effect: 'Bites at normal speed' },
    { name: 'Glow Perch Jig',   price: 140, effect: 'Bites 30% faster, char love it' },
    { name: 'Aurora Rattle Jig', price: 480, effect: 'Bites 55% faster, giants notice' } ] },
  { id: 'sonar', name: 'Sonar',      tiers: [
    { name: 'No Sonar',         price: 0,   effect: 'You fish by feel alone' },
    { name: 'Pocket Flasher',   price: 200, effect: 'Shadow tell + depth rings' },
    { name: 'AuroraScope X9',   price: 600, effect: 'Species guess on the shadow' } ] },
];

// One hunted species a day, named at dawn, bonus paid on the catch card.
export function huntForDay(day) {
  const pool = ['char', 'pike', 'trout', 'burbot', 'sturgeon'];
  const id = pool[(day * 7 + 3) % pool.length];
  const sp = SPECIES.find((s) => s.id === id);
  return { id, name: sp.name, quota: id === 'sturgeon' ? 1 : 2, bonus: id === 'sturgeon' ? 600 : 300 };
}

export function weatherForDay(day) {
  const kinds = [
    { id: 'still', name: 'Still −18°C', bite: 1.0 },
    { id: 'snow',  name: 'Snowfall −12°C', bite: 1.2 },
    { id: 'wind',  name: 'Wind −24°C', bite: 0.85 },
  ];
  return kinds[(day * 5 + 1) % kinds.length];
}

// Weighted species pick for a spot, nudged by jig tier and hour.
export function pickSpecies(spot, hourId, jigTier, rng) {
  const weights = { ...spot.table };
  if (jigTier >= 1 && weights.char) weights.char += 2;
  if (jigTier >= 2) { if (weights.pike) weights.pike += 2; if (weights.sturgeon) weights.sturgeon += 1; }
  if (hourId === 'aurora') { if (weights.pike) weights.pike += 2; if (weights.burbot) weights.burbot += 2; }
  if (hourId === 'dawn' && weights.perch) weights.perch += 2;
  let total = 0;
  for (const k in weights) total += weights[k];
  let roll = rng() * total;
  for (const k in weights) { roll -= weights[k]; if (roll <= 0) return SPECIES.find((s) => s.id === k); }
  return SPECIES[0];
}

export function rollWeight(species, rng) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.6); // most fish modest, a few monsters
  return Math.round((lo + (hi - lo) * t) * 10) / 10;
}
