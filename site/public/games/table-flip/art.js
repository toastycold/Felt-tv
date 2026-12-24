// Table Flip: what the fighters look like. Everything is drawn in code as inked toys: a thick dark
// outline, flat colors, one highlight. body(g, H, W, pal, t, f) draws with the feet at 0,0.
import { FIGHTERS } from './fighters.js';
export const INK = '#241c1a';
const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => 1 - (1 - k) ** 3;

function shape(g, fill, path, lw = 4) { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }
const rr = (x, y, w, h, r) => (g) => g.roundRect(x, y, w, h, r);
const circ = (x, y, r) => (g) => g.arc(x, y, r, 0, TAU);
const poly = (...p) => (g) => { p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const line = (g, c, lw, ...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); };
const shine = (g, path) => { g.save(); g.globalAlpha *= 0.28; g.beginPath(); path(g); g.fillStyle = '#fff'; g.fill(); g.restore(); };

/** Eyes do most of the acting. mood: ok | mad | hit | dizzy | happy */
function eyes(g, x, y, gap, s, mood, o = {}) {
  for (const side of [-1, 1]) {
    const ex = x + side * gap;
    if (o.patch && side < 0) { shape(g, INK, circ(ex, y, s * 1.15), 0); line(g, INK, 3, [ex - s * 2, y - s * 1.8], [ex + s * 5, y - s * 0.4]); continue; }
    if (mood === 'hit') { line(g, o.c || INK, 4, [ex - s * side, y - s], [ex + s * 0.7 * side, y], [ex - s * side, y + s]); continue; }
    if (mood === 'dizzy') { g.beginPath(); for (let a = 0; a < 11; a += 0.4) { const r = (a / 11) * s * 1.3; g.lineTo(ex + Math.cos(a) * r, y + Math.sin(a) * r); } g.lineWidth = 2.5; g.strokeStyle = o.c || INK; g.stroke(); continue; }
    if (mood === 'happy') { g.beginPath(); g.arc(ex, y + s * 0.4, s, Math.PI, 0); g.lineWidth = 4; g.strokeStyle = o.c || INK; g.stroke(); continue; }
    shape(g, '#fff', (q) => q.ellipse(ex, y, s, s * 1.2, 0, 0, TAU), 3);
    shape(g, INK, circ(ex + s * 0.32, y + s * 0.1, s * 0.52), 0);
    if (mood === 'mad') line(g, o.brow || INK, 5, [ex - side * s * -1.2, y - s * 1.7], [ex - side * s * 1.1, y - s * 0.85]);
  }
}
const mouth = (g, x, y, w, mood, c = INK) => {
  if (mood === 'hit' || mood === 'dizzy') shape(g, '#7a2320', (q) => q.ellipse(x, y + 2, w * 0.5, w * 0.55, 0, 0, TAU), 3);
  else if (mood === 'mad') shape(g, '#fff', rr(x - w, y - 3, w * 2, 9, 3), 3);
  else { g.beginPath(); g.arc(x, y - w * 0.4, w, 0.35, Math.PI - 0.35); g.lineWidth = 3.5; g.strokeStyle = c; g.stroke(); }
};

