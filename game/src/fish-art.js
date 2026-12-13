// fish-art.js — every species drawn from its own silhouette, so a mackerel
// never looks like a grouper. Pure canvas paths; `t` animates the tail beat.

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
  const s = SHAPES[species.shape] || SHAPES.slim;
  const L = size * s.len, H = size * s.tall;
  const beat = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (species.marks === 'glow') {
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.75);
    halo.addColorStop(0, 'rgba(143,212,242,0.5)');
    halo.addColorStop(1, 'rgba(143,212,242,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-L, -L * 0.8, L * 2, L * 1.6);
  }
  // tail fin, forked, sweeping with the beat
  ctx.fillStyle = mix(species.fin, shade);
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * (0.42 + s.tail), -H * (0.75 + beat), -L * (0.42 + s.tail * 0.92), -H * 0.12 + beat * H);
  ctx.quadraticCurveTo(-L * (0.42 + s.tail * 0.55), beat * H * 0.4, -L * (0.42 + s.tail * 0.92), H * 0.12 + beat * H);
  ctx.quadraticCurveTo(-L * (0.42 + s.tail), H * (0.75 - beat), -L * 0.42, 0);
  ctx.fill();
  // body: a tapered lens, blunt at the head
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, mix(species.back, shade));
  grad.addColorStop(0.55, mix(species.body, shade));
  grad.addColorStop(1, mix('#ffffff', shade, 0.35));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * (0.5 - s.head), -H * 0.62, -L * 0.18, -H * 0.5, -L * 0.46, -H * 0.1);
  ctx.quadraticCurveTo(-L * 0.5, 0, -L * 0.46, H * 0.1);
  ctx.bezierCurveTo(-L * 0.18, H * 0.52, L * (0.5 - s.head), H * 0.6, L * 0.5, 0);
  ctx.fill();
  // dorsal fin
  ctx.fillStyle = mix(species.fin, shade);
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * (species.id === 'mahi' ? 0.95 : 0.72), L * 0.2, -H * 0.4);
  ctx.quadraticCurveTo(0, -H * 0.3, -L * 0.22, -H * 0.42);
  ctx.fill();
  // pectoral fin, rowing
  ctx.save();
  ctx.translate(L * 0.16, H * 0.12);
  ctx.rotate(0.5 + Math.sin(t * 7 + x * 0.02) * 0.35);
  ctx.beginPath();
  ctx.ellipse(-L * 0.09, H * 0.14, L * 0.11, H * 0.17, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawMarks(ctx, species, L, H, shade);
  // gill curve and eye
  ctx.strokeStyle = 'rgba(10,30,45,0.35)';
  ctx.lineWidth = Math.max(1.2, size * 0.016);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.34, -1.1, 1.1);
  ctx.stroke();
  if (shade < 0.7) {
    ctx.fillStyle = '#10222e';
    ctx.beginPath(); ctx.arc(L * 0.36, -H * 0.12, Math.max(1.6, size * 0.032), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(L * 0.37, -H * 0.15, Math.max(0.7, size * 0.013), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawMarks(ctx, species, L, H, shade) {
  ctx.save();
  ctx.beginPath(); // clip marks to the body lens
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.2, -H * 0.62, -L * 0.18, -H * 0.5, -L * 0.46, -H * 0.1);
  ctx.quadraticCurveTo(-L * 0.5, 0, -L * 0.46, H * 0.1);
  ctx.bezierCurveTo(-L * 0.18, H * 0.52, L * 0.2, H * 0.6, L * 0.5, 0);
  ctx.clip();
  if (species.marks === 'tiger') {
    ctx.strokeStyle = mix(species.back, shade, 0.15);
    ctx.lineWidth = L * 0.045;
    for (let i = 0; i < 6; i++) {
      const bx = L * (0.28 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(bx, -H * 0.55);
      ctx.quadraticCurveTo(bx - L * 0.05, 0, bx, H * 0.3);
      ctx.stroke();
    }
  } else if (species.marks === 'spots') {
    ctx.fillStyle = mix(species.back, shade, 0.25);
    const spots = [[0.22,-0.18],[0.05,0.08],[-0.12,-0.22],[-0.26,0.05],[0.3,0.14],[-0.05,-0.3],[0.14,-0.32],[-0.34,-0.12]];
    for (const [sx, sy] of spots) {
      ctx.beginPath(); ctx.arc(L * sx, H * sy, L * 0.035, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.marks === 'glow') {
    ctx.fillStyle = 'rgba(207,230,255,0.95)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath(); ctx.arc(L * (0.34 - i * 0.13), Math.sin(i * 1.7) * H * 0.14, L * 0.022, 0, Math.PI * 2); ctx.fill();
    }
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
  ctx.fillStyle = mix('#4a3319', shade);
  ctx.fillRect(-size * 0.2, size * 0.34, size * 0.72, size * 0.1);
  ctx.restore();
}

function drawChest(ctx, x, y, size, t, shade) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.4) * 0.05);
  const w = size * 0.95, h = size * 0.62;
  ctx.fillStyle = mix('#8a5a2e', shade);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h * 0.18, w, h * 0.72, 8); ctx.fill();
  ctx.fillStyle = mix('#a06a35', shade);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h * 0.55, w, h * 0.42, 14); ctx.fill();
  ctx.fillStyle = mix('#ffd94d', shade);
  ctx.fillRect(-w * 0.07, -h * 0.55, w * 0.14, h * 1.05);
  ctx.beginPath(); ctx.arc(0, -h * 0.02, size * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mix('#6b421e', shade);
  ctx.beginPath(); ctx.arc(0, -h * 0.02, size * 0.04, 0, Math.PI * 2); ctx.fill();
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
