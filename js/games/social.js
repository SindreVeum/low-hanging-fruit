import { Game, hud, big, W, H, C, INK, PAPER, TAU, text, clamp, lerp, rand, rr, tag, shadow, drawFruit } from './base.js';
import { baked, outBack, outExpo, planks, card, para, shuffle, pick, tray, euro } from '../draw.js';
import { LIKELY, FILTH, line } from '../copy.js';

// ---------- WALK OF SHAME ----------
export class WalkOfShame extends Game {
  static id = 'shame'; static title = 'Walk of Shame'; static min = 2; static music = 'shame'; static bg = '#33305c';
  static how = 'It is 6 am. Hold to tiptoe to the door. Let go when Gary wakes up. If he sees you move, he will want to cuddle.'; static ctl = { s: 'hold', label: 'TIPTOE', sub: 'Hold to sneak. Let go to freeze.' };
  init() { this.gary = 'sleep'; this.gt = 2.6; this.eye = 0; this.n = 0; for (const e of this.E) Object.assign(e, { x: 0, v: 0, on: false, home: null, back: 0, react: rand(0.12, 0.45), rt: 0 }); this.G.say(line('shame')); }
  press(p) { const e = this.m.get(p.id); if (e && e.home === null) e.on = true; }
  release(p) { const e = this.m.get(p.id); if (e) e.on = false; }
  bot(e, dt) { if (e.home !== null) return; if (this.gary === 'sleep') { e.rt += dt; e.on = e.rt > e.react * 1.6; } else { if (e.on) { e.rt += dt; if (e.rt > e.react + (this.gary === 'stir' ? 0.35 : 0)) { e.on = false; e.rt = 0; e.react = Math.random() < 0.22 ? 1.2 : rand(0.1, 0.42); } } else e.rt = 0; } }
  update(dt) {
    this.gt -= dt; if (this.gt <= 0) {
      if (this.gary === 'sleep') { this.gary = 'stir'; this.gt = rand(0.45, 0.9); this.fake = Math.random() < 0.25; this.G.sfx('tock'); }
      else if (this.gary === 'stir') { if (this.fake) { this.gary = 'sleep'; this.gt = rand(0.9, 2); } else { this.gary = 'awake'; this.gt = rand(1.1, 2.2); this.wakeAt = this.t; this.G.sfx('alarm'); } }
      else { this.gary = 'sleep'; this.gt = rand(1.2, 3.8); }
    }
    this.eye = lerp(this.eye, this.gary === 'awake' ? 1 : this.gary === 'stir' ? 0.25 : 0, 0.25);
    for (const e of this.E) {
      if (e.home !== null) continue; if (e.back > 0) { e.back -= dt; e.x = Math.max(e.to, e.x - dt * 0.42); e.v = 0; continue; }
      e.v += ((e.on ? 0.074 : 0) - e.v) * Math.min(1, dt * (e.on ? 7 : 16)); e.x += e.v * dt;
      // 0.22s of mercy covers human reflexes plus the TV's own display lag
      if (this.gary === 'awake' && this.t - this.wakeAt > 0.22 && e.on) { e.to = Math.max(0, e.x - 0.26); e.back = 1.1; this.G.sfx('buzz'); this.G.buzz(e.p, 300); if (this.t - (this.lastSay || -9) > 3) { this.lastSay = this.t; this.G.say(line('caught', e.p.name)); } }
      if (e.x >= 1) { e.home = this.t; e.on = false; this.n++; this.G.sfx('ding'); this.G.ui(e.p, { s: 'ghost', big: this.n === 1 ? 'First out' : 'You made it', small: 'Delete the number. Throw something at the others.' }); }
    }
    const left = this.E.filter((e) => e.home === null).length; if (this.endAt === undefined && (left === 0 || this.t > 48 || (left <= 1 && this.E.length > 2 && this.t > 20))) this.end(2);
  }
  value(e) { return e.home !== null ? 1000 - e.home : e.x; }
  draw(g) {
    const n = this.E.length, top = 440, gap = Math.min(118, 520 / n), s = clamp(gap * 1.5, 70, 150), y0 = top + (560 - gap * (n - 1)) / 2 + 30, X0 = 210, X1 = 1610;
    g.drawImage(baked('bedroom', (b) => { b.fillStyle = '#33305c'; b.fillRect(0, 0, W, H); b.fillStyle = '#3b3869'; for (let x = 0; x < W; x += 120) for (let y = 40; y < 400; y += 90) { b.save(); b.translate(x + (y / 90 % 2) * 60, y); b.beginPath(); b.moveTo(0, -18); b.quadraticCurveTo(16, 0, 0, 18); b.quadraticCurveTo(-16, 0, 0, -18); b.fill(); b.restore(); } b.fillStyle = '#6b4a3a'; b.fillRect(0, 400, W, H); b.fillStyle = '#7a5745'; for (let i = 0; i < 9; i++) b.fillRect(0, 404 + i * 78, W, 70); b.fillStyle = '#211f42'; b.fillRect(0, 388, W, 14); b.fillStyle = '#b8c7ff'; b.beginPath(); b.roundRect(300, 136, 210, 210, 8); b.fill(); b.fillStyle = '#ffd9a0'; b.fillRect(300, 270, 210, 76); b.fillStyle = '#211f42'; b.fillRect(400, 136, 10, 210); b.fillRect(300, 236, 210, 10); }), 0, 0);
    g.fillStyle = '#ffe9b0'; g.beginPath(); g.roundRect(1650, 300, 230, 720, [14, 14, 0, 0]); g.fill(); g.fillStyle = '#8a4b2c'; g.beginPath(); g.moveTo(1650, 300); g.lineTo(1716, 344); g.lineTo(1716, 1050); g.lineTo(1650, 1020); g.fill(); rr(g, 1738, 248, 130, 40, 6, '#2f9c4b'); text(g, 'EXIT', 1803, 269, 32, { c: '#fff' });
    if (this.eye > 0.3) { g.fillStyle = `rgba(255,240,170,${0.26 * this.eye})`; g.beginPath(); g.moveTo(960, 250); g.lineTo(120, H); g.lineTo(1660, H); g.fill(); }
    this.garyBed(g); this.E.forEach((e, i) => {
      const y = y0 + i * gap, x = lerp(X0, X1, Math.min(1, e.x)) + (e.home !== null ? 150 : 0), caught = e.back > 0; g.fillStyle = 'rgba(33,31,66,.28)'; g.fillRect(X0, y + 4, X1 - X0, 3); shadow(g, x, y, s * 0.32, s * 0.08);
      if (e.home !== null) g.globalAlpha = 0.9; drawFruit(g, { kind: e.p.fruit, x, y: y - (e.v > 0.02 ? Math.abs(Math.sin(this.t * 7)) * 5 : 0), s, t: this.t, seed: e.seed, walk: caught ? this.t * 22 : e.v > 0.01 ? this.t * 7 : null, flip: caught, face: caught ? 'scared' : e.home !== null ? 'smug' : this.gary === 'awake' ? 'ooh' : e.v > 0.02 ? 'idle' : 'drunk', look: this.gary !== 'sleep' ? [clamp((960 - x) / 600, -1, 1), -1] : [0.7, 0], arms: caught ? [-70, -80, 70, -80] : [-50, -10, 88, -6], hold: caught ? null : heel }); g.globalAlpha = 1; tag(g, e.p, 96, y - 14, clamp(gap * 0.36, 22, 29), { max: 170 }); if (caught) text(g, 'busted', x, y - s * 1.12, 40, { c: C.mustard, stroke: INK });
    }); hud(g, null, { title: 'Walk of Shame' }); const st = { sleep: ['Gary is asleep', '#7fd07b'], stir: ['Gary is stirring', C.mustard], awake: ['FREEZE', C.tomato] }[this.gary]; g.save(); g.translate(1420, 210); if (this.gary === 'awake') g.scale(1.25, 1.25); rr(g, -160, -34, 320, 68, 34, INK); rr(g, -154, -28, 308, 56, 28, st[1]); text(g, st[0], 0, 2, 38, { c: this.gary === 'awake' ? '#fff' : INK }); g.restore();
  }
  garyBed(g) {
    const aw = this.gary === 'awake', st = this.gary === 'stir'; rr(g, 610, 130, 60, 270, 12, '#8a4b2c'); rr(g, 1190, 210, 50, 190, 12, '#8a4b2c'); rr(g, 650, 290, 560, 90, 14, '#e9ddff'); rr(g, 668, 240, 190, 84, 34, '#fff');
    drawFruit(g, { kind: 'durian', x: 790 + (st ? rand(-3, 3) : 0), y: lerp(405, 350, this.eye), s: 250, t: this.t, limbs: false, rot: lerp(-0.5, 0, this.eye), face: aw ? 'ooh' : st ? 'drunk' : 'sleep', look: [Math.sin(this.t * 3), 0.9] }); rr(g, 700, 330 + this.eye * 20, 520, 80, [40, 20, 8, 8], '#a34d7c'); g.fillStyle = '#8a3c68'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(760 + i * 84, 372 + this.eye * 20, 14, 0, TAU); g.fill(); }
    if (this.gary === 'sleep') for (let i = 0; i < 3; i++) { const k = (this.t * 0.5 + i / 3) % 1; g.globalAlpha = 1 - k; text(g, 'z', 900 + k * 70 + i * 6, 220 - k * 110, 40 + k * 46, { show: 1, c: PAPER }); g.globalAlpha = 1; } if (aw) { rr(g, 900, 120, 250, 78, 20, PAPER); text(g, pickStable(this.wakeAt, ['Babe?', 'Pancakes?', 'Stay?', 'Meet my mum?', 'Was it good?']), 1025, 160, 42); g.fillStyle = PAPER; g.beginPath(); g.moveTo(905, 170); g.lineTo(868, 214); g.lineTo(944, 192); g.fill(); }
  }
}
const pickStable = (k, a) => a[Math.floor((k * 7.3) % a.length)];
function heel(g) { g.save(); g.translate(8, 10); g.rotate(0.3); g.fillStyle = C.tomato; g.beginPath(); g.moveTo(-14, -14); g.quadraticCurveTo(0, 6, 28, 10); g.lineTo(28, 16); g.lineTo(4, 16); g.lineTo(-8, 4); g.lineTo(-10, 18); g.lineTo(-15, 18); g.closePath(); g.fill(); g.restore(); }