export const BODY = {
  rookwell(g, H, W, [a, b, c], t, m) {
    shape(g, a, poly([-W * 0.85, -H * 0.16], [-W * 0.66, -H * 0.72], [-W, -H * 0.76], [-W, -H], [-W * 0.55, -H], [-W * 0.55, -H * 0.9], [-W * 0.22, -H * 0.9], [-W * 0.22, -H], [W * 0.22, -H], [W * 0.22, -H * 0.9], [W * 0.55, -H * 0.9], [W * 0.55, -H], [W, -H], [W, -H * 0.76], [W * 0.66, -H * 0.72], [W * 0.85, -H * 0.16]));
    shape(g, c, rr(-W, -H * 0.2, W * 2, H * 0.1, 5));
    for (const [x, y] of [[-0.45, 0.33], [0.42, 0.44], [-0.36, 0.68], [0.5, 0.27]]) line(g, c, 3, [W * x - 7, -H * y], [W * x + 7, -H * y]);
    shape(g, b, (q) => { q.moveTo(-W * 0.3, -H * 0.2); q.lineTo(-W * 0.3, -H * 0.32); q.arc(0, -H * 0.32, W * 0.3, Math.PI, 0); q.lineTo(W * 0.3, -H * 0.2); q.closePath(); }, 3);
    shine(g, rr(-W * 0.55, -H * 0.68, W * 0.18, H * 0.42, 5));
    eyes(g, W * 0.14, -H * 0.6, W * 0.26, 6.5, m); mouth(g, W * 0.14, -H * 0.46, 8, m);
  },
  tumble(g, H, W, [a, b, c], t, m) {
    g.save(); g.translate(0, -H * 0.54); g.rotate(-0.07);
    const s = H * 0.4;
    shape(g, a, rr(-s, -s, s * 2, s * 2, 15)); shape(g, 'rgba(0,0,0,.1)', rr(-s + 2, s * 0.55, s * 2 - 4, s * 0.42, 10), 0);
    shine(g, rr(-s * 0.8, -s * 0.84, s * 1.1, 7, 4));
    for (const [x, y] of [[-0.62, 0.6], [0.62, 0.6], [-0.66, -0.62], [0.66, -0.62]]) shape(g, b, circ(s * x, s * y, s * 0.15), 0);
    eyes(g, s * 0.12, -s * 0.12, s * 0.36, 8, m); mouth(g, s * 0.12, s * 0.38, 9, m, c); g.restore();
  },
  slyver(g, H, W, [a, b, c], t, m) {
    const w = W * 1.5; g.save(); g.transform(1, 0, -0.1, 1, 0, 0);
    shape(g, a, rr(-w, -H, w * 2, H * 0.86, 9)); line(g, b, 2.5, [-w + 7, -H + 8], [-w + 7, -H * 0.24]); line(g, b, 2.5, [w - 7, -H + 8], [w - 7, -H * 0.24]);
    const star = (x, y, r) => shape(g, b, (q) => { for (let i = 0; i < 8; i++) { const R = i % 2 ? r * 0.36 : r, k = (i * TAU) / 8 - Math.PI / 2; q.lineTo(x + Math.cos(k) * R, y + Math.sin(k) * R); } q.closePath(); }, 0);
    star(0, -H * 0.36, 14); star(-w * 0.52, -H * 0.89, 6);
    shape(g, c, rr(-w - 2, -H * 0.76, w * 2 + 4, H * 0.18, 5), 3);
    line(g, c, 7, [-w, -H * 0.68], [-w - 17, -H * 0.62 + Math.sin(t / 7) * 5], [-w - 29, -H * 0.71 + Math.sin(t / 7 + 1) * 7]);
    eyes(g, w * 0.18, -H * 0.67, w * 0.36, 5.5, m, { c: '#fff', brow: c }); g.restore();
  },
  domino(g, H, W, [a, b, c], t, m) {
    const w = W * 1.02; shape(g, a, rr(-w, -H, w * 2, H * 0.87, 10)); shine(g, rr(-w + 7, -H + 9, 6, H * 0.62, 3));
    line(g, b, 3, [-w + 9, -H * 0.5], [w - 9, -H * 0.5]);
    for (const [x, y] of [[-0.45, 0.4], [0.45, 0.4], [0, 0.31], [-0.45, 0.22], [0.45, 0.22]]) shape(g, b, circ(w * x, -H * y, 4.6), 0);
    eyes(g, w * 0.12, -H * 0.8, w * 0.38, 6, m, { c: b, brow: b });
    shape(g, c, (q) => { q.moveTo(w * 0.12, -H * 0.67); q.quadraticCurveTo(-w * 0.4, -H * 0.74, -w * 0.72, -H * 0.62); q.quadraticCurveTo(-w * 0.2, -H * 0.58, w * 0.12, -H * 0.64); q.quadraticCurveTo(w * 0.5, -H * 0.58, w * 0.98, -H * 0.62); q.quadraticCurveTo(w * 0.62, -H * 0.74, w * 0.12, -H * 0.67); }, 2.5);
    shape(g, c, poly([0, -H * 0.5], [-12, -H * 0.56], [-12, -H * 0.44]), 2.5); shape(g, c, poly([0, -H * 0.5], [12, -H * 0.56], [12, -H * 0.44]), 2.5);
  },
  marbella(g, H, W, [a, b, c], t, m) {
    const r = H * 0.38, y = -H * 0.52; shape(g, a, circ(0, y, r));
    g.save(); g.beginPath(); g.arc(0, y, r - 2, 0, TAU); g.clip(); g.lineWidth = 9; g.strokeStyle = b; for (const k of [0, 2.1, 4.2]) { g.beginPath(); g.arc(Math.cos(k + 1) * r * 0.62, y + Math.sin(k + 1) * r * 0.62, r * 0.68, k, k + 2); g.stroke(); } g.restore();
    shape(g, 'rgba(255,255,255,.65)', (q) => q.ellipse(-r * 0.45, y - r * 0.52, r * 0.24, r * 0.13, -0.7, 0, TAU), 0);
    shape(g, b, (q) => { for (let i = 0; i <= 10; i++) { const k = i / 10; q.lineTo(lerp(-r * 1.3, r * 1.3, k), y + r * 0.62 + (i % 2 ? 15 : 5)); } q.lineTo(r * 0.8, y + r * 0.42); q.lineTo(-r * 0.8, y + r * 0.42); q.closePath(); }, 3);
    shape(g, c, circ(-r * 0.1, y - r * 1.12, 9), 3.5); eyes(g, r * 0.2, y - r * 0.12, r * 0.32, 7, m); mouth(g, r * 0.2, y + r * 0.24, 7, m);
  },
  cork(g, H, W, [a, b, c], t, m) {
    shape(g, a, poly([-W * 0.78, -H * 0.14], [-W * 0.98, -H * 0.8], [W * 0.98, -H * 0.8], [W * 0.78, -H * 0.14]));
    for (const [x, y, r] of [[-0.5, 0.3, 3], [0.4, 0.24, 2.5], [-0.2, 0.2, 2], [0.62, 0.42, 3], [-0.7, 0.52, 2.5]]) shape(g, c, circ(W * x, -H * y, r), 0);
    shape(g, b, poly([-W * 0.86, -H * 0.4], [W * 0.86, -H * 0.4], [W * 0.82, -H * 0.31], [-W * 0.82, -H * 0.31]), 3); shape(g, '#e9c25a', rr(-7, -H * 0.42, 14, 13, 3), 2.5);
    eyes(g, W * 0.16, -H * 0.63, W * 0.36, 7, m, { patch: 1 }); mouth(g, W * 0.18, -H * 0.49, 8, m);
    shape(g, b, (q) => { q.moveTo(-W * 1.35, -H * 0.77); q.quadraticCurveTo(-W * 0.5, -H * 1.2, 0, -H * 1.02); q.quadraticCurveTo(W * 0.5, -H * 1.2, W * 1.35, -H * 0.77); q.quadraticCurveTo(0, -H * 0.9, -W * 1.35, -H * 0.77); }); shape(g, '#f3ead0', circ(0, -H * 0.93, 6), 2.5);
  },
  betty(g, H, W, [a, b, c], t, m) {
    const r = H * 0.37, y = -H * 0.5; line(g, b, 5, [-r * 0.5, y + r * 0.8], [-r * 1.3, -8], [-r * 1.7 + Math.sin(t / 11) * 4, -5]);
    shape(g, a, circ(0, y, r)); g.save(); g.beginPath(); g.arc(0, y, r - 2, 0, TAU); g.clip(); g.lineWidth = 3; g.strokeStyle = c;
    for (let i = -3; i < 4; i++) { g.beginPath(); g.arc(i * 11 - 22, y + 38, r * 1.15, -1.8, -0.2); g.stroke(); } g.restore();
    shape(g, '#e7e2da', (q) => { q.arc(0, y - r * 0.32, r * 0.86, Math.PI * 1.04, -0.04 * Math.PI); q.closePath(); }); shape(g, '#e7e2da', circ(-2, y - r * 1.2, r * 0.34));
    line(g, b, 5, [-r * 0.7, y - r * 1.7], [r * 0.5, y - r * 0.95]); line(g, b, 5, [r * 0.55, y - r * 1.75], [-r * 0.5, y - r * 0.95]);
    eyes(g, r * 0.18, y + r * 0.02, r * 0.36, 6.5, m); g.lineWidth = 3; g.strokeStyle = b; for (const s of [-1, 1]) { g.beginPath(); g.arc(r * 0.18 + s * r * 0.36, y + r * 0.02, 11, 0, TAU); g.stroke(); } mouth(g, r * 0.18, y + r * 0.45, 7, m);
  },
  wick(g, H, W, [a, b, c], t, m) {
    const w = W * 0.92, top = -H * 0.78; shape(g, c, (q) => q.ellipse(0, -H * 0.13, w * 1.35, 8, 0, 0, TAU));
    shape(g, a, (q) => { q.moveTo(-w, -H * 0.14); q.lineTo(-w, top + 7); q.quadraticCurveTo(-w, top, -w * 0.6, top); q.lineTo(w * 0.6, top); q.quadraticCurveTo(w, top, w, top + 7); q.lineTo(w, top + 28); q.quadraticCurveTo(w - 4, top + 42, w - 9, top + 28); q.lineTo(w - 6, -H * 0.14); q.closePath(); });
    shape(g, a, (q) => { q.moveTo(-w - 1, top + 14); q.lineTo(-w + 13, top + 12); q.lineTo(-w + 11, top + 36); q.arc(-w + 5, top + 37, 6, 0, Math.PI); q.closePath(); }, 3); shine(g, rr(-w + 18, top + 9, 6, H * 0.4, 3));
    line(g, INK, 4, [0, top], [2, top - 8]); flame(g, 2, top - 6, H * 0.2, b, t); eyes(g, w * 0.16, -H * 0.55, w * 0.38, 6.5, m); mouth(g, w * 0.16, -H * 0.4, 7, m);
  },
  glass(g, H, W, [a, b, c], t, m) {
    const w = W * 0.95; shape(g, 'rgba(214,236,240,.85)', (q) => { q.moveTo(-w * 0.8, -H * 0.88); q.bezierCurveTo(-w * 0.8, -H * 0.62, -5, -H * 0.58, -5, -H * 0.5); q.bezierCurveTo(-5, -H * 0.42, -w * 0.8, -H * 0.4, -w * 0.8, -H * 0.18); q.lineTo(w * 0.8, -H * 0.18); q.bezierCurveTo(w * 0.8, -H * 0.4, 5, -H * 0.42, 5, -H * 0.5); q.bezierCurveTo(5, -H * 0.58, w * 0.8, -H * 0.62, w * 0.8, -H * 0.88); q.closePath(); });
    const k = (t / 500) % 1; shape(g, b, (q) => { q.moveTo(-w * 0.72, -H * 0.19); q.quadraticCurveTo(0, -H * (0.24 + 0.16 * k), w * 0.72, -H * 0.19); q.closePath(); }, 0); line(g, b, 3, [0, -H * 0.56], [0, -H * 0.24]);
    shape(g, a, rr(-w, -H, w * 2, H * 0.13, 5)); shape(g, a, rr(-w, -H * 0.2, w * 2, H * 0.1, 5)); line(g, a, 5, [-w * 0.93, -H * 0.88], [-w * 0.93, -H * 0.19]); line(g, a, 5, [w * 0.93, -H * 0.88], [w * 0.93, -H * 0.19]);
    eyes(g, w * 0.08, -H * 0.76, w * 0.36, 6.5, m); g.beginPath(); g.arc(w * 0.44, -H * 0.76, 11, 0, TAU); g.lineWidth = 3; g.strokeStyle = c; g.stroke(); line(g, c, 2, [w * 0.44 + 9, -H * 0.72], [w * 0.8, -H * 0.5]);
    shape(g, c, (q) => { q.moveTo(w * 0.08, -H * 0.665); q.quadraticCurveTo(-w * 0.3, -H * 0.7, -w * 0.5, -H * 0.61); q.quadraticCurveTo(0, -H * 0.6, w * 0.08, -H * 0.635); q.quadraticCurveTo(w * 0.2, -H * 0.6, w * 0.62, -H * 0.61); q.quadraticCurveTo(w * 0.42, -H * 0.7, w * 0.08, -H * 0.665); }, 2);
  },
  springo(g, H, W, [a, b, c], t, m, f) {
    const boxed = f?.st === 'move' && f.mv === 'd', w = W * 1.02, by = -H * 0.12, bh = H * (boxed ? 0.62 : 0.34);
    if (!boxed) { g.lineWidth = 6; g.strokeStyle = '#8d949c'; g.beginPath(); for (let i = 0; i <= 26; i++) g.lineTo(Math.sin(i * 1.3) * 13, by - bh - (i / 26) * H * 0.18); g.stroke(); }
    shape(g, c, rr(-w, by - bh, w * 2, bh, 5)); line(g, b, 5, [-w + 7, by - 7], [w - 7, by - 7]); line(g, b, 5, [-w + 7, by - bh + 7], [w - 7, by - bh + 7]);
    shape(g, b, (q) => { for (let i = 0; i < 10; i++) { const R = i % 2 ? 5 : 11, k = (i * TAU) / 10 - Math.PI / 2; q.lineTo(Math.cos(k) * R, by - bh / 2 + Math.sin(k) * R); } q.closePath(); }, 2);
    if (boxed) { eyes(g, 0, by - bh * 0.78, 11, 5, 'mad'); return; }
    const hy = -H * 0.74, r = H * 0.19; shape(g, '#fbe9d6', circ(0, hy, r));
    for (const s of [-1, 1]) { const tx = s * r * 1.75, ty = hy - r * 0.7 + Math.sin(t / 8 + s) * 4; shape(g, s < 0 ? a : b, (q) => { q.moveTo(0, hy - r * 0.55); q.quadraticCurveTo(s * r * 0.6, hy - r * 2.1, tx, ty); q.quadraticCurveTo(s * r * 1.1, hy - r * 0.9, s * r * 0.95, hy - r * 0.32); q.closePath(); }); shape(g, '#f7d76a', circ(tx, ty, 5), 2.5); }
    eyes(g, r * 0.16, hy - 1, r * 0.4, 5.5, m); shape(g, a, circ(r * 0.2, hy + r * 0.36, 4.5), 2); mouth(g, r * 0.16, hy + r * 0.64, 6, m);
  },
  gnash(g, H, W, [a, b, c], t, m, f) {
    const w = W * 0.9, bite = f?.st === 'move' && (f.mv === 's' || f.mv === 'ps') ? 1 : 0.35; shape(g, a, rr(-w, -H * 0.56, w * 2, H * 0.44, 6)); line(g, b, 4, [0, -H * 0.5], [0, -H * 0.15]);
    for (const y of [0.47, 0.37, 0.27]) for (const s of [-1, 1]) line(g, b, 4, [s * 5, -H * y], [s * w * 0.66, -H * y]); for (const s of [-1, 1]) shape(g, b, rr(s * w - 9, -H * 0.58, 18, 8, 3), 2.5);
    shape(g, '#f2d3b3', rr(-w * 0.82, -H * 0.8, w * 1.64, H * 0.25, 6)); shape(g, '#f4f1ea', (q) => { q.moveTo(-w * 0.8, -H * 0.6); q.lineTo(w * 0.8, -H * 0.6); q.lineTo(w * 0.42, -H * (0.47 - bite * 0.05)); q.lineTo(-w * 0.42, -H * (0.47 - bite * 0.05)); q.closePath(); }, 3);
    const jaw = 5 + bite * 9; shape(g, '#5b1f1f', rr(-w * 0.5, -H * 0.655, w, jaw + 4, 2), 3); shape(g, '#fff', rr(-w * 0.46, -H * 0.65, w * 0.92, 5, 1), 0); line(g, INK, 1.5, [-w * 0.15, -H * 0.65], [-w * 0.15, -H * 0.65 + 5]); line(g, INK, 1.5, [w * 0.15, -H * 0.65], [w * 0.15, -H * 0.65 + 5]);
    shape(g, c, rr(-w * 0.74, -H * 1.02, w * 1.48, H * 0.23, 5)); shape(g, b, rr(-w * 0.92, -H * 0.82, w * 1.84, 7, 3), 3); shape(g, b, circ(0, -H * 0.92, 6), 2.5); eyes(g, w * 0.1, -H * 0.725, w * 0.36, 5.5, m);
  },
  magna(g, H, W, [a, b, c], t, m) {
    const w = W * 1.05, th = w * 0.62, y = -H * 0.62;
    const arch = (q) => { q.moveTo(-w, -H * 0.3); q.lineTo(-w, y); q.arc(0, y, w, Math.PI, 0); q.lineTo(w, -H * 0.3); q.lineTo(w - th, -H * 0.3); q.lineTo(w - th, y + 9); q.arc(0, y + 9, w - th, 0, Math.PI, true); q.lineTo(-w + th, -H * 0.3); q.closePath(); };
    shape(g, a, arch); g.save(); g.beginPath(); arch(g); g.clip(); g.fillStyle = c; g.fillRect(0, -H, w * 2, H); g.restore(); g.beginPath(); arch(g); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    for (const s of [-1, 1]) shape(g, b, rr(s > 0 ? w - th : -w, -H * 0.31, th, H * 0.18, 3)); shine(g, (q) => q.ellipse(-w * 0.5, y - w * 0.55, 11, 5, -0.7, 0, TAU));
    eyes(g, w * 0.08, y - 16, w * 0.36, 6.5, m, { brow: '#fff' });
    if (Math.floor(t / 5) % 7 < 2) line(g, '#ffe66d', 3, [-w * 0.6, -H * 0.12], [-w * 0.2, -H * 0.18], [w * 0.1, -H * 0.09], [w * 0.6, -H * 0.14]);
  },
};
function flame(g, x, y, s, c, t) { for (const [k, col] of [[1, c], [0.58, '#ffd75a'], [0.28, '#fff6d0']]) { const h = s * k * (1 + Math.sin(t / 4 + k * 5) * 0.09), sw = Math.sin(t / 6) * s * 0.12; shape(g, col, (q) => { q.moveTo(x, y); q.bezierCurveTo(x - h * 0.7, y - h * 0.3, x - h * 0.32, y - h * 0.8, x + sw, y - h * 1.35); q.bezierCurveTo(x + h * 0.3, y - h * 0.8, x + h * 0.7, y - h * 0.3, x, y); }, k === 1 ? 3.5 : 0); } }

