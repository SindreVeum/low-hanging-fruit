import { W, H, C, INK, PAPER, TAU, text, clamp, lerp, rand, rr, tag, shadow } from '../draw.js';
import { drawFruit, FRUITS } from '../fruit.js';

export class Game {
  constructor(G, ps) { this.G = G; this.ps = ps; this.t = 0; this.done = false; this.E = ps.map((p, i) => ({ p, i, seed: i * 1.37 })); this.m = new Map(this.E.map((e) => [e.p.id, e])); this.init(); }
  init() {} press() {} release() {} input() {} bot() {} update() {} draw() {}
  size(max, min) { return lerp(max, min, clamp((this.ps.length - 4) / 12)); }
  // [entry, value] pairs, best first. Equal values share a place.
  rank() { return this.E.map((e) => [e.p, this.value(e)]).sort((a, b) => b[1] - a[1]); }
  end(d = 1.4) { if (this.endAt === undefined) this.endAt = this.t + d; }
  tick(dt) { this.t += dt; if (this.endAt !== undefined && this.t >= this.endAt) { this.done = true; } for (const e of this.E) if (e.p.bot) this.bot(e, dt); this.update(dt); }
  out(e) { this.G.ui(e.p, { s: 'ghost', big: 'You are out', small: 'Throw fruit at the ones who are not.' }); }
}
export function hud(g, left, o = {}) {
  if (left != null) { const s = Math.max(0, Math.ceil(left)); g.save(); g.translate(W / 2, 74); if (s <= 5) { const k = 1 + 0.12 * (left % 1); g.scale(k, k); } g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.fill(); g.fillStyle = s <= 5 ? C.tomato : PAPER; g.beginPath(); g.arc(0, 0, 48, 0, TAU); g.fill(); text(g, s, 0, 3, 58, { c: s <= 5 ? '#fff' : INK }); g.restore(); }
  if (o.title) text(g, o.title, 60, 74, 54, { show: 1, align: 'left', c: PAPER });
  if (o.sub) text(g, o.sub, W - 60, 74, 40, { align: 'right', c: PAPER });
}
export function big(g, s, k, y = 470, c = PAPER) { if (k <= 0) return; g.save(); g.translate(W / 2, y); g.scale(k, k); text(g, s, 0, 0, 170, { show: 1, c, stroke: INK, sw: 34, max: 1700 }); g.restore(); }

// Shared top-down body physics for the running-about games
export function move(E, dt, o) {
  for (const e of E) {
    if (e.dead) continue; let { x, y } = e.p.inp; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    const max = o.max * (e.fast || 1); e.vx += (x * max - e.vx) * Math.min(1, o.grip * dt); e.vy += (y * max - e.vy) * Math.min(1, o.grip * dt);
    if (e.dash > 0) { e.dash -= dt; } e.cd = Math.max(0, (e.cd || 0) - dt); if (m > 0.2) { e.dx = x / Math.min(1, m); e.dy = y / Math.min(1, m); }
    e.x += e.vx * dt; e.y += e.vy * dt; e.walk = (e.walk || 0) + Math.hypot(e.vx, e.vy) * dt * 0.035;
  }
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const a = E[i], b = E[j]; if (a.dead || b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, min = o.r * 2;
    if (d < min) { const nx = dx / d, ny = dy / d, pen = (min - d) / 2; a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen;
      const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv > 0) { const k = rv * o.bounce; a.vx -= nx * k * (a.dash > 0 ? 0.35 : 1); a.vy -= ny * k * (a.dash > 0 ? 0.35 : 1); b.vx += nx * k * (b.dash > 0 ? 0.35 : 1); b.vy += ny * k * (b.dash > 0 ? 0.35 : 1); } o.touch?.(a, b, rv); }
  }
}
export function dash(e, power) { if (e.dead || (e.cd || 0) > 0) return false; const m = Math.hypot(e.dx || 0, e.dy || 0); if (!m) { e.dx = 1; e.dy = 0; } e.vx += (e.dx / (m || 1)) * power; e.vy += (e.dy / (m || 1)) * power; e.dash = 0.28; e.cd = 1.3; return true; }
export function runner(g, e, x, y, s, t, o = {}) { shadow(g, x, y, s * 0.36, s * 0.11); const sp = Math.hypot(e.vx || 0, e.vy || 0); drawFruit(g, { kind: e.p.fruit, x, y, s, t, seed: e.seed, walk: sp > 30 ? e.walk : null, flip: (e.vx || 0) < -20, rot: clamp((e.vx || 0) / 2600, -0.25, 0.25), look: [0.5, 0], sx: e.dash > 0 ? 1.18 : 1, sy: e.dash > 0 ? 0.86 : 1, ...o }); }
export { W, H, C, INK, PAPER, TAU, text, clamp, lerp, rand, rr, tag, shadow, drawFruit, FRUITS };
