import qrcode from '../vendor/qrcode.mjs';
import { W, H, C, INK, PAPER, TAU, text, para, clamp, lerp, rand, pick, shuffle, rr, card, tag, reduced, awning, planks, tray, slice, outBack, outExpo, euro, FX, baked, shadow } from './draw.js';
import { FRUITS, FRUIT_KEYS, drawFruit, drawHalf, sprite } from './fruit.js';
import * as A from './audio.js';
import { line } from './copy.js';
import { Clap, GetOff } from './games/arena.js';
import { PullOut, SizeMatters, PopCork } from './games/timing.js';
import { WalkOfShame, SoberOfficer, Town, Likely } from './games/social.js';
import { Duel, duelHow } from './games/duel.js';
import { hud, big } from './games/base.js';

const Q = new URLSearchParams(location.search), GAMES = [PullOut, Clap, SizeMatters, GetOff, PopCork, Town, WalkOfShame, Likely, SoberOfficer];
const FAST = Q.has('fast'), SPEED = clamp(+(Q.get('speed') || 1), 1, 20);
const cv = document.getElementById('c'), g = cv.getContext('2d', { alpha: false });
const KEY = 'lhf-night', LEN = ['quick', 'normal', 'long'];
const S = { players: [], scene: null, started: false, len: 1, code: null, status: 'Opening the shop…', bag: [], out: 0, pause: false, gate: true, wipe: 0, cap: null, mid: null, hall: [], duels: [], hist: [], step: null, q: null, redo: null, admin: null, here: false, low: false, fps: 60 };
let net = null;

// ---------- context handed to every game ----------
const G = {
  get players() { return S.players; }, fx: new FX(), sfx: A.play,
  say(s) { if (!s) return; S.cap = { s, t: 0, d: Math.max(2.6, s.length * 0.07) }; },
  ui(p, scr) { p.scr = scr; if (S.mid?.on || (p.bot && !p.auto)) return; push(p); },
  buzz(p, ms) { if (!p.bot && net) net.send(p.id, { k: 'fx', buzz: ms }); },
};
function push(p) { const scr = { ...(p.auto ? { s: 'msg', big: 'Autopilot', small: 'The host has a bot playing for you. Ask nicely to get your fruit back.' } : S.mid?.on ? { s: 'midnight' } : p.scr || { s: 'msg', big: 'Hang on', small: 'Eyes on the TV.' }), me: { name: p.name, fruit: p.fruit, score: p.score, alive: p.alive, vip: vip() === p } }; const j = JSON.stringify(scr); if (j === p.sent) return; p.sent = j; net?.ui(p.id, scr); }
const all = (scr) => S.players.forEach((p) => G.ui(p, typeof scr === 'function' ? scr(p) : scr));
const alive = () => S.players.filter((p) => p.alive);
const vip = () => (S.here ? null : S.players.find((p) => !p.bot && p.connected)); // a connected host computer takes over from the first phone
const byScore = (L) => [...L].sort((a, b) => b.score - a.score || a.tie - b.tie);

function addPlayer(id, v, bot) { const p = { id, name: String(v.name).slice(0, 14), fruit: FRUITS[v.fruit] ? v.fruit : 'orange', score: 0, alive: true, bot: !!bot, connected: !!bot, inp: { x: 0, y: 0 }, bets: 0, tie: Math.random(), wob: 1, place: null }; S.players.push(p); return p; }
const BOTS = ['Kevin', 'Auntie Bo', 'The Ex', 'Big Trev', 'Sister Sledge', 'Uncle Pål', 'Your Boss', 'DJ Regret', 'Gran', 'Tax Man', 'Plus One', 'Neighbour', 'Lodger', 'Coach', 'Intern', 'Priest'];
function addBot() { if (S.players.length >= 16) return; const used = new Set(S.players.map((p) => p.fruit)), f = FRUIT_KEYS.filter((k) => !used.has(k)); const n = BOTS.find((b) => !S.players.some((p) => p.name === b)); addPlayer(`bot${Date.now()}${Math.random()}`, { name: n, fruit: pick(f.length ? f : FRUIT_KEYS) }, true); }

const H_ = {
  onJoin(id, v) {
    let p = S.players.find((q) => q.id === id); if (p) { p.name = String(v.name).slice(0, 14); p.fruit = FRUITS[v.fruit] ? v.fruit : p.fruit; push(p); return; }
    if (S.players.length >= 16) { const b = S.players.findIndex((q) => q.bot); if (b < 0 || S.started) { net.ui(id, { s: 'msg', big: 'Shelf is full', small: '16 fruit maximum. Cheer loudly.' }); return; } S.players.splice(b, 1); }
    p = addPlayer(id, v); p.connected = net.connected(id); A.play('join'); if (S.started) { if (S.out === 0 && S.step?.type !== 'champ') p.score = Math.min(...alive().filter((q) => q !== p).map((q) => q.score)); else p.alive = false; }
    if (S.scene instanceof Lobby || !S.started) G.say(line('join', p.name)); G.ui(p, S.started ? (p.alive ? { s: 'msg', big: 'Fashionably late', small: 'You are in from the next game.' } : { s: 'ghost', big: 'Too late to play', small: 'You are already punch. Throw something.' }) : lobbyUI());
  },
  onLeave(id) { const i = S.players.findIndex((q) => q.id === id); if (i < 0) return; if (S.started) S.players[i].connected = false; else S.players.splice(i, 1); },
  onConn(id) { const p = S.players.find((q) => q.id === id); if (!p) return; p.connected = net.connected(id); if (!p.connected) p.inp = { x: 0, y: 0 }; else { p.sent = null; push(p); } if (!S.started) all(lobbyUI); },
  onInput(id, m) {
    const p = S.players.find((q) => q.id === id); if (!p || p.auto) return; const lag = clamp((performance.now() - m.t) / 1000 || 0, 0, 0.3);
    if (m.k === 's') { if (m.n && m.n <= (p.sn || 0)) return; p.sn = m.n || 0; const x = +m.x, y = +m.y; if (Number.isFinite(x) && Number.isFinite(y)) p.inp = { x: clamp(x, -1, 1), y: clamp(y, -1, 1) }; return; }
    if (m.k === 'go' && vip() === p) return advance(); if (m.k === 'len' && vip() === p && !S.started) { S.len = clamp(m.v | 0, 0, 2); all(lobbyUI); return; }
    if (S.mid?.on) { if (m.k === 'fw') firework(p); return; }
    if (m.k === 'h' && p.scr?.s === 'ghost') { const n = performance.now(); if (n - (p.thr || 0) < 1400) return; p.thr = n; const f = FRUITS[p.fruit]; G.fx.splat(clamp(+m.x || 0.5) * W, clamp(+m.y || 0.5) * H, f.c, 0.95); G.fx.burst(clamp(+m.x) * W, clamp(+m.y) * H, [f.c, f.l], 14, 420); A.play('splat'); return; }
    if (S.pause || !S.scene) return; if (m.k === 'd') S.scene.press?.(p, m.b, lag); else if (m.k === 'u') S.scene.release?.(p, m.b, lag); else S.scene.input?.(p, m, lag);
  },
};

// ---------- scenes ----------
class Timed { constructor(d) { this.t = 0; this.d = FAST ? Math.min(d, 1.6) : d; this.done = false; } tick(dt) { this.t += dt; if (this.t >= this.d) this.done = true; } skip() { if (this.t > 0.6) this.done = true; } }

const games = (n) => `${n} ${n > 1 ? 'games' : 'game'}`;
const lobbyUI = (p) => ({ s: 'lobby', n: S.players.length, len: S.len, min: estimate(), per: perCut(Math.max(2, S.players.length)) });
function cuts(n) { let c = 0; while (n > 2) { n -= n >= 9 ? 2 : 1; c++; } return c; }
// Mini games before every duel. That is the only thing length changes, so each step always has to add at least one.
function perCut(n) { const c = cuts(n), normal = clamp(Math.round(9 / c), 2, 5); return n <= 2 ? [2, 3, 5][S.len] : [1, normal, Math.max(normal + 1, Math.min(7, Math.round(14 / c)))][S.len]; }
function estimate() { const n = Math.max(2, S.players.length), c = cuts(n); return Math.max(5, Math.round(((c || 1) * perCut(n) * 72 + (n - 1) * 62 + 40) / 60 / 5) * 5); }

