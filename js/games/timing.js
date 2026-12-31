import { Game, hud, big, W, H, C, INK, PAPER, TAU, text, clamp, lerp, rand, rr, tag, shadow, drawFruit } from './base.js';
import { baked, outBack, outExpo, planks, card } from '../draw.js';
import { FRUITS } from '../fruit.js';
import { line } from '../copy.js';

// ---------- PULL OUT ----------
export class PullOut extends Game {
  static id = 'pull'; static title = 'Pull Out'; static min = 2; static music = 'game'; static bg = '#1c5f86';
  static how = 'You are in a trolley heading for the edge. Tap to bail out. Latest one out wins. Too late is a whole other conversation.'; static ctl = { s: 'hold', label: 'PULL OUT', sub: 'One tap. Get the timing right.', tap: 1 };
  init() { this.rd = 0; for (const e of this.E) e.pts = 0; this.X0 = 190; this.XE = 1530; this.next(); }
  next() {
    this.rd++; this.rt = -1.6; this.phase = 'ride'; const v = rand(230, 330), a = rand(150, 330); this.kick = this.rd === 3 ? rand(1.0, 1.5) : null; this.v = v; this.a = a; this.fog = this.rd === 2;
    for (const e of this.E) { e.at = null; e.fell = false; e.botAt = this.XE - rand(-40, 260) * (Math.random() < 0.85 ? 1 : 0.2); if (this.rd > 1) this.G.ui(e.p, PullOut.ctl); } if (this.rd === 1) this.G.say(line('pull'));
  }
  // Everyone's trolley follows one shared curve, so a press is judged purely on when it happened.
  pos(t) { if (t <= 0) return this.X0; let s = this.v * t + this.a * t * t / 2; if (this.kick && t > this.kick) s += 330 * (t - this.kick) ** 2; return this.X0 + s; }
  press(p, b, lag) { const e = this.m.get(p.id); if (!e || e.at !== null || this.phase !== 'ride' || this.rt - lag <= 0) return; const x = this.pos(this.rt - lag); if (x >= this.XE) return; e.at = x; e.atT = this.rt; this.G.sfx('pop'); this.G.ui(p, { s: 'msg', big: 'You are out', small: 'Now act like it was on purpose.' }); }
  bot(e) { if (this.phase === 'ride' && e.at === null && this.pos(this.rt) >= e.botAt && this.pos(this.rt) < this.XE) this.press(e.p, 'a', 0); }
  update(dt) {
    this.rt += dt; if (this.phase === 'ride') {
      const x = this.pos(this.rt); if (this.rt > 0 && Math.floor(this.rt * 9) !== this.lt) { this.lt = Math.floor(this.rt * 9); this.G.sfx('tick'); }
      if (x > this.XE + 60) { // a short grace so a press still in flight from a phone counts at the time it was made
        for (const e of this.E) if (e.at === null) { e.fell = true; this.G.buzz(e.p, 300); this.G.ui(e.p, { s: 'msg', big: 'Too late', small: 'Congratulations to the family.' }); }
        this.phase = 'show'; this.st = 0; this.fallT = this.rt; this.G.sfx('fall'); setTimeout(() => { this.G.sfx('splash'); this.G.fx.shake = 12; for (let i = 0; i < 5; i++) this.G.fx.burst(1660 + i * 50, 960, ['#ff8fa8', '#ffd0da', '#d23a58'], 14, 700, { a: -Math.PI / 2 }); }, 620);
        const ok = this.E.filter((e) => !e.fell).sort((a, b) => b.at - a.at); for (const e of ok) e.pts += Math.max(5, 100 - (this.XE - e.at) / 7); const bad = this.E.filter((e) => e.fell);
        setTimeout(() => this.G.say(ok[0] && (Math.random() < 0.6 || !bad[0]) ? line('pullwin', ok[0].p.name) : bad[0] ? line('pullfail', bad[0].p.name) : ''), 900); this.best = ok[0];
      }
    } else { this.st += dt; if (this.st > 4.2 && this.endAt === undefined) { if (this.rd < 3) this.next(); else this.end(0.1); } }
  }
  value(e) { return Math.round(e.pts * 10) / 10; }
  draw(g) {
    const n = this.E.length, top = 250, gap = Math.min(120, 660 / n), s = clamp(gap * 1.5, 74, 160), y0 = top + (680 - gap * (n - 1)) / 2 + 40, XE = this.XE;
    g.fillStyle = '#1c5f86'; g.fillRect(0, 0, W, H); g.fillStyle = '#174e6f'; for (let i = 0; i < 9; i++) g.fillRect(i * 230 - 20, 150 + (i * 83) % 110, 150, H); g.fillStyle = '#ffd66b'; for (let i = 0; i < 40; i++) g.fillRect(i * 230 % W + 20 + (i * 37) % 90, 190 + (i * 61) % 240, 14, 20);
    g.fillStyle = '#c22a4a'; g.beginPath(); g.ellipse(1790, 1010, 330, 90, 0, 0, TAU); g.fill(); g.fillStyle = '#d23a58'; g.beginPath(); g.ellipse(1790, 1000, 300, 70, 0, 0, TAU); g.fill();
    const yt = y0 - gap * 0.75 - 20; g.fillStyle = '#5c6b75'; g.fillRect(0, yt, XE, H); g.fillStyle = '#78909c'; g.fillRect(0, yt, XE, y0 + gap * (n - 1) + 40 - yt); g.fillStyle = C.mustard; for (let y = yt; y < y0 + gap * (n - 1) + 40; y += 44) { g.fillStyle = Math.round((y - yt) / 44) % 2 ? INK : C.mustard; g.fillRect(XE - 22, y, 22, 44); }
    const x = this.pos(this.rt); this.E.forEach((e, i) => {
      const y = y0 + i * gap; g.fillStyle = 'rgba(255,246,230,.16)'; g.fillRect(this.X0 - 60, y + 2, XE - this.X0 + 20, 3); const cartX = e.at === null || x < XE + 900 ? x : null;
      const fallY = x > XE ? 0.0016 * (x - XE) ** 2 : 0; if (this.phase === 'ride' || (cartX && fallY < 900)) this.cart(g, cartX, y + fallY, s, fallY ? 0.5 * clamp(fallY / 200) : 0);
      if (e.at === null) { if (fallY < 800) drawFruit(g, { kind: e.p.fruit, x: x, y: y - s * 0.17 + fallY, s, t: this.t, seed: e.seed, limbs: true, rot: fallY ? clamp(fallY / 300) : 0.04 * Math.sin(this.t * 20), face: x > XE - 420 ? (x > XE ? 'ooh' : 'scared') : 'smug', arms: [-80, -70, 80, -70] }); }
      else { const k = clamp((this.rt - e.atT) / 0.35), hop = Math.sin(k * Math.PI) * s * 0.7; shadow(g, e.at, y, s * 0.34, s * 0.08); drawFruit(g, { kind: e.p.fruit, x: e.at, y: y - hop, s, t: this.t, seed: e.seed, rot: k < 1 ? -k * TAU : 0, face: this.phase === 'show' && e === this.best ? 'smug' : 'idle' }); }
    });
    this.E.forEach((e, i) => { const y = y0 + i * gap;
      tag(g, e.p, 92, y - 12, clamp(gap * 0.36, 22, 30), { max: 165 });
      if (this.phase === 'show') { const k = outBack((this.st - 0.3 - i * 0.05) * 4); if (k > 0) { g.save(); g.translate(1676, y - s * 0.3); g.scale(k * Math.min(1, gap / 50), k * Math.min(1, gap / 50)); rr(g, -74, -23, 148, 46, 8, e === this.best ? C.mustard : e.fell ? C.tomato : PAPER); text(g, e.fell ? 'too late' : `${((XE - e.at) / 6).toFixed(1)} cm`, 0, 1, 32, { c: e.fell ? '#fff' : INK }); g.restore(); } }
    });
    if (this.fog && this.phase === 'ride') { g.fillStyle = '#e8eef0'; for (let i = 0; i < 26; i++) { const px = 1010 + (i * 97) % 480, py = yt + (i * 149) % (H - yt); g.beginPath(); g.arc(px + Math.sin(this.t + i) * 14, py, 96, 0, TAU); g.fill(); } g.fillRect(1010, yt - 40, 470, H); text(g, 'steam', 1245, yt + 200, 60, { show: 1, c: '#9fb2ba' }); }
    hud(g, null, { title: 'Pull Out', sub: `Round ${this.rd} of 3` }); if (this.rt < 0) big(g, ['Go!', 'Steady', 'Ready'][Math.min(2, Math.ceil(-this.rt / 0.55) - 1)] || 'Go!', 1, 210); if (this.rd === 3 && this.rt < 0) text(g, 'This one has a kick', W / 2, 330, 44, { c: C.mustard });
  }
  cart(g, x, y, s, rot) { const k = s / 160; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.fillStyle = INK; for (const w of [-48, 44]) { g.beginPath(); g.arc(w, -8, 12, 0, TAU); g.fill(); } g.strokeStyle = '#dfe7ea'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-104, -112); g.lineTo(-80, -104); g.lineTo(-58, -26); g.lineTo(56, -26); g.lineTo(76, -82); g.lineTo(-74, -82); g.stroke(); g.lineWidth = 4; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * 26, -80); g.lineTo(i * 22, -28); g.stroke(); } g.restore(); }
}

