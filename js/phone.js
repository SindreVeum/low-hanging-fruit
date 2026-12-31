import { FRUITS, FRUIT_KEYS, drawFruit, sprite } from './fruit.js';

const Q = new URLSearchParams(location.search), app = document.getElementById('app'), netEl = document.getElementById('net');
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k.startsWith('aria-')) e.setAttribute(k, String(v)); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); } e.append(...kids.filter((x) => x != null)); return e; };
const euro = (n) => `€${((n || 0) / 100).toFixed(2)}`;
function icon(kind, px = 120) { const c = h('canvas', { width: px, height: px, 'aria-hidden': 'true' }); c.getContext('2d').drawImage(sprite(kind), -px * 0.14, -px * 0.14, px * 1.28, px * 1.28); return c; }
function face(kind, px, mood) { const c = h('canvas', { width: px * 2, height: px * 2, 'aria-hidden': 'true', style: `width:${px}px;height:${px}px` }), g = c.getContext('2d'); const loop = (t) => { if (!c.isConnected && t > start + 500) return; g.clearRect(0, 0, px * 2, px * 2); drawFruit(g, { kind, x: px, y: px * 1.86, s: px * 1.5, t: t / 1000, face: mood || 'smug' }); requestAnimationFrame(loop); }; const start = performance.now(); requestAnimationFrame(loop); return c; }
const theme = (f) => { document.documentElement.style.setProperty('--me', FRUITS[f].c); document.querySelector('meta[name=theme-color]').content = FRUITS[f].c; };
const code = (Q.get('r') || '').replace(/\D/g, '').slice(0, 4), me = store.get('lhf-me');

