// TV side of the wire. The TV is the only source of truth; phones send input and render whatever screen they are told to.
// Path 1: WebRTC data channels straight to the phone. Path 2 (if P2P is blocked): the realtime database.
import { db, ref, set, get, push, remove, update, onValue, onChildAdded, onChildChanged, onChildRemoved, onDisconnect, serverTimestamp, signIn, ICE } from './firebase.js';

export class HostNet {
  constructor(h) { this.h = h; this.peers = new Map(); this.uid = null; this.code = null; }

  async open(wanted) {
    this.uid = await signIn();
    for (let i = 0; i < 25; i++) {
      const code = i === 0 && wanted ? wanted : String(1000 + Math.floor(Math.random() * 9000));
      const meta = (await get(ref(db, `rooms/${code}/meta`))).val();
      if (meta && meta.host !== this.uid && Date.now() - meta.at < 43200000) continue;
      if (!(i === 0 && wanted && meta)) await set(ref(db, `rooms/${code}`), null);
      // a new epoch tells every phone that the TV (re)started and it should dial in again
      await update(ref(db, `rooms/${code}`), { meta: { host: this.uid, at: serverTimestamp(), epoch: Date.now() }, rtc: null, in: null, out: null, ctl: null, adm: null });
      this.code = code; break;
    }
    if (!this.code) throw new Error('No free room code');
    onValue(ref(db, '.info/connected'), (s) => { if (s.val()) { const r = ref(db, `rooms/${this.code}/meta/live`); onDisconnect(r).set(false); set(r, true); } });
    const pl = ref(db, `rooms/${this.code}/players`);
    onChildAdded(pl, (s) => this.h.onJoin(s.key, s.val()));
    onChildChanged(pl, (s) => this.h.onJoin(s.key, s.val()));
    onChildRemoved(pl, (s) => this.h.onLeave(s.key));
    const rtc = ref(db, `rooms/${this.code}/rtc`);
    const sig = (s) => this.signal(s.key, s.val());
    onChildAdded(rtc, sig); onChildChanged(rtc, sig);
    const inn = ref(db, `rooms/${this.code}/in`);
    const fb = (s) => {
      const v = s.val(), p = this.peer(s.key); if (!v) return;
      if (p.mode !== 'cloud' && p.r?.readyState !== 'open') { p.mode = 'cloud'; p.last = performance.now(); this.h.onConn(s.key); this.flush(p); }
      if (v.st && v.st.n !== p.fbN) { p.fbN = v.st.n; this.recv(p, v.st); }
      for (const [k, m] of Object.entries(v.ev || {})) { if (p.seen.has(k)) continue; p.seen.add(k); remove(ref(db, `rooms/${this.code}/in/${s.key}/ev/${k}`)); try { this.recv(p, JSON.parse(m)); } catch { /* ignore junk */ } }
    };
    onChildAdded(inn, fb); onChildChanged(inn, fb);
    return this.code;
  }

  peer(id) {
    let p = this.peers.get(id);
    if (!p) this.peers.set(id, p = { id, sid: null, pc: null, r: null, u: null, cands: new Set(), seen: new Set(), rtt: null, mode: 'none', ui: null, last: 0 });
    return p;
  }

