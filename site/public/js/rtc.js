// A direct line from each phone to the TV for fast game input (Tanks, Tron, Felt Karts, Tetris…).
//
// Normally a phone's "live" updates go phone -> Firebase -> TV, which adds 50-150ms. With WebRTC
// the phone and TV talk straight to each other over the home Wi-Fi (about 10-30ms). Firebase only
// carries the one-time handshake, at rooms/CODE/rtc/UID/{phone,tv}.
//
// Free: Google's public STUN servers help the two find each other; there's no TURN relay (that
// costs money). If a direct line can't be made (some school or hotel Wi-Fi), nothing changes:
// the phone just keeps using Firebase like before.
import { db, ref, set, onValue } from './firebase.js';

const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const GATHER_MS = 2500;      // wait this long for network routes, then send what we have
const ANSWER_MS = 8000;      // no answer by then: the TV isn't listening, try again later
const MAX_TRIES = 4;
export const rtcSupported = typeof RTCPeerConnection === 'function';
// Phones' and TVs' clocks can disagree, so offers are stamped in Firebase's time.
let skew = 0;
onValue(ref(db, '.info/serverTimeOffset'), (snap) => { skew = Number(snap.val()) || 0; });
const now = () => Date.now() + skew;

/** Wait for ICE gathering to finish so the whole offer/answer goes in one write. */
function gathered(pc) {
  return new Promise((res) => {
    if (pc.iceGatheringState === 'complete') { res(); return; }
    const t = setTimeout(res, GATHER_MS);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}

/**
 * Phone side. send(data) returns true when it went down the direct line (false: use Firebase).
 * onState(open) is called when the line opens or drops; onMessage(data) for whatever the TV sends back.
 */
export function phoneLink(roomPath, uid, onState = () => {}, onMessage = () => {}) {
  let pc = null, ch = null, off = null, retry = 0, tries = 0, stopped = false, offerAt = 0;
  const close = () => {
    off?.(); off = null;
    try { ch?.close(); } catch { /* fine */ }
    try { pc?.close(); } catch { /* fine */ }
    pc = null; ch = null;
  };
  const again = () => {
    clearTimeout(retry);
    if (stopped || tries >= MAX_TRIES) return;
    retry = setTimeout(start, 2000 * tries);
  };
  async function start() {
    if (stopped || !rtcSupported) return;
    tries++;
    close();
    try {
      const me = pc = new RTCPeerConnection({ iceServers: ICE });
      const c = ch = me.createDataChannel('live', { ordered: true });
      c.onopen = () => { if (ch === c) { tries = 0; onState(true); } };
      c.onmessage = (m) => { if (ch === c) { try { onMessage(JSON.parse(m.data)); } catch { /* not ours */ } } };
      c.onclose = () => { if (ch === c) { onState(false); again(); } };
      me.onconnectionstatechange = () => { if (pc === me && me.connectionState === 'failed') { onState(false); close(); again(); } };
      await me.setLocalDescription(await me.createOffer());
      await gathered(me);
      if (pc !== me) return;
      const at = offerAt = now();
      off = onValue(ref(db, `${roomPath}/rtc/${uid}/tv`), async (snap) => {
        const v = snap.val();
        if (!v || v.for !== at || pc !== me || me.signalingState !== 'have-local-offer') return;
        try { await me.setRemoteDescription({ type: 'answer', sdp: v.sdp }); } catch (err) { console.warn('[rtc]', err.message); }
      });
      await set(ref(db, `${roomPath}/rtc/${uid}/phone`), { sdp: me.localDescription.sdp, at });
      setTimeout(() => { if (offerAt === at && ch?.readyState !== 'open') { close(); again(); } }, ANSWER_MS);
    } catch (err) {
      console.warn('[rtc] no direct line:', err.message);
      close(); again();
    }
  }
  // Waking the phone back up: give it a fresh set of tries.
  const wake = () => { if (document.visibilityState === 'visible' && ch?.readyState !== 'open') { tries = 0; again(); } };
  document.addEventListener('visibilitychange', wake);
  start();
  return {
    get open() { return ch?.readyState === 'open'; },
    send(data) {
      if (ch?.readyState !== 'open') return false;
      try { ch.send(JSON.stringify(data)); return true; } catch { return false; }
    },
    stop() { stopped = true; clearTimeout(retry); document.removeEventListener('visibilitychange', wake); close(); },
  };
}

/**
 * TV side: answers every phone that asks for a direct line.
 * onData(uid, data) for each message; onData(uid, null) when a phone's line drops.
 * Returns { stop(), broadcast(data) }: broadcast sends to every phone with an open line and says how many.
 */
export function tvLink(roomPath, onData) {
  if (!rtcSupported) return { stop() {}, broadcast: () => 0 };
  const peers = {};   // uid -> { pc, at, ch }
  async function answer(uid, offer) {
    try { peers[uid]?.pc.close(); } catch { /* fine */ }
    const pc = new RTCPeerConnection({ iceServers: ICE });
    peers[uid] = { pc, at: offer.at };
    const mine = () => peers[uid]?.pc === pc;
    pc.ondatachannel = (e) => {
      const ch = e.channel;
      if (peers[uid]?.pc === pc) peers[uid].ch = ch;
      ch.onmessage = (m) => { if (!mine()) return; try { onData(uid, JSON.parse(m.data)); } catch { /* not ours */ } };
      ch.onclose = () => { if (mine()) onData(uid, null); };
    };
    pc.onconnectionstatechange = () => { if (mine() && pc.connectionState === 'failed') onData(uid, null); };
    try {
      await pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered(pc);
      if (!mine()) return;
      await set(ref(db, `${roomPath}/rtc/${uid}/tv`), { sdp: pc.localDescription.sdp, for: offer.at });
    } catch (err) { console.warn('[rtc] answer failed:', err.message); }
  }
  const off = onValue(ref(db, `${roomPath}/rtc`), (snap) => {
    for (const [uid, v] of Object.entries(snap.val() || {})) {
      const o = v?.phone;
      // Skip offers already answered, and old ones from before a reload (over a minute old).
      if (!o?.sdp || peers[uid]?.at === o.at || now() - (o.at || 0) > 60000) continue;
      answer(uid, o);
    }
  });
  return {
    stop() { off(); for (const p of Object.values(peers)) { try { p.pc.close(); } catch { /* fine */ } } },
    broadcast(data) {
      let n = 0, msg = null;
      for (const p of Object.values(peers)) {
        if (p.ch?.readyState !== 'open') continue;
        try { p.ch.send(msg ||= JSON.stringify(data)); n++; } catch { /* dropped */ }
      }
      return n;
    },
  };
}