// ---------- 1. who are you ----------
async function joinPage() {
  let fruit = me?.fruit, taken = [], busy = false; const free = () => FRUIT_KEYS.filter((k) => !taken.includes(k)); if (!FRUITS[fruit]) fruit = FRUIT_KEYS[Math.floor(Math.random() * FRUIT_KEYS.length)];
  const bio = h('p', { class: 'bio' }), err = h('p', { class: 'err', role: 'alert' }), grid = h('div', { class: 'grid', role: 'group', 'aria-label': 'Pick your fruit' });
  const codeIn = h('input', { id: 'code', class: 'code', inputmode: 'numeric', maxlength: 4, autocomplete: 'off', placeholder: '0000', value: code }), nameIn = h('input', { id: 'name', maxlength: 14, autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done', placeholder: 'What we shout at you', value: me?.name || '' });
  const draw = () => { theme(fruit); bio.textContent = `${FRUITS[fruit].name}. ${FRUITS[fruit].bio}`; for (const b of grid.children) { b.setAttribute('aria-pressed', b.dataset.k === fruit); b.disabled = taken.includes(b.dataset.k) && taken.length < 16; } };
  for (const k of FRUIT_KEYS) { const b = h('button', { type: 'button', 'data-k': k, onclick: () => { fruit = k; draw(); } }, icon(k), FRUITS[k].name); grid.append(b); }
  const go = h('button', { class: 'cta', type: 'submit' }, 'Get in the basket');
  const form = h('form', { class: 'stage join', onsubmit: async (e) => {
    e.preventDefault(); if (busy) return; const name = nameIn.value.trim().replace(/\s+/g, ' ').slice(0, 14), c = codeIn.value.replace(/\D/g, ''); if (c.length !== 4) { err.textContent = 'Type the four digits from the TV.'; codeIn.focus(); return; } if (!name) { err.textContent = 'You need a name. Any name.'; nameIn.focus(); return; }
    busy = true; go.disabled = true; err.textContent = ''; try { const { PhoneNet } = await import('./net-phone.js'); if (!(await PhoneNet.exists(c))) { err.textContent = `No shelf with number ${c}. Check the TV.`; return; } store.set('lhf-me', { name, fruit }); location.replace(`?r=${c}&go=1`); } catch (x) { console.error(x); err.textContent = 'No connection. Check your wifi and try again.'; } finally { busy = false; go.disabled = false; }
  } }, h('h1', {}, 'Low Hanging Fruit'), code ? null : h('div', {}, h('label', { for: 'code' }, 'Number on the TV'), codeIn), h('div', {}, h('label', { for: 'name' }, 'Your name'), nameIn), h('div', {}, h('label', {}, 'You are a'), grid), bio, err, go);
  app.replaceChildren(form); draw(); if (matchMedia('(min-width:900px) and (pointer:fine)').matches && !code) form.append(h('a', { href: 'tv.html', class: 'cta', style: 'display:grid;place-items:center;text-decoration:none;background:var(--leaf)' }, 'This screen is the TV'), h('a', { href: 'control.html', style: 'text-align:center;color:inherit;padding:8px' }, 'Control the game from this computer'));
  if (code) try { const { PhoneNet } = await import('./net-phone.js'); taken = await PhoneNet.taken(code); if (taken.includes(fruit) && free().length) fruit = free()[Math.floor(Math.random() * free().length)]; draw(); } catch { /* offline: the submit handler reports it */ }
}

// ---------- 2. one tap for sensors, wake lock and full screen ----------
let net = null, motion = false, motionAsked = false;
function readyPage() {
  theme(me.fruit); const b = h('button', { class: 'cta', onclick: async () => {
    b.disabled = true; motionAsked = true; try { const D = window.DeviceMotionEvent; if (D?.requestPermission) await D.requestPermission().catch(() => {}); } catch { /* taps still work */ } addEventListener('devicemotion', onMotion); if (/Android/i.test(navigator.userAgent)) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('portrait').catch(() => {})).catch(() => {}); wake(); connect();
  } }, 'Hop on the shelf');
  app.replaceChildren(h('div', { class: 'stage' }, h('div', { class: 'mid' }, face(me.fruit, 230), h('h2', {}, me.name), h('p', {}, 'If your phone asks about motion, say yes. One game needs a firm shake.')), h('div', { style: 'padding:12px;display:grid;gap:10px' }, b, h('button', { style: 'min-height:48px;background:none;text-decoration:underline', onclick: () => location.replace(`?r=${code}`) }, 'Change name or fruit'))));
}
async function wake() { try { const l = await navigator.wakeLock?.request('screen'); return l; } catch { return null; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && net) wake(); });

let netT; function banner(s) { clearTimeout(netT); if (!s) { netEl.hidden = true; return; } netT = setTimeout(() => { netEl.textContent = s; netEl.hidden = false; }, 1300); }
async function connect() {
  render({ s: 'msg', big: 'Hopping on', small: 'Finding the TV.' }); try {
    const { PhoneNet } = await import('./net-phone.js'); if (!(await PhoneNet.exists(code))) { location.replace(`?r=${code}`); return; }
    net = new PhoneNet({ onMsg(m) { if (m.k === 'ui') render(m.ui); else if (m.k === 'fx' && m.buzz) navigator.vibrate?.(m.buzz); }, onPing(r) { const e = document.querySelector('.rtt'); if (e) e.textContent = `${r} ms`; }, onState(s) { banner({ none: 'Reconnecting to the TV', gone: 'This shelf has closed', 'tv-away': 'The TV has wandered off' }[s]); } }); await net.join(code, me.name, me.fruit);
  } catch (e) { console.error(e); render({ s: 'msg', big: 'No connection', small: 'Check your wifi, then reload.' }); }
}

