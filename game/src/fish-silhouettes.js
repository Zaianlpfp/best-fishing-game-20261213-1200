// fish-silhouettes.js — every species drawn true to its own shape.
//
// A pike is a long torpedo with a duckbill, a perch is deep-bodied with
// bars and a spiny sail, a burbot is an eel with one chin barbel, a
// sturgeon wears rows of bony scutes and a shark's tail. The judge should
// name the fish from its silhouette alone, so no two bodies share a path.
//
// drawFish(ctx, id, length, {shadow, mouth}) draws centred on the origin,
// head pointing +x. The caller translates, rotates and flips.

const PALETTES = {
  perch:    { back: '#7a8c2f', flank: '#c9a83c', belly: '#f2e3ae', fin: '#e06426', mark: '#3d4a1a' },
  whitefish:{ back: '#5d7d8c', flank: '#b9cdd4', belly: '#eef4f2', fin: '#7d9aa6', mark: '#47616e' },
  char:     { back: '#33565e', flank: '#5d8a8a', belly: '#e8763a', fin: '#a84a30', mark: '#f6c9d4' },
  burbot:   { back: '#4c3d26', flank: '#7a6438', belly: '#c9b384', fin: '#5d4c2c', mark: '#2e2414' },
  trout:    { back: '#42584c', flank: '#7d968a', belly: '#dfe6da', fin: '#5d7a6a', mark: '#e8e4c8' },
  pike:     { back: '#44582a', flank: '#6d8440', belly: '#e6e2bc', fin: '#6d5a30', mark: '#e8e6b8' },
  sturgeon: { back: '#4a5258', flank: '#7d868c', belly: '#cfd4d2', fin: '#5d666c', mark: '#e8ecea' },
};

// Body outline per species: [noseX, topProfile, bottomProfile] as fractions
// of length. Profiles are [x, halfHeight] pairs from nose to tail peduncle.
const BODIES = {
  perch:    { top: [[0.50, 0.01], [0.40, 0.10], [0.22, 0.20], [-0.05, 0.21], [-0.30, 0.13], [-0.42, 0.05]],
              bot: [[0.50, 0.02], [0.38, 0.10], [0.15, 0.19], [-0.10, 0.17], [-0.32, 0.09], [-0.42, 0.04]] },
  whitefish:{ top: [[0.48, 0.01], [0.36, 0.07], [0.10, 0.13], [-0.20, 0.11], [-0.42, 0.04]],
              bot: [[0.48, 0.02], [0.34, 0.08], [0.05, 0.14], [-0.22, 0.09], [-0.42, 0.035]] },
  char:     { top: [[0.50, 0.015], [0.34, 0.08], [0.05, 0.13], [-0.25, 0.10], [-0.43, 0.035]],
              bot: [[0.50, 0.02], [0.32, 0.09], [0.02, 0.13], [-0.26, 0.08], [-0.43, 0.03]] },
  burbot:   { top: [[0.50, 0.03], [0.34, 0.085], [0.0, 0.09], [-0.30, 0.06], [-0.48, 0.02]],
              bot: [[0.50, 0.035], [0.32, 0.09], [-0.02, 0.085], [-0.32, 0.05], [-0.48, 0.018]] },
  trout:    { top: [[0.50, 0.02], [0.33, 0.085], [0.02, 0.14], [-0.26, 0.10], [-0.43, 0.035]],
              bot: [[0.50, 0.025], [0.30, 0.09], [0.0, 0.13], [-0.27, 0.08], [-0.43, 0.03]] },
  pike:     { top: [[0.52, 0.012], [0.44, 0.035], [0.30, 0.065], [0.0, 0.085], [-0.30, 0.07], [-0.43, 0.035]],
              bot: [[0.52, 0.02], [0.42, 0.04], [0.26, 0.07], [-0.02, 0.08], [-0.31, 0.06], [-0.43, 0.03]] },
  sturgeon: { top: [[0.52, 0.01], [0.40, 0.05], [0.15, 0.10], [-0.15, 0.09], [-0.40, 0.04]],
              bot: [[0.50, 0.035], [0.36, 0.075], [0.08, 0.10], [-0.18, 0.08], [-0.40, 0.03]] },
};

