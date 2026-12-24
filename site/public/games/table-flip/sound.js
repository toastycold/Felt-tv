// Table Flip sound effects, made on the fly with Web Audio (no files to load).
const KEY = 'felt-flip-muted';
let ctx = null, buf = null, out = null, muted = false; const last = {};
try { muted = localStorage.getItem(KEY) === '1'; } catch { /* fine */ }
function audio() {
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination); buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}
export const unlock = () => audio();
export const isMuted = () => muted;
export function setMuted(v) { muted = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* fine */ } }
const env = (a, t, d, v) => { const g = a.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); g.connect(out); return g; };
function noise(a, t, d, f0, f1, v, type = 'lowpass') { const s = a.createBufferSource(), q = a.createBiquadFilter(); s.buffer = buf; q.type = type; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d); s.connect(q); q.connect(env(a, t, d, v)); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02); }
function tone(a, t, d, f0, f1, v, type = 'triangle') { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); o.connect(env(a, t, d, v)); o.start(t); o.stop(t + d + 0.02); }
export function sfx(name, x = 0) {
  if (muted) return; const a = audio(); if (!a) return;
  const now = performance.now(); if (now - (last[name] || 0) < 35) return; last[name] = now;
  const t = a.currentTime + 0.004;
  switch (name) {
    case 'hit': { const k = Math.min(1, x / 16); noise(a, t, 0.08 + k * 0.17, 2600 - k * 1200, 200, 0.35 + k * 0.5); tone(a, t, 0.1 + k * 0.16, 260 - k * 120, 60, 0.25 + k * 0.35, 'square'); break; }
    case 'launch': noise(a, t, 0.5, 900, 3800, 0.3, 'bandpass'); tone(a, t, 0.45, 160, 620, 0.12, 'sawtooth'); break;
    case 'swing': noise(a, t, 0.1, x > 1 ? 900 : 1700, x > 1 ? 300 : 700, 0.13, 'bandpass'); break;
    case 'block': tone(a, t, 0.07, 900, 640, 0.2); tone(a, t + 0.03, 0.07, 1250, 900, 0.14); break;
    case 'jump': tone(a, t, 0.1, 280, 520, 0.12); break;
    case 'jump2': tone(a, t, 0.12, 400, 800, 0.12); break;
    case 'land': case 'thud': noise(a, t, 0.08, 500, 120, 0.25); break;
    case 'shoot': noise(a, t, 0.09, 1600, 600, 0.2, 'bandpass'); tone(a, t, 0.08, 520, 260, 0.1); break;
    case 'burst': case 'quake': noise(a, t, 0.45, 1300, 60, 0.7); tone(a, t, 0.35, 110, 38, 0.4, 'sine'); break;
    case 'counter': [880, 1320, 1760].forEach((f, i) => tone(a, t + i * 0.04, 0.16, f, f, 0.13)); break;
    case 'charge': tone(a, t, 0.07, 300 + x * 500, 340 + x * 560, 0.09, 'square'); break;
    case 'roll': for (let i = 0; i < 4; i++) noise(a, t + i * 0.045, 0.03, 3200, 1200, 0.22, 'bandpass'); break;
    case 'ko': noise(a, t, 0.9, 2200, 50, 0.9); tone(a, t, 0.7, 520, 50, 0.35, 'sawtooth'); break;
    case 'ready': [660, 880, 1100].forEach((f, i) => tone(a, t + i * 0.06, 0.15, f, f, 0.11)); break;
    case 'flip': [196, 294, 392, 587].forEach((f, i) => tone(a, t + i * 0.055, 0.45, f, f * 1.01, 0.15, 'sawtooth')); noise(a, t, 0.5, 300, 4500, 0.22, 'bandpass'); break;
    case 'break': noise(a, t, 0.4, 5000, 900, 0.45, 'highpass'); tone(a, t, 0.4, 700, 120, 0.2, 'square'); break;
    case 'grab': tone(a, t, 0.06, 200, 320, 0.2, 'square'); break;
    case 'item': case 'ding': tone(a, t, 0.4, 1320, 1320, 0.18); break;
    case 'boing': tone(a, t, 0.25, 180, 720, 0.2); break;
    case 'toast': tone(a, t, 0.2, 200, 700, 0.25, 'square'); break;
    case 'whistle': tone(a, t, 0.28, 780, 760, 0.12, 'square'); tone(a, t + 0.36, 0.6, 780, 700, 0.12, 'square'); break;
    case 'timestop': tone(a, t, 0.7, 900, 60, 0.25, 'sine'); break;
    case 'tick': tone(a, t, 0.05, 900, 900, 0.09); break;
    case 'pick': tone(a, t, 0.06, 600, 760, 0.1); break;
    case 'go': [523, 659, 988].forEach((f, i) => tone(a, t + i * 0.08, 0.25, f, f, 0.15)); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(a, t + i * 0.1, 0.35, f, f, 0.14)); break;
    default: break;
  }
}