// What each fighter holds in the front hand.
const WEAPON = {
  cork: (g) => { line(g, INK, 8, [-6, 0], [46, 0]); line(g, '#e8cf9c', 4.5, [-6, 0], [45, 0]); shape(g, '#d8453c', rr(-3, -8, 6, 16, 2), 2.5); },
  betty: (g, p) => { line(g, INK, 8, [-14, 0], [58, 0]); line(g, '#c9ced6', 4, [-14, 0], [57, 0]); shape(g, p[1], circ(-15, 0, 6), 2.5); },
  glass: (g, p) => { line(g, INK, 9, [-8, 0], [40, 0]); line(g, p[2], 5, [-8, 0], [38, 0]); shape(g, p[2], poly([36, -9], [54, 0], [36, 9]), 3); },
};
const GLOVE = { springo: 14, marbella: 8, slyver: 8, betty: 9, wick: 8 };
const LIMB = { rookwell: '#8a7d66', tumble: '#3a332f', marbella: '#f3d9c9', slyver: null, domino: null, cork: '#6b4726', betty: '#f0d5c3', wick: '#4a3f38', glass: '#5a3a1a', springo: '#8d949c', gnash: null, magna: '#5b626b' };

/** Work out where the hands, feet and body go for whatever the fighter is doing. */
export function poseOf(f) {
  const c = FIGHTERS[f.char], H = c.h, W = c.w, t = f.t, run = f.st === 'run', wob = Math.min(1, (f.wob || 0) / 150);
  const p = { rot: 0, sx: 1, sy: 1, dy: 0, dx: 0, R: [W * 1.12, H * 0.42], L: [-W * 0.98, H * 0.42], FR: [W * 0.46, 0], FL: [-W * 0.46, 0], mood: 'ok', aim: 0 };
  const breathe = Math.sin(t / 14) * 0.018; p.sy += breathe; p.sx -= breathe;
  if (wob > 0.5 && ['idle'].includes(f.st)) p.rot += Math.sin(t / 9) * 0.05 * wob;   // the wobblier you are, the more you sway
  const air = () => { const k = Math.max(-1, Math.min(1, (f.vy || 0) / 11)); p.sy *= 1 + Math.abs(k) * 0.07; p.sx *= 1 - Math.abs(k) * 0.05; p.FR = [W * 0.5, 6 + k * 5]; p.FL = [-W * 0.42, 15 - k * 7]; p.R = [W * 1.15, H * (0.5 + k * 0.17)]; p.L = [-W * 1.1, H * (0.5 + k * 0.2)]; };
  switch (f.st) {
    case 'run': { const a = t * 0.42; p.rot = 0.13; p.dy = Math.abs(Math.sin(a)) * 5; p.FR = [Math.cos(a) * W * 0.95, Math.max(0, Math.sin(a)) * 19]; p.FL = [-Math.cos(a) * W * 0.95, Math.max(0, -Math.sin(a)) * 19]; p.R = [W * 0.5 - Math.cos(a) * W * 0.7, H * 0.42]; p.L = [-W * 0.4 + Math.cos(a) * W * 0.7, H * 0.42]; break; }
    case 'squat': case 'land': p.sy *= 0.82; p.sx *= 1.13; p.R[1] *= 0.8; p.L[1] *= 0.8; if (f.mv === 'throw' && f.st === 'land') p.R = [W * 1.7, H * 0.65]; break;
    case 'air': air(); if (f.dj && t < 18) p.rot = (t / 18) * TAU; break;
    case 'fall': air(); p.mood = 'hit'; p.R = [W * 1.05, H * 0.92 + Math.sin(t / 3) * 6]; p.L = [-W * 1.05, H * 0.92 - Math.sin(t / 3) * 6]; break;
    case 'back': air(); break;
    case 'guard': p.sy *= 0.92; p.R = [W * 0.98, H * 0.62]; p.L = [W * 0.55, H * 0.45]; p.mood = 'mad'; break;
    case 'roll': p.rot = (t / 24) * TAU; p.sy *= 0.85; break;
    case 'side': p.rot = -0.34; p.sx *= 0.72; break;
    case 'dodge': p.rot = 0.3; p.sx *= 0.8; air(); break;
    case 'grab': { const k = t < 7 ? t / 7 : t < 12 ? 1 : Math.max(0, 1 - (t - 12) / 14); p.R = [lerp(W, W * 2.1, k), H * 0.56]; p.L = [lerp(-W, W * 1.85, k), H * 0.42]; p.rot = 0.13 * k; break; }
    case 'hold': p.R = [W * 1.7, H * 0.6]; p.L = [W * 1.5, H * 0.42]; p.mood = 'mad'; break;
    case 'held': p.rot = Math.sin(t / 3) * 0.08; p.mood = 'hit'; p.dy = 5; break;
    case 'hurt': p.mood = 'hit'; p.rot = (f.launch || 0) > 15 && !f.gnd ? -t * 0.23 : -0.38; p.R = [W * 1.35, H * 0.72]; p.L = [-W * 1.3, H * 0.76]; p.FR = [W * 0.95, 9]; p.FL = [-W * 0.8, 15]; break;
    case 'dizzy': p.mood = 'dizzy'; p.rot = Math.sin(t / 10) * 0.18; p.R[1] = H * 0.26; p.L[1] = H * 0.26; break;
    case 'ledge': p.R = [W * 0.95, H * 0.99]; p.L = [W * 0.55, H * 0.97]; p.FR = [4, -4]; p.FL = [-10, -8 + Math.sin(t / 12) * 3]; break;
    case 'win': p.mood = 'happy'; p.dy = Math.abs(Math.sin(t / 9)) * 17; p.R = [W * 1.05, H * 1.02]; p.L = [-W * 1.05, H * 1.02]; break;
    case 'lose': p.mood = 'dizzy'; p.rot = -0.1; p.sy *= 0.94; break;
    case 'move': {
      const m = c.all[f.mv]; if (!m) break;
      if (!f.gnd) air();
      const a = m.a, act = m.act || 8; p.mood = 'mad';
      const h = m.hits.find((q) => t <= q.t1) || m.hits[m.hits.length - 1] || { x: W * 1.7, h: H * 0.6 };
      const wind = Math.min(1, t / a), back = t > a + act ? ease(Math.min(1, (t - a - act) / Math.max(6, m.dur - a - act))) : 0, k = t < a ? 0 : 1 - back;
      const shake = f.charging ? Math.sin(f.chg * 1.7) * 2.4 : 0, dir = Math.sign(h.x) || 1, up = h.ang > 78 && h.ang < 100 && h.h > H * 0.9;
      const tgt = [h.x, h.h], coil = [up ? -W * 0.5 : -dir * W * (0.75 + wind * 0.5), up ? H * 0.22 : H * 0.55], big = 1 + ((f.chg || 0) / 50) * 0.15;
      const at = (rest) => (t < a ? [lerp(rest[0], coil[0], ease(wind)) + shake, lerp(rest[1], coil[1], ease(wind))] : [lerp(rest[0], tgt[0], k), lerp(rest[1], tgt[1], k)]);
      p.big = f.charging ? big : 1; p.aim = Math.atan2(-(h.h - H * 0.45), Math.abs(h.x) + 1) * k;
      if (m.limb === 'R') { p.R = at(p.R); p.rot = t < a ? -0.16 * wind * dir : 0.17 * k * dir; }
      else if (m.limb === 'L') { p.L = at(p.L); p.rot = t < a ? 0.12 * wind : -0.12 * k; }
      else if (m.limb === '2') { p.R = at(p.R); p.L = Math.abs(h.x) < 10 && h.h < 40 ? [-h.r * 0.8 * k - W, H * 0.3] : [p.R[0] - 11, p.R[1] - 13]; if (Math.abs(h.x) < 10 && h.h < 40) p.R = [h.r * 0.8 * k + W, H * 0.3]; }
      else if (m.limb === 'K') { const low = h.h < 20 && Math.abs(h.x) < 16; if (low && f.gnd) { p.FR = [h.r * k + W * 0.3, 7]; p.FL = [-h.r * k - W * 0.3, 7]; p.sy *= 1 - 0.18 * k; } else { p.FR = t < a ? [lerp(W * 0.4, -dir * W * 0.5, wind), 14 * wind] : [lerp(W * 0.4, h.x, k), lerp(0, h.h, k)]; p.rot = -0.3 * k * dir; if (h.h > H * 0.85) p.rot = -0.85 * k; } }
      else if (m.limb === 'H') { p.rot = t < a ? -0.28 * wind : (up || Math.abs(h.x) < 10 ? 0 : 0.5 * k); p.sy *= t < a ? 1 - 0.18 * wind : 1 + 0.2 * k; p.sx *= t < a ? 1 + 0.1 * wind : 1 - 0.1 * k; p.dx = Math.abs(h.x) > 10 ? 13 * k : 0; }
      else if (m.limb === 'B') { const sp = m.spin || /nair|dair/.test(f.mv); if (sp && t >= a - 2 && t < a + Math.max(act, m.dur - a - 8)) p.rot = (t - a) * 0.5; else p.rot = t < a ? -0.16 * wind : 0.2 * k; if (m.spin) { p.R = [W * 0.8, H * 0.5]; p.L = [-W * 0.8, H * 0.5]; p.FR = [W * 0.4, 9]; p.FL = [-W * 0.4, 9]; } }
      if (m.big) { p.R = [W * 1.2, H * 0.98]; p.L = [-W * 1.2, H * 0.98]; p.rot = Math.sin(t / 5) * 0.05; p.dy = 6; }
      if (m.upside) p.rot = Math.PI * ease(Math.min(1, t / 18)) * (t < 27 ? 1 : 0);
      if (m.box) { p.R = [W * 0.4, H * 0.3]; p.L = [-W * 0.4, H * 0.3]; }
      break;
    }
    default: break;
  }
  return p;
}