class Lobby {
  constructor() { this.t = 0; this.done = false; this.idle = 40; all(lobbyUI); A.setMusic('muzak'); }
  tick(dt) { this.t += dt; if (S.players.length !== this.n) { this.n = S.players.length; all(lobbyUI); } if ((this.idle -= dt) < 0 && !S.gate) { this.idle = rand(35, 60); G.say(line('idle')); } }
  skip() { if (S.players.length >= 2 && S.code) this.done = true; }
  draw(g) {
    g.fillStyle = C.leaf; g.fillRect(0, 0, W, H); planks(g, 872, 208); g.fillStyle = C.leafD; g.fillRect(0, 840, W, 34);
    const y = 274; text(g, 'Low', 92, y, 168, { show: 1, align: 'left', c: PAPER }); text(g, 'Hanging', 92, y + 142, 168, { show: 1, align: 'left', c: PAPER }); text(g, 'Fruit', 92, y + 284, 168, { show: 1, align: 'left', c: C.mustard });
    text(g, 'A New Year’s Eve clearance sale. Adults only.', 98, y + 398, 42, { align: 'left', c: PAPER, w: 600 });
    const sw = 0.09 * Math.sin(this.t * 1.3); g.save(); g.translate(1010, 150); g.rotate(sw); g.strokeStyle = '#4b7a22'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -40); g.lineTo(0, 268); g.stroke(); drawFruit(g, { kind: 'cherry', x: -46, y: 520, s: 230, t: this.t, face: 'smug', look: [0.8, 0.5] }); g.restore(); awning(g, this.t);
    if (S.code) { card(g, 1480, 464, 620, 552, { rot: 0.012, in: () => { text(g, 'Get in the basket', 0, -222, 60, { show: 1 }); qr(g, -164, -180, 328); text(g, shortUrl(), 0, 166, 28, { w: 700, max: 560 }); g.save(); g.translate(0, 225); rr(g, -150, -37, 300, 74, 37, C.tomato); text(g, `#${S.code}`, 0, 3, 64, { c: '#fff' }); g.restore(); } }); }
    else card(g, 1480, 495, 620, 300, { in: () => para(g, S.status, 0, 0, 48, 540) });
    const L = S.players, n = L.length, gap = Math.min(210, 1780 / Math.max(1, n)), s = clamp(gap * 0.86, 100, 150); L.forEach((p, i) => { const x = 960 + (i - (n - 1) / 2) * gap; p.wob = Math.max(0, p.wob - 0.02); p.lx = x; const k = outBack(1 - p.wob); shadow(g, x, 932, s * 0.34, 12); g.globalAlpha = p.connected ? 1 : 0.45; drawFruit(g, { kind: p.fruit, x, y: 934 - p.wob * p.wob * 700, s: s * Math.max(0.2, k), t: this.t, seed: i * 1.7, face: ['idle', 'smug', 'drunk', 'happy'][(i + Math.floor(this.t / 6)) % 4], look: [Math.sin(this.t * 0.7 + i), 0] }); g.globalAlpha = 1; tag(g, p, x, 966, 28, { max: gap - 8 }); const pr = net?.peers.get(p.id); if (!p.bot && gap > 100) text(g, !p.connected ? 'connecting' : pr?.mode === 'cloud' ? 'via cloud' : pr?.rtt != null ? `${pr.rtt} ms` : '', x, 999, 22, { c: INK, w: 700 }); });
    // a VPN on the TV laptop or a phone on mobile data is the usual reason for lag, so say it before the game starts
    const slow = L.filter((p) => { const q = net?.peers.get(p.id); return !p.bot && p.connected && q && (q.mode === 'cloud' || q.rtt > 70); }); this.slowT = slow.length ? (this.slowT || 0) + 1 / 60 : 0;
    if (this.slowT > 5) { rr(g, 92, 756, 880, 50, 25, C.mustard); const hum = L.filter((p) => !p.bot && p.connected).length; text(g, slow.length === hum && hum > 1 ? 'Everyone is laggy. Turn off the VPN on this computer.' : `${slow.slice(0, 3).map((p) => p.name).join(', ')}: slow link. Same wifi as the TV, VPN off.`, 532, 782, 32, { max: 830 }); }
    if (!n) text(g, 'The shelf is empty. Scan the code.', 960, 976, 48, { c: INK });
    const v = vip(); if (n) text(g, n < 2 ? 'Two fruit minimum' : S.here ? `The host starts the night. About ${estimate()} minutes.` : S.resume ? 'SPACE carries on where you left off. N starts over.' : `${v ? `${v.name} can start from their phone, or press` : 'Press'} SPACE. About ${estimate()} minutes. L changes the length: ${LEN[S.len]}, ${games(perCut(n))} before every duel.`, 98, y + 456, 32, { c: PAPER, w: 700, align: 'left', max: 1040 }); 
    if (S.hall.length && !S.gate) text(g, `Reigning fruit: ${S.hall[0].name}`, 1480, 766, 30, { c: PAPER, w: 700 });
    if (S.admin && !S.gate) { rr(g, PILL.x, PILL.y, PILL.w, PILL.h, 23, C.leafD); text(g, S.here ? 'Host computer connected. Not yours? Click.' : 'Host computer is away. Click to forget it.', PILL.x + PILL.w / 2, PILL.y + 23, 24, { c: PAPER, w: 700, max: PILL.w - 30 }); }
  }
}
const PILL = { x: 1476, y: 1024, w: 430, h: 44 };
const base = () => location.origin + location.pathname.replace(/tv\.html$/, ''), shortUrl = () => base().replace(/^https?:\/\//, '').replace(/\/$/, '');
let qrC = null, qrFor = null; function qr(g, x, y, s) { const u = `${base()}?r=${S.code}`; if (qrFor !== u) { qrFor = u; const q = qrcode(0, 'M'); q.addData(u); q.make(); const n = q.getModuleCount(), k = 12; qrC = document.createElement('canvas'); qrC.width = qrC.height = n * k; const c = qrC.getContext('2d'); c.fillStyle = PAPER; c.fillRect(0, 0, n * k, n * k); c.fillStyle = INK; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) c.fillRect(j * k, i * k, k, k); } g.imageSmoothingEnabled = false; g.drawImage(qrC, x, y, s, s); g.imageSmoothingEnabled = true; }