// ---------- SOBER, OFFICER ----------
export class SoberOfficer extends Game {
  static id = 'cop'; static title = 'Sober, Officer'; static min = 2; static music = 'game'; static bg = '#25304f';
  static how = 'Two drinks. Two trays. Tipping left? Hold RIGHT. Tipping right? Hold LEFT. Keep your bubble in the green. Last one standing walks free.'; static ctl = { s: 'two', l: 'LEFT', r: 'RIGHT', ls: 'when you tip right', rs: 'when you tip left', hint: 'Keep your bubble in the green. Short presses.', demo: (t) => Math.sin(t * 1.7) * 0.55 };
  static demo(g, t) { const a = SoberOfficer.ctl.demo(t); drawFruit(g, { kind: 'orange', x: 236, y: 720, s: 280, t, rot: a, face: Math.abs(a) > 0.35 ? 'scared' : 'drunk', walk: t * 5, arms: [-96, -10 - a * 70, 96, -10 + a * 70] }); level(g, 236, 772, 280, 34, a, 0.3, 0.75, a > 0.12, a < -0.12); }
  init() { this.n = 0; for (const e of this.E) Object.assign(e, { a: rand(-0.06, 0.06), w: 0, l: false, r: false, dead: false, ft: 0, skill: rand(0.55, 1), think: 0 }); this.gust = 0; this.gT = 7; this.next = 0; this.limits(); this.G.say(line('cop')); }
  // Past `safe` the drink is stronger than your legs and no button saves you. It creeps inwards all game, and the level shows it.
  limits() { this.hard = 1 + Math.max(0, this.t - 7) * 0.1; this.easy = clamp(0.12 + (this.t - 2) * 0.16, 0.12, 1); /* a few slow seconds to find the buttons */ this.safe = Math.min(1.02, Math.asin(Math.min(0.99, 0.885 / Math.sqrt(this.hard)))); this.green = this.safe * 0.5; }
  press(p, b) { const e = this.m.get(p.id); if (e) e[b] = true; } release(p, b) { const e = this.m.get(p.id); if (e) e[b] = false; }
  bot(e, dt) { e.think -= dt; if (e.think > 0 || e.dead) return; e.think = rand(0.05, 0.3) * (1.6 - e.skill); const d = e.a + e.w * 0.35; e.l = d > 0.05; e.r = d < -0.05; }
  update(dt) {
    this.limits(); const hard = this.hard; this.gT -= dt; if (!this.next && this.gT <= 1.1) { this.next = rand(0.5, 1.05) * (Math.random() < 0.5 ? -1 : 1); this.G.sfx('tock'); } if (this.gT <= 0) { this.gT = rand(2.4, 4.4); this.gust = this.next * Math.min(2, hard * 0.62); this.next = 0; this.gustT = 0.55; this.G.sfx('whoosh'); } this.gustT = Math.max(0, (this.gustT || 0) - dt); const push = this.gustT > 0 ? this.gust * 2.3 : 0;
    for (const e of this.E) { if (e.dead) { e.ft += dt; continue; } if (this.t < 0.8) continue; const c = (e.r ? 1 : 0) - (e.l ? 1 : 0); e.w += (Math.sin(e.a) * 5.2 * hard * this.easy + c * 4.6 * Math.sqrt(hard) * (0.5 + this.easy / 2) + push + Math.sin(this.t * 1.9) * 0.35 * hard * this.easy) * dt; e.w *= 1 - 0.9 * dt; e.a += e.w * dt; if (Math.abs(e.a) > 1.12) { e.dead = true; e.out = this.t; this.G.sfx('hit'); this.G.fx.burst(e.x || 960, (e.y || 800) - 20, PAPER, 14, 300); this.G.buzz(e.p, 250); if (this.t - (this.ls ?? -9) > 2.5) { this.ls = this.t; this.G.say(line('copout', e.p.name)); } this.out(e); } }
    const L = this.E.filter((e) => !e.dead); if (this.endAt === undefined && (L.length <= 1 || this.t > 50)) { this.end(2.2); this.w = L[0]; }
  }
  value(e) { return e.dead ? e.out : 999; }
  draw(g) {
    const fl = Math.floor(this.t * 5) % 2; g.drawImage(baked('road', (b) => { b.fillStyle = '#25304f'; b.fillRect(0, 0, W, H); b.fillStyle = '#1c2540'; for (let i = 0; i < 12; i++) b.fillRect(i * 170, 180 + (i * 71) % 120, 120, 400); b.fillStyle = '#3d4a63'; b.fillRect(0, 470, W, H); b.fillStyle = '#4a5873'; b.fillRect(0, 470, W, 16); }), 0, 0);
    g.fillStyle = fl ? 'rgba(229,50,45,.22)' : 'rgba(63,143,208,.26)'; g.beginPath(); g.arc(250, 330, 420, 0, TAU); g.fill(); rr(g, 60, 330, 400, 92, 22, PAPER); rr(g, 130, 262, 240, 90, [40, 40, 0, 0], PAPER); rr(g, 156, 282, 90, 56, 8, '#3f8fd0'); rr(g, 258, 282, 90, 56, 8, '#3f8fd0'); rr(g, 60, 366, 400, 26, 0, '#1b2f80'); rr(g, 190, 236, 60, 28, 6, fl ? C.tomato : '#7a1c1a'); rr(g, 252, 236, 60, 28, 6, fl ? '#1b2f80' : '#5cb4ff'); for (const x of [140, 380]) { g.fillStyle = INK; g.beginPath(); g.arc(x, 424, 40, 0, TAU); g.fill(); g.fillStyle = '#9aa5b5'; g.beginPath(); g.arc(x, 424, 18, 0, TAU); g.fill(); } text(g, 'VEG PATROL', 260, 380, 24, { c: '#fff' });
    drawFruit(g, { kind: 'broccoli', x: 1660, y: 480, s: 300, t: this.t, face: this.w && !this.w.dead ? 'mad' : 'smug', look: [-0.8, 0.6], arms: [-92, 20 + Math.sin(this.t * 3) * 8, 74, 60] }); if (this.gustT > 0) { const d = Math.sign(this.gust); g.strokeStyle = 'rgba(255,246,230,.55)'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y = 540 + i * 52, x = ((this.t * 1900 * d + i * 390) % (W + 400) + W + 400) % (W + 400) - 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x - d * 170, y); g.stroke(); } }
    const n = this.E.length, two = n > 8, per = two ? Math.ceil(n / 2) : n, gap = Math.min(250, 1760 / per), s = clamp(gap * 0.95, 110, two ? 142 : 220); this.E.forEach((e, i) => {
      const r = two ? Math.floor(i / per) : 0, c = i % per, cnt = r ? n - per : per; e.x = 960 + (c - (cnt - 1) / 2) * gap; e.y = two ? 652 + r * 254 : 858; g.fillStyle = PAPER; g.beginPath(); g.moveTo(e.x - 9, e.y - 40); g.lineTo(e.x + 9, e.y - 40); g.lineTo(e.x + 17, e.y + 28); g.lineTo(e.x - 17, e.y + 28); g.fill(); shadow(g, e.x, e.y, s * 0.3, s * 0.08);
      const a = e.dead ? Math.sign(e.a) * Math.min(1.5, 1.12 + e.ft * 3) : e.a, k = Math.abs(e.a) / 1.1; drawFruit(g, { kind: e.p.fruit, x: e.x, y: e.y, s, t: this.t, seed: e.seed, rot: a, face: e.dead ? 'dead' : k > 0.5 ? 'scared' : 'drunk', walk: e.dead ? null : this.t * 5, arms: [-96, -10 - a * 70, 96, -10 + a * 70] }); tag(g, e.p, e.x, e.y + 42, 26, { a: e.dead ? 0.6 : 1, max: gap });
      if (!e.dead) { const lw = Math.min(230, gap * 0.6); level(g, e.x, e.y + 80, lw, two ? 22 : 28, e.a, this.green, this.safe, e.l, e.r); if (Math.abs(e.a) > this.green && this.t > 0.8) { const d = -Math.sign(e.a), pw = clamp(gap * 0.5, 74, 116); cue(g, clamp(e.x + d * gap * 0.24, 70, W - 70), e.y - s * 1.02, pw, d); } }
    });
    const gd = this.gustT > 0 ? Math.sign(this.gust) : Math.sign(this.next); if (gd) { g.save(); g.translate(960, 262); const k = 1 + 0.05 * Math.sin(this.t * 22); g.scale(k, k); text(g, 'hiccup', 0, 0, 92, { show: 1, c: C.mustard, stroke: INK, sw: 22 }); arrow(g, gd * 260, 0, gd, 1.5, C.mustard); g.restore(); text(g, `It throws you ${gd > 0 ? 'right' : 'left'}. Hold ${gd > 0 ? 'LEFT' : 'RIGHT'}.`, 960, 356, 46, { c: PAPER }); }
    else if (this.t < 6) { text(g, 'Tipping left? Hold RIGHT.', 960, 232, 72, { show: 1, c: PAPER, stroke: INK, sw: 18 }); text(g, 'Tipping right? Hold LEFT.', 960, 322, 72, { show: 1, c: PAPER, stroke: INK, sw: 18 }); }
    else if (this.t < 11) text(g, 'The green gets smaller. So does your dignity.', 960, 270, 56, { c: PAPER }); hud(g, null, { title: 'Sober, Officer', sub: `${this.E.filter((e) => !e.dead).length} still vertical` });
  }
}