  async signal(id, v) {
    if (!v || !v.offer) return;
    const p = this.peer(id), base = `rooms/${this.code}/rtc/${id}`;
    if (v.offer.sid !== p.sid) {
      p.sid = v.offer.sid; p.cands.clear(); p.queue = [];
      if (p.pc) { p.pc.ondatachannel = p.pc.onicecandidate = null; p.pc.close(); }
      const pc = p.pc = new RTCPeerConnection(ICE);
      pc.onicecandidate = (e) => { if (e.candidate) push(ref(db, `${base}/hc`), JSON.stringify(e.candidate)); };
      pc.ondatachannel = ({ channel: c }) => {
        p[c.label] = c;
        c.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } this.recv(p, m); };
        c.onclose = () => { if (p[c.label] === c) { p[c.label] = null; if (p.mode === 'p2p') { p.mode = 'none'; this.h.onConn(id); } } };
        const up = () => { p.mode = 'p2p'; if (c.label === 'r') this.flush(p); this.h.onConn(id); };
        if (c.readyState === 'open') up(); else c.onopen = up;
      };
      try {
        await pc.setRemoteDescription({ type: 'offer', sdp: v.offer.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        await update(ref(db, base), { answer: { sid: p.sid, sdp: pc.localDescription.sdp } });
      } catch (e) { console.warn('rtc', id, e); return; }
    }
    if (p.pc?.remoteDescription) for (const [k, c] of Object.entries(v.pc || {})) if (!p.cands.has(k)) { p.cands.add(k); p.pc.addIceCandidate(JSON.parse(c)).catch(() => {}); }
  }

  recv(p, m) {
    p.last = performance.now();
    if (m.k === 'ping') { p.rtt = m.rtt ?? p.rtt; const out = { k: 'pong', a: m.a, h: performance.now() }; if (p.u?.readyState === 'open') p.u.send(JSON.stringify(out)); else this.fallback(p.id, { pong: out }); return; }
    if (m.k === 'hi') { if (m.via === 'db') { p.mode = 'cloud'; this.h.onConn(p.id); } this.flush(p); return; }
    this.h.onInput(p.id, m);
  }

  fallback(id, v) { update(ref(db, `rooms/${this.code}/out/${id}`), v); }
  // The current screen is kept so a phone that drops and comes back lands exactly where it should be.
  ui(id, screen) { const p = this.peer(id); p.ui = screen; this.flush(p); }
  flush(p) { if (p.ui) this.send(p.id, { k: 'ui', ui: p.ui }); }
  send(id, m) {
    const p = this.peer(id), s = JSON.stringify(m);
    if (p.r?.readyState === 'open') p.r.send(s);
    else if (p.mode === 'cloud') this.fallback(id, { [m.k]: s + ' '.repeat(p.tog = p.tog ? 0 : 1) });
  }
  connected(id) { const p = this.peers.get(id); return !!p && (p.r?.readyState === 'open' || (p.mode === 'cloud' && performance.now() - p.last < 9000)); }
  kick(id) { this.ui(id, { s: 'kicked' }); remove(ref(db, `rooms/${this.code}/players/${id}`)); }
  // The host's computer. Presence and commands come in through ctl/<uid>, the state it shows goes out through adm.
  control(h) {
    let off = 0; const seen = new Set(); onValue(ref(db, '.info/serverTimeOffset'), (s) => { off = s.val() || 0; });
    onValue(ref(db, `rooms/${this.code}/ctl`), (s) => {
      const v = s.val() || {}; h.onHere(Object.keys(v).filter((k) => v[k]?.on));
      for (const [uid, c] of Object.entries(v)) for (const [k, m] of Object.entries(c?.q || {})) {
        if (seen.has(k)) continue; seen.add(k); remove(ref(db, `rooms/${this.code}/ctl/${uid}/q/${k}`)).catch(() => {});
        if (m && Date.now() + off - m.at < 15000) h.onCmd(uid, m, k); // a click made while the TV was away should not go off later
      }
    });
  }
  report(s) { set(ref(db, `rooms/${this.code}/adm`), s).catch(() => {}); }
  async crown(rec) { try { await push(ref(db, 'hall'), { ...rec, at: serverTimestamp() }); } catch (e) { console.warn('hall', e); } }
  async hall() { try { const { query, limitToLast, orderByChild } = await import('./firebase.js'); const out = []; (await get(query(ref(db, 'hall'), orderByChild('at'), limitToLast(5)))).forEach((c) => { out.unshift(c.val()); }); return out; } catch { return []; } }
}