class Intro extends Timed { // what are we playing, how do I hold my phone
  constructor(K, ps) { super(K.demo ? 12 : 9.5); this.K = K; this.ps = ps; A.setMusic(K.music); A.play('chime'); for (const p of S.players) G.ui(p, ps.includes(p) || K.everyone ? { ...K.ctl, soon: 1 } : { s: 'ghost', big: 'You are punch', small: 'Heckle the living.' }); }
  draw(g) { const K = this.K, t = this.t; tray(g, K.bg, 'rgba(0,0,0,.16)', 'rgba(255,255,255,.12)'); awning(g, t, C.mustard, 70); g.save(); g.translate(960, 300); g.rotate(-0.02); const k = outBack(t * 2.4); g.scale(k, k); text(g, K.title, 0, 0, 190, { show: 1, c: PAPER, stroke: INK, sw: 40, max: 1660 }); g.restore();
    K.demo?.(g, t); card(g, K.demo ? 912 : 780, 600, K.demo ? 820 : 1080, 300, { rot: -0.01, sc: outExpo(t * 1.6 - 0.2) || 0.001, in: () => para(g, K.how, 0, 4, K.demo ? 50 : 54, K.demo ? 740 : 960, { w: 700 }) }); phone(g, 1560, 572, K.ctl, t); const n = this.ps.length, gap = Math.min(170, 1700 / n), s = clamp(gap * 0.95, 96, 150); this.ps.forEach((p, i) => { const x = 960 + (i - (n - 1) / 2) * gap; drawFruit(g, { kind: p.fruit, x, y: 990 - Math.abs(Math.sin(t * 5 + i)) * 12, s, t, seed: i, face: 'happy' }); tag(g, p, x, 1022, 24, { max: gap - 4 }); }); }
}
function phone(g, x, y, c, t) { g.save(); g.translate(x, y); const sh = c.s === 'shake' ? Math.sin(t * 26) * 0.14 * (Math.sin(t * 2) > -0.3 ? 1 : 0) : 0; g.rotate(0.05 + sh); rr(g, -128, -222, 256, 444, 36, INK); rr(g, -114, -206, 228, 412, 24, '#e8dccb'); const b = Math.sin(t * 4) > 0; const btn = (px, py, r, l, on, z = 0.5) => { g.fillStyle = '#7c1a17'; g.beginPath(); g.arc(px, py + 8, r, 0, TAU); g.fill(); g.fillStyle = C.tomato; g.beginPath(); g.arc(px, py + (on ? 6 : 0), r, 0, TAU); g.fill(); text(g, l, px, py + (on ? 7 : 1), r * z, { c: '#fff', max: r * 1.7 }); };
  if (c.s === 'stick') { g.fillStyle = 'rgba(42,18,22,.18)'; g.beginPath(); g.arc(-50, 96, 52, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(-50 + Math.cos(t * 3) * 22, 96 + Math.sin(t * 3) * 22, 28, 0, TAU); g.fill(); btn(60, 96, 42, c.btn, b); text(g, 'move', -50, 176, 28, { w: 700 }); text(g, 'tap', 60, 176, 28, { w: 700 }); }
  else if (c.s === 'two') { const a = c.demo(t); for (const [x, l, on] of [[-54, 'L', a > 0.12], [54, 'R', a < -0.12]]) { btn(x, 20, 46, l, on, 0.9); if (on) { g.strokeStyle = C.mustard; g.lineWidth = 12; g.beginPath(); g.arc(x, 24, 55, 0, TAU); g.stroke(); } } text(g, a > 0.12 ? 'hold LEFT' : a < -0.12 ? 'hold RIGHT' : 'let go', 0, 142, 38, { w: 800 }); } else if (c.s === 'choice') { ['Town', 'Cocktail', 'Made up'].forEach((l, i) => { rr(g, -92, -60 + i * 78, 184, 62, 14, [C.mustard, C.pink, '#b6e07a'][i]); text(g, l, 0, -28 + i * 78, 34); }); text(g, 'pick fast', 0, -120, 34, { w: 700 }); }
  else if (c.s === 'shake') { text(g, 'shake', 0, -130, 48); btn(0, 40, 78, 'POP IT', Math.sin(t * 2) < -0.6); } else if (c.s === 'hold') { btn(0, 20, 88, c.tap ? 'TAP' : 'HOLD', b); text(g, c.tap ? 'once' : 'then let go', 0, 156, 34, { w: 700 }); } else { ['A', 'B', 'C'].forEach((l, i) => { rr(g, -92, -70 + i * 72, 184, 56, 12, i === 1 ? C.mustard : PAPER); text(g, `friend ${l}`, 0, -41 + i * 72, 30); }); text(g, 'vote', 0, -130, 40); } g.restore(); }

class Play { // countdown wrapper around a mini game
  constructor(K, ps) { this.K = K; this.g = new K(G, ps); this.pre = K === Likely || K === Town ? 0 : FAST ? 0.6 : 3; this.last = 9; this.done = false; for (const p of ps) G.ui(p, K.ctl); }
  tick(dt) { if (this.pre > 0) { const c = Math.ceil(this.pre); if (c !== this.last) { this.last = c; A.play('count'); } this.pre -= dt; if (this.pre <= 0) A.play('go'); return; } this.g.tick(dt); this.done = this.g.done; }
  press(p, b, l) { if (this.pre <= 0) this.g.press(p, b, l); } release(p, b, l) { this.g.release(p, b, l); } input(p, m, l) { if (this.pre <= 0) this.g.input(p, m, l); }
  draw(g) { this.g.draw(g); if (this.pre > 0) { const c = Math.ceil(this.pre); big(g, c, 1.6 - 0.6 * outExpo((c - this.pre) * 2), 520, C.mustard); } }
}

class Receipt extends Timed { // results + standings on one till roll
  constructor(K, rank, next) {
    super(K ? 9 : 6); this.K = K; this.win = rank[0][0]; this.L = byScore(alive()); this.low = next ? this.L.slice(-next) : []; A.setMusic('muzak'); A.play('till'); this.pr = 0; const last = rank.at(-1)[0];
    G.say(Math.random() < 0.6 ? line('rank', this.win.name) : line('last', last.name)); for (const p of S.players) { const i = this.L.indexOf(p); G.ui(p, p.alive ? { s: 'msg', big: p.gain >= 500 ? 'You won that' : `+${euro(p.gain)}`, small: this.low.includes(p) ? 'You are in the bargain bin. Warm up your sword arm.' : `Worth ${euro(p.score)} per kilo. ${ord(i + 1)} on the shelf.`, good: p.gain >= 500 } : { s: 'ghost', big: 'Still punch', small: 'Throw something.' }); }
  }
  tick(dt) { super.tick(dt); const k = Math.min(this.L.length, Math.floor((this.t - 0.5) / 0.16)); if (k > this.pr) { this.pr = k; A.play('print'); } }
  draw(g) {
    tray(g, '#5a4a8c', '#4b3d78', '#7a6ab0'); const w = this.win, t = this.t; drawFruit(g, { kind: w.fruit, x: 460, y: 850, s: 400, t, face: 'smug', arms: [-104, -40, 104, -70 + Math.sin(t * 5) * 8], hold: (q) => trophy(q) }); planks(g, 850, 230); text(g, w.name, 460, 190, 130, { show: 1, c: PAPER, stroke: INK, sw: 26, max: 800 }); text(g, `wins ${this.K.title}`, 460, 290, 50, { c: C.mustard, max: 800 });
    const n = this.L.length, rh = Math.min(74, 720 / n), hgt = 190 + n * rh, vis = clamp((t - 0.2) / (0.4 + n * 0.16)), y0 = Math.max(20, 540 - hgt / 2), X = 1000, RW = 780, sh = hgt * vis; g.save(); g.shadowColor = 'rgba(20,5,20,.4)'; g.shadowBlur = 30; g.shadowOffsetY = 14; g.fillStyle = '#fffdf7'; g.beginPath(); g.moveTo(X, y0); g.lineTo(X + RW, y0); g.lineTo(X + RW, y0 + sh); for (let i = 0; i < 26; i++) g.lineTo(X + RW - (i + 0.5) * RW / 26, y0 + sh + (i % 2 ? 0 : 14)); g.lineTo(X, y0 + sh); g.fill(); g.restore(); g.save(); g.beginPath(); g.rect(X - 200, y0, RW + 400, sh); g.clip();
    text(g, 'PRICE PER KILO', X + RW / 2, y0 + 62, 50, { mono: 1 }); g.strokeStyle = INK; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(X + 40, y0 + 112); g.lineTo(X + RW - 40, y0 + 112); g.stroke(); g.setLineDash([]); const fs = Math.min(42, rh * 0.62);
    this.L.forEach((p, i) => { const y = y0 + 128 + rh * (i + 0.5), lo = this.low.includes(p); if (lo) { g.fillStyle = '#ffe100'; g.fillRect(X + 24, y - rh / 2 + 3, RW - 48, rh - 6); } g.drawImage(sprite(p.fruit), X + 34, y - rh * 0.62, rh * 1.24, rh * 1.24); text(g, p.name, X + 60 + rh, y + 2, fs, { mono: 1, align: 'left', max: 330 }); text(g, `+${euro(p.gain)}`, X + RW - 210, y + 2, fs * 0.72, { mono: 1, align: 'right', c: '#7a6a62' }); text(g, euro(p.score), X + RW - 44, y + 2, fs, { mono: 1, align: 'right' }); }); g.restore();
    if (this.low.length && t > this.d * 0.5) { const k = outBack((t - this.d * 0.5) * 4); reduced(g, X - 88, y0 + 128 + rh * (n - this.low.length / 2), 1.05 * k, -0.2); if (!this.b) { this.b = 1; A.play('buzz'); } }
  }
}
const ord = (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
function trophy(g) { g.save(); g.translate(0, -30); g.fillStyle = PAPER; g.strokeStyle = PAPER; g.lineWidth = 12; const p = new Path2D('M-24-34 L24-34 C24 0 14 10 5 14 L5 28 L18 34 L-18 34 L-5 28 L-5 14 C-14 10-24 0-24-34Z'); g.lineJoin = 'round'; g.stroke(p); g.fillStyle = C.mustard; g.fill(p); g.restore(); }

class DuelIntro extends Timed { // staredown + everybody else places a bet
  constructor(a, b, final) { super(final ? 11 : 10); this.a = a; this.b = b; this.final = final; this.bets = new Map(); A.setMusic('duel'); A.play('alarm'); setTimeout(() => G.say(final ? line('final', a.name, b.name) : `${line('bottom', a.name, b.name)} ${line('duel')}`), 500); for (const p of S.players) G.ui(p, p === a || p === b ? { ...Duel.ctl, soon: 1 } : { s: 'bet', a: brief(a), b: brief(b), note: betNote(p, final) }); }
  input(p, m) { if (m.k !== 'b' || p === this.a || p === this.b) return; const w = m.id === this.a.id ? this.a : m.id === this.b.id ? this.b : null; if (w) { if (!this.bets.has(p)) A.play('till'); this.bets.set(p, w); } }
  tick(dt) { super.tick(dt); for (const p of S.players) if (p.bot && p !== this.a && p !== this.b && !this.bets.has(p) && this.t > 1 + (p.tie * 5)) this.bets.set(p, Math.random() < 0.5 ? this.a : this.b); }
  draw(g) {
    const t = this.t, fa = FRUITS[this.a.fruit], fb = FRUITS[this.b.fruit]; g.fillStyle = fa.d; g.fillRect(0, 0, W, H); g.fillStyle = fb.d; g.beginPath(); g.moveTo(1060, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(860, H); g.fill(); g.strokeStyle = PAPER; g.lineWidth = 14; g.beginPath(); g.moveTo(1060, -20); g.lineTo(860, H + 20); g.stroke();
    const k = outExpo(t * 1.4), fr = [[this.a, 470, 1], [this.b, 1450, -1]]; for (const [p, x, s] of fr) { drawFruit(g, { kind: p.fruit, x: x - s * (1 - k) * 900, y: 800, s: 520, t, flip: s < 0, face: 'mad', look: [0.8, 0], arms: [-110, 40, 110, -30 + Math.sin(t * 6) * 6] }); text(g, p.name, x, 890, 110, { show: 1, c: PAPER, stroke: INK, sw: 24, max: 760 }); const B = [...this.bets].filter(([, w]) => w === p).map(([q]) => q); B.forEach((q, i) => { const per = 5; tag(g, q, x + ((i % per) - (Math.min(per, B.length - Math.floor(i / per) * per) - 1) / 2) * 158, 976 + Math.floor(i / per) * 50, 26, { max: 150 }); }); }
    text(g, 'vs', 960, 500, 190, { show: 1, c: C.mustard, stroke: INK, sw: 40, rot: -0.08 }); if (!this.final) { reduced(g, 250, 250, 1.35, -0.18); reduced(g, 1670, 250, 1.35, 0.14); text(g, 'The low hanging fruit', 960, 120, 92, { show: 1, c: PAPER, stroke: INK, sw: 22 }); text(g, 'Best of three. Loser goes in the blender', 960, 210, 46, { c: PAPER }); } else { text(g, 'The Final Squeeze', 960, 130, 130, { show: 1, c: PAPER, stroke: INK, sw: 28 }); const e = this.a.score === this.b.score ? null : this.a.score > this.b.score ? this.a : this.b; if (e) text(g, `Best of three. ${e.name} is worth more and gets a spare life in round one`, 960, 236, 44, { c: PAPER, max: 1500 }); else text(g, 'Best of three', 960, 236, 44, { c: PAPER }); } para(g, 'Bets close when the swords come out', 960, 680, 36, 260, { c: PAPER, stroke: INK, sw: 9 });
  }
}
// Second Squeeze: once three fruit are left, the blended one with the most right bets comes back. Only in groups of six or more, and once.
const comeback = () => S.n0 >= 6 && !S.revived, bets = (n) => `${n} right ${n === 1 ? 'bet' : 'bets'}`;
const betNote = (p, final) => p.alive ? `Right bet: +€0.50 for you.${comeback() ? ' It also helps you come back if you get blended.' : ''}` : final || !comeback() ? 'No prize left. Just pride.' : `You have ${bets(p.bets)}. When three fruit are left, the blended one with the most right bets comes back.`;
class DuelHow extends Timed { // once a night, before the first duel
  constructor(a, b, final) { super(17); Object.assign(this, { a, b, final }); A.setMusic('duel'); A.play('chime'); for (const p of S.players) G.ui(p, p === a || p === b ? { ...Duel.ctl, soon: 1 } : { s: 'msg', big: 'How to duel', small: 'Watch the TV. Next time it could be you.' }); }
  draw(g) { duelHow(g, this.t, this.a, this.b, this.final); }
}
const brief = (p) => ({ id: p.id, name: p.name, fruit: p.fruit });

class Blender extends Timed {
  constructor(l, w, right) { super(7.5); this.l = l; this.w = w; this.right = right; A.setMusic(null); setTimeout(() => G.say(line('dead', l.name)), 300); this.st = 0; }
  tick(dt) { super.tick(dt); if (this.t > 1.5 && !this.st) { this.st = 1; A.play('blender'); } if (this.t > 1.5 && this.t < 3.8) { G.fx.shake = Math.max(G.fx.shake, 5); if (Math.random() < 0.4) { const f = FRUITS[this.l.fruit]; G.fx.burst(960, 330, [f.c, f.l, f.d], 3, 460, { a: -Math.PI / 2, up: 60 }); } } }
  draw(g) {
    const t = this.t, f = FRUITS[this.l.fruit], j = t > 1.5 && t < 3.8 ? rand(-6, 6) : 0; tray(g, '#0f6e78', '#0b5a63', '#2d8f99'); planks(g, 900, 180); g.save(); g.translate(960 + j, 0); rr(g, -170, 760, 340, 150, [24, 24, 10, 10], '#3a2a30'); g.fillStyle = C.tomato; g.beginPath(); g.arc(0, 838, 34, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; const jar = new Path2D('M-190 300 L190 300 L140 760 L-140 760Z'); g.fill(jar); g.save(); g.clip(jar);
    if (t < 1.6) { const k = clamp(t / 0.7) ** 2, y = lerp(-200, 610, k); drawHalf(g, this.l.fruit, -1, -46, y - 40, 230, -0.5 - t); drawHalf(g, this.l.fruit, 1, 56, y + 40, 230, 0.7 + t); } else { const lv = lerp(700, 420, outExpo((t - 1.5) / 2)); g.fillStyle = f.c; g.beginPath(); g.moveTo(-220, 780); for (let i = 0; i <= 16; i++) g.lineTo(-220 + i * 27.5, lv + Math.sin(i * 0.9 + t * 16) * (t < 3.8 ? 22 : 4)); g.lineTo(220, 780); g.fill(); g.fillStyle = f.d; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(Math.sin(t * 9 + i * 2) * 120, lv + 60 + (i * 47) % 260, 12, 0, TAU); g.fill(); } if (t > 3.8) { g.save(); g.translate(0, 0); drawFace_(g, t); g.restore(); } } g.restore(); g.strokeStyle = PAPER; g.lineWidth = 12; g.lineJoin = 'round'; g.stroke(jar); g.restore();
    text(g, this.l.name, 960, 120, 130, { show: 1, c: PAPER, stroke: INK, sw: 28 }); text(g, 'has been discontinued', 960, 216, 54, { c: PAPER }); if (t > 2.6) { const k = outExpo((t - 2.6) * 2); drawFruit(g, { kind: this.w.fruit, x: 1900 - 400 * k, y: 900, s: 330, t, flip: true, face: 'happy' }); tag(g, this.w, 1900 - 400 * k, 950, 36); text(g, 'lives to be judged again', 1500, 1010, 34, { c: INK, w: 700 }); card(g, 330, 560, 480, 420, { rot: -0.03, sc: k || 0.01, in: () => { text(g, 'Bet right', 0, -150, 56, { show: 1 }); if (this.right.length) this.right.slice(0, 8).forEach((p, i) => tag(g, p, (i % 2 ? 1 : -1) * (this.right.length > 1 ? 108 : 0), -86 + Math.floor(i / 2) * 54, 28, { max: 208, label: `${p.name} ×${p.bets}` })); else para(g, 'Nobody. Not a single one of you.', 0, 0, 44, 400, { w: 700 }); if (comeback()) para(g, 'Most right bets brings one blended fruit back', 0, 164, 28, 420, { w: 700 }); } }); }
  }
}
function drawFace_(g, t) { g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 40 - 14, 540); g.lineTo(s * 40 + 14, 568); g.moveTo(s * 40 + 14, 540); g.lineTo(s * 40 - 14, 568); g.stroke(); } g.beginPath(); g.arc(0, 632, 26, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }

class Revive extends Timed {
  constructor(p, tied) { super(9); this.p = p; this.tied = tied; this.L = S.players.filter((q) => q === p || !q.alive).sort((x, y) => y.bets - x.bets || (y === p) - (x === p)).slice(0, 6); A.setMusic('muzak'); A.play('chime'); setTimeout(() => { G.say(line('revive', p.name)); A.play('fanfare'); }, 500); }
  draw(g) { const t = this.t, k = outExpo((t - 1) * 1.2); g.fillStyle = '#b9dbe6'; g.fillRect(0, 0, W, H); rr(g, 560, 150, 800, 860, 24, '#e9f5f9'); rr(g, 600, 190, 720, 780, 10, '#8fc3d4'); for (const y of [430, 690]) rr(g, 600, y, 720, 12, 0, '#e9f5f9'); drawFruit(g, { kind: this.p.fruit, x: 960, y: 920, s: 420, t, face: t > 1.4 ? 'happy' : 'sleep', tintCol: '#5cb4ff', tintA: 0.5 * (1 - clamp((t - 1.5) / 1.5)), arms: [-110, -60, 110, -60] }); g.save(); g.fillStyle = '#d4e8ef'; g.beginPath(); g.moveTo(560, 150); g.lineTo(560 + 800 * (1 - k), 150 + 40 * k); g.lineTo(560 + 800 * (1 - k), 1010 + 40 * k); g.lineTo(560, 1010); g.fill(); g.restore(); text(g, 'Second Squeeze', 960, 86, 110, { show: 1, c: PAPER, stroke: INK, sw: 26 }); if (t > 1.2) { card(g, 290, 520, 480, 470, { rot: -0.04, in: () => { text(g, 'One way back', 0, -170, 54, { show: 1, max: 420 }); para(g, `${this.p.name} got blended, but guessed ${this.p.bets} ${this.p.bets === 1 ? 'duel' : 'duels'} right. ${this.tied ? 'That tied for the most, so we drew straws.' : 'Nobody in the blender guessed more.'} Back in the game.`, 0, 34, 42, 410, { w: 700 }); } }); const L = this.L, hh = 130 + L.length * 62; card(g, 1630, 520, 480, hh, { rot: 0.03, in: () => { text(g, 'Right bets', 0, -hh / 2 + 62, 54, { show: 1 }); L.forEach((q, i) => { const y = -hh / 2 + 136 + i * 62; if (q === this.p) rr(g, -216, y - 29, 432, 58, 12, C.mustard); g.drawImage(sprite(q.fruit), -210, y - 34, 68, 68); text(g, q.name, -132, y + 2, 38, { align: 'left', max: 260 }); text(g, q.bets, 196, y + 2, 42, { align: 'right' }); }); } }); tag(g, this.p, 960, 964, 46); } }
}

class Champion {
  constructor(p, order) { this.t = 0; this.p = p; this.o = order; this.done = false; A.setMusic(null); A.play('fanfare'); setTimeout(() => { G.say(line('champ', p.name)); A.setMusic('muzak'); }, 1500); all((q) => (q === p ? { s: 'end', big: 'Fruit of the Year', small: 'Everyone else is a drink.', good: 1 } : { s: 'end', big: ord(order.indexOf(q) + 1), small: q.bets ? `And ${q.bets} winning ${q.bets > 1 ? 'bets' : 'bet'}. Not completely useless.` : 'Blended, not stirred.' })); }
  tick(dt) { this.t += dt; if (Math.random() < dt * 1.6) { G.fx.firework(rand(200, 1720), rand(130, 480), pick([C.mustard, C.pink, C.tomato, '#7fd07b', C.sky])); A.play('pop'); } if (Math.random() < dt * 5) G.fx.confetti(4); }
  skip() { if (this.t > 5) this.done = true; }
  draw(g) { const t = this.t, f = FRUITS[this.p.fruit]; g.fillStyle = '#17324f'; g.fillRect(0, 0, W, H); planks(g, 900, 180); rr(g, 380, 700, 620, 210, 10, C.woodD); rr(g, 390, 708, 600, 56, 6, C.wood); rr(g, 390, 772, 600, 56, 6, C.wood); rr(g, 390, 836, 600, 56, 6, C.wood); rr(g, 500, 742, 380, 116, 8, PAPER); text(g, `EXTRA CLASS ${year()}`, 690, 802, 46, { max: 350 }); drawFruit(g, { kind: this.p.fruit, x: 690, y: 712 - Math.abs(Math.sin(t * 4)) * 24, s: 330, t, face: 'happy', arms: [-112, -80, 112, -80], hold: trophy }); text(g, this.p.name, 690, 124, 170, { show: 1, c: C.mustard, stroke: INK, sw: 34, max: 1150 }); text(g, 'Fruit of the Year', 690, 240, 60, { c: PAPER });
    const n = this.o.length, rh = Math.min(66, 700 / n); card(g, 1500, 500, 640, 170 + n * rh, { rot: 0.015, in: () => { const y = -(170 + n * rh) / 2; text(g, 'Shelf life', 0, y + 70, 60, { show: 1 }); this.o.forEach((p, i) => { const yy = y + 130 + rh * (i + 0.5); text(g, i + 1, -270, yy, rh * 0.6, { align: 'left' }); g.drawImage(sprite(p.fruit), -226, yy - rh * 0.6, rh * 1.2, rh * 1.2); text(g, p.name, -126, yy, rh * 0.6, { align: 'left', max: 250 }); text(g, euro(p.score), 280, yy, rh * 0.54, { align: 'right', w: 700 }); }); } }); if (t > 6) text(g, 'SPACE for a rematch. Everyone is un-blended.', 960, 982, 38, { c: INK, w: 700 }); }
}
const year = () => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); };