// ---------- 3. the controller ----------
let curKey = null, cleanup = [];
const buzz = (ms) => navigator.vibrate?.(ms);
function hold(el, b, o = {}) { // whole zone is the button; reports press and release instantly
  let id = null; const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('down'); net.send({ k: 'u', b }); o.up?.(); };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* synthetic */ } el.classList.add('down'); net.send({ k: 'd', b }); buzz(12); o.down?.(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, up);
  cleanup.push(() => { if (id !== null) net.send({ k: 'u', b }); });
}
function stick(ui) {
  const base = h('div', { class: `base${ui.duel ? ' duel' : ''}` }, ...(ui.duel ? ['sword up', '◀ walk ▶', 'sword down'].map((l) => h('i', {}, l)) : [])), knob = h('div', { class: 'knob' }), hs = ui.duel ? base : null, z = h('div', { class: 'zone stick' }, h('div', { class: 'hint' }, ui.hint || ''), base, knob), R = 58; let id = null, cx = 0, cy = 0, x = 0, y = 0;
  const put = (e, px, py) => { e.style.left = `${px}px`; e.style.top = `${py}px`; }, mark = () => { if (hs) [...hs.children].forEach((c, i) => c.classList.toggle('on', i === (y < -0.42 ? 0 : y > 0.42 ? 2 : 1))); }; mark();
  const mv = (e) => { if (e.pointerId !== id) return; const r = z.getBoundingClientRect(); let dx = e.clientX - r.left - cx, dy = e.clientY - r.top - cy; const d = Math.hypot(dx, dy); if (d > R * 1.5) { cx += dx * (1 - R * 1.5 / d); cy += dy * (1 - R * 1.5 / d); dx *= R * 1.5 / d; dy *= R * 1.5 / d; put(base, cx, cy); } const k = Math.max(R, Math.hypot(dx, dy)); x = dx / k; y = dy / k; put(knob, cx + x * R, cy + y * R); mark(); net.stream({ k: 's', x: +x.toFixed(3), y: +y.toFixed(3) }); };
  z.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { z.setPointerCapture(id); } catch { /* synthetic */ } const r = z.getBoundingClientRect(); cx = e.clientX - r.left; cy = e.clientY - r.top; put(base, cx, cy); mv(e); }); z.addEventListener('pointermove', mv);
  const end = (e) => { if (e.pointerId !== id) return; id = null; x = y = 0; for (const q of [base, knob]) q.style.left = q.style.top = ''; mark(); net.send({ k: 's', x: 0, y: 0 }); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(t, end);
  const beat = setInterval(() => { if (id !== null) net.stream({ k: 's', x: +x.toFixed(3), y: +y.toFixed(3) }); }, 80); cleanup.push(() => { clearInterval(beat); net.send({ k: 's', x: 0, y: 0 }); });
  const act = h('div', { class: 'zone act' }, h('div', { class: 'big' }, ui.btn), ui.duel ? h('p', {}, 'Tap to lunge') : null); hold(act, 'a'); return h('div', { class: 'pad' }, z, act);
}
// shakes are counted as direction reversals, so every phone model is equally good at it
let sx = 0, sy = 0, sz = 0, lastShake = 0, shakeOn = null, shakeSum = 0, gx = 0, gy = 0, gz = 0;
function onMotion(e) {
  let a = e.acceleration; if (!a || a.x == null) { const q = e.accelerationIncludingGravity; if (!q || q.x == null) return; gx += (q.x - gx) * 0.1; gy += (q.y - gy) * 0.1; gz += (q.z - gz) * 0.1; a = { x: q.x - gx, y: q.y - gy, z: q.z - gz }; } motion = true; if (!shakeOn) return;
  const m = Math.hypot(a.x, a.y, a.z), n = performance.now(); if (m > 9 && n - lastShake > 55 && (a.x * sx + a.y * sy + a.z * sz <= 0 || n - lastShake > 400)) { sx = a.x; sy = a.y; sz = a.z; lastShake = n; shakeOn(Math.min(2, 0.6 + m / 32)); }
}
// Lobby check, so nobody finds out in round four that their phone said no to motion.
let shakes = 0;
function shakeTest() {
  const p = h('p', { class: 'test', role: 'status' }); const show = () => { p.classList.toggle('ok', shakes > 3); p.textContent = shakes > 3 ? 'Shaking works on this phone' : motion ? 'Shake your phone to test it' : 'No motion access. You tap instead.'; };
  p.textContent = 'Checking your motion sensor'; const iv = setTimeout(show, motion ? 0 : 900); shakeOn = () => { shakes++; show(); }; cleanup.push(() => { clearTimeout(iv); shakeOn = null; }); return p;
}
const V = {
  lobby(ui) { const vip = ui.me.vip; return h('div', { class: 'stage' }, h('div', { class: 'mid' }, face(ui.me.fruit, vip ? 110 : 180), h('h2', {}, vip ? 'You run the shop' : 'You are on the shelf'), h('p', {}, vip ? `${ui.n} fruit so far. Start when everybody is in.` : 'Watch the TV. Keep this screen open.'), vip ? null : shakeTest()), vip ? h('div', { style: 'padding:12px;display:grid;gap:10px' }, shakeTest(), h('div', { class: 'seg', role: 'group', 'aria-label': 'Length' }, ...['Quick', 'Normal', 'Long'].map((l, i) => h('button', { 'aria-pressed': i === ui.len, onclick: () => net.send({ k: 'len', v: i }) }, l))), h('p', { style: 'text-align:center' }, `About ${ui.min} minutes`, ui.per ? h('br') : null, ui.per ? `${ui.per} ${ui.per > 1 ? 'games' : 'game'} before every duel` : null), h('button', { class: 'cta', disabled: ui.n < 2, onclick: () => net.send({ k: 'go' }) }, ui.n < 2 ? 'Waiting for one more' : 'Open the shop')) : null); },
  msg(ui) { return h('div', { class: `stage${ui.good ? ' good' : ''}` }, h('div', { class: 'mid' }, h('h2', {}, ui.big), h('p', {}, ui.small || ''))); },
  kicked() { return V.msg({ big: 'Off the shelf', small: 'Somebody at the TV removed you. Think about what you did.' }); },
  end(ui) { const r = V.msg(ui); if (ui.me.vip) r.append(h('div', { style: 'padding:12px' }, h('button', { class: 'cta', onclick: () => net.send({ k: 'go' }) }, 'Rematch'))); return r; },
  stick(ui) { return h('div', { class: 'stage' }, stick(ui)); },
  hold(ui) { const z = h('div', { class: 'full' }, h('div', { class: 'big' }, ui.label), h('p', {}, ui.sub)); hold(z, 'a'); return h('div', { class: 'stage' }, z); },
  two(ui) { const l = h('div', { class: 'lean' }, h('div', { class: 'big' }, ui.l), h('p', {}, ui.ls || '')), r = h('div', { class: 'lean' }, h('div', { class: 'big' }, ui.r), h('p', {}, ui.rs || '')); hold(l, 'l'); hold(r, 'r'); return h('div', { class: 'stage' }, h('p', { class: 'note', style: 'padding-top:16px' }, ui.hint), h('div', { class: 'pad' }, l, r)); },
  shake(ui) {
    const label = h('h2', {}, motion ? 'Shake!' : 'Tap fast!'), sub = h('p', {}, motion ? 'Up and down. Like you mean it.' : 'No motion sensor, so hammer this instead.'), pad = h('div', { class: 'shakepad' }, h('div', {}, label, sub)), pop = h('div', { class: 'pop', role: 'button' }, ui.label); hold(pop, 'a');
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.classList.add('down'); setTimeout(() => pad.classList.remove('down'), 70); if (!motion) net.send({ k: 'sh', n: 1 }); }); shakeOn = (n) => { shakeSum += n; pad.classList.toggle('down'); }; const iv = setInterval(() => { if (shakeSum) { net.send({ k: 'sh', n: +shakeSum.toFixed(2) }); shakeSum = 0; } }, 50); cleanup.push(() => { clearInterval(iv); shakeOn = null; shakeSum = 0; }); return h('div', { class: 'stage' }, pad, pop);
  },
  choice(ui) { const bs = ui.opts.map((l, i) => h('button', { disabled: !!ui.off, 'aria-pressed': 'false', onpointerdown: (e) => { e.preventDefault(); if (ui.off) return; bs.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); net.send({ k: 'c', i }); buzz(15); } }, l)); return h('div', { class: 'stage' }, h('div', { class: 'q' }, ui.q), h('div', { class: 'opts' }, ...bs)); },
  vote(ui) { const bs = ui.opts.map((o) => h('button', { 'aria-pressed': 'false', onclick: () => { bs.forEach((b) => b.setAttribute('aria-pressed', b === bs[ui.opts.indexOf(o)])); net.send({ k: 'v', id: o.id }); buzz(15); } }, icon(o.fruit, 100), h('span', {}, o.name))); return h('div', { class: 'stage' }, h('div', { class: 'q' }, `${ui.q}?`), h('div', { class: 'votes' }, ...bs)); },
  bet(ui) { const os = [ui.a, ui.b], bs = os.map((o, i) => h('button', { 'aria-pressed': 'false', onclick: () => { bs.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); net.send({ k: 'b', id: o.id }); buzz(15); } }, icon(o.fruit, 200), h('span', {}, o.name))); return h('div', { class: 'stage' }, h('div', { class: 'q' }, 'Who survives?'), ui.note ? h('p', { class: 'note' }, ui.note) : null, h('div', { class: 'bets' }, ...bs)); },
  ghost(ui) { const t = h('div', { class: 'throw' }, 'This is the TV. Tap where you want to throw.'); t.addEventListener('pointerdown', (e) => { e.preventDefault(); if (t.classList.contains('wait')) return; const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; net.send({ k: 'h', x: +x.toFixed(3), y: +y.toFixed(3) }); buzz(20); const b = h('b', { style: `left:${x * 100}%;top:${y * 100}%` }); t.append(b); t.classList.add('wait'); setTimeout(() => { b.remove(); t.classList.remove('wait'); }, 1450); }); return h('div', { class: 'stage' }, h('div', { class: 'mid', style: 'flex:0 1 auto;padding:22px 16px 14px;gap:8px' }, h('h2', { style: 'font-size:2.3rem' }, ui.big), h('p', {}, ui.small)), t); },
  midnight() { const z = h('div', { class: 'full' }, h('h2', { style: 'font-size:3.4rem;text-align:center' }, 'Happy New Year'), h('div', { class: 'big' }, 'BANG')); z.addEventListener('pointerdown', (e) => { e.preventDefault(); z.classList.add('down'); setTimeout(() => z.classList.remove('down'), 90); net.send({ k: 'fw' }); buzz(30); }); return h('div', { class: 'stage good' }, z); },
};
function render(ui) {
  const { me: m, soon, ...rest } = ui, who = m || { name: me.name, fruit: me.fruit, score: 0, alive: true }, key = JSON.stringify(rest) + (rest.s === 'lobby' || rest.s === 'end' ? JSON.stringify(who) : ''); const price = document.querySelector('.price'); if (price) price.textContent = euro(who.score); if (key === curKey) return; curKey = key; cleanup.forEach((f) => { try { f(); } catch { /* net not up yet */ } }); cleanup = [];
  const view = (V[rest.s] || V.msg)({ ...rest, me: who }); app.replaceChildren(h('div', { class: 'top' }, icon(who.fruit, 104), h('span', { class: 'pill' }, who.name), h('span', { class: 'rtt' }, net?.rtt ? `${net.rtt} ms` : ''), h('span', { class: 'pill price' }, euro(who.score))), view);
}
addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());
addEventListener('touchmove', (e) => { if (!e.target.closest?.('.join')) e.preventDefault(); }, { passive: false });
if (Q.has('preview')) { net = { send() {}, stream() {}, rtt: 9 }; Object.assign(me || {}, {}); window.__render = render; theme('peach'); render({ s: 'msg', big: 'Preview', me: { name: 'Preview', fruit: 'peach', score: 0 } }); }
else if (Q.has('go') && me && code) readyPage(); else joinPage();
