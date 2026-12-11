// Tanks sound effects, made on the fly with Web Audio (no files to load).
const KEY = 'felt-tanks-muted';
let ctx = null, noiseBuf = null, master = null;
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch { /* fine */ }
let lastAt = {};

function audio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}
/** Call from a tap so phones allow sound. */
export const unlock = () => audio();
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* fine */ } }

function noise(a, t, dur, f0, f1, vol, type = 'lowpass') {
  const src = a.createBufferSource(); src.buffer = noiseBuf;
  const flt = a.createBiquadFilter(); flt.type = type;
  flt.frequency.setValueAtTime(f0, t); flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(flt); flt.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}
function tone(a, t, dur, f0, f1, vol, type = 'square') {
  const o = a.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export function sfx(name, opt = {}) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  // Don't stack the same sound a hundred times in one moment.
  const now = performance.now();
  if (now - (lastAt[name] || 0) < (name === 'bounce' ? 30 : 15)) return;
  lastAt[name] = now;
  const t = a.currentTime + 0.005;
  switch (name) {
    case 'shot': noise(a, t, 0.12, 3000, 400, 0.5, 'bandpass'); tone(a, t, 0.09, 220, 90, 0.18); break;
    case 'rocket': noise(a, t, 0.35, 1200, 3000, 0.35, 'bandpass'); tone(a, t, 0.25, 140, 420, 0.12, 'sawtooth'); break;
    case 'bounce': tone(a, t, 0.06, 1400, 900, 0.12, 'triangle'); break;
    case 'pop': noise(a, t, 0.1, 2000, 300, 0.25); break;
    case 'hit': noise(a, t, 0.25, 1500, 200, 0.5); tone(a, t, 0.2, 300, 80, 0.2); break;
    case 'dead': noise(a, t, 0.7, 1800, 60, 0.9); tone(a, t, 0.5, 120, 35, 0.4, 'sine'); break;
    case 'boom': noise(a, t, 1.0, 1400, 40, 1.0); tone(a, t, 0.8, 90, 28, 0.5, 'sine'); break;
    case 'mine': tone(a, t, 0.08, 660, 660, 0.12); tone(a, t + 0.09, 0.08, 880, 880, 0.12); break;
    case 'go': tone(a, t, 0.12, 523, 523, 0.15); tone(a, t + 0.13, 0.12, 659, 659, 0.15); tone(a, t + 0.26, 0.3, 784, 784, 0.18); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(a, t + i * 0.12, 0.25, f, f, 0.15, 'triangle')); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(a, t + i * 0.16, 0.3, f, f * 0.97, 0.15, 'triangle')); break;
    case 'tick': tone(a, t, 0.05, 900, 900, 0.08); break;
    default: break;
  }
  void opt;
}