// ---------- the night ----------
// One step at a time: a game, a duel, a comeback or the final. Every step starts from what is in S, so the host can
// drop out of a step at any moment (abort) and the loop simply works out what comes next.
const ABORT = Symbol('abort');
function run(scene) { return new Promise((res, rej) => { S.next = { scene, res }; S.rej = rej; }); }
function abort(end) { const r = S.rej; S.rej = S.next = S.res = null; S.end = !!end; S.pause = false; S.cap = null; r?.(ABORT); }
function award(rank) { const n = rank.length; for (const p of S.players) p.gain = 0; let place = 0; rank.forEach(([p, v], i) => { if (i && v !== rank[i - 1][1]) place = i; p.gain = n > 1 ? Math.round(500 * (1 - place / (n - 1)) / 5) * 5 : 500; if (place === 0) p.gain = 600; p.score += p.gain; p.tie = Math.random(); }); }
const byId = (id) => GAMES.find((K) => K.id === id), who = (id) => S.players.find((p) => p.id === id);
function nextGame() {
  const n = alive().length, ok = (K) => K && n >= K.min; if (Q.get('game')) return byId(Q.get('game'));
  const wish = [S.redo, S.q].map(byId).find(ok); if (wish) { if (wish.id === S.redo) S.redo = null; else S.q = null; S.first = 1; S.bag = S.bag.filter((id) => id !== wish.id); S.lastId = wish.id; return wish; }
  S.redo = null; if (!S.first) { S.first = 1; return PullOut; }
  let i = S.bag.findIndex((id) => ok(byId(id))); if (i < 0) { S.bag = shuffle(GAMES.map((K) => K.id).filter((id) => id !== S.lastId)); i = S.bag.findIndex((id) => ok(byId(id))); }
  S.lastId = S.bag.splice(i, 1)[0]; return byId(S.lastId);
}
const KEEP = ['out', 'since', 'bag', 'first', 'revived', 'duels'];
const snap = () => JSON.parse(JSON.stringify({ at: Date.now(), code: S.code, started: S.started, len: S.len, per: S.per, n0: S.n0, taught: S.taught, ...Object.fromEntries(KEEP.map((k) => [k, S[k]])), players: S.players.map(({ id, name, fruit, score, alive, bot, auto, bets, tie, place, duelled }) => ({ id, name, fruit, score, alive, bot, auto, bets, tie, place, duelled })) }));
function save() { try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch { /* private mode */ } }
function begin(step) { while (S.hist.length && !S.hist[S.hist.length - 1].step.applied) S.hist.pop(); S.step = step; S.hist.push({ snap: snap(), step }); if (S.hist.length > 12) S.hist.shift(); save(); }
function applied() { S.step.applied = true; save(); }