function arrow(g, x, y, d, s, c) { g.save(); g.translate(x, y); g.scale(d * s, s); g.lineJoin = 'round'; const p = new Path2D('M-34-11 L4-11 L4-27 L38 0 L4 27 L4 11 L-34 11Z'); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(p); g.fillStyle = c; g.fill(p); g.restore(); }
function cue(g, x, y, w, d) { rr(g, x - w / 2 - 4, y - 24, w + 8, 48, 24, INK); rr(g, x - w / 2, y - 20, w, 40, 20, C.mustard); text(g, d > 0 ? 'RIGHT' : 'LEFT', x, y + 2, 32, { max: w - 16 }); }
// A spirit level: the bubble is how far you have tipped. The end caps light up while you hold that side.
function level(g, x, y, w, h, a, green, safe, l, r) {
  const u = w / 2 / 1.12; for (const [d, on] of [[-1, l], [1, r]]) { g.fillStyle = INK; g.beginPath(); g.arc(x + d * (w / 2 + h * 0.62), y, h * 0.62, 0, TAU); g.fill(); g.fillStyle = on ? C.mustard : '#6d7a93'; g.beginPath(); g.moveTo(x + d * (w / 2 + h * 0.98), y); g.lineTo(x + d * (w / 2 + h * 0.44), y - h * 0.34); g.lineTo(x + d * (w / 2 + h * 0.44), y + h * 0.34); g.fill(); }
  rr(g, x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, h, INK); g.save(); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.clip(); g.fillStyle = C.tomato; g.fillRect(x - w / 2, y - h, w, h * 2); g.fillStyle = C.mustard; g.fillRect(x - safe * u, y - h, safe * u * 2, h * 2); g.fillStyle = '#58b368'; g.fillRect(x - green * u, y - h, green * u * 2, h * 2); g.restore();
  g.fillStyle = INK; g.beginPath(); g.arc(x + clamp(a, -1.05, 1.05) * u, y, h * 0.62, 0, TAU); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.arc(x + clamp(a, -1.05, 1.05) * u, y, h * 0.42, 0, TAU); g.fill();
}