// ---------- SIZE MATTERS ----------
export class SizeMatters extends Game {
  static id = 'size'; static title = 'Size Matters'; static min = 2; static music = 'muzak'; static bg = '#e88aa6';
  static how = 'Memorise the length. Hold to blow. Let go when yours matches. Be honest for once.'; static ctl = { s: 'hold', label: 'HOLD TO BLOW', sub: 'Let go when it is the right length.' };
  init() { this.rd = 0; for (const e of this.E) e.pts = 0; this.px = 34; this.next(); }
  next() { this.rd++; this.phase = 'look'; this.pt = 0; this.L = rand(4.5, 17.5); for (const e of this.E) { e.len = 0; e.on = null; e.locked = false; e.h0 = rand(0.4, 1.8); e.aim = this.L * rand(0.72, 1.28); if (this.rd > 1) this.G.ui(e.p, SizeMatters.ctl); } if (this.rd === 1) this.G.say(line('size')); }
  grow(t) { return 2.2 * t + 1.15 * t * t; } // cm: slow start, then it gets away from you
  press(p) { const e = this.m.get(p.id); if (!e || this.phase !== 'blow' || e.locked || e.on !== null) return; e.on = this.pt; this.G.sfx('toot'); }
  release(p, b, lag) { const e = this.m.get(p.id); if (!e || e.on === null || e.locked || this.phase !== 'blow') return; e.len = Math.min(20, this.grow(Math.max(0.03, this.pt - lag - e.on))); e.locked = true; this.G.sfx('tock'); this.G.ui(p, { s: 'msg', big: `${e.len.toFixed(1)} cm`, small: 'Locked in. No take-backs.' }); }
  bot(e) { if (this.phase !== 'blow') return; if (e.on === null && this.pt > e.h0) this.press(e.p); if (e.on !== null && !e.locked && e.len >= e.aim) this.release(e.p, 'a', 0); }
  update(dt) {
    this.pt += dt; if (this.phase === 'look' && this.pt > 3.4) { this.phase = 'blow'; this.pt = 0; this.G.sfx('go'); }
    else if (this.phase === 'blow') { for (const e of this.E) if (e.on !== null && !e.locked) { e.len = Math.min(20, this.grow(this.pt - e.on)); if (e.len >= 20) { e.locked = true; this.G.ui(e.p, { s: 'msg', big: '20.0 cm', small: 'In your dreams.' }); } } if (this.pt > 9 || (this.E.every((e) => e.locked) && this.pt > 1)) { for (const e of this.E) { if (e.on !== null && !e.locked) e.locked = true; e.err = Math.abs(e.len - this.L); e.pts += Math.max(0, 100 - e.err * 14); } this.phase = 'show'; this.pt = 0; this.G.sfx('ding'); const S = [...this.E].sort((a, b) => a.err - b.err); this.best = S[0]; const w = S.at(-1); this.G.say(Math.random() < 0.5 || w.err < 1 ? line('sizewin', S[0].p.name) : line('sizelose', w.p.name, w.err.toFixed(1))); } }
    else if (this.phase === 'show' && this.pt > 5) { if (this.rd < 3) this.next(); else this.end(0.1); }
  }
  value(e) { return Math.round(e.pts * 10) / 10; }
  draw(g) {
    g.fillStyle = '#e88aa6'; g.fillRect(0, 0, W, H); planks(g, 968, 112); const n = this.E.length, cols = n > 5 ? 2 : 1, rows = Math.ceil(n / cols), gap = Math.min(150, 760 / rows), y0 = 200 + (780 - gap * (rows - 1)) / 2 + 30, s = clamp(gap * 0.98, 84, 165), px = cols === 2 ? 34 : 58;
    if (this.phase === 'look') { const k = outBack(this.pt * 3); g.save(); g.translate(960, 560); g.rotate(-0.72); g.scale(k, k); const L = this.L * 34; blower(g, -L / 2, 0, L, 58, C.tomato, PAPER, 0); g.restore(); text(g, 'Remember this', 960, 200, 90, { show: 1, c: PAPER, stroke: INK, sw: 20 }); text(g, 'same scale, different angle', 960, 285, 42, { c: INK }); if (cols === 1) text(g, 'yours will look bigger up close. They always do.', 960, 920, 34, { c: PAPER }); }
    else this.E.forEach((e, i) => {
      const c = Math.floor(i / rows), r = i % rows, x = 190 + c * 900, y = y0 + r * gap, x1 = x + s * 0.36, f = FRUITS[e.p.fruit], show = this.phase === 'show';
      if (show) { const k = outExpo(this.pt * 1.5); g.strokeStyle = INK; g.lineWidth = 5; g.setLineDash([12, 10]); g.strokeRect(x1, y - s * 0.62 - 22, this.L * px * k, 44); g.setLineDash([]); }
      blower(g, x1, y - s * 0.62, e.len * px, 30, f.d, PAPER, e.on !== null && !e.locked ? this.t : 0); drawFruit(g, { kind: e.p.fruit, x, y, s, t: this.t, seed: e.seed, face: show ? (e === this.best ? 'smug' : e.err > 3 ? 'scared' : 'idle') : e.on !== null && !e.locked ? 'ooh' : e.locked ? 'smug' : 'idle', look: [0.8, 0] });
      if (show && this.pt > 0.5) { const k = outBack((this.pt - 0.5) * 4), lx = Math.min(x1 + Math.max(e.len, this.L) * px + 96, x + 800); g.save(); g.translate(lx, y - s * 0.62); g.scale(k, k); rr(g, -80, -24, 160, 48, 8, e === this.best ? C.mustard : PAPER); text(g, e.len < 0.1 ? 'nothing' : `${e.len > this.L ? '+' : '-'}${e.err.toFixed(1)} cm`, 0, 1, 32); g.restore(); }
    });
    if (this.phase !== 'look') this.E.forEach((e, i) => tag(g, e.p, 190 + Math.floor(i / rows) * 900, y0 + (i % rows) * gap + 4, clamp(gap * 0.24, 22, 27), { max: 230 }));
    hud(g, this.phase === 'blow' ? 9 - this.pt : null, { title: 'Size Matters', sub: `Round ${this.rd} of 3` }); if (this.phase === 'show') text(g, `It was ${this.L.toFixed(1)} cm`, 960, 120, 84, { show: 1, c: PAPER, stroke: INK, sw: 18 });
  }
}
export function blower(g, x, y, L, h, c1, c2, wob) { // party blower: striped paper tube, mouthpiece, curled tip
  g.save(); g.translate(x, y); if (wob) g.rotate(Math.sin(wob * 34) * 0.008); g.fillStyle = INK; rr(g, -20, -h * 0.3, 28, h * 0.6, 5, INK); if (L > 1) { g.save(); g.beginPath(); g.roundRect(0, -h / 2, L, h, [2, h / 2, h / 2, 2]); g.clip(); g.fillStyle = c1; g.fillRect(0, -h, L, h * 2); g.fillStyle = c2; for (let i = 0; i * 44 < L + 60; i++) { g.beginPath(); g.moveTo(i * 44 + 14, -h); g.lineTo(i * 44 + 32, -h); g.lineTo(i * 44 + 14, h); g.lineTo(i * 44 - 4, h); g.fill(); } g.fillStyle = 'rgba(42,18,22,.18)'; g.fillRect(0, h * 0.18, L, h); g.restore(); }
  if (L < 30 || wob) { g.strokeStyle = c1; g.lineWidth = h * 0.24; g.beginPath(); g.arc(Math.max(L, 8) - 2, h * 0.28, h * 0.3, -Math.PI / 2, Math.PI * 1.1); g.stroke(); } g.restore();
}

