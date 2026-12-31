// The host's computer: start, pause, skip, restart, undo and repair the night while the game itself runs on the TV.
// The TV decides everything. This page shows what the TV reports and sends it single commands.
import { sprite } from './fruit.js';
import { ControlNet } from './net-control.js';

const $ = (s) => document.querySelector(s), app = $('#app'), Q = new URLSearchParams(location.search);
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); } e.append(...kids.flat().filter((x) => x != null && x !== false)); return e; };
const euro = (n) => `€${((n || 0) / 100).toFixed(2)}`, fruit = (f, s = 40) => { const c = h('canvas', { width: s * 2, height: s * 2, 'aria-hidden': 'true', style: `width:${s}px;height:${s}px` }); c.getContext('2d').drawImage(sprite(f), -s * 0.24, -s * 0.24, s * 2.48, s * 2.48); return c; };
const mem = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

let net = null, S = null, uid = null, N = { online: true, tv: true, gone: false }, seenAt = 0, wait = null, arm = null, armT, sayT;
const LEN = ['Quick', 'Normal', 'Long'];

// ---------- 1. which TV ----------
function door(msg = '') {
  const inp = h('input', { id: 'code', inputmode: 'numeric', maxlength: 4, autocomplete: 'off', placeholder: '0000', value: (Q.get('r') || mem.get('lhf-ctl') || '').replace(/\D/g, '').slice(0, 4) }), err = h('p', { class: 'err', role: 'alert' }, msg), b = h('button', { class: 'btn main', type: 'submit' }, 'Take control');
  app.replaceChildren(h('form', { class: 'door', onsubmit: async (e) => {
    e.preventDefault(); const c = inp.value.replace(/\D/g, ''); if (c.length !== 4) { err.textContent = 'Type the four digits from the TV.'; inp.focus(); return; } b.disabled = true; err.textContent = '';
    try { if (await ControlNet.exists(c)) return join(c); err.textContent = `No TV is showing number ${c}. Check the TV.`; } catch (x) { console.error(x); err.textContent = 'No connection. Check the wifi and try again.'; } b.disabled = false;
  } }, h('h1', {}, 'Host controls'), h('p', {}, 'Open the game on the TV first, then type the number it shows. The first computer to connect gets control, so do this before the guests arrive.'), h('label', { for: 'code' }, 'Number on the TV'), inp, err, b, h('p', { class: 'dim' }, 'TV address: ', h('b', {}, `${location.host}${location.pathname.replace(/control\.html$/, 'tv.html')}`))));
  inp.focus(); inp.select();
}
async function join(code) {
  mem.set('lhf-ctl', code); history.replaceState(null, '', `?r=${code}`); app.replaceChildren(h('div', { class: 'door' }, h('h1', {}, 'Finding the TV'), h('p', {}, `Number ${code}. This takes a second or two.`)));
  net = new ControlNet({ onNet(n) { Object.assign(N, n); if (N.gone) { S = null; door(`The TV is no longer showing number ${code}. Type the new one.`); return; } draw(); }, onState(s, me) { uid = me; seenAt = performance.now(); if (s.ack && wait?.id === s.ack.id) { if (s.ack.no) say(s.ack.no); clearTimeout(wait.t); wait = null; } S = s; draw(); } });
  await net.join(code);
}

// ---------- 2. sending ----------
function say(t) { const e = $('#say'); e.textContent = t; e.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { e.hidden = true; }, 5000); }
function send(key, m) { if (wait || !live()) return; const id = net.send(m); wait = { id, key, t: setTimeout(() => { wait = null; say('The TV did not answer. Check that its page is open.'); draw(); }, 5000) }; draw(); }
const live = () => N.online && N.tv && S && performance.now() - seenAt < 8000;
// Anything that throws away progress asks once, in the button itself.
function btn(key, label, m, o = {}) {
  const armed = arm === key, off = o.off || !live(); return h('button', { type: 'button', class: `btn ${o.c || ''}${armed ? ' armed' : ''}${wait?.key === key ? ' busy' : ''}`, 'data-key': key, disabled: !!off, title: o.why, 'aria-label': o.aria ? (armed ? `Confirm: ${o.aria}` : o.aria) : null, 'aria-pressed': o.on === undefined ? null : String(!!o.on), onclick: () => {
    if (o.ask && !armed) { arm = key; clearTimeout(armT); armT = setTimeout(() => { arm = null; draw(); }, 4000); draw(); return; } arm = null; send(key, m);
  } }, armed ? o.ask : label, !armed && o.key ? h('kbd', {}, o.key) : null);
}