async function duel(a, b, final) {
  if (!S.taught) { await run(() => new DuelHow(a, b, final)); S.taught = true; }
  const intro = await run(() => new DuelIntro(a, b, final)); const edge = a.score === b.score ? null : a.score > b.score ? a : b; for (const p of S.players) if (p !== a && p !== b) G.ui(p, { s: 'ghost', big: intro.bets.get(p) ? `You bet on ${intro.bets.get(p).name}` : 'No bet, no opinion', small: 'Tap to throw. It will not help.' });
  const d = await run(() => { A.setMusic('duel'); return new Duel(G, a, b, { final, edge, warm: !FAST && !(a.duelled && b.duelled), knows: [a.duelled, b.duelled] }); }); a.duelled = b.duelled = true; const right = [...intro.bets].filter(([, w]) => w === d.winner).map(([p]) => p); right.forEach((p) => { p.bets++; if (p.alive) p.score += 50; }); d.loser.alive = false; d.loser.place = ++S.out; return { w: d.winner, l: d.loser, right };
}
async function playGame() {
  const K = nextGame(), ps = shuffle(alive()); begin({ type: 'game', game: K.id, label: K.title });
  await run(() => new Intro(K, ps)); const pl = await run(() => new Play(K, ps)), rank = pl.g.rank(); award(rank); S.since++; applied();
  const n = alive().length, cut = S.since >= S.per && n > 2 ? (n >= 9 ? 4 : 2) : 0; if (n) await run(() => new Receipt(K, rank, cut));
}
async function playDuel(a, b) {
  begin({ type: 'duel', label: `${a.name} v ${b.name}` }); const r = await duel(a, b); r.w.score += 200; S.duels.shift(); applied();
  G.ui(r.w, { s: 'msg', big: 'Still fresh', small: 'Survivor bonus: €2.00 per kilo.', good: 1 }); G.ui(r.l, { s: 'ghost', big: 'You are punch', small: comeback() ? 'Bet on the duels. Most right bets when three fruit are left comes back in.' : 'Throw something. It helps.' });
  await run(() => new Blender(r.l, r.w, r.right));
}
async function secondSqueeze() {
  S.revived = true; const gh = shuffle(S.players.filter((p) => !p.alive && (p.bot || p.connected))).sort((a, b) => b.bets - a.bets)[0]; if (!gh || !(gh.bets > 0)) return;
  gh.alive = true; gh.place = null; gh.score = Math.min(...alive().filter((p) => p !== gh).map((p) => p.score)); save(); G.ui(gh, { s: 'msg', big: 'You are back', small: 'Second squeeze. Do not waste it.', good: 1 });
  await run(() => new Revive(gh, S.players.some((p) => p !== gh && !p.alive && p.bets === gh.bets)));
}
// One step of the night. Returns true when it is over.
async function step() {
  S.duels = S.duels.filter((d) => d.every((id) => who(id)?.alive)); const L = byScore(alive()), n = L.length;
  if (n < 2) { await champion(L[0]); return true; }
  if (S.duels.length) return playDuel(...S.duels[0].map(who));
  if (!S.revived && S.n0 >= 6 && n <= 3) return secondSqueeze();
  if ((n > 2 || S.n0 <= 2) && S.since < S.per) return playGame();
  if (n > 2) { S.since = 0; S.duels = (n >= 9 ? [L.slice(-2), L.slice(-4, -2)] : [L.slice(-2)]).map((d) => d.map((p) => p.id)); return; }
  begin({ type: 'final', label: `The final, ${L[0].name} v ${L[1].name}` }); await duel(L[0], L[1], true); applied();
}
async function champion(w) {
  if (!w) return; w.place = 99; S.step = { type: 'champ' }; const order = [w, ...S.players.filter((p) => p !== w).sort((p, q) => (q.place || 0) - (p.place || 0))];
  // a little late, so a result the host undoes never reaches the hall of fame
  if (!w.bot || w.auto) { const rec = { name: w.name, fruit: w.fruit, score: w.score, players: S.players.length }; S.crown = setTimeout(() => { net?.crown(rec); S.hall.unshift({ name: rec.name }); }, 20000); }
  S.started = false; save(); await run(() => new Champion(w, order));
}
async function tournament() {
  if (!S.resume) { for (const p of S.players) Object.assign(p, { score: 0, alive: true, bets: 0, place: null, duelled: false }); Object.assign(S, { taught: false, out: 0, since: 0, revived: false, bag: [], first: 0, duels: [], n0: S.players.length, per: perCut(S.players.length) }); }
  S.resume = null; S.started = true; S.hist = []; S.redo = null; save();
  for (;;) {
    try { if (await step()) break; } catch (e) {
      if (e !== ABORT) { oops(e); await new Promise((r) => setTimeout(r, 800)); } // a broken game is skipped, the night goes on
      if (S.end) { S.end = false; break; }
    }
  }
  S.started = false; S.step = null; S.hist = []; S.duels = []; S.q = S.redo = null; for (const p of S.players) if (p.auto) p.auto = p.bot = false;
  S.players = S.players.filter((p) => p.bot || net?.connected(p.id)); for (const p of S.players) Object.assign(p, { score: 0, alive: true, wob: 1 }); save();
}
function oops(e) { console.error(e); S.err = { m: String(e?.message || e).slice(0, 160), at: Date.now() }; }
addEventListener('error', (e) => { if (e.message && S.err?.m !== e.message.slice(0, 160)) oops(e); });

