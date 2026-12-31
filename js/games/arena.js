import { Game, hud, big, move, dash, runner, W, H, C, INK, PAPER, TAU, text, clamp, lerp, rand, rr, tag, shadow } from './base.js';
import { drawFruit } from '../fruit.js';
import { pick, shuffle, baked } from '../draw.js';
import { line } from '../copy.js';

export class Clap extends Game {
  static id = 'clap'; static title = 'Pass the Clap'; static min = 3; static music = 'game'; static bg = '#5b2346';
  static how = 'Somebody has it. Bump into a friend to give it to them. Do not be holding it when the results come in.'; static ctl = { s: 'stick', btn: 'DASH', hint: 'Run. Dash to catch or escape.' };
  init() {
    const n = this.E.length; this.s = this.size(168, 118); this.r = this.s * 0.31; this.obs = [[560, 480], [1360, 480], [960, 690], [470, 830], [1450, 830]].map(([x, y]) => ({ x, y, r: 62 }));
    this.E.forEach((e, i) => { const a = i / n * TAU; e.x = 960 + Math.cos(a) * 560; e.y = 610 + Math.sin(a) * 260; e.vx = e.vy = 0; e.imm = 0; }); this.round = 0; this.infect(1.2);
  }
  live() { return this.E.filter((e) => !e.dead); }
  infect(delay) { const L = this.live(); const k = Math.max(1, Math.floor(L.length / 5)); for (const e of L) e.has = false; const c = shuffle(L).slice(0, k); c.forEach((e) => { e.has = true; e.imm = 0.7; }); this.fuse = this.fuse0 = rand(9, 13) + delay; this.beepT = 0; this.G.say(line('clap', c[0].p.name)); }
  press(p) { const e = this.m.get(p.id); if (e && dash(e, 820)) this.G.sfx('whoosh'); }
  bot(e) { const L = this.live().filter((o) => o !== e && o.has !== e.has); if (!L.length || e.dead) return; const o = L.reduce((a, b) => (Math.hypot(a.x - e.x, a.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? a : b)); const d = Math.hypot(o.x - e.x, o.y - e.y) || 1, s = e.has ? 1 : d < 420 ? -1 : 0; let x = (o.x - e.x) / d * s, y = (o.y - e.y) / d * s; if (!e.has) { x += (960 - e.x) / 900; y += (610 - e.y) / 420; } e.p.inp.x = lerp(e.p.inp.x, x * 0.86, 0.12); e.p.inp.y = lerp(e.p.inp.y, y * 0.86, 0.12); if (d < 230 && Math.random() < 0.02) this.press(e.p); }
  update(dt) {
    for (const e of this.E) { e.fast = e.has ? 1.13 : 1; e.imm = Math.max(0, e.imm - dt); }
    if (this.endAt === undefined || this.live().length > 1) move(this.E, dt, { max: 430, grip: 7, r: this.r, bounce: 0.75, touch: (a, b, rv) => { if (rv > 60) this.G.sfx('bump'); if (a.has !== b.has) { const h = a.has ? a : b, o = a.has ? b : a; if (o.imm <= 0) { h.has = false; h.imm = 0.9; o.has = true; o.imm = 0.35; this.G.sfx('tag'); this.G.fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2 - 50, ['#9be22d', '#d8ff6b'], 16, 380); this.G.buzz(o.p, 120); } } } });
    for (const e of this.live()) { for (const o of this.obs) { const dx = e.x - o.x, dy = (e.y - o.y) * 1.25, d = Math.hypot(dx, dy) || 1, m = o.r + this.r; if (d < m) { e.x = o.x + dx / d * m; e.y = o.y + dy / d * m / 1.25; } } e.x = clamp(e.x, 90, W - 90); e.y = clamp(e.y, 270, 985); }
    if (this.endAt !== undefined) return; this.fuse -= dt; this.beepT -= dt; if (this.beepT <= 0) { this.G.sfx('beep'); this.beepT = clamp(this.fuse / 11, 0.09, 1); }
    if (this.fuse <= 0) {
      const g = this.live().filter((e) => e.has); this.G.sfx('boom'); this.G.fx.shake = 22; this.round++;
      for (const e of g) { e.dead = true; e.outAt = this.round; e.deadT = this.t; this.G.fx.burst(e.x, e.y - 70, ['#9be22d', '#d8ff6b', PAPER], 40, 700); this.out(e); }
      this.G.say(line('clapout', g[0].p.name)); if (this.live().length <= 1) this.end(2); else this.wait = 1.6;
    }
    if (this.wait > 0) { this.fuse = 9; this.wait -= dt; if (this.wait <= 0) this.infect(0); }
  }
  value(e) { return e.dead ? e.outAt : 99; }
  draw(g) {
    g.drawImage(baked('aisle', (b) => { const s = 120; for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { b.fillStyle = ((x + y) / s) % 2 ? '#7a3560' : '#6a2b52'; b.fillRect(x, y, s, s); } b.fillStyle = '#4a1b39'; b.fillRect(0, 0, W, 190); b.fillStyle = '#3a132c'; b.fillRect(0, 182, W, 12); for (let i = 0; i < 26; i++) { b.fillStyle = ['#d9566b', '#e8a33a', '#4e9d3a', '#4f8bd6', '#d9d2c0'][i % 5]; b.beginPath(); b.roundRect(20 + i * 74, 140 - (i * 37) % 26, 56, 46 + (i * 37) % 26, 8); b.fill(); } b.fillStyle = 'rgba(58,19,44,.55)'; b.fillRect(0, 0, W, 182); }), 0, 0);
    hud(g, null, { title: 'Pass the Clap', sub: `${this.live().length} still clean, allegedly` });
    const tags = this.live(); const items = [...this.obs.map((o) => ({ y: o.y, d: () => this.crate(g, o) })), ...this.live().map((e) => ({ y: e.y, d: () => this.guy(g, e) }))].sort((a, b) => a.y - b.y); items.forEach((i) => i.d()); for (const e of tags.sort((a, b) => a.y - b.y)) tag(g, e.p, e.x, e.y + 30, 27, { c: e.has ? '#9be22d' : undefined });
    for (const e of this.E) if (e.dead && this.t - e.deadT < 1.6) text(g, 'POSITIVE', e.x, e.y - 90 - (this.t - e.deadT) * 60, 62, { c: '#d8ff6b', stroke: INK, rot: -0.08 });
    // the results envelope: gets shakier, never tells you exactly when
    const u = 1 - clamp(this.fuse / this.fuse0), j = u > 0.6 ? (u - 0.6) * 26 : 0; g.save(); g.translate(W / 2 + rand(-j, j), 92 + rand(-j, j)); g.rotate(Math.sin(this.t * (4 + u * 26)) * 0.05); rr(g, -150, -52, 300, 104, 10, PAPER); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(-148, -48); g.lineTo(0, 22); g.lineTo(148, -48); g.stroke(); rr(g, -92, -2, 184, 44, 6, u > 0.7 ? C.tomato : INK); text(g, 'TEST RESULTS', 0, 21, 30, { c: '#fff' }); g.restore();
  }
  crate(g, o) { shadow(g, o.x, o.y + 34, 84, 28); rr(g, o.x - 72, o.y - 92, 144, 126, 8, '#9a5a2a'); for (let i = 0; i < 3; i++) rr(g, o.x - 66, o.y - 58 + i * 30, 132, 24, 4, '#c98244'); for (let i = 0; i < 4; i++) { g.fillStyle = '#ff8412'; g.beginPath(); g.arc(o.x - 48 + i * 32, o.y - 92 - (i % 2) * 8, 21, 0, TAU); g.fill(); g.fillStyle = '#ffc072'; g.beginPath(); g.arc(o.x - 54 + i * 32, o.y - 99 - (i % 2) * 8, 5, 0, TAU); g.fill(); } }
  guy(g, e) {
    const near = this.E.some((o) => !o.dead && o.has && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 260);
    if (e.has) { g.fillStyle = `rgba(155,226,45,${0.28 + 0.12 * Math.sin(this.t * 14)})`; g.beginPath(); g.ellipse(e.x, e.y, this.s * 0.72, this.s * 0.27, 0, 0, TAU); g.fill(); }
    runner(g, e, e.x, e.y, this.s, this.t, { face: e.has ? 'mad' : near ? 'scared' : 'idle', tintCol: e.has ? '#9be22d' : null, tintA: 0.42 + 0.14 * Math.sin(this.t * 12) });
    if (e.has) for (let i = 0; i < 4; i++) { const a = this.t * 3 + i * TAU / 4, x = e.x + Math.cos(a) * this.s * 0.55, y = e.y - this.s * 0.55 + Math.sin(a) * this.s * 0.3; crab(g, x, y, this.s / 170, this.t + i); }
  }
}
function crab(g, x, y, s, t) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round'; for (const k of [-1, 1]) { for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(k * 10, i * 4 - 2); g.lineTo(k * (22 + Math.sin(t * 20 + i) * 3), i * 7 - 2); g.stroke(); } g.beginPath(); g.moveTo(k * 10, -6); g.lineTo(k * 18, -17); g.stroke(); g.fillStyle = C.tomato; g.beginPath(); g.arc(k * 19, -20, 6, 0, TAU); g.fill(); } g.fillStyle = C.tomato; g.beginPath(); g.ellipse(0, 0, 17, 12, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 6, -8, 5, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(k * 6, -8, 2.2, 0, TAU); g.fill(); g.fillStyle = '#fff'; } g.restore(); }