// ---------- TOWN, COCKTAIL OR MADE UP ----------
let filthPool = [];
export class Town extends Game {
  static id = 'town'; static title = 'Town, Cocktail or Made Up?'; static min = 2; static music = 'muzak'; static bg = '#0f6e78';
  static how = 'We say a filthy name. Is it a real town, a real cocktail, or did we make it up? Faster is worth more.'; static ctl = { s: 'choice', q: 'Get ready', opts: ['Town', 'Cocktail', 'Made up'], off: 1 };
  init() { this.q = 0; for (const e of this.E) Object.assign(e, { pts: 0, c: null, at: 0, px: 960, py: 1010 }); this.G.say(line('town')); this.phase = 'gap'; this.pt = 0; }
  ask() { if (!filthPool.length) filthPool = shuffle(FILTH); this.cur = filthPool.pop(); this.q++; this.phase = 'ask'; this.pt = 0; for (const e of this.E) { e.c = null; e.fall = 0; e.py = 1010; e.bt = rand(1.2, 5); this.G.ui(e.p, { s: 'choice', q: this.cur[0], opts: ['Town', 'Cocktail', 'Made up'], n: this.q }); } }
  input(p, m, lag) { if (m.k !== 'c') return; const e = this.m.get(p.id); if (!e || this.phase !== 'ask' || !(m.i >= 0 && m.i < 3) || e.c === m.i) return; e.c = m.i; e.at = this.pt - lag; this.G.sfx('tock'); }
  bot(e) { if (this.phase === 'ask' && e.c === null && this.pt > e.bt) this.input(e.p, { k: 'c', i: Math.random() < 0.45 ? 'tcx'.indexOf(this.cur[1]) : Math.floor(rand(0, 3)) }, 0); }
  update(dt) {
    this.pt += dt; if (this.phase === 'gap' && this.pt > 1.6) this.ask(); else if (this.phase === 'ask' && (this.pt > 8 || (this.pt > 2.5 && this.E.every((e) => e.c !== null && this.pt - e.at > 0.9)))) { this.phase = 'show'; this.pt = 0; this.ok = 'tcx'.indexOf(this.cur[1]); this.G.sfx('ding'); let any = false; for (const e of this.E) { const r = e.c === this.ok; if (r) e.pts += 60 + 40 * (1 - clamp(e.at / 8)); else any = true; this.G.ui(e.p, { s: 'msg', big: r ? 'Correct' : e.c === null ? 'Too slow' : 'Wrong', small: r ? 'How did you know that?' : this.cur[2], good: r }); } if (any) setTimeout(() => this.G.sfx('fall'), 500); }
    else if (this.phase === 'show' && this.pt > 4.4) { if (this.q >= 6) { this.end(0.1); this.phase = 'over'; } else { this.phase = 'gap'; this.pt = 0.9; } } for (const e of this.E) if (this.phase === 'show' && e.c !== this.ok && this.pt > 0.5) e.fall += dt;
  }
  value(e) { return Math.round(e.pts * 10) / 10; }
  draw(g) {
    g.fillStyle = '#0f6e78'; g.fillRect(0, 0, W, H); g.fillStyle = '#c22a4a'; g.fillRect(0, 985, W, 95); g.fillStyle = '#d23a58'; for (let i = 0; i < 10; i++) { g.beginPath(); g.ellipse(i * 210 + 30, 990 + Math.sin(this.t * 2 + i) * 5, 120, 16, 0, 0, TAU); g.fill(); }
    const X = [340, 960, 1580], N = ['Town', 'Cocktail', 'Made up'], K = [C.mustard, C.pink, '#b6e07a'], n = this.E.length, s = this.size(150, 104), show = this.phase === 'show' || this.phase === 'over'; for (let i = 0; i < 3; i++) { const drop = show && i !== this.ok ? inOut(clamp((this.pt - 0.5) * 3)) : 0, up = show && i === this.ok ? Math.sin(this.pt * 6) * 4 : 0; g.save(); g.translate(X[i] - 270, 850 + up); g.rotate(drop * 1.2); rr(g, 0, 0, 540, 26, 6, '#7c4520'); rr(g, 0, 22, 540, 78, [0, 0, 12, 12], show && i === this.ok ? '#7fd07b' : K[i]); text(g, N[i], 270, 62, 56, { show: 1, c: INK }); g.restore(); }
    const cnt = [0, 0, 0], tot = [0, 1, 2].map((i) => this.E.filter((e) => e.c === i).length); this.E.forEach((e, i) => {
      let tx, ty; if (e.c === null) { tx = 960 + (i - (n - 1) / 2) * Math.min(130, 1500 / n); ty = 760 - 0; const q = this.phase === 'ask' || this.phase === 'gap'; ty = q ? 700 : 760; } else { const k = cnt[e.c]++, per = 6, row = Math.floor(k / per), inR = Math.min(per, tot[e.c] - row * per); tx = X[e.c] + (k % per - (inR - 1) / 2) * Math.min(120, 500 / inR); ty = 848 - row * s * 0.55; }
      e.px = lerp(e.px, tx, 0.16); e.py = lerp(Math.min(e.py, 900), ty, 0.16); const f = e.fall || 0, y = e.py + f * f * 900; if (y > 1200) return; if (y > 980 && !e.spl) { e.spl = 1; this.G.fx.burst(e.px, 990, ['#ff8fa8', '#ffd0da'], 18, 520, { a: -Math.PI / 2 }); this.G.sfx('splash'); } if (!f) e.spl = 0;
      drawFruit(g, { kind: e.p.fruit, x: e.px, y, s, t: this.t, seed: e.seed, walk: Math.abs(tx - e.px) > 8 ? this.t * 16 : null, flip: tx < e.px - 8, face: f ? 'ooh' : show ? 'happy' : e.c === null ? 'idle' : 'smug', look: [0, -0.8], rot: f * 2 }); if (!f) e.ty = y + (e.c === null ? 22 + (n > 10 ? (i % 2) * 32 : 0) : -s * 1.2 - (tot[e.c] > 4 ? (cnt[e.c] % 2) * 32 : 0)); else e.ty = null;
    }); for (const e of this.E) if (e.ty != null) tag(g, e.p, e.px, e.ty, 23, { max: 150 });
    if (this.cur && this.phase !== 'gap') { card(g, 960, 330, 1240, 300, { rot: -0.012, in: () => { text(g, this.cur[0], 0, show ? -46 : 0, 150, { show: 1, max: 1140 }); if (show) para(g, this.cur[2], 0, 84, 48, 1100, { w: 700, c: '#7a2b1e' }); } }); } else big(g, 'Next', 1, 330); hud(g, this.phase === 'ask' ? 8 - this.pt : null, { sub: `${Math.max(1, this.q)} of 6`, title: 'Town, Cocktail or Made Up?' });
  }
}
const inOut = (t) => t * t * (3 - 2 * t);

