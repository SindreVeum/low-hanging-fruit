// All sound is synthesised. Music is supermarket muzak that loses its composure as the night goes on.
let ac, master, music, sfx, muted = false, mood = null, step = 0, nextT = 0, timer = null, noiseBuf, voice = null;
export function unlock() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)(); const comp = ac.createDynamicsCompressor();
  master = ac.createGain(); master.gain.value = 0.9; master.connect(comp).connect(ac.destination);
  music = ac.createGain(); music.gain.value = 0.34; music.connect(master); sfx = ac.createGain(); sfx.gain.value = 0.7; sfx.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  timer = setInterval(sched, 30); pickVoice(); if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = pickVoice;
}
export const ready = () => !!ac && ac.state === "running";
export function mute(v = !muted) { muted = v; if (master) master.gain.value = v ? 0 : 0.9; if (v) speechSynthesis?.cancel(); return muted; }
function pickVoice() { const v = speechSynthesis?.getVoices?.() || []; voice = v.find((x) => /Daniel/.test(x.name) && /en.GB/i.test(x.lang)) || v.find((x) => /UK English Female/.test(x.name)) || v.find((x) => /en.GB/i.test(x.lang)) || v.find((x) => /^en/i.test(x.lang)) || null; }
export function speak(s) {
  if (muted || !ac || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s.replace(/€(\d+)\.(\d+)/g, '$1 euro $2')); if (voice) u.voice = voice; u.lang = voice?.lang || 'en-GB'; u.rate = 1.04; u.pitch = 0.86;
  u.onstart = () => music.gain.setTargetAtTime(0.13, ac.currentTime, 0.08); u.onend = u.onerror = () => music.gain.setTargetAtTime(0.34, ac.currentTime, 0.3); speechSynthesis.speak(u);
}
function osc(type, f, t, d, v, o = {}) { const a = ac.createOscillator(), e = ac.createGain(); a.type = type; a.frequency.setValueAtTime(f, t); if (o.to) a.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.td || d)); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(v, t + (o.a || 0.005)); e.gain.exponentialRampToValueAtTime(0.0001, t + d); let n = a; if (o.lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; l.Q.value = o.q || 1; a.connect(l); n = l; } n.connect(e).connect(o.out || sfx); a.start(t); a.stop(t + d + 0.05); }
function noise(t, d, v, o = {}) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d); f.Q.value = o.q || 0.8; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(e).connect(o.out || sfx); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05); }
const S = {
  tick: (t) => osc('square', 1250, t, 0.05, 0.12), tock: (t) => osc('square', 880, t, 0.06, 0.12),
  beep: (t) => osc('square', 1700, t, 0.07, 0.16), count: (t) => osc('triangle', 520, t, 0.22, 0.5), go: (t) => { osc('triangle', 1040, t, 0.5, 0.5); osc('triangle', 1310, t, 0.5, 0.3); },
  chime: (t) => { osc('sine', 659, t, 0.7, 0.3); osc('sine', 523, t + 0.32, 1, 0.3); },
  pop: (t) => { osc('sine', 260, t, 0.12, 0.8, { to: 1500, td: 0.05 }); noise(t, 0.14, 0.4, { f: 2500 }); }, join: (t) => { osc('sine', 420, t, 0.1, 0.4, { to: 900 }); osc('triangle', 1318, t + 0.09, 0.25, 0.25); },
  whoosh: (t) => noise(t, 0.2, 0.35, { f: 700, to: 3200, q: 1.4 }), clang: (t) => { for (const f of [1870, 2640, 3510, 4230]) osc('square', f, t, 0.28, 0.07); noise(t, 0.06, 0.4, { f: 5000 }); },
  hit: (t) => { noise(t, 0.18, 0.9, { f: 500, to: 180 }); osc('sine', 190, t, 0.22, 0.9, { to: 50 }); }, bump: (t) => osc('sine', 170, t, 0.12, 0.5, { to: 70 }),
  splat: (t) => { noise(t, 0.3, 0.8, { f: 900, to: 220, q: 0.6 }); osc('sine', 330, t, 0.16, 0.4, { to: 70 }); }, splash: (t) => { noise(t, 0.6, 0.6, { f: 1500, to: 400, q: 0.5 }); osc('sine', 500, t + 0.05, 0.3, 0.25, { to: 160 }); },
  boom: (t) => { noise(t, 0.9, 1, { type: 'lowpass', f: 1200, to: 60 }); osc('sine', 110, t, 0.8, 1, { to: 28 }); }, buzz: (t) => { osc('sawtooth', 130, t, 0.55, 0.3, { lp: 900 }); osc('sawtooth', 137, t, 0.55, 0.3, { lp: 900 }); },
  ding: (t) => { osc('sine', 1568, t, 0.6, 0.35); osc('sine', 3136, t, 0.3, 0.1); }, till: (t) => { noise(t, 0.05, 0.4, { f: 4000 }); osc('sine', 2093, t + 0.05, 0.5, 0.3); osc('sine', 2637, t + 0.12, 0.7, 0.3); },
  fall: (t) => osc('sine', 900, t, 0.8, 0.3, { to: 120 }), tag: (t) => { osc('sawtooth', 300, t, 0.2, 0.3, { to: 90, lp: 1200 }); osc('square', 95, t + 0.08, 0.2, 0.2, { lp: 600 }); }, toot: (t) => osc('sawtooth', 330, t, 0.35, 0.18, { to: 392, lp: 1500, q: 6 }),
  alarm: (t) => { for (let i = 0; i < 3; i++) osc('square', i % 2 ? 660 : 880, t + i * 0.13, 0.13, 0.2, { lp: 2500 }); }, blender: (t) => { osc('sawtooth', 90, t, 2.4, 0.4, { to: 210, td: 0.5, lp: 1800 }); noise(t, 2.4, 0.45, { f: 1300, q: 0.4 }); },
  print: (t) => { for (let i = 0; i < 5; i++) noise(t + i * 0.045, 0.03, 0.25, { f: 3200, q: 3 }); }, fanfare: (t) => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { osc('sawtooth', f, t + i * 0.13, i === 5 ? 1.1 : 0.16, 0.2, { lp: 2600 }); osc('sawtooth', f / 2, t + i * 0.13, i === 5 ? 1.1 : 0.16, 0.14, { lp: 1400 }); }); },
};
export function play(n) { if (ac && !muted) S[n]?.(ac.currentTime); }
export function setMusic(m) { if (mood === m) return; mood = m; step = 0; if (ac) nextT = ac.currentTime + 0.05; }
const mt = (n) => 440 * 2 ** ((n - 69) / 12);
const CH = { muzak: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 65, 69]], game: [[57, 60, 64, 67], [57, 60, 64, 67], [62, 65, 69, 72], [64, 67, 71, 74]], duel: [[52, 59, 64], [52, 59, 64], [53, 60, 65], [51, 58, 63]], shame: [[53, 56, 60], [53, 56, 60], [48, 55, 58], [48, 52, 58]] };
const BPM = { muzak: 112, game: 126, duel: 104, shame: 92 };
function sched() { if (!ac || !mood || !BPM[mood]) return; if (nextT < ac.currentTime) nextT = ac.currentTime + 0.02; while (nextT < ac.currentTime + 0.12) { tickStep(nextT, step++); nextT += 60 / BPM[mood] / 4; } }
function tickStep(t, i) {
  const s = i % 16, bar = Math.floor(i / 16) % 4, ch = CH[mood][bar], o = { out: music };
  const kick = () => osc('sine', 130, t, 0.25, 0.9, { to: 42, ...o }), hat = (v = 0.16, d = 0.04) => noise(t, d, v, { type: 'highpass', f: 7500, ...o }), clap = () => noise(t, 0.13, 0.5, { f: 1700, q: 1.2, ...o }), bass = (n, d = 0.22, v = 0.5) => osc('triangle', mt(n), t, d, v, { lp: 900, ...o });
  const stab = (d = 0.2, v = 0.1, ty = 'triangle') => ch.forEach((n) => osc(ty, mt(n), t, d, v, { lp: 2400, ...o }));
  if (mood === 'muzak') { if (s % 8 === 0) kick(); if ([3, 6, 10, 12].includes(s)) osc('triangle', 1700, t, 0.03, 0.18, o); if (s % 2 === 0) hat(0.06); if ([0, 6, 8, 14].includes(s)) bass(ch[0] - 24 + (s === 8 || s === 6 ? 7 : 0)); if ([0, 3, 6, 10, 13].includes(s)) stab(0.24, 0.09, 'sine'); if ([2, 5, 8, 11].includes(s) && bar % 2 === 0) osc('sine', mt(ch[(s + bar) % ch.length] + 12), t, 0.35, 0.16, o); }
  if (mood === 'game') { if (s % 4 === 0) kick(); if (s % 8 === 4) clap(); if (s % 4 === 2) hat(0.24, 0.08); else hat(0.08); const b = [0, null, 12, 0, null, 0, 12, null, 0, null, 12, 3, null, 5, 12, 7][s]; if (b !== null) bass(ch[0] - 24 + b, 0.15, 0.6); if ([3, 6, 11, 14].includes(s)) stab(0.12, 0.07, 'sawtooth'); }
  if (mood === 'duel') { if ([0, 3, 8, 11].includes(s)) kick(); if (s === 4 || s === 12) clap(); if ([14, 15].includes(s)) osc('sine', 160, t, 0.16, 0.6, { to: 80, ...o }); bass(ch[0] - 12, 0.1, s % 4 ? 0.22 : 0.5); if (s === 0) stab(1.3, 0.06, 'sawtooth'); if (bar === 3 && s % 4 === 0) osc('square', mt(76 - s / 4), t, 0.3, 0.07, { lp: 1800, ...o }); }
  if (mood === 'shame') { if ([0, 6, 10].includes(s)) bass(ch[0] - 12 + (s === 6 ? 3 : 0), 0.13, 0.55); if ([4, 12].includes(s)) stab(0.07, 0.12, 'triangle'); if (s % 4 === 2) hat(0.07); if ([0, 3, 8].includes(s) && bar % 2) osc('triangle', mt(ch[s % 3] + 12), t, 0.1, 0.2, o); }
}