// ---------- the host's computer ----------
const KIND = [[Lobby, 'lobby'], [Intro, 'intro'], [Play, 'game'], [Receipt, 'results'], [DuelHow, 'how'], [DuelIntro, 'bets'], [Duel, 'duel'], [Blender, 'blender'], [Revive, 'revive'], [Champion, 'champ']];
const kind = () => (S.next && S.closing ? 'change' : KIND.find(([K]) => S.scene instanceof K)?.[1] || 'change');
const inStep = () => S.step && !S.step.applied && S.step.type !== 'champ', canNow = () => S.step?.type === 'game' && (!S.step.applied || S.since < S.per);
const undoable = () => { for (let i = S.hist.length - 1; i >= 0; i--) if (S.hist[i].step.applied) return i; return -1; };
function edit(p, fn) { fn(p); for (const h of S.hist) { const q = h.snap.players.find((x) => x.id === p.id); if (q) fn(q); } save(); } // corrections survive an undo
function leaveDuel(p) { // somebody in, or on their way to, a duel is gone: the other one lives
  if (S.scene instanceof Duel && !S.scene.over) { const f = S.scene.F.map((x) => x.p); if (f.includes(p)) return S.scene.force(f.find((x) => x !== p)); }
  if (alive().length < 2 || ((S.step?.type === 'duel' || S.step?.type === 'final') && !S.step.applied && (S.scene.a === p || S.scene.b === p))) abort();
}
const CMD = { // each returns a sentence when it cannot be done
  go() { if (S.gate) open(true); if (S.mid?.on) return CMD.next(); if (!(S.scene instanceof Lobby)) return 'The night has already started.'; if (S.players.length < 2) return 'You need at least two players.'; S.scene.done = true; },
  pause(m) { S.pause = !!m.v; },
  next() { if (S.mid?.on) { if (!S.mid.hit) return 'The countdown is running.'; endMid(); return; } S.pause = false; if (S.scene instanceof Play || S.scene instanceof Duel || S.scene instanceof Lobby) return 'Nothing to skip right now.'; S.scene.done = true; },
  end() { if (!(S.scene instanceof Play)) return 'No game is running.'; S.pause = false; S.scene.pre = 0; S.scene.done = true; },
  toss() { if (!inStep() || S.step.type !== 'game') return 'No game is running.'; abort(); },
  restart() { if (!inStep()) return 'That one is already finished. Use undo.'; if (S.step.type === 'game') S.redo = S.step.game; abort(); },
  undo() {
    const i = undoable(); if (i < 0) return 'Nothing to undo yet.'; const { snap: o, step: st } = S.hist[i]; S.hist.length = i; clearTimeout(S.crown);
    for (const k of KEEP) S[k] = o[k]; for (const q of o.players) { const p = who(q.id); if (p) { const { score, alive, bets, tie, place, duelled } = q; Object.assign(p, { score, alive, bets, tie, place, duelled }); } }
    S.redo = st.game || null; S.started = true; abort(); save();
  },
  win(m) { const p = who(m.id); if (!(S.scene instanceof Duel) || S.scene.over || !S.scene.F.some((f) => f.p === p)) return 'No duel is running.'; S.pause = false; S.scene.force(p); },
  game(m) {
    const K = byId(m.id); if (!K) return 'Unknown game.'; const n = S.started ? alive().length : S.players.length; if (n < K.min) return `${K.title} needs ${K.min} players.`;
    if (!m.now) { S.q = S.q === K.id ? null : K.id; return; } if (S.scene instanceof Lobby) { S.q = K.id; S.resume = null; return CMD.go(); } if (!canNow()) return 'A duel comes first. You can still queue it.'; S.q = K.id; S.redo = null; abort();
  },
  len(m) { S.len = clamp(m.v | 0, 0, 2); if (S.started || S.resume) { S.per = perCut(S.n0); save(); } else all(lobbyUI); },
  final() {
    const L = byScore(alive()); if (!S.started || L.length < 3) return 'The final is already next.'; for (const p of L.slice(2).reverse()) { p.alive = false; p.place = ++S.out; G.ui(p, { s: 'ghost', big: 'You are punch', small: 'The host called the final early. Take it up with them.' }); }
    Object.assign(S, { duels: [], revived: true, since: S.per }); save(); abort();
  },
  lobby() { if (!S.started && S.step?.type !== 'champ') { if (!S.resume) return 'You are already in the lobby.'; S.resume = null; for (const p of S.players) Object.assign(p, { score: 0, alive: true, bets: 0 }); all(lobbyUI); save(); return; } if (S.gate) open(true); abort(true); },
  bot() { if (S.started || S.resume) return 'Bots can only join in the lobby.'; if (S.players.length >= 16) return 'The shelf is full.'; addBot(); },
  mute(m) { A.mute(!!m.v); S.muted = !!m.v; },
  low(m) { setLow(!!m.v); },
  reload() { save(); try { sessionStorage.setItem('lhf-open', '1'); } catch { /* the TV asks for a click instead */ } setTimeout(() => location.reload(), 500); },
  score(m) { const p = who(m.id), d = clamp(m.v | 0, -1000, 1000); if (!p) return 'That player has left.'; edit(p, (q) => { q.score = Math.max(0, q.score + d); }); if (!p.bot) push(p); },
  auto(m) { const p = who(m.id); if (!p || (p.bot && !p.auto)) return 'That player has left.'; p.auto = p.bot = !!m.v; p.inp = { x: 0, y: 0 }; p.sent = null; p.connected = net.connected(p.id); push(p); save(); },
  blend(m) { const p = who(m.id); if (!p?.alive || !S.started) return 'That fruit is not in the game.'; if (alive().length < 3) return 'Only two left. Pick the winner of the duel instead.'; edit(p, (q) => { q.alive = false; q.place = S.out + 1; }); S.out++; G.ui(p, { s: 'ghost', big: 'You are punch', small: 'The host has spoken. Throw something.' }); leaveDuel(p); },
  back(m) { const p = who(m.id); if (!p || p.alive || !S.started) return 'That fruit is already in the game.'; const low = Math.min(...alive().map((q) => q.score)); edit(p, (q) => { q.alive = true; q.place = null; q.score = Math.max(q.score, low); }); G.ui(p, { s: 'msg', big: 'You are back', small: 'The host let you in from the next game.', good: 1 }); },
  kick(m) { const p = who(m.id); if (!p) return 'That player has left.'; const inGame = p.alive; if (!p.bot || p.auto) net.kick(p.id); S.players.splice(S.players.indexOf(p), 1); Object.assign(p, { bot: true, auto: false, alive: false }); save(); if (S.started && inGame) leaveDuel(p); },
};
function report() {
  if (!net?.code || !S.scene) return; const d = S.scene instanceof Duel ? S.scene : null, u = undoable(), k = S.mid?.on ? 'midnight' : kind();
  const now = S.started ? alive().length : S.players.length;
  const s = { admin: S.admin, k, gate: S.gate, pause: S.pause, started: S.started, resume: !!S.resume, step: S.step && { type: S.step.type, label: S.step.label, game: S.step.game, done: !!S.step.applied }, len: S.len, per: S.started ? S.per : perCut(Math.max(2, S.players.length)), since: S.since || 0, min: estimate(), q: S.q, midHit: !!S.mid?.hit,
    undo: u < 0 ? null : S.hist[u].step.label, can: { now: S.scene instanceof Lobby ? S.players.length > 1 : canNow(), restart: !!inStep(), final: S.started && now > 2 }, duel: d && !d.over ? { round: d.round, phase: d.phase, f: d.F.map((f) => ({ id: f.p.id, name: f.p.name, fruit: f.p.fruit, wins: f.wins })) } : null,
    muted: !!S.muted, sound: A.ready(), low: S.low, fps: Math.round(S.fps), hidden: document.hidden, err: S.err || null, ack: S.ack || null, games: GAMES.map((K) => ({ id: K.id, title: K.title, ok: now >= K.min, min: K.min })),
    players: S.players.map((p) => { const q = net.peers.get(p.id); return { id: p.id, name: p.name, fruit: p.fruit, score: p.score, alive: p.alive, bot: p.bot && !p.auto, auto: !!p.auto, on: p.auto ? net.connected(p.id) : !!p.connected, rtt: q?.rtt ?? null, cloud: q?.mode === 'cloud' }; }) };
  const j = JSON.stringify(s), n = Date.now(); if (j === S.sentAdm && n - (S.admAt || 0) < 2500) return; S.sentAdm = j; S.admAt = n; net.report(JSON.stringify({ ...s, at: n }));
}
const ADM = 'lhf-host', nope = new Set();
function setAdmin(uid) { S.admin = uid; try { localStorage.setItem(ADM, JSON.stringify({ code: S.code, uid })); } catch { /* private mode */ } }
function listen() {
  try { const a = JSON.parse(localStorage.getItem(ADM)); if (a?.code === S.code) S.admin = a.uid; } catch { /* ignore */ }
  net.control({
    onHere(L) { S.L = L; if (!S.admin) { const u = L.find((x) => !nope.has(x)); if (u) setAdmin(u); } const h = L.includes(S.admin); if (h !== S.here) { S.here = h; for (const p of S.players) if (!p.bot) push(p); } report(); },
    onCmd(uid, m, id) { if (uid !== S.admin) return; if (m.k === 'bye') { setAdmin(null); S.here = false; report(); return; } let no = null; try { no = (Object.hasOwn?.(CMD, m.k) ?? CMD[m.k]) ? CMD[m.k](m) || null : 'Unknown command.'; } catch (e) { oops(e); no = 'That did not work.'; } S.ack = { id, no }; report(); },
  });
  setInterval(report, 500);
}
function forget() { nope.add(S.admin); setAdmin(null); S.here = false; for (const p of S.players) if (!p.bot) push(p); report(); }
function advance() { if (S.gate) { open(); return; } if (S.mid?.on) { if (S.mid.after > 4) endMid(); return; } if (S.pause) { S.pause = false; return; } S.scene?.skip?.(); }