// ---------- MOST LIKELY TO ----------
let likelyPool = [];
export class Likely extends Game {
  static id = 'likely'; static title = 'Most Likely To'; static min = 4; static music = 'muzak'; static bg = '#a34d7c'; static everyone = true;
  static how = 'Vote for the guilty one. You score when you agree with the crowd. Votes are anonymous. Faces are not.'; static ctl = { s: 'msg', big: 'Get your excuses ready', small: 'Voting opens in a second.' };
  init() { this.q = 0; for (const e of this.E) { e.pts = 0; e.n = 0; e.v = null; } this.V = this.G.players.filter((p) => p.bot || p.connected); this.votes = new Map(); this.phase = 'gap'; this.pt = 0; this.G.say(line('likely')); }
  ask() { if (!likelyPool.length) likelyPool = shuffle(LIKELY); this.cur = likelyPool.pop(); this.q++; this.phase = 'ask'; this.pt = 0; this.votes.clear(); this.shown = 0; for (const e of this.E) { e.n = 0; e.show = 0; } for (const p of this.V) { p._bt = rand(1.5, 7); this.G.ui(p, { s: 'vote', q: `Most likely to ${this.cur}`, opts: this.ps.map((o) => ({ id: o.id, name: o.name, fruit: o.fruit })) }); } }
  input(p, m) { if (m.k !== 'v' || this.phase !== 'ask' || !this.m.has(m.id)) return; if (!this.votes.has(p.id)) this.G.sfx('tock'); this.votes.set(p.id, m.id); }
  update(dt) {
    this.pt += dt; if (this.phase === 'gap' && this.pt > 2) this.ask(); else if (this.phase === 'ask') { for (const p of this.V) if (p.bot && !this.votes.has(p.id) && this.pt > p._bt) this.input(p, { k: 'v', id: this.E[Math.floor(Math.random() ** 2 * this.E.length)].p.id }); const live = this.V.filter((p) => p.bot || p.connected); if (this.pt > 16 || (this.pt > 3 && live.every((p) => this.votes.has(p.id)))) { this.phase = 'show'; this.pt = 0; this.list = shuffle([...this.votes.values()]); for (const p of this.V) this.G.ui(p, { s: 'msg', big: 'Look up', small: 'Democracy is happening.' }); } }
    else if (this.phase === 'show') { const k = Math.min(this.list.length, Math.floor(this.pt / Math.min(0.4, 4 / this.list.length))); while (this.shown < k) { const e = this.m.get(this.list[this.shown++]); e.n++; e.show = 1; this.G.sfx('tick'); } if (this.shown === this.list.length && !this.dec && this.pt > this.list.length * Math.min(0.4, 4 / this.list.length) + 0.5) { this.dec = this.pt; const mx = Math.max(0, ...this.E.map((e) => e.n)); this.win = mx ? this.E.filter((e) => e.n === mx) : []; for (const [vid, id] of this.votes) { const v = this.m.get(vid); if (v && this.win.some((w) => w.p.id === id)) v.pts += 100 / this.win.length; } for (const w of this.win) w.pts += 25; this.G.sfx('fanfare'); if (this.win.length === 1) { this.G.say(`${this.win[0].p.name}. Obviously.`); this.G.buzz(this.win[0].p, 300); } else this.G.say(this.win.length ? 'A tie. You are all as bad as each other.' : 'Nobody voted. Cowards.'); } if (this.dec && this.pt > this.dec + 4) { this.dec = 0; this.win = null; if (this.q >= 3) { this.phase = 'over'; this.end(0.1); } else { this.phase = 'gap'; this.pt = 1.4; } } }
  }
  value(e) { return Math.round(e.pts * 10) / 10; }
  draw(g) {
    tray(g, '#a34d7c', '#8a3c68', '#c06d98'); const n = this.E.length, gap = Math.min(230, 1780 / n), s = clamp(gap * 0.92, 104, 190); planks(g, 900, 180); if (this.cur && this.phase !== 'gap') card(g, 960, 268, 1500, 280, { rot: 0.01, in: () => { text(g, 'Who is most likely to', 0, -82, 44, { w: 700, c: '#7a2b1e' }); para(g, `${this.cur}?`, 0, 34, 76, 1400, { show: 1, lh: 1.08 }); } });
    this.E.forEach((e, i) => { const x = 960 + (i - (n - 1) / 2) * gap, w = this.win?.includes(e); e.show = Math.max(0, (e.show || 0) - 0.06); const hop = e.show * 16, st = Math.min(38, 190 / Math.max(1, e.n)); drawFruit(g, { kind: e.p.fruit, x, y: 902 - hop, s, t: this.t, seed: e.seed, face: w ? 'ooh' : this.phase === 'show' && e.n ? 'scared' : 'smug', look: [0, -0.4], arms: w ? [-80, -70, 80, -70] : undefined }); for (let k = 0; k < e.n; k++) rr(g, x - 34 + (k % 2) * 5, 902 - s * 1.14 - 26 - k * st, 64, 30, 4, k % 2 ? PAPER : C.mustard); if (e.n) text(g, e.n, x, 902 - s * 1.14 - 48 - e.n * st, 50, { c: PAPER, stroke: INK }); if (w) { g.save(); g.translate(x, 902 - s * 0.42); g.rotate(-0.2); rr(g, -s * 0.56, -20, s * 1.12, 40, 4, C.tomato); text(g, 'GUILTY', 0, 1, 32, { c: '#fff', max: s }); g.restore(); } tag(g, e.p, x, 946, 28, { max: gap - 6 }); });
    hud(g, this.phase === 'ask' ? 16 - this.pt : null, { sub: this.phase === 'ask' ? `${this.votes.size} of ${this.V.length} voted` : `${Math.max(1, this.q)} of 3`, title: 'Most Likely To' });
  }
}
