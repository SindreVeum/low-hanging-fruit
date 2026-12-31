// Phone side of the wire: dial the TV directly, fall back to the database after a few seconds, keep retrying P2P.
import { db, ref, set, get, push, update, onValue, onChildAdded, signIn, ICE } from './firebase.js';

export class PhoneNet {
  constructor(h) { this.h = h; this.mode = 'none'; this.offset = 0; this.best = Infinity; this.rtt = null; this.n = Date.now(); this.samples = []; }

  static async exists(code) { await signIn(); const m = (await get(ref(db, `rooms/${code}/meta`))).val(); return !!m && Date.now() - m.at < 43200000; }
  static async taken(code) { const v = (await get(ref(db, `rooms/${code}/players`))).val() || {}; const me = await signIn(); return Object.entries(v).filter(([k]) => k !== me).map(([, p]) => p.fruit); }

  async join(code, name, fruit) {
    this.code = code; this.uid = await signIn(); this.base = `rooms/${code}`;
    const me = ref(db, `${this.base}/players/${this.uid}`);
    await set(me, { name, fruit });
    onValue(ref(db, `${this.base}/meta`), (s) => {
      const m = s.val(); if (!m) { this.h.onState('gone'); return; }
      this.live = m.live !== false; if (!this.live) this.h.onState('tv-away');
      if (m.epoch && m.epoch !== this.epoch) { this.epoch = m.epoch; set(me, { name, fruit }).catch(() => {}); if (this.mode === 'cloud') this.send({ k: 'hi', via: 'db' }); this.dial(); }
    });
    onValue(ref(db, `${this.base}/out/${this.uid}`), (s) => {
      const v = s.val(); if (!v || this.mode === 'p2p') return;
      if (v.pong && v.pong.a !== this.lastPong) { this.lastPong = v.pong.a; this.pong(v.pong); }
      for (const k of ['ui', 'fx']) if (v[k] && v[k] !== this[`last_${k}`]) { this[`last_${k}`] = v[k]; this.h.onMsg(JSON.parse(v[k])); }
    });
    this.beat = setInterval(() => this.ping(), 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { this.ping(); if (this.mode !== 'p2p') this.dial(); } });
    addEventListener('online', () => this.dial());
  }

  async dial() {
    clearTimeout(this.retry);
    const sid = Math.random().toString(36).slice(2, 10); this.sid = sid;
    this.off?.(); this.off2?.();
    if (this.pc) { this.pc.onconnectionstatechange = this.pc.onicecandidate = null; this.pc.close(); }
    const pc = this.pc = new RTCPeerConnection(ICE), base = `${this.base}/rtc/${this.uid}`;
    this.r = pc.createDataChannel('r'); this.u = pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 });
    for (const c of [this.r, this.u]) c.onmessage = (e) => { const m = JSON.parse(e.data); if (m.k === 'pong') this.pong(m); else this.h.onMsg(m); };
    this.r.onopen = () => { if (this.sid !== sid) return; clearTimeout(this.fbTimer); this.fbTimer = null; this.setMode('p2p'); this.send({ k: 'hi' }); this.best = Infinity; this.samples = []; this.ping(); };
    this.r.onclose = () => { if (this.sid === sid) { this.setMode('none'); this.dialSoon(400); } };
    const early = []; let ready = false;
    pc.onicecandidate = (e) => { if (!e.candidate) return; const s = JSON.stringify(e.candidate); if (ready) push(ref(db, `${base}/pc`), s); else early.push(s); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && this.sid === sid) { this.goCloud(); this.dialSoon(12000); } };
    // If P2P is not up quickly, play through the database and keep trying in the background.
    // The timer survives redials on purpose: a phone whose WebRTC fails instantly must still get in.
    if (this.mode !== 'cloud' && !this.fbTimer) this.fbTimer = setTimeout(() => this.goCloud(), 3500);
    try {
      await pc.setLocalDescription(await pc.createOffer());
      await set(ref(db, base), { offer: { sid, sdp: pc.localDescription.sdp } });
      ready = true; early.forEach((s) => push(ref(db, `${base}/pc`), s));
      this.off = onValue(ref(db, `${base}/answer`), (s) => { const a = s.val(); if (a && a.sid === sid && pc.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: a.sdp }).then(() => {
        this.off2 = onChildAdded(ref(db, `${base}/hc`), (c) => pc.addIceCandidate(JSON.parse(c.val())).catch(() => {}));
      }).catch(() => {}); });
    } catch (e) { console.warn(e); if (this.sid === sid) this.dialSoon(this.mode === 'cloud' ? 15000 : 3000); }
  }
  dialSoon(ms) { clearTimeout(this.retry); this.retry = setTimeout(() => { if (this.mode !== 'p2p' && !document.hidden) this.dial(); }, ms); }
  goCloud() { clearTimeout(this.fbTimer); this.fbTimer = null; if (this.mode === 'p2p') return; this.setMode('cloud'); this.send({ k: 'hi', via: 'db' }); }
  setMode(m) { this.mode = m; this.h.onState(m); }

  ping() {
    const m = { k: 'ping', a: performance.now(), rtt: this.rtt };
    if (this.u?.readyState === 'open') this.u.send(JSON.stringify(m));
    else if (this.mode === 'cloud' && (this.pc_n = (this.pc_n || 0) + 1) % 3 === 0) this.send(m);
  }
  // NTP-style: trust the sample with the lowest round trip, forget old ones so clock drift cannot build up.
  pong(m) {
    const now = performance.now(), rtt = now - m.a; this.samples.push({ rtt, off: m.h + rtt / 2 - now }); if (this.samples.length > 12) this.samples.shift();
    const b = this.samples.reduce((a, c) => (c.rtt < a.rtt ? c : a)); this.offset = b.off; this.rtt = Math.round(b.rtt); this.h.onPing?.(this.rtt);
  }
  now() { return performance.now() + this.offset; }
  // reliable + ordered: presses, votes, choices. Stamped in TV time so timing games judge the press, not the arrival.
  send(m) {
    if (m.k === 's') m.n = ++this.n;
    if (m.t === undefined && this.samples.length) m.t = Math.round(this.now() * 10) / 10;
    if (this.r?.readyState === 'open') this.r.send(JSON.stringify(m));
    else if (this.mode === 'cloud') push(ref(db, `${this.base}/in/${this.uid}/ev`), JSON.stringify(m));
  }
  // lossy + newest wins: joystick
  stream(m) {
    m.n = ++this.n;
    if (this.u?.readyState === 'open') { this.u.send(JSON.stringify(m)); return; }
    if (this.mode !== 'cloud') return;
    this.pend = m; if (this.throttle) return;
    const go = () => { if (!this.pend) { this.throttle = null; return; } set(ref(db, `${this.base}/in/${this.uid}/st`), this.pend); this.pend = null; this.throttle = setTimeout(go, 60); }; go();
  }
}