// ---------- midnight waits for nobody ----------
const midAt = Q.has('midnight') ? Date.now() + +Q.get('midnight') * 1000 : (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); })();
const isNYE = Q.has('midnight') || (new Date().getMonth() === 11 && new Date().getDate() === 31);
function firework(p) { G.fx.firework(rand(160, 1760), rand(130, 640), FRUITS[p.fruit].c); A.play('pop'); }
function endMid() { S.mid = { over: 1 }; for (const p of S.players) if (!p.bot) { p.sent = null; push(p); } A.setMusic(S.midMusic || 'muzak'); }
function midnight(dt) {
  if (!isNYE || S.mid?.over) return false; const left = (midAt - Date.now()) / 1000; if (left > 12) return false; if (!S.mid) { S.mid = { on: true, last: 99, after: 0 }; G.say('Put your swords down. Put your drinks up.'); for (const p of S.players) if (!p.bot) push(p); }
  const n = Math.ceil(left); if (left > 0) { if (n !== S.mid.last && n <= 10) { S.mid.last = n; A.play(n <= 3 ? 'go' : 'count'); } } else { if (!S.mid.hit) { S.mid.hit = 1; A.play('boom'); A.play('fanfare'); G.say('Happy new year, you gorgeous rotten things. Kiss somebody who agrees to it.'); for (let i = 0; i < 6; i++) G.fx.firework(rand(200, 1700), rand(150, 600), pick([C.mustard, C.pink, C.tomato, '#7fd07b'])); G.fx.confetti(140); A.setMusic('game'); } S.mid.after += dt; if (Math.random() < dt * 2.4) { G.fx.firework(rand(160, 1760), rand(120, 560), pick([C.mustard, C.pink, C.tomato, '#7fd07b', C.sky, PAPER])); A.play('pop'); } if (Math.random() < dt * 6) G.fx.confetti(5); if (S.mid.after > 75) endMid(); } S.mid.t = (S.mid.t || 0) + dt; return true;
}
function drawMid() { const left = (midAt - Date.now()) / 1000, t = S.mid.t || 0; g.fillStyle = '#1b1433'; g.fillRect(0, 0, W, H); g.fillStyle = PAPER; for (let i = 0; i < 70; i++) g.fillRect((i * i * 37 + i * 331) % W, (i * i * 53 + i * 217) % 860, 4, 4); planks(g, 930, 150); if (left > 0) { const n = Math.ceil(left), k = 1 + 0.5 * (left % 1) ** 3; g.save(); g.translate(960, 440); g.scale(k, k); if (n <= 10) text(g, n, 0, 0, 520, { show: 1, c: n <= 3 ? C.tomato : C.mustard, stroke: INK, sw: 60 }); else text(g, 'Drinks up', 0, 0, 230, { show: 1, c: C.mustard, stroke: INK, sw: 40 }); g.restore(); } else { const k = outBack(S.mid.after * 2); g.save(); g.translate(960, 330); g.scale(k, k); text(g, 'Happy New Year', 0, 0, 210, { show: 1, c: C.mustard, stroke: INK, sw: 40 }); text(g, year(), 0, 220, 220, { show: 1, c: PAPER, stroke: INK, sw: 40 }); g.restore(); if (S.mid.after > 6) text(g, 'Tap your phone to launch fireworks', 960, 1044, 36, { c: INK, w: 700 }); }
  const L = S.players.length ? S.players : [{ fruit: 'cherry', name: '' }], n = L.length, gap = Math.min(200, 1780 / n); L.forEach((p, i) => { const x = 960 + (i - (n - 1) / 2) * gap; drawFruit(g, { kind: p.fruit, x, y: 960 - (left > 0 ? 0 : Math.abs(Math.sin(t * 6 + i)) * 46), s: clamp(gap * 0.95, 110, 190), t, seed: i, face: left > 0 ? 'ooh' : 'happy', look: [0, -0.9], arms: [-90, -76, 90, -76] }); }); }

