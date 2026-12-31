import { INK, PAPER, FRUITS } from './fruit.js';
export { INK, PAPER };
export const W = 1920, H = 1080, TAU = Math.PI * 2;
export const C = { leaf: '#17695c', leafD: '#0f4d44', tomato: '#e5322d', mustard: '#ffc21a', pink: '#ff8fb3', plum: '#5b2346', sky: '#3f8fd0', wood: '#c98244', woodD: '#9a5a2a', night: '#231536' };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const outExpo = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * clamp(t)));
export const outBack = (t) => { t = clamp(t); const c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
export const inQuad = (t) => clamp(t) ** 2;
export const euro = (n) => `€${(Math.round(n) / 100).toFixed(2)}`;

export function text(g, s, x, y, size, o = {}) {
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot);
  g.font = o.show ? `${size}px Shrikhand` : o.mono ? `700 ${size}px ui-monospace, Menlo, monospace` : `${o.w || 800} ${o.wide ? 'expanded' : 'condensed'} ${size}px Archivo`;
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle'; s = String(s);
  if (o.max) { const m = g.measureText(s).width; if (m > o.max) g.scale(o.max / m, o.max / m); }
  if (o.stroke) { g.lineJoin = 'round'; g.strokeStyle = o.stroke; g.lineWidth = o.sw || size * 0.22; g.strokeText(s, 0, 0); }
  g.fillStyle = o.c || INK; g.fillText(s, 0, 0); g.restore();
}
export function wrap(g, s, size, max, o = {}) {
  g.save(); g.font = o.show ? `${size}px Shrikhand` : `${o.w || 800} condensed ${size}px Archivo`; const out = []; let line = '';
  for (const w of String(s).split(' ')) { const n = line ? `${line} ${w}` : w; if (g.measureText(n).width > max && line) { out.push(line); line = w; } else line = n; }
  out.push(line); g.restore(); return out;
}
export function para(g, s, x, y, size, max, o = {}) { const L = wrap(g, s, size, max, o), lh = size * (o.lh || 1.16), y0 = y - (o.top ? 0 : (L.length - 1) * lh / 2); L.forEach((l, i) => text(g, l, x, y0 + i * lh, size, o)); return L.length * lh; }
export function rr(g, x, y, w, h, r, fill) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } }
export function shadow(g, x, y, rx, ry, a = 0.25) { g.fillStyle = `rgba(20,5,20,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }

// Handwritten-price-card shape with a zigzag top edge, as pinned into produce at a market stall.
export function card(g, x, y, w, h, o = {}) {
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sc) g.scale(o.sc, o.sc);
  g.save(); g.shadowColor = 'rgba(20,5,20,.35)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fillStyle = o.c || PAPER; g.beginPath();
  const n = Math.max(4, Math.round(w / 34)), z = 9; g.moveTo(-w / 2, -h / 2 + z);
  for (let i = 0; i < n; i++) { g.lineTo(-w / 2 + (i + 0.5) * w / n, -h / 2 - z / 2); g.lineTo(-w / 2 + (i + 1) * w / n, -h / 2 + z); }
  g.lineTo(w / 2, h / 2 - z); for (let i = n; i > 0; i--) { g.lineTo(-w / 2 + (i - 0.5) * w / n, h / 2 + z / 2); g.lineTo(-w / 2 + (i - 1) * w / n, h / 2 - z); } g.closePath(); g.fill(); g.restore();
  if (o.in) o.in(g); g.restore();
}
// Oval produce sticker carrying a name
export function tag(g, p, x, y, size = 30, o = {}) {
  const f = FRUITS[p.fruit] || FRUITS.orange; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.globalAlpha *= o.a ?? 1;
  g.font = `800 condensed ${size}px Archivo`; const label = o.label || p.name, w = Math.min(o.max || 999, g.measureText(label).width + size * 1.1), h = size * 1.42;
  rr(g, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, h, INK); rr(g, -w / 2, -h / 2, w, h, h, o.c || f.c); rr(g, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, h, PAPER);
  text(g, label, 0, 1, size, { max: w - size * 0.7 }); g.restore();
}
export function reduced(g, x, y, s = 1, rot = -0.16) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.save(); g.shadowColor = 'rgba(20,5,20,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 6; rr(g, -118, -52, 236, 104, 8, '#ffe100'); g.restore();
  rr(g, -110, -44, 220, 50, 3, C.tomato); text(g, 'REDUCED', 0, -18, 46, { c: '#fff', w: 900, max: 200 }); text(g, 'must go tonight', 0, 28, 30, { w: 700 }); g.restore();
}
// Shop awning. The one stripe in the show, because awnings have them.
export function awning(g, t, col = C.tomato, h = 118) {
  const n = 16, w = W / n; g.save(); g.fillStyle = 'rgba(20,5,20,.22)'; for (let i = 0; i < n; i++) { g.beginPath(); g.arc((i + 0.5) * w, h + 14, w / 2, 0, Math.PI); g.fill(); } g.fillRect(0, 0, W, h + 14);
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? PAPER : col; g.fillRect(i * w, 0, w + 1, h + 2); g.beginPath(); g.ellipse((i + 0.5) * w, h, w / 2, w / 2 + Math.sin(t * 1.4 + i * 0.6) * 4, 0, 0, Math.PI); g.fill(); } g.restore();
}
const bgs = new Map();
export function baked(key, fn) { if (!bgs.has(key)) { const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d')); bgs.set(key, c); } return bgs.get(key); }
// Moulded fruit tray, the purple dimpled kind
export function tray(g, col, dark, light) {
  g.drawImage(baked(`tray${col}`, (b) => { b.fillStyle = col; b.fillRect(0, 0, W, H); const r = 74; for (let y = 0, j = 0; y < H + r * 2; y += r * 1.72, j++) for (let x = j % 2 ? r : 0; x < W + r; x += r * 2) { b.fillStyle = dark; b.beginPath(); b.arc(x, y, r * 0.86, 0, TAU); b.fill(); b.fillStyle = col; b.beginPath(); b.arc(x + 3, y + 9, r * 0.82, 0, TAU); b.fill(); b.strokeStyle = light; b.lineWidth = 3; b.globalAlpha = 0.5; b.beginPath(); b.arc(x, y, r * 0.86, 0.5, 1.9); b.stroke(); b.globalAlpha = 1; } }), 0, 0);
}
export function planks(g, y, h, col = C.wood, dark = C.woodD) {
  g.fillStyle = col; g.fillRect(0, y, W, h); g.fillStyle = dark; g.fillRect(0, y, W, 6); for (let k = 1; k * 62 < h; k++) g.fillRect(0, y + k * 62, W, 4);
  g.globalAlpha = 0.55; for (let i = 0; i < 26; i++) { const yy = y + 18 + ((i * 97) % Math.max(20, h - 30)), xx = (i * 337) % W; g.fillRect(xx, yy, 70 + (i * 53) % 120, 3); } g.globalAlpha = 1;
}
export function slice(g, x, y, r, on = true, col = '#ff8412') { // citrus slice = one life
  g.save(); g.translate(x, y); g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, r + 4, 0, TAU); g.fill(); g.fillStyle = on ? col : '#b9a9a0'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, r * 0.84, 0, TAU); g.fill();
  g.fillStyle = on ? col : '#cfc2b8'; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.beginPath(); g.moveTo(r * 0.16, r * 0.05); g.lineTo(r * 0.72, r * 0.05); g.arc(0, 0, r * 0.74, 0.08, TAU / 8 - 0.08); g.closePath(); g.fill(); g.restore(); } g.restore();
}
export function speaker(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-14, -7); g.lineTo(-5, -7); g.lineTo(8, -17); g.lineTo(8, 17); g.lineTo(-5, 7); g.lineTo(-14, 7); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(8, 0, 10, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(8, 0, 18, -0.8, 0.8); g.stroke(); g.restore(); }

// ---------- juice, splats, confetti ----------
export class FX {
  constructor() { this.p = []; this.splats = []; this.shake = 0; }
  burst(x, y, col, n = 24, sp = 520, o = {}) { for (let i = 0; i < n; i++) { const a = o.a !== undefined ? o.a + rand(-0.6, 0.6) : rand(0, TAU), v = rand(0.25, 1) * sp; this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 160), r: rand(4, o.r || 15), c: Array.isArray(col) ? pick(col) : col, l: rand(0.5, 1.2), g: o.g ?? 1300, sq: o.sq, q: rand(0, 6) }); } if (this.p.length > 900) this.p.splice(0, this.p.length - 900); }
  splat(x, y, col, s = 1) { this.splats.push({ x, y, c: col, s, t: 0, k: Array.from({ length: 11 }, (_, i) => [i / 11 * TAU + rand(-0.2, 0.2), rand(0.7, 1.5), rand(0.2, 0.42)]) }); if (this.splats.length > 24) this.splats.shift(); }
  confetti(n = 60) { for (let i = 0; i < n; i++) this.p.push({ x: rand(0, W), y: rand(-200, -20), vx: rand(-60, 60), vy: rand(80, 260), r: rand(8, 15), c: pick([C.tomato, C.mustard, C.pink, PAPER, '#46a03c', C.sky]), l: rand(3, 5), g: 60, sq: 1, q: rand(0, 6) }); }
  firework(x, y, col) { for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, v = rand(300, 560); this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(4, 9), c: col, l: rand(0.8, 1.5), g: 260, drag: 1.6, q: 0 }); } }
  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 60);
    for (const q of this.p) { q.vy += q.g * dt; if (q.drag) { q.vx *= 1 - q.drag * dt; q.vy *= 1 - q.drag * dt; } q.x += q.vx * dt; q.y += q.vy * dt; q.l -= dt; q.q += dt * 7; }
    this.p = this.p.filter((q) => q.l > 0 && q.y < H + 60); for (const s of this.splats) s.t += dt; this.splats = this.splats.filter((s) => s.t < 3);
  }
  draw(g) { for (const q of this.p) { g.globalAlpha = clamp(q.l * 2.5); g.fillStyle = q.c; if (q.sq) { g.save(); g.translate(q.x, q.y); g.rotate(q.q); g.fillRect(-q.r / 2, -q.r / 3 * Math.abs(Math.cos(q.q)), q.r, q.r * 0.66 * Math.abs(Math.cos(q.q)) + 1); g.restore(); } else { g.beginPath(); g.arc(q.x, q.y, q.r * clamp(q.l * 2 + 0.3), 0, TAU); g.fill(); } } g.globalAlpha = 1; }
  drawSplats(g) { for (const s of this.splats) { const k = outBack(s.t * 7) * s.s, drip = Math.max(0, s.t - 0.3) * 40; g.globalAlpha = clamp(3 - s.t); g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, 58 * k, 0, TAU); g.fill(); for (const [a, d, r] of s.k) { const x = s.x + Math.cos(a) * 66 * d * k, y = s.y + Math.sin(a) * 66 * d * k; g.beginPath(); g.ellipse(x, y + (Math.sin(a) > 0 ? drip * d : 0), 58 * r * k, 58 * r * k + (Math.sin(a) > 0 ? drip * 0.6 : 0), 0, 0, TAU); g.fill(); } } g.globalAlpha = 1; }
}
