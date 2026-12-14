// fish-art.js — every species drawn from its own silhouette, with scale
// rows, fin rays, a lateral line and a real eye, so a mackerel never looks
// like a grouper. Pure canvas paths; `t` animates the tail beat.

const SHAPES = {
  slim:    { len: 1.0,  tall: 0.30, tail: 0.34, head: 0.30 },
  deep:    { len: 0.92, tall: 0.52, tail: 0.30, head: 0.34 },
  bulky:   { len: 0.95, tall: 0.55, tail: 0.26, head: 0.42 },
  torpedo: { len: 1.15, tall: 0.40, tail: 0.36, head: 0.30 },
  eel:     { len: 1.5,  tall: 0.20, tail: 0.10, head: 0.16 },
};

// Draw one fish centred at (x, y), `size` = body length in px, facing `dir` (+1/-1).
// `shade` 0..1 darkens it into a silhouette for fish still under the surface.
export function drawFish(ctx, species, x, y, size, dir, t, shade = 0) {
  if (species.shape === 'boot') return drawBoot(ctx, x, y, size, dir, shade);
  if (species.shape === 'chest') return drawChest(ctx, x, y, size, t, shade);
  if (species.shape === 'eel') return drawEel(ctx, species, x, y, size, dir, t, shade);
  const s = SHAPES[species.shape] || SHAPES.slim;
  const L = size * s.len, H = size * s.tall;
  const beat = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(beat * 0.22);
  // tail fin, forked, sweeping with the beat, shaded root-to-tip
  const tailGrad = ctx.createLinearGradient(-L * 0.42, 0, -L * 0.85, 0);
  tailGrad.addColorStop(0, mix(species.back, shade));
  tailGrad.addColorStop(1, mix(species.fin, shade));
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * (0.42 + s.tail), -H * (0.82 + beat), -L * (0.42 + s.tail * 0.9), -H * 0.1 + beat * H);
  ctx.quadraticCurveTo(-L * (0.42 + s.tail * 0.5), beat * H * 0.4, -L * (0.42 + s.tail * 0.9), H * 0.1 + beat * H);
  ctx.quadraticCurveTo(-L * (0.42 + s.tail), H * (0.82 - beat), -L * 0.42, 0);
  ctx.fill();
  finRays(ctx, -L * 0.44, 0, -L * 0.8, H * 0.62, shade);
  // body: a tapered lens, blunt at the head (mahi gets its steep forehead)
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, mix(species.back, shade));
  grad.addColorStop(0.42, mix(species.body, shade));
  grad.addColorStop(0.78, mix(species.body, shade, 0.45));
  grad.addColorStop(1, mix('#ffffff', shade, 0.55));
  ctx.fillStyle = grad;
  bodyPath(ctx, species, L, H, s);
  ctx.fill();
  // everything painted on the flank stays inside the lens
  ctx.save();
  bodyPath(ctx, species, L, H, s);
  ctx.clip();
  drawScales(ctx, species, L, H, shade);
  drawMarks(ctx, species, L, H, shade);
  // lateral line + flank sheen
  ctx.strokeStyle = `rgba(10,30,45,${0.28 * (1 - shade)})`;
  ctx.lineWidth = Math.max(1, size * 0.012);
  ctx.beginPath();
  ctx.moveTo(L * 0.3, -H * 0.02);
  ctx.quadraticCurveTo(-L * 0.1, H * 0.06, -L * 0.44, 0);
  ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${0.20 * (1 - shade)})`;
  ctx.beginPath();
  ctx.ellipse(-L * 0.02, -H * 0.3, L * 0.34, H * 0.13, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // dorsal fin with rays (mahi: the tall sail; tuna: finlets along the tail)
  ctx.fillStyle = mix(species.id === 'mahi' ? species.back : species.fin, shade);
  ctx.beginPath();
  ctx.moveTo(-L * 0.24, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.0, -H * (species.id === 'mahi' ? 0.9 : 0.78), L * 0.22, -H * 0.38);
  ctx.quadraticCurveTo(0, -H * 0.28, -L * 0.24, -H * 0.4);
  ctx.fill();
  finRays(ctx, -L * 0.02, -H * 0.34, L * 0.16, H * 0.3, shade, -1);
  if (species.id === 'tuna') {
    ctx.fillStyle = mix('#ffd94d', shade);
    for (let i = 0; i < 4; i++) {
      const fx = -L * (0.2 + i * 0.07);
      ctx.beginPath();
      ctx.moveTo(fx, -H * 0.3); ctx.lineTo(fx - L * 0.035, -H * 0.46); ctx.lineTo(fx - L * 0.07, -H * 0.28);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx, H * 0.3); ctx.lineTo(fx - L * 0.035, H * 0.46); ctx.lineTo(fx - L * 0.07, H * 0.28);
      ctx.closePath(); ctx.fill();
    }
  }
  // anal fin
  ctx.fillStyle = mix(species.fin, shade);
  ctx.beginPath();
  ctx.moveTo(-L * 0.28, H * 0.36);
  ctx.quadraticCurveTo(-L * 0.1, H * 0.68, L * 0.04, H * 0.38);
  ctx.quadraticCurveTo(-L * 0.12, H * 0.3, -L * 0.28, H * 0.36);
  ctx.fill();
  // pectoral fin, rowing (koi: long flowing veil fins)
  ctx.save();
  ctx.translate(L * 0.16, H * 0.12);
  ctx.rotate(0.5 + Math.sin(t * 7 + x * 0.02) * 0.35);
  ctx.fillStyle = mix(species.fin, shade, species.id === 'koi' ? 0.25 : 0);
  ctx.beginPath();
  const veil = species.id === 'koi' ? 1.9 : 1;
  ctx.ellipse(-L * 0.09 * veil, H * 0.15 * veil, L * 0.11 * veil, H * 0.16, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // gill curve, mouth, eye with iris and glint
  ctx.strokeStyle = `rgba(10,30,45,${0.4 * (1 - shade * 0.6)})`;
  ctx.lineWidth = Math.max(1.2, size * 0.016);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(L * 0.5, H * 0.04);
  ctx.quadraticCurveTo(L * 0.44, H * 0.1, L * 0.4, H * 0.07);
  ctx.stroke();
  if (species.id === 'koi') { // barbels
    ctx.strokeStyle = mix('#f2a541', shade);
    ctx.lineWidth = Math.max(1.2, size * 0.014);
    for (const dy of [0.08, 0.16]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, H * dy);
      ctx.quadraticCurveTo(L * 0.56, H * (dy + 0.1), L * 0.52, H * (dy + 0.24));
      ctx.stroke();
    }
  }
  if (shade < 0.7) {
    const er = Math.max(2.2, size * 0.04);
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.13, er, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = species.rarity >= 5 ? '#b96f12' : '#2e6b7d';
    ctx.beginPath(); ctx.arc(L * 0.365, -H * 0.13, er * 0.68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a1a26';
    ctx.beginPath(); ctx.arc(L * 0.37, -H * 0.13, er * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.17, er * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function bodyPath(ctx, species, L, H, s) {
  ctx.beginPath();
  if (species.id === 'mahi') { // blunt, steep forehead
    ctx.moveTo(L * 0.46, H * 0.06);
    ctx.bezierCurveTo(L * 0.48, -H * 0.5, L * 0.3, -H * 0.58, L * 0.05, -H * 0.52);
    ctx.bezierCurveTo(-L * 0.2, -H * 0.46, -L * 0.4, -H * 0.2, -L * 0.46, -H * 0.08);
    ctx.quadraticCurveTo(-L * 0.5, 0, -L * 0.46, H * 0.08);
    ctx.bezierCurveTo(-L * 0.2, H * 0.48, L * 0.24, H * 0.56, L * 0.46, H * 0.06);
  } else {
    ctx.moveTo(L * 0.5, 0);
    ctx.bezierCurveTo(L * (0.5 - s.head), -H * 0.62, -L * 0.18, -H * 0.5, -L * 0.46, -H * 0.1);
    ctx.quadraticCurveTo(-L * 0.5, 0, -L * 0.46, H * 0.1);
    ctx.bezierCurveTo(-L * 0.18, H * 0.52, L * (0.5 - s.head), H * 0.6, L * 0.5, 0);
  }
  ctx.closePath();
}

function drawScales(ctx, species, L, H, shade) {
  if (shade > 0.75) return;
  const r = L * 0.045;
  for (const [style, dy] of [[`rgba(255,255,255,${0.22 * (1 - shade)})`, 0],
                             [`rgba(10,30,45,${0.10 * (1 - shade)})`, 2]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = Math.max(0.8, L * 0.006);
    for (let row = 0; row < 5; row++) {
      const cy = -H * 0.34 + row * H * 0.17 + dy;
      for (let i = 0; i < 9; i++) {
        const cx = L * 0.26 - i * r * 1.55 + (row % 2) * r * 0.7;
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
  }
}

function finRays(ctx, x0, y0, x1, spread, shade, up = 0) {
  if (shade > 0.75) return;
  ctx.strokeStyle = `rgba(10,30,45,${0.25 * (1 - shade)})`;
  ctx.lineWidth = 1.1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, up ? y0 - spread * (0.5 + Math.abs(i) * 0.16) : i * spread * 0.42);
    ctx.stroke();
  }
}

function drawMarks(ctx, species, L, H, shade) {
  if (species.marks === 'tiger') {
    ctx.strokeStyle = mix(species.back, shade, 0.1);
    ctx.lineWidth = L * 0.04;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const bx = L * (0.3 - i * 0.115);
      ctx.beginPath();
      ctx.moveTo(bx, -H * 0.56);
      ctx.quadraticCurveTo(bx - L * 0.06, -H * 0.05, bx - L * 0.02, H * 0.34);
      ctx.stroke();
    }
  } else if (species.marks === 'spots') {
    const spots = [[0.22,-0.2,0.045],[0.05,0.1,0.055],[-0.12,-0.24,0.04],[-0.27,0.06,0.05],
      [0.3,0.16,0.035],[-0.05,-0.32,0.045],[0.14,-0.34,0.04],[-0.35,-0.13,0.035],[0.02,0.3,0.04],[-0.2,0.28,0.035]];
    for (const [sx, sy, sr] of spots) {
      ctx.fillStyle = mix(species.back, shade, 0.3);
      ctx.beginPath(); ctx.arc(L * sx, H * sy, L * sr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - shade)})`;
      ctx.beginPath(); ctx.arc(L * sx - L * sr * 0.3, H * sy - L * sr * 0.3, L * sr * 0.35, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// The Moon Eel undulates: a ribbon body on a travelling sine, glow-dotted.
function drawEel(ctx, species, x, y, size, dir, t, shade) {
  const L = size * 1.5, H = size * 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.62);
  halo.addColorStop(0, 'rgba(143,212,242,0.45)');
  halo.addColorStop(1, 'rgba(143,212,242,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-L * 0.8, -L * 0.5, L * 1.6, L);
  const wave = (fx) => Math.sin(t * 5.2 + fx * 7) * H * 0.55 * (0.3 + fx);
  const thickAt = (fx) => H * (0.16 + 0.84 * Math.sin(Math.min(1, fx * 1.25) * Math.PI * 0.62));
  const grad = ctx.createLinearGradient(0, -H, 0, H);
  grad.addColorStop(0, mix(species.back, shade));
  grad.addColorStop(0.55, mix(species.body, shade));
  grad.addColorStop(1, mix('#ffffff', shade, 0.4));
  ctx.fillStyle = grad;
  ctx.beginPath();
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const fx = i / N; // 0 tail -> 1 head
    const px = -L / 2 + fx * L;
    const py = wave(1 - fx) - thickAt(fx) / 2;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  for (let i = N; i >= 0; i--) {
    const fx = i / N;
    ctx.lineTo(-L / 2 + fx * L, wave(1 - fx) + thickAt(fx) / 2);
  }
  ctx.closePath(); ctx.fill();
  // dorsal fringe + glow dots along the flank
  ctx.strokeStyle = mix(species.fin, shade);
  ctx.lineWidth = Math.max(2, size * 0.03);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 2; i <= N - 3; i++) {
    const fx = i / N;
    const px = -L / 2 + fx * L;
    const py = wave(1 - fx) - thickAt(fx) / 2 - 2;
    i === 2 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(207,230,255,0.95)';
  for (let i = 0; i < 8; i++) {
    const fx = 0.18 + i * 0.1;
    ctx.beginPath();
    ctx.arc(-L / 2 + fx * L, wave(1 - fx), Math.max(1.6, size * 0.024), 0, Math.PI * 2);
    ctx.fill();
  }
  if (shade < 0.7) {
    const hy = wave(0);
    ctx.fillStyle = '#0a1a26';
    ctx.beginPath(); ctx.arc(L * 0.42, hy - H * 0.12, Math.max(2, size * 0.034), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(L * 0.43, hy - H * 0.17, Math.max(0.8, size * 0.014), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBoot(ctx, x, y, size, dir, shade) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(0.25);
  ctx.fillStyle = mix('#7a5a33', shade);
  ctx.beginPath();
  ctx.moveTo(-size * 0.18, -size * 0.42);
  ctx.lineTo(size * 0.14, -size * 0.42);
  ctx.lineTo(size * 0.14, size * 0.1);
  ctx.quadraticCurveTo(size * 0.52, size * 0.16, size * 0.5, size * 0.36);
  ctx.lineTo(-size * 0.18, size * 0.36);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = mix('#4a3319', shade); ctx.lineWidth = Math.max(1.4, size * 0.02);
  for (let i = 0; i < 3; i++) { // laces
    ctx.beginPath();
    ctx.moveTo(-size * 0.1, -size * (0.34 - i * 0.13));
    ctx.lineTo(size * 0.06, -size * (0.28 - i * 0.13));
    ctx.stroke();
  }
  ctx.fillStyle = mix('#4a3319', shade);
  ctx.fillRect(-size * 0.2, size * 0.34, size * 0.72, size * 0.1);
  ctx.restore();
}

function drawChest(ctx, x, y, size, t, shade) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.4) * 0.05);
  const w = size * 0.95, h = size * 0.62;
  const glow = ctx.createRadialGradient(0, -h * 0.2, 2, 0, -h * 0.2, w * 0.7);
  glow.addColorStop(0, 'rgba(255,217,77,0.4)');
  glow.addColorStop(1, 'rgba(255,217,77,0)');
  ctx.fillStyle = glow; ctx.fillRect(-w * 0.7, -h, w * 1.4, h * 1.6);
  ctx.fillStyle = mix('#8a5a2e', shade);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h * 0.18, w, h * 0.72, 8); ctx.fill();
  ctx.fillStyle = mix('#a06a35', shade);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h * 0.55, w, h * 0.42, 14); ctx.fill();
  ctx.strokeStyle = mix('#5c4020', shade); ctx.lineWidth = Math.max(1.4, size * 0.018);
  for (const fx of [-0.3, 0.3]) {
    ctx.beginPath(); ctx.moveTo(w * fx, -h * 0.5); ctx.lineTo(w * fx, h * 0.5); ctx.stroke();
  }
  ctx.fillStyle = mix('#ffd94d', shade);
  ctx.fillRect(-w * 0.07, -h * 0.55, w * 0.14, h * 1.05);
  ctx.beginPath(); ctx.arc(0, -h * 0.02, size * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mix('#6b421e', shade);
  ctx.beginPath(); ctx.arc(0, -h * 0.02, size * 0.04, 0, Math.PI * 2); ctx.fill();
  // coins spilling from the lid seam
  ctx.fillStyle = mix('#ffe9a8', shade);
  for (const [cx, cy] of [[-0.3, -0.16], [-0.18, -0.2], [0.22, -0.18], [0.34, -0.13]]) {
    ctx.beginPath(); ctx.arc(w * cx, h * cy, size * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Blend a hex colour toward deep-water blue for submerged silhouettes.
export function mix(hex, shade, towardWhite = 0) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (towardWhite) { r += (255 - r) * towardWhite; g += (255 - g) * towardWhite; b += (255 - b) * towardWhite; }
  const dr = 16, dg = 52, db = 78;
  r += (dr - r) * shade; g += (dg - g) * shade; b += (db - b) * shade;
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