// ---------- frame ----------
let last = performance.now(), sc = 1, ox = 0, oy = 0;
function fit() { const r = Math.min(window.devicePixelRatio || 1, 2560 / innerWidth, 2) * (S.low ? 0.55 : 1); cv.width = Math.round(innerWidth * r); cv.height = Math.round(innerHeight * r); sc = Math.min(cv.width / W, cv.height / H); ox = (cv.width - W * sc) / 2; oy = (cv.height - H * sc) / 2; }
addEventListener('resize', fit); fit();
function setLow(v) { S.low = v; S.slow = 0; try { localStorage.setItem('lhf-low', v ? '1' : '0'); } catch { /* private mode */ } fit(); }
// Browsers built into a TV can be very weak. If it cannot keep up for a few seconds, draw fewer pixels.
function pace(d) { if (d <= 0 || d > 1 || document.hidden) return; S.fps += (1 / d - S.fps) * 0.03; S.slow = S.fps < 32 ? (S.slow || 0) + d : 0; if (S.slow > 5 && !S.low) { let was; try { was = localStorage.getItem('lhf-low'); } catch { /* private mode */ } if (was !== '0') setLow(true); } }
function shutter(k) { if (k <= 0) return; const h = H * k; g.fillStyle = '#c9ced2'; g.fillRect(0, h - H, W, H); g.fillStyle = '#a9b0b6'; for (let y = h - 30; y > -40; y -= 60) g.fillRect(0, y, W, 10); g.fillStyle = '#7f878e'; g.fillRect(0, h - 26, W, 26); }
function frame(now) {
  requestAnimationFrame(frame); pace((now - last) / 1000); let dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  if (S.next && S.wipe <= 0 && !S.closing) { if (S.scene && !FAST) { S.closing = true; A.play('whoosh'); } else swap(); } if (S.closing) { S.wipe += dt * 4.2; if (S.wipe >= 1.15) { S.wipe = 1; S.closing = false; swap(); } } else if (S.wipe > 0) S.wipe -= dt * 3.6;
  const m = midnight(dt); if (!m && !S.pause && S.scene && !S.closing) { try { for (let i = 0; i < SPEED && !S.scene.done; i++) S.scene.tick(dt); S.crash = 0; } catch (e) { if (!S.crash) oops(e); if (++S.crash > 150 && S.rej) { S.crash = 0; if (S.scene instanceof Lobby) location.reload(); else abort(); } } if (S.scene.done && S.res && !S.next) { const r = S.res; S.res = null; r(S.scene); } } if (!S.pause) G.fx.update(dt); if (S.cap) { S.cap.t += dt; if (S.cap.t > S.cap.d) S.cap = null; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0f1a18'; g.fillRect(0, 0, cv.width, cv.height); const k = G.fx.shake; g.setTransform(sc, 0, 0, sc, ox + rand(-k, k) * sc, oy + rand(-k, k) * sc); g.save(); g.beginPath(); g.rect(-30, -30, W + 60, H + 60); g.clip();
  if (m) drawMid(); else S.scene?.draw(g); G.fx.draw(g); G.fx.drawSplats(g); if (!m) shutter(clamp(S.wipe)); if (!(S.scene instanceof Lobby) && !m) { corner(); if (S.cap) caption(); } else if (S.cap) caption(); if (S.pause) { g.fillStyle = 'rgba(42,18,22,.72)'; g.fillRect(0, 0, W, H); big(g, 'Paused', 1, 500); text(g, S.here ? 'Back in a moment' : 'SPACE to carry on', 960, 640, 50, { c: PAPER }); } if (S.gate) gate(); else if (S.silent && !A.ready()) { rr(g, 610, 16, 700, 62, 31, INK); text(g, 'Press OK on the TV remote for sound', 960, 49, 38, { c: C.mustard }); } g.restore();
}
function swap() { const n = S.next; if (!n) return; S.next = null; G.fx.p = []; G.fx.splats = []; const s = typeof n.scene === 'function' && !n.scene.prototype ? n.scene() : n.scene; S.scene = s; S.res = n.res; }
function caption() { const c = S.cap, k = Math.min(1, c.t * 6, (c.d - c.t) * 5); g.save(); g.globalAlpha = clamp(k); g.font = '700 condensed 36px Archivo'; const w = Math.min(1500, g.measureText(c.s).width + 72), L = c.s.length > 92; const hh = L ? 104 : 60, y = H - hh - 8; rr(g, 960 - w / 2, y, w, hh, 30, INK); para(g, c.s, 960, y + hh / 2 + 1, L ? 34 : 36, 1360, { c: PAPER, w: 700 }); g.restore(); }
function corner() { const left = (midAt - Date.now()) / 1000; if (isNYE && left < 3600 && left > 0) { const s = Math.floor(left); rr(g, W - 238, H - 62, 224, 48, 24, left < 90 ? C.tomato : INK); text(g, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} to midnight`, W - 126, H - 37, 28, { c: '#fff', w: 700, max: 200 }); } else if (S.code) { rr(g, W - 134, H - 56, 120, 42, 21, INK); text(g, `#${S.code}`, W - 74, H - 34, 28, { c: PAPER }); } }
function gate() { g.fillStyle = 'rgba(15,77,68,.55)'; g.fillRect(0, 0, W, H); const k = 1 + 0.02 * Math.sin(performance.now() / 300); g.save(); g.translate(960, 560); g.scale(k, k); rr(g, -420, -92, 840, 184, 92, INK); rr(g, -408, -80, 816, 160, 80, C.mustard); text(g, 'Click to open the shop', 0, 4, 78, { show: 1, max: 720 }); g.restore(); text(g, 'Mouse, or OK on the TV remote. Turns on sound and full screen.', 960, 710, 38, { c: PAPER }); }
function loud() { A.unlock(); S.silent = false; if (!Q.has('nofs') && !document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch?.(() => {}); }
// Opened from the host's computer there is no click on this page, and browsers only allow sound after one.
function open(remote) { if (!S.gate) return; S.gate = false; if (remote === true) S.silent = true; else loud(); wake(); A.play('chime'); setTimeout(() => G.say(line('welcome')), 900); }
async function wake() { try { await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { wake(); last = performance.now(); } });

addEventListener('keydown', (e) => { if (e.repeat) return; const k = e.key.toLowerCase(); if (k === ' ' || k === 'enter') { e.preventDefault(); if (S.silent) loud(); else advance(); } else if (k === 'm') S.muted = A.mute(); else if (k === 'p') S.pause = !S.pause; else if (k === 'f') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch?.(() => {}); else if (k === 'b' && !S.started) addBot(); else if (k === 'l' && !S.started) { S.len = (S.len + 1) % 3; all(lobbyUI); } else if (k === 'n' && S.resume) { S.resume = null; localStorage.removeItem(KEY); for (const p of S.players) Object.assign(p, { score: 0, alive: true, bets: 0 }); all(lobbyUI); } });
cv.addEventListener('pointerdown', (e) => { if (S.gate) { open(); return; } if (S.silent) { loud(); return; } if (!(S.scene instanceof Lobby)) return; const r = cv.width / innerWidth, x = (e.clientX * r - ox) / sc, y = (e.clientY * r - oy) / sc; if (S.admin && x > PILL.x && x < PILL.x + PILL.w && y > PILL.y && y < PILL.y + PILL.h) { forget(); return; } if (y > 834) { const p = S.players.find((q) => Math.abs(q.lx - x) < 60); if (p) { if (p.bot) S.players.splice(S.players.indexOf(p), 1); else net.kick(p.id); } } });
let mt; addEventListener('mousemove', () => { document.body.classList.add('mouse'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('mouse'), 1800); });

async function boot() {
  let snap = null; try { snap = JSON.parse(localStorage.getItem(KEY)); if (snap && Date.now() - snap.at > 4 * 3600e3) snap = null; } catch { /* ignore */ }
  await Promise.all(['190px Shrikhand', '800 condensed 40px Archivo', '700 condensed 40px Archivo', '600 condensed 40px Archivo'].map((f) => document.fonts.load(f, 'Aé€')));
  for (let i = 0; i < +(Q.get('bots') || 0); i++) addBot(); if (snap?.started && !Q.has('bots')) { Object.assign(S, { len: snap.len, out: snap.out, bag: snap.bag, first: snap.first, since: snap.since, duels: snap.duels || [], per: snap.per, n0: snap.n0, revived: snap.revived, taught: snap.taught, resume: true }); for (const q of snap.players) Object.assign(addPlayer(q.id, q, q.bot), q); }
  try { S.low = localStorage.getItem('lhf-low') === '1'; fit(); } catch { /* private mode */ } requestAnimationFrame(frame);
  if (Q.has('offline')) S.code = '0000'; else { try { const { HostNet } = await import('./net-host.js'); net = new HostNet(H_); const wanted = snap?.code || Q.get('code'); S.code = await net.open(wanted); if (!S.resume) localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), code: S.code, started: false })); listen(); setInterval(() => { for (const p of S.players) if (!p.bot || p.auto) { const c = net.connected(p.id); if (c !== p.connected) { p.connected = c; if (!c) p.inp = { x: 0, y: 0 }; } } }, 1500); S.hall = await net.hall(); } catch (e) { console.error(e); S.status = 'No connection to the shop. Check the wifi, then reload.'; } }
  if (Q.has('auto')) { S.gate = false; } try { if (sessionStorage.getItem('lhf-open')) { sessionStorage.removeItem('lhf-open'); open(true); } } catch { /* the gate stays */ }
  for (;;) { await run(() => new Lobby()); await tournament(); }
}
window.__lhf = { S, G, advance }; boot();