// ---------- 3. the panel ----------
const parts = {}; let sig = {};
function part(name, s, make) { if (sig[name] === s && parts[name].isConnected) return; const f = document.activeElement?.dataset?.key, e = make(); parts[name]?.replaceWith(e); parts[name] = e; sig[name] = s; if (f) document.querySelector(`[data-key="${CSS.escape(f)}"]`)?.focus({ preventScroll: true }); }
const title = (id) => S.games.find((g) => g.id === id)?.title;

function status() { // [headline, explanation]
  const st = S.step, t = st?.label, left = S.per - S.since, next = left > 0 ? `${left} more ${left > 1 ? 'games' : 'game'} before the next duel.` : 'A duel is next.';
  if (S.gate && !S.started) return S.resume ? ['Night paused in the lobby', 'The TV was reloaded. Carry on where you left off, or start over.'] : ['Ready to open', 'Starting from here works. For sound, somebody has to press OK on the TV remote once.'];
  switch (S.k) {
    case 'midnight': return S.midHit ? ['Happy New Year', 'The night picks up where it stopped when you end the fireworks.'] : ['Midnight countdown', 'The game waits by itself and carries on afterwards.'];
    case 'lobby': return S.resume ? ['Night paused in the lobby', 'The TV was reloaded. Carry on where you left off, or start over.'] : ['In the lobby', S.players.length < 2 ? 'Waiting for at least two players to scan the code.' : `About ${S.min} minutes with ${S.players.length} players.`];
    case 'intro': return [t, 'Showing the rules.']; case 'game': return [t, 'Playing now.']; case 'results': return [t, `Showing the results. ${next}`];
    case 'how': return [t, 'Showing how to duel.']; case 'bets': return [t, 'Everybody else is placing bets.'];
    case 'duel': return [t, S.duel ? `Round ${S.duel.round}, ${S.duel.f.map((f) => `${f.name} ${f.wins}`).join(', ')}. First to two rounds wins.` : 'The duel is over.'];
    case 'blender': return [t, 'The loser is in the blender.']; case 'revive': return ['Second Squeeze', 'One blended player comes back.']; case 'champ': return ['We have a winner', 'Go back to the lobby for a rematch.']; default: return [t || 'One moment', 'Changing screens.'];
  }
}
function nowPart() {
  const [a, b] = status(), k = S.k, lobby = !S.started && k !== 'champ' && k !== 'midnight', acts = [];
  if (lobby) { acts.push(btn('go', S.resume ? 'Carry on' : S.q ? `Start with ${title(S.q)}` : 'Start the night', { k: 'go' }, { c: 'main', off: S.players.length < 2 })); if (S.resume) acts.push(btn('fresh', 'Start over', { k: 'lobby' }, { ask: 'Erase scores?' })); else acts.push(btn('bot', 'Add a bot', { k: 'bot' }, { off: S.players.length >= 16 })); }
  else if (k === 'midnight') acts.push(btn('next', 'End the fireworks', { k: 'next' }, { c: 'main', off: !S.midHit }));
  else if (k === 'champ') acts.push(btn('lobby', 'Back to the lobby', { k: 'lobby' }, { c: 'main' }));
  else {
    acts.push(btn('pause', S.pause ? 'Resume' : 'Pause', { k: 'pause', v: !S.pause }, { c: 'main', key: 'P' }));
    if (k === 'game') acts.push(btn('end', 'End now, count points', { k: 'end' })); else if (k === 'duel' && S.duel) for (const f of S.duel.f) acts.push(btn(`win${f.id}`, `${f.name} wins`, { k: 'win', id: f.id }, { ask: `Give it to ${f.name}?` })); else acts.push(btn('next', 'Skip this screen', { k: 'next' }, { key: 'N', off: k === 'change' }));
  }
  const fix = S.started || k === 'champ' ? h('div', { class: 'row' }, S.started ? btn('restart', S.step?.type === 'game' || !S.step ? 'Restart this game' : 'Restart this duel', { k: 'restart' }, { off: !S.can.restart, ask: 'Restart it?' }) : null, S.step?.type === 'game' && S.can.restart ? btn('toss', 'Cancel it, no points', { k: 'toss' }, { ask: 'Cancel it?' }) : null, btn('undo', S.undo ? `Undo result: ${S.undo}` : 'Undo last result', { k: 'undo' }, { off: !S.undo, ask: 'Undo and replay it?' })) : null;
  return h('section', { class: `now${S.pause ? ' paused' : ''}` }, h('h2', {}, S.pause ? `Paused: ${a}` : a), h('p', {}, b), h('div', { class: 'row' }, acts), fix);
}
function gamesPart() {
  const lobby = !S.started; return h('section', {}, h('h3', {}, 'Mini games'), h('p', { class: 'dim' }, S.q ? `${title(S.q)} is up next.` : 'The TV picks at random unless you choose.'),
    h('ul', { class: 'games' }, S.games.map((g) => h('li', { class: S.q === g.id ? 'on' : S.step?.game === g.id && !S.step.done ? 'cur' : '' }, h('span', {}, g.title, g.ok ? null : h('small', {}, `needs ${g.min} players`), S.step?.game === g.id && !S.step.done ? h('small', {}, 'on now') : null), btn(`q${g.id}`, S.q === g.id ? 'Next up' : 'Play next', { k: 'game', id: g.id }, { c: 'sm', off: !g.ok || S.k === 'champ', on: S.q === g.id, aria: `Play ${g.title} next` }), btn(`n${g.id}`, 'Now', { k: 'game', id: g.id, now: 1 }, { c: 'sm', off: !g.ok || !S.can.now || S.k === 'champ' || S.k === 'midnight' || (lobby && S.resume), ask: lobby ? null : 'Switch?', aria: `Play ${g.title} now` })))),
    h('div', { class: 'len' }, h('span', { id: 'len' }, 'Games before each duel'), h('div', { class: 'seg', role: 'group', 'aria-labelledby': 'len' }, LEN.map((l, i) => btn(`len${i}`, l, { k: 'len', v: i }, { c: 'sm', on: S.len === i }))), h('span', { class: 'dim' }, `${S.per} ${S.per > 1 ? 'games' : 'game'}`)));
}
let open = null;
function link(p) { return p.bot ? 'bot' : p.auto ? (p.on ? 'bot is playing' : 'bot is playing, phone lost') : !p.on ? 'phone lost' : p.cloud ? 'slow link' : p.rtt != null ? `${p.rtt} ms` : 'connected'; }
function playersPart() {
  const L = [...S.players].sort((a, b) => b.alive - a.alive || b.score - a.score), night = S.started; if (!L.length) return h('section', { class: 'players' }, h('h3', {}, 'Players'), h('p', { class: 'empty' }, 'Nobody yet. Guests scan the code on the TV with their phone camera.'));
  const nAlive = L.filter((p) => p.alive).length; return h('section', { class: 'players' }, h('h3', {}, 'Players'), h('p', { class: 'dim' }, night ? `${nAlive} still in the game, ${L.length - nAlive} blended.` : `${L.length} in the lobby.`),
    h('ul', {}, L.map((p) => { const o = open === p.id; return h('li', { class: `${p.alive ? '' : 'dead'}${o ? ' open' : ''}` }, h('button', { type: 'button', class: 'who', 'data-key': `who${p.id}`, 'aria-expanded': String(o), onclick: () => { open = o ? null : p.id; arm = null; draw(); } }, fruit(p.fruit), h('span', { class: 'name' }, p.name), h('span', { class: `net${!p.on && !p.bot ? ' bad' : ''}`, 'data-net': p.id }, link(p)), h('span', { class: 'eur' }, p.alive ? euro(p.score) : 'blended'), chev()),
      o ? h('div', { class: 'row tools' }, night && p.alive ? h('span', { class: 'pm' }, btn(`m${p.id}`, minus(), { k: 'score', id: p.id, v: -50 }, { c: 'sm ic', aria: `Take €0.50 from ${p.name}` }), h('span', {}, '€0.50'), btn(`p${p.id}`, plus(), { k: 'score', id: p.id, v: 50 }, { c: 'sm ic', aria: `Give ${p.name} €0.50` })) : null,
        night && !p.bot ? btn(`a${p.id}`, p.auto ? 'Give back control' : 'Let a bot play', { k: 'auto', id: p.id, v: !p.auto }, { c: 'sm' }) : null, night ? (p.alive ? btn(`b${p.id}`, 'Blend', { k: 'blend', id: p.id }, { c: 'sm', ask: 'Knock out?', off: nAlive < 3 }) : btn(`r${p.id}`, 'Bring back', { k: 'back', id: p.id }, { c: 'sm' })) : null, btn(`k${p.id}`, 'Remove', { k: 'kick', id: p.id }, { c: 'sm bad', ask: 'Remove for good?' })) : null); })));
}
function tvPart() {
  const weak = S.fps < 32 && !S.hidden; return h('section', { class: 'tv' }, h('h3', {}, 'TV and the night'), S.hidden ? h('p', { class: 'warn' }, 'The game is hidden on the TV. Bring its browser tab back to the front.') : null, !S.sound && !S.gate ? h('p', { class: 'warn' }, 'The TV has no sound yet. Press OK on the TV remote once.') : null, S.err ? h('p', { class: 'warn' }, `The TV reported a problem: ${S.err.m}. If the picture is stuck, restart the game or reload the TV page.`) : null,
    h('div', { class: 'row' }, btn('mute', S.muted ? 'Sound on' : 'Mute the TV', { k: 'mute', v: !S.muted }), btn('low', S.low ? 'Full picture quality' : 'Smoother, less sharp', { k: 'low', v: !S.low }), btn('reload', 'Reload the TV page', { k: 'reload' }, { ask: 'Reload it?' })),
    h('p', { class: 'dim', 'data-fps': '1' }, fps()), weak && S.low ? h('p', { class: 'warn' }, 'This TV is too slow for the game even at low quality. Connect a computer to the TV with a cable instead.') : null,
    S.started ? h('div', { class: 'row' }, btn('final', 'Jump to the final', { k: 'final' }, { off: !S.can.final, ask: 'Top two only?' }), btn('lobby2', 'End the night', { k: 'lobby' }, { c: 'bad', ask: 'Erase scores, back to lobby?' })) : null,
    h('p', { class: 'dim' }, h('button', { type: 'button', class: 'link', onclick: async () => { await net.leave(); location.href = 'control.html'; } }, 'Hand control to another computer')));
}
const fps = () => (S.hidden ? '' : `TV picture: ${Math.min(S.fps, 120)} frames a second${S.low ? ', low quality' : ''}.`);
const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const [k, v] of Object.entries({ viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', d); s.append(p); return s; };
const plus = () => svg('M8 3v10M3 8h10'), minus = () => svg('M3 8h10'), chev = () => svg('M4 6l4 4 4-4');

function draw() {
  if (!S) return; if (S.admin !== uid) { const other = !!S.admin; app.replaceChildren(h('div', { class: 'door' }, h('h1', {}, other ? 'Somebody else has control' : 'Asking the TV'), h('p', {}, other ? 'Another computer connected first. On the TV, in the lobby, click “Host computer connected” to clear it, and this one takes over.' : 'One moment.'), h('button', { class: 'btn', type: 'button', onclick: () => { location.href = 'control.html'; } }, 'Use another number'))); sig = {}; return; }
  if (!$('.panel')) { sig = {}; for (const k of ['bar', 'alert', 'now', 'games', 'players', 'tv']) parts[k] = h('div'); app.replaceChildren(h('div', { class: 'panel' }, parts.bar, parts.alert, h('main', {}, h('div', { class: 'col' }, parts.now, parts.games), h('div', { class: 'col' }, parts.players, parts.tv)))); }
  const on = live(), ui = `${arm}|${wait?.key}|${on}`, { players, fps: f, err, ack, ...rest } = S, core = JSON.stringify({ ...rest, at: 0 }), P = JSON.stringify(players.map(({ rtt, ...p }) => p));
  part('bar', `${on}`, () => h('header', {}, h('b', { class: 'brand' }, 'Low Hanging Fruit'), h('span', {}, `Room ${net.code}`), h('span', { class: `dot ${on ? 'ok' : 'bad'}` }, on ? 'TV connected' : 'TV not answering')));
  part('alert', `${on}${N.online}`, () => (on ? h('div') : h('p', { class: 'warn wide', role: 'alert' }, !N.online ? 'This computer is offline. Check its wifi.' : 'The TV page is closed or offline. Open it again on the TV: it keeps the scores and the room number.')));
  part('now', ui + core + players.length, nowPart); part('games', ui + core + players.length, gamesPart); part('players', ui + P + S.started + open, playersPart); part('tv', ui + core + JSON.stringify(err) + (f < 32), tvPart);
  for (const p of players) { const e = document.querySelector(`[data-net="${CSS.escape(p.id)}"]`); if (e) e.textContent = link(p); } const e = $('[data-fps]'); if (e) e.textContent = fps();
}
setInterval(() => { if (S) draw(); }, 1000);
addEventListener('keydown', (e) => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input')) return; const k = e.key.toLowerCase(), b = k === 'p' ? $('[data-key=pause]') : k === 'n' ? $('[data-key=next]') : null; if (b && !b.disabled) b.click(); if (k === 'escape') { arm = null; draw(); } });
{ const c = Q.get('r'); if (c && /^\d{4}$/.test(c)) ControlNet.exists(c).then((ok) => (ok ? join(c) : door(`No TV is showing number ${c}. Check the TV.`)), () => door('No connection. Check the wifi and try again.')); else door(); }