export function drawFighter(g, f, time = 0) {
  const c = FIGHTERS[f.char], pal = c.pals[(f.pal || 0) % c.pals.length], H = c.h, W = c.w, p = poseOf(f);
  g.save();
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.scale((f.face || 1) * (f.size || 1), f.size || 1);
  if (f.hp > 0 && f.st === 'hurt') g.translate((f.hp % 2 ? 1 : -1) * 3, 0);
  g.translate(p.dx, -p.dy);
  g.translate(0, -H * 0.5); g.rotate(p.rot); g.translate(0, H * 0.5);
  if (p.big > 1) g.scale(p.big, p.big);
  const limb = LIMB[f.char] || pal[2], gl = GLOVE[f.char] || 10, skin = { slyver: pal[2], springo: pal[0], gnash: '#fff', rookwell: pal[1], domino: '#fff', magna: pal[1], cork: '#f0d5b8' }[f.char] || pal[1];
  const sh = H * 0.5, spring = f.char === 'springo';
  const arm = (side, [x, h]) => {
    const sx = side * W * 0.72, ex = (sx + x) / 2 - (h - sh) * 0.12 * side, ey = -(sh + h) / 2 + 8;
    if (spring && Math.hypot(x - sx, h - sh) > 40) { const n = 22; g.beginPath(); for (let i = 0; i <= n; i++) { const k = i / n, a = Math.atan2(-(h - sh), x - sx) + Math.PI / 2, o = Math.sin(i * 1.4) * 8; g.lineTo(lerp(sx, x, k) + Math.cos(a) * o, lerp(-sh, -h, k) + Math.sin(a) * o); } g.lineWidth = 5; g.strokeStyle = '#8d949c'; g.stroke(); }
    else { for (const [lw, col] of [[11, INK], [5.5, limb]]) { g.beginPath(); g.moveTo(sx, -sh); g.quadraticCurveTo(ex, ey, x, -h); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); } }
  };
  const hand = (side, [x, h]) => {
    if (side > 0 && WEAPON[f.char]) { g.save(); g.translate(x, -h); g.rotate(f.st === 'move' ? p.aim : f.st === 'run' ? -0.9 : -0.6); if (f.st === 'move') g.translate(f.char === 'betty' ? -44 : -32, 0); WEAPON[f.char](g, pal); g.restore(); if (f.st === 'move' && Math.abs(x) > W * 1.7) { x -= Math.cos(p.aim) * 32; h += Math.sin(p.aim) * 32; } }
    shape(g, skin, circ(x, -h, gl), 3.5);
    if (spring) line(g, INK, 2.5, [x - 5, -h - 4], [x + 5, -h - 4]);
  };
  const foot = (x, h) => { for (const [lw, col] of [[11, INK], [5.5, limb]]) line(g, col, lw, [Math.sign(x) * W * 0.35, -H * 0.17], [x, -h - 7]); shape(g, pal[2] === limb ? pal[1] : pal[2], (q) => q.ellipse(x + 4, -h - 5, 13, 7, 0, 0, TAU), 3.5); };
  const hide = f.char === 'springo' && f.st === 'move' && f.mv === 'd';
  if (!hide) { arm(-1, p.L); hand(-1, p.L); }
  foot(...p.FL); foot(...p.FR);
  g.save(); g.scale(p.sx, p.sy); BODY[f.char](g, H, W, pal, time || f.t, p.mood, f); g.restore();
  if (!hide) { arm(1, p.R); hand(1, p.R); }
  g.restore();
}
/** A still for menus: fighter centered in a w x h box. */
export function drawStill(cv, char, pal, st = 'idle', t = 20, extra = {}) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1), w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const s = Math.min(h / 138, w / 124); g.translate(w / 2, h - 7 * s); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 0, 36, 6, 0, 0, TAU); g.fill();
  drawFighter(g, { char, pal, face: 1, size: 1, st, t, gnd: 1, vy: 0, wob: 0, chg: 0, ...extra }, t);
}
export { shape, rr, circ, poly, line, flame, TAU };
