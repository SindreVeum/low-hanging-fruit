// Host computer side of the wire. Clicks are rare and small, so they go through the database and work on any network.
import { db, ref, set, get, push, remove, onValue, onDisconnect, serverTimestamp, signIn } from './firebase.js';

export class ControlNet {
  constructor(h) { this.h = h; }
  static async exists(code) { await signIn(); const m = (await get(ref(db, `rooms/${code}/meta`))).val(); return !!m && Date.now() - m.at < 43200000; }
  async join(code) {
    this.code = code; this.uid = await signIn(); this.me = ref(db, `rooms/${code}/ctl/${this.uid}`); const on = ref(db, `rooms/${code}/ctl/${this.uid}/on`);
    const here = () => { onDisconnect(on).set(null); set(on, true).catch(() => {}); };
    onValue(ref(db, '.info/connected'), (s) => { this.online = !!s.val(); this.h.onNet({ online: this.online }); if (this.online) here(); });
    // a new epoch means the TV page was reloaded and cleared its side, so say hello again
    onValue(ref(db, `rooms/${code}/meta`), (s) => { const m = s.val(); if (m?.epoch && m.epoch !== this.epoch) { this.epoch = m.epoch; if (this.online) here(); } this.h.onNet({ gone: !m, tv: !!m && m.live !== false }); });
    onValue(ref(db, `rooms/${code}/adm`), (s) => { if (!s.val()) return; try { this.h.onState(JSON.parse(s.val()), this.uid); } catch (e) { console.warn(e); } });
  }
  send(m) { const r = push(ref(db, `rooms/${this.code}/ctl/${this.uid}/q`)); set(r, { ...m, at: serverTimestamp() }).catch((e) => console.warn(e)); return r.key; }
  async leave() { this.send({ k: 'bye' }); await new Promise((r) => setTimeout(r, 600)); await remove(this.me).catch(() => {}); }
}