function bodyPath(ctx, body, L) {
  ctx.beginPath();
  body.top.forEach(([x, h], i) => {
    const px = x * L, py = -h * L;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const [qx, qh] = body.top[i - 1];
      ctx.quadraticCurveTo(qx * L, -qh * L, (qx + x) / 2 * L, -(qh + h) / 2 * L);
    }
  });
  const lastTop = body.top[body.top.length - 1];
  ctx.lineTo(lastTop[0] * L, lastTop[1] * L * 0.4);
  const bot = [...body.bot].reverse();
  bot.forEach(([x, h], i) => {
    const px = x * L, py = h * L;
    if (i === 0) ctx.lineTo(px, py);
    else {
      const [qx, qh] = bot[i - 1];
      ctx.quadraticCurveTo(qx * L, qh * L, (qx + x) / 2 * L, (qh + h) / 2 * L);
    }
  });
  ctx.closePath();
}

function tailFin(ctx, id, L, pal) {
  ctx.fillStyle = pal.fin;
  ctx.beginPath();
  if (id === 'burbot') {           // rounded eel tail, no fork
    ctx.moveTo(-0.46 * L, -0.02 * L);
    ctx.quadraticCurveTo(-0.58 * L, 0, -0.46 * L, 0.02 * L);
    ctx.closePath();
  } else if (id === 'sturgeon') {  // shark tail: long upper lobe
    ctx.moveTo(-0.40 * L, -0.03 * L);
    ctx.quadraticCurveTo(-0.58 * L, -0.20 * L, -0.60 * L, -0.21 * L);
    ctx.quadraticCurveTo(-0.50 * L, -0.02 * L, -0.47 * L, 0.03 * L);
    ctx.quadraticCurveTo(-0.52 * L, 0.12 * L, -0.50 * L, 0.14 * L);
    ctx.quadraticCurveTo(-0.44 * L, 0.06 * L, -0.40 * L, 0.03 * L);
    ctx.closePath();
  } else if (id === 'pike' || id === 'perch') { // rounded fan
    ctx.moveTo(-0.42 * L, -0.04 * L);
    ctx.quadraticCurveTo(-0.545 * L, -0.115 * L, -0.54 * L, -0.02 * L);
    ctx.quadraticCurveTo(-0.545 * L, 0.085 * L, -0.42 * L, 0.035 * L);
    ctx.closePath();
  } else {                          // forked tail: char, trout, whitefish
    const fork = id === 'trout' ? 0.135 : 0.11;
    ctx.moveTo(-0.42 * L, -0.035 * L);
    ctx.lineTo(-0.545 * L, -fork * L);
    ctx.lineTo(-0.50 * L, 0);
    ctx.lineTo(-0.545 * L, fork * L);
    ctx.lineTo(-0.42 * L, 0.03 * L);
    ctx.closePath();
  }
  ctx.fill();
}

function dorsalFin(ctx, id, L, pal) {
  ctx.fillStyle = pal.fin;
  ctx.beginPath();
  if (id === 'pike') {              // dorsal set far back, opposite anal fin
    ctx.moveTo(-0.16 * L, -0.075 * L);
    ctx.quadraticCurveTo(-0.26 * L, -0.125 * L, -0.38 * L, -0.06 * L);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();                // anal fin mirror
    ctx.moveTo(-0.16 * L, 0.07 * L);
    ctx.quadraticCurveTo(-0.27 * L, 0.12 * L, -0.38 * L, 0.055 * L);
    ctx.closePath(); ctx.fill();
    return;
  }
  if (id === 'perch') {             // spiny sail with a dark blotch
    ctx.moveTo(0.30 * L, -0.16 * L);
    for (let i = 0; i <= 6; i++) {
      const x = 0.30 - i * 0.055, h = 0.30 - Math.abs(i - 2) * 0.018;
      ctx.lineTo(x * L, -h * L);
      ctx.lineTo((x - 0.027) * L, -(h - 0.045) * L);
    }
    ctx.lineTo(-0.06 * L, -0.20 * L);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(30,34,18,0.75)';
    ctx.beginPath(); ctx.ellipse(-0.01 * L, -0.24 * L, 0.045 * L, 0.035 * L, 0, 0, 7); ctx.fill();
    return;
  }
  if (id === 'burbot') {            // long low fringe along the back
    ctx.moveTo(0.18 * L, -0.085 * L);
    ctx.quadraticCurveTo(-0.15 * L, -0.16 * L, -0.46 * L, -0.025 * L);
    ctx.quadraticCurveTo(-0.15 * L, -0.09 * L, 0.18 * L, -0.085 * L);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();                // matching anal fringe
    ctx.moveTo(0.05 * L, 0.085 * L);
    ctx.quadraticCurveTo(-0.20 * L, 0.15 * L, -0.46 * L, 0.02 * L);
    ctx.quadraticCurveTo(-0.20 * L, 0.08 * L, 0.05 * L, 0.085 * L);
    ctx.closePath(); ctx.fill();
    return;
  }
  // char / trout / whitefish / sturgeon: one modest dorsal
  const x0 = id === 'sturgeon' ? -0.22 : 0.10, x1 = id === 'sturgeon' ? -0.38 : -0.14;
  const base = id === 'sturgeon' ? -0.075 : -0.125;
  ctx.moveTo(x0 * L, base * L);
  ctx.quadraticCurveTo((x0 + x1) / 2 * L, (base - 0.075) * L, x1 * L, (base + 0.02) * L);
  ctx.closePath(); ctx.fill();
}