// ---------- POP YOUR CORK ----------
export class PopCork extends Game {
  static id = 'cork'; static title = 'Pop Your Cork'; static min = 2; static music = 'game'; static bg = '#123b3a';
  static how = 'Shake your phone to build pressure. Pop it at the last second. Go too far and it is over early. It happens.'; static ctl = { s: 'shake', label: 'POP IT', sub: 'Shake the phone. Tap to pop.' };
  init() { this.rd = 0; for (const e of this.E) e.pts = 0; this.next(); }
  next() { this.rd++; this.phase = 'shake'; this.pt = 0; this.limit = rand(74, 116); this.cam = 0; this.early = 0; for (const e of this.E) { Object.assign(e, { pr: 0, pop: null, bad: false, wob: 0, aim: this.limit * rand(0.6, 1.06), rate: rand(11, 17) }); if (this.rd > 1) this.G.ui(e.p, PopCork.ctl); } if (this.rd === 1) this.G.say(line('cork')); }
  input(p, m) { if (m.k === 'sh') this.add(this.m.get(p.id), Math.min(6, m.n || 1)); }
  add(e, n) { if (!e || this.phase !== 'shake' || e.pop !== null || this.pt < 0.4) return; e.pr += n * 2.5; e.wob = 1; if (e.pr >= this.limit) this.burst(e); }
  burst(e) { e.pop = 0; e.bad = true; e.popT = this.pt; this.G.sfx('splash'); this.G.fx.burst(e.x, 610, ['#fff', '#fff6c9', '#ffe98a'], 46, 620); this.G.buzz(e.p, 400); this.G.ui(e.p, { s: 'msg', big: 'Too soon', small: 'It happens to everyone. Mostly you.' }); if (!this.early++) this.G.say(line('corkearly', e.p.name)); }
  press(p) { const e = this.m.get(p.id); if (!e || this.phase !== 'shake' || e.pop !== null || e.pr < 6) return; e.pop = e.pr; e.popT = this.pt; this.G.sfx('pop'); this.G.fx.burst(e.x, 590, ['#fff', '#fff6c9'], 22, 700, { a: -Math.PI / 2 }); this.G.ui(p, { s: 'msg', big: 'Popped', small: 'Look up. Hope for the best.' }); }
  bot(e, dt) { if (this.phase !== 'shake' || e.pop !== null || this.pt < 0.6) return; e.pr += e.rate * dt; e.wob = 1; if (e.pr >= this.limit) this.burst(e); else if (e.pr > e.aim) this.press(e.p); }
  update(dt) {
    this.pt += dt; for (const e of this.E) { e.wob = Math.max(0, e.wob - dt * 3); if (this.phase === 'shake' && e.pop === null) e.pr = Math.max(0, e.pr - dt * 2.2); }
    if (this.phase === 'shake' && (this.pt > 13 || (this.E.every((e) => e.pop !== null) && this.pt > 1.2))) { for (const e of this.E) if (e.pop === null) { if (e.pr > 6) this.press(e.p); else e.pop = 0; } this.phase = 'fly'; this.pt = 0; const S = [...this.E].sort((a, b) => b.pop - a.pop); this.best = S[0]; this.top = Math.max(20, S[0].pop); for (const e of this.E) e.pts += e.pop / this.limit * 100; }
    if (this.phase === 'fly') { this.cam = this.top * 38 * outExpo(this.pt / 2.6); if (this.pt > 2.5 && !this.said) { this.said = 1; this.G.sfx('ding'); if (this.best.pop > 0) this.G.say(line('corkwin', this.best.p.name)); } if (this.pt > 6) { this.said = 0; if (this.rd < 3) this.next(); else this.end(0.1); } }
  }
  value(e) { return Math.round(e.pts * 10) / 10; }
  draw(g) {
    const n = this.E.length, gap = Math.min(240, 1760 / n), x0 = 960 - gap * (n - 1) / 2, k = clamp(gap / 200, 0.52, 1), cam = this.phase === 'fly' ? this.cam : 0; this.E.forEach((e, i) => { e.x = x0 + i * gap; });
    const sky = clamp(cam / 2600); g.fillStyle = '#123b3a'; g.fillRect(0, 0, W, H); if (sky > 0) { g.globalAlpha = sky; g.fillStyle = '#1b1433'; g.fillRect(0, 0, W, H); g.fillStyle = PAPER; for (let i = 0; i < 60; i++) g.fillRect((i * i * 37 + i * 331) % W, ((i * i * 53 + i * 217) + cam * 0.2) % H, 4, 4); g.globalAlpha = 1; }
    g.save(); g.translate(0, cam); g.fillStyle = '#0d2c2b'; g.fillRect(0, 130, W, 26); for (let i = 0; i < 16; i++) { g.fillStyle = ['#2a6b4a', '#6b2a3f', '#6b5a2a'][i % 3]; g.beginPath(); g.roundRect(30 + i * 120, 44 + (i % 3) * 8, 44, 92 - (i % 3) * 8, [14, 14, 4, 4]); g.fill(); } planks(g, 880, 200);
    for (const e of this.E) {
      const u = clamp(e.pr / 116), sh = e.pop === null ? e.wob * 9 + (u > 0.55 ? (u - 0.55) * 22 : 0) : 0, bx = e.x + rand(-sh, sh) + 40 * k, by = 880 + rand(-sh, sh) * 0.5; drawFruit(g, { kind: e.p.fruit, x: e.x - 38 * k, y: 884, s: 226 * k, t: this.t, seed: e.seed, face: e.bad ? 'dead' : e.pop !== null ? 'happy' : u > 0.7 ? 'scared' : u > 0.35 ? 'ooh' : 'smug', arms: [-70, 30, 78, 40] }); bottle(g, bx, by, k, FRUITS[e.p.fruit].d, e.pop === null, e.bad ? this.t : 0);
      if (e.pop === null) { const gy = 880 - 330 * k - 16, gx = e.x + 40 * k; rr(g, gx - 13, gy - 200, 26, 200, 13, INK); const h = 188 * u; rr(g, gx - 7, gy - 6 - h, 14, h, 7, u > 0.7 ? C.tomato : u > 0.45 ? C.mustard : '#7fd07b'); } tag(g, e.p, e.x, 930, clamp(30 * k + 4, 22, 32), { max: gap - 8 });
      if (e.bad) text(g, 'premature', e.x, 470 - 20 * Math.sin(this.t * 2), 40 * k + 8, { c: C.mustard, stroke: INK, rot: -0.1, max: gap });
      if (this.phase === 'fly' && !e.bad && e.pop > 0) { const y = 560 - e.pop * 38 * outExpo(this.pt / 2.6); cork(g, e.x, y, k * 1.5, this.pt * 3); if (this.pt > 2.2) { rr(g, e.x - 62, y - 92, 124, 44, 8, e === this.best ? C.mustard : PAPER); text(g, `${(e.pop / 4).toFixed(1)} m`, e.x, y - 69, 30); tag(g, e.p, e.x, y + 62, 24, { max: gap }); } }
    }
    g.restore(); hud(g, this.phase === 'shake' ? 13 - this.pt : null, { title: 'Pop Your Cork', sub: `Round ${this.rd} of 3` }); if (this.phase === 'shake' && this.pt < 2.4) big(g, 'Shake it!', outBack(this.pt * 4), 330);
  }
}
function cork(g, x, y, s, r) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); rr(g, -13, -4, 26, 24, 4, '#d9a86c'); g.fillStyle = '#c08a4a'; g.beginPath(); g.ellipse(0, -6, 18, 12, 0, 0, TAU); g.fill(); g.restore(); }
function bottle(g, x, y, k, col, corked, foam) {
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = PAPER; const p = new Path2D('M-46 0 L-46-150 C-46-196-18-200-18-240 L-18-292 L18-292 L18-240 C18-200 46-196 46-150 L46 0Z'); g.strokeStyle = PAPER; g.lineWidth = 16; g.lineJoin = 'round'; g.stroke(p); g.fillStyle = '#1f5a3a'; g.fill(p); g.save(); g.clip(p); g.fillStyle = '#17442c'; g.fillRect(14, -300, 40, 300); g.fillStyle = '#d6a62c'; g.fillRect(-50, -300, 100, 66); g.restore();
  rr(g, -46, -128, 92, 84, 2, PAPER); g.fillStyle = col; g.beginPath(); g.arc(0, -86, 25, 0, TAU); g.fill(); text(g, 'BRUT', 0, -86, 20, { c: '#fff' }); g.fillStyle = 'rgba(255,255,255,.4)'; rr(g, -34, -206, 8, 60, 4, 'rgba(255,255,255,.4)'); if (corked) cork(g, 0, -300, 1.1, 0);
  if (foam) { g.fillStyle = '#fffbe8'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(Math.sin(i * 2.1) * 20, -290 + i * 16 + Math.sin(foam * 5 + i) * 4, 17 - i * 0.6, 0, TAU); g.fill(); } } g.restore();
}
