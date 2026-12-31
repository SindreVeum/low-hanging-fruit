import { W, H, C, INK, PAPER, TAU, text, clamp, lerp, rand, rr, tag, shadow, drawFruit, FRUITS, big } from './base.js';
import { baked, slice, outBack, para } from '../draw.js';
import { drawHalf } from '../fruit.js';
import { line } from '../copy.js';

// Cocktail swords on a bar top. One stick, one button.
// Stick left/right walks, stick up/down sets sword height. STAB lunges at that height.
// If their sword is resting at the height you stab, they block and you stagger.
// Best of three. A first-timer gets a warm-up where nothing counts: warm -> ready -> fight -> rest -> ready ...
const IDLE = 0, WIND = 1, LUNGE = 2, REC = 3, STAG = 4, HURT = 5, FALL = 6, KO = 7, NEED = 2, REACH = 365; // centre to centre, matches where the drawn blade ends
export class Duel {
  static ctl = { s: 'stick', btn: 'STAB', duel: 1, hint: 'Same height blocks. Different height hits.' };
  constructor(G, a, b, o = {}) {
    this.G = G; this.t = 0; this.done = false; this.final = !!o.final; this.edge = o.final ? o.edge : null; this.floor = 850; this.slow = 0; this.stop = 0; this.round = 1; this.say = -9;
    this.F = [a, b].map((p, i) => ({ p, i, wins: 0, walk: 0, bT: 0, bh: 0, bx: 0, did: o.knows?.[i] ? { walk: 1, up: 1, down: 1, stab: 1 } : {}, wt: 0 }));
    G.ui(a, Duel.ctl); G.ui(b, Duel.ctl); this.reset(); this.phase = o.warm ? 'warm' : 'ready'; this.pt = 0;
  }
  reset() { // fresh bar, fresh fruit
    this.L = 230; this.R = 1690; this.rt = 0; this.crumb = 0; this.crumbs = []; const lives = this.final ? 3 : 2;
    for (const f of this.F) { const max = lives + (this.edge === f.p && this.round === 1 ? 1 : 0); Object.assign(f, { x: f.i ? 1290 : 630, vx: 0, dir: f.i ? -1 : 1, h: 0, hy: 0, st: IDLE, sT: 0, hp: max, max, inv: 0, y: 0, vy: 0, gone: false, ko: 0 }); }
  }
  start() { this.reset(); this.phase = 'ready'; this.pt = 0; this.G.sfx('count'); }
  get live() { return this.phase === 'fight' || this.phase === 'warm'; }
  press(p) { const f = this.F.find((q) => q.p === p); if (!f || this.over || !this.live || f.st !== IDLE) return; f.did.stab = 1; f.st = WIND; f.sT = 0.07; f.ah = f.h; this.G.sfx('whoosh'); }
  release() {} input() {}
  bot(f, o, dt) { // decent, not perfect: reads the other sword with a delay, sometimes panics
    f.bT -= dt; if (f.bT <= 0) { f.bT = rand(0.14, 0.4); const d = Math.abs(o.x - f.x); f.bh = Math.random() < 0.62 ? o.h : Math.round(rand(-1.4, 1.4)); f.bx = d > 440 ? 1 : d < 290 ? -0.7 : rand(-0.9, 1); if (d < 440 && (o.h !== f.h || o.st === STAG) && Math.random() < 0.5) this.press(f.p); const edge = f.dir > 0 ? f.x - this.L : this.R - f.x; if (edge < 200) f.bx = 1; } f.p.inp.x = f.bx * f.dir; f.p.inp.y = f.bh * 0.9;
  }
  tick(rdt) {
    let dt = rdt; if (this.stop > 0) { this.stop -= rdt; return; } if (this.slow > 0) { this.slow -= rdt; dt *= 0.25; } this.t += dt; const [a, b] = this.F;
    if (this.over) { this.over += rdt; this.lp && this.halves(dt); if (this.over > 3.4) this.done = true; if (this.over > 0.3 && this.lp) return; }
    this.pt += dt; if (this.phase === 'fight') this.rt += dt;
    if (this.phase === 'warm') { const all = this.F.every((f) => f.did.walk && f.did.up && f.did.down && f.did.stab); if (all) this.ok = (this.ok || 0) + dt; if (this.ok > 1 || this.pt > 14) this.start(); }
    else if (this.phase === 'ready' && this.pt > 1.7) { this.phase = 'fight'; this.pt = 0; this.G.sfx('go'); }
    else if (this.phase === 'rest' && this.pt > 2.8) { this.round++; this.start(); }
    if (this.rt > 16 && this.phase === 'fight' && !this.over) { this.crumb -= dt; if (this.crumb <= 0) { this.crumb = 3.5; const cut = 85; if (this.R - this.L > 100) { // never stops, so a duel between two abandoned phones still ends
      for (const x of [this.L, this.R - cut]) for (let i = 0; i < 4; i++) this.crumbs.push({ x: x + i * 22, y: this.floor, vy: rand(-100, 60), r: rand(-3, 3), t: 0 }); this.L += cut; this.R -= cut; this.G.sfx('boom'); this.G.fx.shake = 14; } } }
    for (const c of this.crumbs) { c.t += dt; c.vy += 1700 * dt; c.y += c.vy * dt; } this.crumbs = this.crumbs.filter((c) => c.y < H + 80);
    for (const f of this.F) {
      if (f.gone) continue; const o = f.i ? a : b; if (f.p.bot && !this.over) { this.bot(f, o, dt); if (this.phase === 'warm') ['walk', 'up', 'down', 'stab'].forEach((k, i) => { if (this.pt > 1.2 + f.i * 0.4 + i * 0.7) f.did[k] = 1; }); } const ix = clamp(f.p.inp.x, -1, 1), iy = clamp(f.p.inp.y, -1, 1); f.inv = Math.max(0, f.inv - dt);
      if (f.st === FALL) { f.vy += 2600 * dt; f.y += f.vy * dt; f.x += f.vx * dt; if (f.y > 420) this.land(f, o); continue; }
      if (f.st === KO) { f.ko += dt; f.vx *= Math.exp(-dt * 5); f.x += f.vx * dt; if (f.x < this.L - 14 || f.x > this.R + 14) { f.st = FALL; f.vy = -200; } continue; }
      if (this.phase === 'warm') { if (Math.abs(ix) > 0.5) { f.wt += dt; if (f.wt > 0.3) f.did.walk = 1; } if (iy < -0.42) f.did.up = 1; if (iy > 0.42) f.did.down = 1; }
      f.dir = o.x > f.x ? 1 : -1; if (f.st === IDLE) f.h = iy < -0.42 ? -1 : iy > 0.42 ? 1 : 0; f.hy = lerp(f.hy, f.h, 1 - Math.exp(-dt * 26));
      f.sT -= dt; let want = 0; if (f.st === IDLE) { const back = Math.sign(ix) !== f.dir; want = this.live && Math.abs(ix) > 0.18 ? ix * (back ? 390 : 470) : 0; }
      else if (f.sT <= 0) { if (f.st === WIND) { f.st = LUNGE; f.sT = 0.15; f.vx = f.dir * 900; f.hit = false; } else if (f.st === LUNGE) { f.st = REC; f.sT = 0.24; } else f.st = IDLE; }
      const grip = f.st === IDLE ? 14 : f.st === LUNGE ? 1 : 6; f.vx += (want - f.vx) * Math.min(1, grip * dt); f.x += f.vx * dt; f.walk += Math.abs(f.vx) * dt * 0.034;
      if (f.x < this.L - 14 || f.x > this.R + 14) { f.st = FALL; f.vy = -260; f.vx *= 0.5; this.G.sfx('fall'); this.G.buzz(f.p, 300); }
    }
    if (a.st < FALL && b.st < FALL) { const d = Math.abs(a.x - b.x); if (d < 212) { const k = (212 - d) / 2, s = a.x < b.x ? 1 : -1; a.x -= s * k; b.x += s * k; } }
    if (!this.over && this.live) this.fight(a, b);
  }
  fight(a, b) {
    if (a.st === LUNGE && b.st === LUNGE && !a.hit && !b.hit && Math.abs(a.x - b.x) < REACH + 150 && a.ah === b.ah) { a.hit = b.hit = true; this.clang(a, b, 620); a.st = b.st = STAG; a.sT = b.sT = 0.3; return; }
    for (const [f, o] of [[a, b], [b, a]]) {
      if (f.st !== LUNGE || f.hit || o.st === FALL || o.inv > 0 || Math.abs(f.x - o.x) > REACH) continue; f.hit = true;
      if (o.st === IDLE && o.h === f.ah) { this.clang(f, o, 0); f.st = STAG; f.sT = 0.52; f.vx = -f.dir * 620; o.vx = f.dir * 210; this.G.buzz(f.p, 80); this.G.buzz(o.p, 40); }
      else this.wound(o, f, f.dir * 980);
    }
  }
  clang(a, b, kb) { this.G.sfx('clang'); this.stop = 0.05; this.G.fx.burst((a.x + b.x) / 2, this.floor - 190 + a.h * 74, ['#fff', C.mustard], 14, 480, { r: 8 }); if (kb) { a.vx = -a.dir * kb; b.vx = -b.dir * kb; } this.G.fx.shake = 6; if (this.t - this.say > 9) { this.say = this.t; this.G.say(line('clash')); } }
  wound(o, f, kb) {
    if (this.phase === 'warm') { o.inv = 0.7; o.st = HURT; o.sT = 0.3; o.vx = kb * 0.7; this.G.sfx('hit'); this.G.fx.burst(o.x, this.floor - 170 + (f?.ah || 0) * 60, ['#fff', C.mustard], 12, 420, { r: 8 }); this.G.buzz(o.p, 60); return; }
    o.hp--; o.inv = 1.1; o.st = HURT; o.sT = 0.34; o.vx = kb; const c = FRUITS[o.p.fruit]; this.G.sfx('hit'); this.G.sfx('splat'); this.G.fx.shake = 16; this.stop = 0.09; this.G.fx.burst(o.x, this.floor - 170 + (f?.ah || 0) * 60, [c.c, c.l, c.d], 34, 760, { a: kb > 0 ? 0 : Math.PI }); this.G.buzz(o.p, 220); if (o.hp <= 0) this.kill(o, f); else if (this.t - this.say > 5) { this.say = this.t; this.G.say(line('hit')); } }
  land(f, o) { if (!this.live || this.over) f.gone = true; this.G.sfx('splash'); this.G.fx.burst(f.x, H - 20, ['#ff8fa8', '#ffd0da', '#d23a58'], 40, 900, { a: -Math.PI / 2 }); if (f.gone) return; if (this.phase === 'fight') { f.hp--; if (f.hp <= 0) { f.gone = true; this.kill(f, o, true); return; } this.G.say(line('ringout', f.p.name)); } const mid = (this.L + this.R) / 2; Object.assign(f, { st: IDLE, y: 0, vy: 0, vx: 0, inv: 1.4, x: clamp(o.x > mid ? this.L + 130 : this.R - 130, this.L + 60, this.R - 60) }); }
  kill(l, w, drown) {
    if (this.over || this.phase !== 'fight') return; w.wins++;
    if (w.wins < NEED) { this.phase = 'rest'; this.pt = 0; this.rw = w; l.hp = 0; if (!drown) { l.st = KO; l.ko = 0; } this.slow = 0.7; this.G.sfx('boom'); this.G.buzz(l.p, 300); this.G.buzz(w.p, 60); return; }
    this.phase = 'end'; this.over = 0.001; this.loser = l.p; this.winner = w.p; this.G.sfx('boom'); this.slow = drown ? 0 : 1.1; l.hp = 0; if (!drown) { this.lp = [{ s: -1, x: l.x, y: this.floor - 140, vx: w.dir * 130, vy: -560, r: 0, w: -w.dir * 1.6 }, { s: 1, x: l.x, y: this.floor - 110, vx: w.dir * 330, vy: -330, r: 0, w: w.dir * 2.4 }]; const c = FRUITS[l.p.fruit]; this.G.fx.burst(l.x, this.floor - 140, [c.c, c.l, c.d], 90, 1100); this.G.fx.splat(clamp(l.x + w.dir * 260, 200, 1700), 660, c.c, 1.9); } this.G.ui(w.p, { s: 'msg', big: 'You live', small: 'Wipe your sword.', good: 1 }); this.G.ui(l.p, { s: 'msg', big: 'You have been juiced', small: 'Report to the blender.' }); }
  // The host decides. Same ending as a real win, so everything after it just carries on.
  force(p) { const w = this.F.find((f) => f.p === p), l = this.F.find((f) => f.p !== p); if (!w || this.over) return; w.wins = NEED - 1; this.phase = 'fight'; this.stop = 0; this.kill(l, w); }
  halves(dt) { for (const q of this.lp) { q.vy += 1300 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.w * dt; if (q.y > this.floor - 40 && q.x > this.L && q.x < this.R) { q.y = this.floor - 40; q.vy *= -0.3; q.vx *= 0.7; q.w *= 0.5; } } }
  draw(g) {
    back(g);
    g.fillStyle = '#c22a4a'; g.fillRect(0, 1010, W, 80); g.fillStyle = '#d23a58'; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(i * 180 + 20, 1012 + Math.sin(this.t * 2.4 + i) * 6, 110, 14, 0, 0, TAU); g.fill(); }
    for (const f of this.F) if (f.st === FALL) this.fighter(g, f); const w = this.R - this.L; rr(g, this.L - 40, this.floor - 4, w + 80, 44, 10, '#c98244'); rr(g, this.L - 40, this.floor - 4, w + 80, 12, 6, '#e0a266'); rr(g, this.L - 10, this.floor + 38, w + 20, 200, 0, '#7c4520'); g.fillStyle = '#6a3a1a'; for (let x = this.L + 20; x < this.R - 40; x += 130) g.fillRect(x, this.floor + 62, 96, 120); for (const c of this.crumbs) { g.save(); g.translate(c.x, c.y); g.rotate(c.r * c.t); rr(g, -14, -14, 28, 28, 4, '#c98244'); g.restore(); }
    for (const f of [...this.F].sort((p, q) => (p.st === LUNGE) - (q.st === LUNGE))) if (f.st !== FALL && !(this.lp && f.p === this.loser) && !(this.over && f.p === this.loser)) this.fighter(g, f); if (this.lp) for (const q of this.lp) drawHalf(g, this.loser.fruit, q.s, q.x, q.y, 260, q.r);
    this.F.forEach((f, i) => { const s = i ? -1 : 1, x = i ? W - 70 : 70; const n = f.p.name; g.save(); g.translate(x, 66); g.font = '800 condensed 56px Archivo'; const tw = Math.min(520, g.measureText(n).width) + 50; rr(g, s > 0 ? -16 : -tw + 16, -42, tw, 84, 42, INK); text(g, n, s * 10, 3, 56, { align: i ? 'right' : 'left', c: PAPER, max: 520 }); g.restore(); for (let k = 0; k < f.max; k++) slice(g, x + s * (24 + k * 84), 166, 34, k < f.hp, FRUITS[f.p.fruit].c); });
    text(g, this.final ? 'The Final Squeeze' : 'The Duel', 960, 74, 64, { show: 1, c: PAPER, stroke: INK, sw: 16 }); const warm = this.phase === 'warm', ph = this.phase; text(g, warm ? 'Warm-up' : `Round ${this.round}`, 960, 150, 46, { c: PAPER, stroke: INK, sw: 12 });
    if (!warm) this.F.forEach((f, i) => { for (let k = 0; k < NEED; k++) { const x = 960 + (i ? 1 : -1) * (138 + k * 58); g.fillStyle = INK; g.beginPath(); g.arc(x, 150, 25, 0, TAU); g.fill(); g.fillStyle = k < f.wins ? C.mustard : '#6d4a50'; g.beginPath(); g.arc(x, 150, 18, 0, TAU); g.fill(); if (k < f.wins) tick(g, x, 150, 1); } });
    if (warm) { text(g, 'Try your phone. Hits do not count yet.', 960, 268, 56, { show: 1, c: C.mustard, stroke: INK, sw: 16, max: 940 }); this.F.forEach((f, i) => STEPS.forEach(([k, l], j) => { const y = 252 + j * 66, w = 372, x = i ? W - 70 - w : 70, on = f.did[k]; rr(g, x, y, w, 56, 28, on ? '#2f7d3a' : INK); g.fillStyle = on ? PAPER : '#6d4a50'; g.beginPath(); g.arc(x + 30, y + 28, 17, 0, TAU); g.fill(); if (on) tick(g, x + 30, y + 28, 1); text(g, l, x + 60, y + 30, 36, { align: 'left', c: PAPER, max: w - 80 }); })); }
    else if (!this.over && ph !== 'rest') text(g, 'Stick sideways walks. Stick up and down moves your sword. Same height blocks.', 960, 962, 40, { c: PAPER, stroke: INK, sw: 10 });
    if (ph === 'ready') big(g, `Round ${this.round}`, outBack(this.pt * 3.5), 430); if (ph === 'fight' && this.rt < 0.7) big(g, 'Fight!', outBack(this.rt * 6), 430, C.mustard);
    if (ph === 'rest' && this.pt > 0.25) { big(g, `${this.rw.p.name} takes round ${this.round}`, outBack((this.pt - 0.25) * 3), 320); text(g, `${this.F[0].wins} : ${this.F[1].wins}`, 960, 462, 110, { show: 1, c: C.mustard, stroke: INK, sw: 26 }); }
    if (ph === 'fight' && this.rt > 14.5 && this.rt < 18.5) text(g, 'The bar is collapsing', 960, 250, 70, { show: 1, c: C.mustard, stroke: INK, sw: 18 }); if (this.over > 0.7) big(g, this.lp ? 'Sliced!' : 'Drowned!', outBack((this.over - 0.7) * 3), 420);
  }
  fighter(g, f) {
    const s = 270, y = this.floor + f.y, blink = f.inv > 0 && Math.sin(this.t * 40) > 0.2 && f.st !== HURT; if (f.st !== FALL) shadow(g, f.x, y + 4, 86, 16); if (blink) g.globalAlpha = 0.45; const k = f.st === LUNGE ? 1 : f.st === WIND ? -0.35 : f.st === REC ? clamp(f.sT / 0.24) : 0, hx = 92 + k * 58, hy = (f.st === STAG ? -96 : 18 + f.hy * 62); const st = f.st;
    drawFruit(g, { kind: f.p.fruit, x: f.x, y, s, t: this.t, seed: f.i, flip: f.dir < 0, walk: Math.abs(f.vx) > 50 && st === IDLE ? f.walk : null, rot: f.dir * (st === KO ? -1.45 * outBack(f.ko * 3) : st === FALL ? f.y / 160 : k > 0 ? k * 0.2 : st === HURT ? -0.35 : st === STAG ? -0.24 : 0), sx: st === LUNGE ? 1.08 : 1, sy: st === LUNGE ? 0.94 : 1, face: (this.over && f.p === this.winner) || (this.phase === 'rest' && f === this.rw) ? 'smug' : st === HURT || st >= FALL ? 'dead' : st === STAG ? 'scared' : f.hp === 1 ? 'scared' : 'mad', look: [0.7, f.h * 0.4], arms: [-96, -6 - f.hy * 14, hx, hy], hold: st === KO ? null : (q) => sword(q, FRUITS[f.p.fruit].d, st === STAG ? -1.2 : f.hy * 0.16) }); g.globalAlpha = 1;
  }
}
const STEPS = [['walk', 'Stick sideways: walk'], ['up', 'Stick up: sword high'], ['down', 'Stick down: sword low'], ['stab', 'STAB button: lunge']];
function tick(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-8, 1); g.lineTo(-2, 8); g.lineTo(9, -7); g.stroke(); g.restore(); }
function back(g) { g.drawImage(baked('bar', (b) => { b.fillStyle = '#7a1f2e'; b.fillRect(0, 0, W, H); b.fillStyle = '#8c2838'; for (let y = 0; y < 760; y += 86) for (let x = (y / 86 % 2) * 60 - 60; x < W; x += 120) { b.beginPath(); b.ellipse(x + 60, y + 43, 40, 34, 0, 0, TAU); b.fill(); } b.fillStyle = '#4a1019'; b.fillRect(0, 300, W, 20); b.fillRect(0, 560, W, 20); const cs = ['#2f7d5a', '#c98244', '#3f6fb0', '#d6a62c', '#a34d7c', '#d9d2c0']; for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) { const h = 100 + (i * 47 + r * 31) % 80, x = 20 + i * 80; b.fillStyle = cs[(i * 5 + r * 2) % 6]; b.beginPath(); b.roundRect(x, 300 + r * 260 - h, 50, h, [16, 16, 3, 3]); b.fill(); b.fillRect(x + 16, 300 + r * 260 - h - 34, 18, 40); b.fillStyle = 'rgba(255,246,230,.75)'; b.fillRect(x + 6, 300 + r * 260 - h * 0.6, 38, 34); } b.fillStyle = 'rgba(74,16,25,.5)'; b.fillRect(0, 0, W, H); }), 0, 0); }