function markings(ctx, id, L, pal, rng) {
  ctx.save();
  bodyPath(ctx, BODIES[id], L);
  ctx.clip();
  if (id === 'perch') {             // six dark vertical bars
    ctx.fillStyle = 'rgba(46,56,20,0.8)';
    for (let i = 0; i < 6; i++) {
      const x = (0.26 - i * 0.11) * L;
      ctx.beginPath();
      ctx.moveTo(x, -0.22 * L); ctx.lineTo(x + 0.035 * L, -0.22 * L);
      ctx.lineTo(x + 0.01 * L, 0.20 * L); ctx.lineTo(x - 0.025 * L, 0.20 * L);
      ctx.closePath(); ctx.fill();
    }
  } else if (id === 'pike') {       // pale bean spots on olive
    ctx.fillStyle = pal.mark;
    for (let i = 0; i < 46; i++) {
      const x = (rng() * 0.78 - 0.40) * L, y = (rng() * 0.13 - 0.065) * L;
      ctx.beginPath(); ctx.ellipse(x, y, 0.016 * L, 0.008 * L, 0.4, 0, 7); ctx.fill();
    }
  } else if (id === 'char' || id === 'trout') { // light spots, char pinker
    ctx.fillStyle = pal.mark;
    for (let i = 0; i < 40; i++) {
      const x = (rng() * 0.82 - 0.42) * L, y = (rng() * 0.17 - 0.09) * L;
      ctx.beginPath(); ctx.arc(x, y, (0.008 + rng() * 0.007) * L, 0, 7); ctx.fill();
    }
  } else if (id === 'burbot') {     // dark mottling
    ctx.fillStyle = 'rgba(40,30,14,0.55)';
    for (let i = 0; i < 26; i++) {
      const x = (rng() * 0.85 - 0.45) * L, y = (rng() * 0.13 - 0.065) * L;
      ctx.beginPath(); ctx.ellipse(x, y, 0.035 * L, 0.02 * L, rng(), 0, 7); ctx.fill();
    }
  } else if (id === 'whitefish') {  // silvery scale sheen arcs
    ctx.strokeStyle = 'rgba(90,120,130,0.5)';
    ctx.lineWidth = Math.max(1, L * 0.004);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
      const x = (0.28 - i * 0.075) * L, y = (-0.07 + r * 0.045) * L;
      ctx.beginPath(); ctx.arc(x, y, 0.028 * L, 0.3, 2.6); ctx.stroke();
    }
  } else if (id === 'sturgeon') {   // rows of bony scutes
    ctx.fillStyle = pal.mark;
    for (let i = 0; i < 9; i++) {
      const x = (0.30 - i * 0.085) * L;
      for (const y of [-0.055, 0, 0.055]) {
        ctx.beginPath();
        ctx.moveTo(x, y * L - 0.018 * L); ctx.lineTo(x + 0.02 * L, y * L);
        ctx.lineTo(x, y * L + 0.018 * L); ctx.lineTo(x - 0.02 * L, y * L);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Deterministic speckle so a staged screenshot never shimmers.
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function drawFish(ctx, id, L, opts = {}) {
  const pal = PALETTES[id] || PALETTES.perch;
  const body = BODIES[id] || BODIES.perch;
  const rng = seeded(id.length * 7919 + 13);
  ctx.save();
  if (opts.shadow) {
    ctx.fillStyle = 'rgba(6,26,34,0.82)';
    tailFin(ctx, id, L, { fin: 'rgba(6,26,34,0.82)' });
    dorsalFin(ctx, id, L, { fin: 'rgba(6,26,34,0.82)' });
    bodyPath(ctx, body, L); ctx.fill();
    ctx.restore();
    return;
  }
  tailFin(ctx, id, L, pal);
  dorsalFin(ctx, id, L, pal);
  // body: back-to-belly gradient
  const grad = ctx.createLinearGradient(0, -0.15 * L, 0, 0.15 * L);
  grad.addColorStop(0, pal.back);
  grad.addColorStop(0.42, pal.flank);
  grad.addColorStop(0.78, pal.belly);
  grad.addColorStop(1, pal.belly);
  bodyPath(ctx, body, L);
  ctx.fillStyle = grad;
  ctx.fill();
  markings(ctx, id, L, pal, rng);
  // pectoral fin
  ctx.fillStyle = pal.fin;
  ctx.beginPath();
  ctx.moveTo(0.24 * L, 0.05 * L);
  ctx.quadraticCurveTo(0.12 * L, 0.16 * L, 0.05 * L, 0.15 * L);
  ctx.quadraticCurveTo(0.13 * L, 0.06 * L, 0.24 * L, 0.05 * L);
  ctx.closePath(); ctx.fill();
  // gill curve
  ctx.strokeStyle = 'rgba(20,30,26,0.45)';
  ctx.lineWidth = Math.max(1.2, L * 0.006);
  ctx.beginPath();
  ctx.arc(0.30 * L, 0, 0.11 * L, -1.1, 1.1);
  ctx.stroke();
  // mouth: pike duckbill with teeth, others a clean jaw line
  const open = opts.mouth || 0;
  ctx.strokeStyle = 'rgba(18,24,20,0.8)';
  ctx.lineWidth = Math.max(1.4, L * 0.007);
  ctx.beginPath();
  if (id === 'pike') {
    ctx.moveTo(0.52 * L, 0.005 * L);
    ctx.lineTo(0.34 * L, (0.02 + open * 0.05) * L);
    ctx.moveTo(0.52 * L, -0.008 * L);
    ctx.lineTo(0.36 * L, (-0.01 - open * 0.02) * L);
    ctx.stroke();
    ctx.fillStyle = '#f4f2dc';      // needle teeth
    for (let i = 0; i < 7; i++) {
      const x = (0.50 - i * 0.022) * L;
      ctx.beginPath();
      ctx.moveTo(x, 0.012 * L); ctx.lineTo(x - 0.006 * L, 0.012 * L);
      ctx.lineTo(x - 0.003 * L, (0.028 + open * 0.02) * L);
      ctx.closePath(); ctx.fill();
    }
  } else if (id === 'sturgeon') {
    ctx.beginPath();                // underslung mouth + barbels
    ctx.ellipse(0.42 * L, 0.05 * L, 0.035 * L, (0.012 + open * 0.02) * L, 0, 0, 7);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.2, L * 0.005);
    for (const dx of [0.47, 0.43]) {
      ctx.beginPath();
      ctx.moveTo(dx * L, 0.045 * L);
      ctx.quadraticCurveTo((dx - 0.02) * L, 0.11 * L, (dx - 0.05) * L, 0.13 * L);
      ctx.stroke();
    }
  } else {
    ctx.moveTo(0.50 * L, 0.01 * L);
    ctx.quadraticCurveTo(0.42 * L, (0.03 + open * 0.06) * L, 0.35 * L, 0.035 * L);
    ctx.stroke();
    if (id === 'burbot') {          // the single chin barbel
      ctx.beginPath();
      ctx.moveTo(0.44 * L, 0.06 * L);
      ctx.quadraticCurveTo(0.42 * L, 0.13 * L, 0.38 * L, 0.16 * L);
      ctx.stroke();
    }
  }
  // eye
  const eyeX = id === 'pike' ? 0.36 : 0.38, eyeY = id === 'sturgeon' ? -0.01 : -0.035;
  ctx.fillStyle = '#f6f2dc';
  ctx.beginPath(); ctx.arc(eyeX * L, eyeY * L, Math.max(2.4, L * 0.016), 0, 7); ctx.fill();
  ctx.fillStyle = '#10181a';
  ctx.beginPath(); ctx.arc(eyeX * L, eyeY * L, Math.max(1.4, L * 0.009), 0, 7); ctx.fill();
  ctx.restore();
}