export class GetOff extends Game {
  static id = 'off'; static title = 'Get Off!'; static min = 2; static music = 'game'; static bg = '#a8233f';
  static how = 'Shove everybody off the table. The table is getting smaller. Last one on top wins.'; static ctl = { s: 'stick', btn: 'SHOVE', hint: 'Steer. Shove to ram someone.' };
  init() { this.s = this.size(180, 124); this.r = this.s * 0.31; this.rounds = this.E.length <= 5 ? 2 : 1; this.rd = 1; for (const e of this.E) e.pts = 0; this.setup(); }
  setup() { const n = this.E.length; this.R = this.R0 = lerp(430, 590, clamp(n / 12)); this.rt = 0; this.order = 0; this.E.forEach((e, i) => { const a = i / n * TAU + 0.4; Object.assign(e, { x: Math.cos(a) * this.R * 0.66, y: Math.sin(a) * this.R * 0.66, vx: 0, vy: 0, dead: false, fall: 0, dx: -Math.cos(a), dy: -Math.sin(a), cd: 0 }); if (this.rd > 1) this.G.ui(e.p, GetOff.ctl); }); this.over = null; }
  live() { return this.E.filter((e) => !e.dead); }
  press(p) { const e = this.m.get(p.id); if (e && this.over === null && dash(e, 1050)) this.G.sfx('whoosh'); }
  bot(e) { if (e.dead) return; const L = this.live().filter((o) => o !== e); if (!L.length) return; const o = L.reduce((a, b) => (Math.hypot(a.x - e.x, a.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? a : b)); const c = Math.hypot(e.x, e.y) / this.R, d = Math.hypot(o.x - e.x, o.y - e.y) || 1; const x = c > 0.62 ? -e.x / this.R * 1.4 : (o.x - e.x) / d, y = c > 0.62 ? -e.y / this.R * 1.4 : (o.y - e.y) / d; e.p.inp.x = lerp(e.p.inp.x, x * 0.8, 0.1); e.p.inp.y = lerp(e.p.inp.y, y * 0.8, 0.1); if (d < 260 && c < 0.6 && Math.random() < 0.03) this.press(e.p); }
  update(dt) {
    this.rt += dt; this.R = this.R0 * (1 - 0.62 * clamp((this.rt - 5) / 34)); move(this.E, dt, { max: 330, grip: 3.6, r: this.r, bounce: 1.15, touch: (a, b, rv) => { if (rv > 90) { this.G.sfx(rv > 500 ? 'hit' : 'bump'); if (rv > 500) { this.G.fx.shake = 10; this.G.fx.burst(960 + (a.x + b.x) / 2, 600 + (a.y + b.y) / 2 * 0.6 - 50, PAPER, 10, 300); } } } });
    for (const e of this.E) { if (e.dead) { e.fall += dt; continue; } if (Math.hypot(e.x, e.y) > this.R + 12) { e.dead = true; e.fall = 0; e.vx *= 0.6; e.vy *= 0.6; e.pts += ++this.order; this.G.sfx('fall'); setTimeout(() => this.G.sfx('splash'), 450); this.G.say(line('offout', e.p.name)); this.G.buzz(e.p, 200); this.out(e); } }
    if (this.over === null && this.live().length <= 1) { this.over = 2; const w = this.live()[0]; if (w) { w.pts += ++this.order; this.w = w; } }
    if (this.over !== null) { this.over -= dt; if (this.over <= 0) { if (this.rd < this.rounds) { this.rd++; this.setup(); } else { this.over = 1; this.end(0.1); } } }
  }
  value(e) { return e.pts; }
  draw(g) {
    g.drawImage(baked('punch', (b) => { b.fillStyle = '#c22a4a'; b.fillRect(0, 0, W, H); b.fillStyle = '#d23a58'; for (let i = 0; i < 60; i++) { b.beginPath(); b.ellipse((i * 313) % W, (i * 197) % H, 60 + (i * 31) % 90, 14 + (i * 13) % 14, 0, 0, TAU); b.fill(); } for (let i = 0; i < 14; i++) { const x = (i * 467 + 120) % W, y = (i * 281 + 90) % H; b.fillStyle = 'rgba(255,240,240,.5)'; b.save(); b.translate(x, y); b.rotate(i); b.beginPath(); b.roundRect(-34, -28, 68, 56, 10); b.fill(); b.restore(); } }), 0, 0);
    const cx = 960, cy = 600, R = this.R; for (const e of this.E) if (e.dead && e.y < 0) this.faller(g, e, cx, cy);
    g.fillStyle = 'rgba(60,5,20,.35)'; g.beginPath(); g.ellipse(cx, cy + 96, R + 34, (R + 34) * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = '#7c4520'; g.beginPath(); g.ellipse(cx, cy + 44, R + 26, (R + 26) * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = '#c98244'; g.beginPath(); g.ellipse(cx, cy, R + 26, (R + 26) * 0.6, 0, 0, TAU); g.fill();
    g.strokeStyle = '#a9672f'; g.lineWidth = 5; for (const k of [0.92, 0.7, 0.45, 0.2]) { g.beginPath(); g.ellipse(cx, cy, R * k, R * k * 0.6, 0, 0, TAU); g.stroke(); } if (this.rt > 5 && Math.sin(this.t * 9) > 0) { g.strokeStyle = C.mustard; g.lineWidth = 8; g.beginPath(); g.ellipse(cx, cy, R + 22, (R + 22) * 0.6, 0, 0, TAU); g.stroke(); }
    for (const e of this.live().sort((a, b) => a.y - b.y)) { const x = cx + e.x, y = cy + e.y * 0.6, edge = Math.hypot(e.x, e.y) > R * 0.82; runner(g, e, x, y, this.s, this.t, { face: this.over !== null ? 'happy' : edge ? 'scared' : e.dash > 0 ? 'mad' : 'smug' }); } for (const e of this.live()) tag(g, e.p, cx + e.x, cy + e.y * 0.6 + 28, 27);
    for (const e of this.E) if (e.dead && e.y >= 0) this.faller(g, e, cx, cy); hud(g, null, { title: 'Get Off!', sub: this.rounds > 1 ? `Round ${this.rd} of ${this.rounds}` : `${this.live().length} on the table` }); if (this.over !== null && this.w) big(g, `${this.w.p.name} stays up`, clamp((2 - this.over) * 5), 230);
  }
  faller(g, e, cx, cy) { const t = e.fall; if (t > 0.9) return; drawFruit(g, { kind: e.p.fruit, x: cx + e.x + e.vx * t * 0.5, y: cy + e.y * 0.6 + e.vy * t * 0.3 - 120 * t + 620 * t * t, s: this.s * (1 - t * 0.35), rot: t * 5, face: 'ooh', t: this.t, seed: e.seed, arms: [-90, -60, 90, -60] }); if (t > 0.45 && !e.spl) { e.spl = 1; this.G.fx.burst(cx + e.x + e.vx * 0.25, cy + e.y * 0.6 + 100, ['#ff8fa8', '#ffd0da'], 26, 480); } if (t < 0.1) e.spl = 0; }
}