// The lesson before the first duel of the night. You are always the fruit on the left.
export function duelHow(g, t, a, b, final) {
  back(g); text(g, 'How to duel', 960, 100, 120, { show: 1, c: PAPER, stroke: INK, sw: 26 });
  const S4 = [0, -1, 0, 1], i2 = Math.floor(t / 0.9) % 4, h2 = lerp(S4[(i2 + 3) % 4], S4[i2], clamp((t % 0.9) * 7)), c = (t % 2.4), go = c > 0.9, lunge = c > 0.97 && c < 1.2, after = c >= 0.97 && c < 1.7, up = Math.floor(t / 2.4) % 2 ? 1 : -1;
  const F = (p, i, o) => ({ p, i, x: 0, y: 0, dir: i ? -1 : 1, h: 0, hy: 0, st: IDLE, sT: 0.24, vx: 0, walk: 0, inv: 0, hp: 2, ko: 0, ...o });
  const demos = [
    ['Walk', 'Stick left and right', [F(a, 0, { x: Math.sin(t * 2) * 90 - 60, vx: Math.cos(t * 2) * 300, walk: t * 9 })], () => ctlStick(g, Math.cos(t * 2), 0)],
    ['Move your sword', 'Stick up and down', [F(a, 0, { x: -40, h: S4[i2], hy: h2 })], () => ctlStick(g, 0, h2)],
    ['Hit', 'STAB while their sword is at another height', [F(a, 0, { x: -190 + (lunge ? 60 : 0), h: up, hy: up, st: lunge ? LUNGE : go && !after ? WIND : IDLE }), F(b, 1, { x: 180 + (after ? 14 : 0), h: 0, hy: 0, st: after ? HURT : IDLE })], () => ctlStab(g, c > 0.85 && c < 1.15), 'hit!'],
    ['Block', 'Keep your sword at the same height as theirs', [F(a, 0, { x: -190, h: up, hy: up }), F(b, 1, { x: 190 - (lunge ? 60 : 0), h: up, hy: up, st: lunge ? LUNGE : after ? STAG : go ? WIND : IDLE })], () => ctlStick(g, 0, up), 'blocked!'],
  ];
  demos.forEach(([h, s, fs, ctl, pop], i) => { const x = 279 + i * 454, k = outBack((t - i * 0.18) * 2.6); if (k <= 0) return; g.save(); g.translate(x, 550); g.scale(k, k); rr(g, -215, -345, 430, 690, 30, PAPER); rr(g, -201, -178, 402, 300, 20, '#f0d9b5'); text(g, h, 0, -298, 54, { show: 1, max: 390 }); para(g, s, 0, -226, 33, 390, { w: 700, lh: 1.05 });
    g.save(); g.beginPath(); g.roundRect(-201, -178, 402, 300, 20); g.clip(); rr(g, -201, 86, 402, 40, 0, '#c98244'); g.translate(0, 88); g.scale(0.62, 0.62); for (const f of fs) Duel.prototype.fighter.call({ floor: 0, t }, g, f); g.restore(); if (pop && after) text(g, pop, 0, -130, 64, { show: 1, c: i === 2 ? C.tomato : C.leaf, stroke: PAPER, sw: 14, rot: -0.06 }); g.translate(0, 236); ctl(); g.restore(); });
  rr(g, 90, 932, 1740, 100, 50, C.mustard); text(g, `${final ? 'Three' : 'Two'} hits lose the round. Falling off counts as a hit. Best of three rounds, loser gets blended.`, 960, 984, 48, { max: 1640 });
}
function ctlStick(g, x, y) { g.fillStyle = '#dfc9a6'; g.beginPath(); g.arc(0, 0, 78, 0, TAU); g.fill(); g.fillStyle = '#a98f6b'; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * TAU / 4); g.beginPath(); g.moveTo(70, 0); g.lineTo(56, -11); g.lineTo(56, 11); g.fill(); g.restore(); } g.fillStyle = INK; g.beginPath(); g.arc(x * 40, y * 40, 38, 0, TAU); g.fill(); g.fillStyle = C.tomato; g.beginPath(); g.arc(x * 40, y * 40, 28, 0, TAU); g.fill(); }
function ctlStab(g, on) { g.fillStyle = '#7c1a17'; g.beginPath(); g.arc(0, 8, 78, 0, TAU); g.fill(); g.fillStyle = on ? C.mustard : C.tomato; g.beginPath(); g.arc(0, on ? 7 : -4, 78, 0, TAU); g.fill(); text(g, 'STAB', 0, on ? 9 : -2, 44, { c: on ? INK : '#fff' }); }
function sword(g, col, rot) { // the little plastic one from your drink, scaled up
  g.save(); g.rotate(rot); g.lineJoin = 'round'; const p = new Path2D('M10-7 L112-5 L132 0 L112 5 L10 7Z'); g.strokeStyle = PAPER; g.lineWidth = 11; g.stroke(p); g.fillStyle = col; g.fill(p); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(18, -4, 92, 3); g.strokeStyle = PAPER; g.lineWidth = 15; g.beginPath(); g.arc(4, 0, 19, -1.7, 1.7); g.stroke(); g.strokeStyle = col; g.lineWidth = 8; g.beginPath(); g.arc(4, 0, 19, -1.7, 1.7); g.stroke(); g.restore();
}
