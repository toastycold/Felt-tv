// Tetris sound effects. Free CC0 sounds: OwlishMedia's 8-bit pack and Kenney's Interface Sounds.
// Each one is decoded once up front, so playing it is instant (important for fast moves).
const NAMES = ['move', 'rotate', 'hold', 'lock', 'drop', 'clear', 'tetris', 'warn', 'junk', 'out', 'win', 'tick', 'go'];
const VOL = { move: 0.35, rotate: 0.45, hold: 0.6, lock: 0.5, drop: 0.7, clear: 0.8, tetris: 0.9, warn: 0.6, junk: 0.7, out: 0.8, win: 0.9, tick: 0.5, go: 0.8 };
const KEY = 'felt-tetris-muted';

let ctx = null, loading = null;
const bufs = {};
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch { /* fine */ }

function audio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

/** Load and decode every sound (once). */
export function loadSounds() {
  if (loading) return loading;
  const a = audio();
  if (!a) return Promise.resolve();
  loading = Promise.all(NAMES.map(async (n) => {
    try {
      const res = await fetch(new URL(`./sfx/${n}.wav`, import.meta.url));
      const data = await res.arrayBuffer();
      bufs[n] = await new Promise((ok, no) => a.decodeAudioData(data, ok, no));
    } catch { /* a missing sound just stays silent */ }
  }));
  return loading;
}

// Browsers only allow sound after a tap; unlock (and start loading) on the first one.
if (typeof window !== 'undefined') ['pointerdown', 'keydown'].forEach((t) => addEventListener(t, () => { audio(); loadSounds(); }, { once: true, capture: true }));

/** Play a sound. `rate` shifts the pitch (1 = normal). */
export function sfx(name, { rate = 1, vol = 1 } = {}) {
  if (muted) return;
  const a = audio(), b = bufs[name];
  if (!a || !b) return;
  const src = a.createBufferSource();
  src.buffer = b;
  src.playbackRate.value = rate;
  const g = a.createGain();
  g.gain.value = (VOL[name] ?? 0.7) * vol;
  src.connect(g).connect(a.destination);
  src.start();
}

export const isMuted = () => muted;
export function setMuted(m) {
  muted = !!m;
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* fine */ }
}
