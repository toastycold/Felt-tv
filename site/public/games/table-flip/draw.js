// Table Flip: the camera, maps, effects and scoreboard. Draws a Fight (or a Mirror of one).
import { FIGHTERS } from './fighters.js';
import { stageById } from './stages.js';
import { drawFighter, shape, rr, circ, poly, line, flame, INK, TAU } from './art.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const COLORS = ['#e4574c', '#3f8fd6', '#f0b62e', '#4fae62', '#a266d0', '#ee8a3a', '#38b5ad', '#e277ab'];
export const TEAM = ['#e4574c', '#3f8fd6'];
const DISP = "'Bricolage Grotesque', 'Arial Black', sans-serif";
export const wobColor = (w) => (w < 35 ? '#fff6df' : w < 70 ? '#ffd75a' : w < 110 ? '#ff9a3c' : w < 160 ? '#f2553d' : '#c42a4a');

// ---------------------------------------------------------------- backdrops, painted once per map
const SKY = {
  lamp: ['#3a2430', '#8a4a35'], study: ['#20323a', '#54705f'], library: ['#33231d', '#7c5233'], kitchen: ['#8fc7bd', '#f3e0b5'], bath: ['#7fc3d6', '#e2f3ee'],
  attic: ['#2e2947', '#a5647a'], garage: ['#2a3a49', '#7d8a86'], night: ['#141a38', '#4b4a86'], snow: ['#1d2f55', '#7ea2c9'], paper: ['#f4efdf', '#fbf8ee'],
};
function backdrop(id, w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), [a, b] = SKY[id], G = g.createLinearGradient(0, 0, 0, h);
  G.addColorStop(0, a); G.addColorStop(1, b); g.fillStyle = G; g.fillRect(0, 0, w, h);
  g.scale(w / 1600, h / 900); g.lineJoin = 'round';
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const box = (c, x, y, W, H, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, W, H, r); g.fill(); };
  const dot = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const glow = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  if (id === 'lamp') {
    for (let i = 0; i < 20; i++) box(i % 2 ? 'rgba(255,220,170,.05)' : 'rgba(0,0,0,.06)', i * 80, 0, 80, 900);
    glow(800, 190, 640, 'rgba(255,205,120,.6)'); g.fillStyle = '#2f5a48'; g.beginPath(); g.moveTo(640, 170); g.quadraticCurveTo(800, 10, 960, 170); g.closePath(); g.fill(); box('#241c1a', 796, 0, 8, 60); dot('#fff2c4', 800, 172, 24);
    for (const [x, c] of [[210, '#6b2f3a'], [1390, '#2f4a63']]) { dot(c, x, 520, 90); box(c, x - 120, 590, 240, 330, 70); } box('rgba(0,0,0,.28)', 0, 770, 1600, 130);
  } else if (id === 'study') {
    box('#16252b', 960, 110, 400, 430, 12); box('#cfe3d8', 980, 130, 360, 390, 6); box('#16252b', 1154, 130, 12, 390); box('#16252b', 980, 316, 360, 12); dot('#f8f5df', 1262, 212, 40);
    box('#6d4b34', 190, 260, 260, 340, 8); box('#e4d6b0', 212, 282, 216, 296); for (let i = 0; i < 6; i++) box(['#b5583f', '#38696a', '#d79f42'][i % 3], 230 + (i % 3) * 62, 310 + (i > 2 ? 130 : 0), 48, 100, 24); box('rgba(0,0,0,.2)', 0, 760, 1600, 140);
  } else if (id === 'library') {
    for (let r = 0; r < 4; r++) { box('#23160f', 0, r * 232, 1600, 24); let x = 6; while (x < 1600) { const W = 22 + rnd() * 34, H = 125 + rnd() * 70; g.globalAlpha = 0.6; box(['#8d3b34', '#35596a', '#b98a3c', '#4f6b46', '#6a4668', '#c7ab7c'][Math.floor(rnd() * 6)], x, r * 232 + 232 - H, W, H, 3); g.globalAlpha = 0.3; box('#fff', x + 5, r * 232 + 252 - H, W - 10, 7); g.globalAlpha = 1; x += W + 2; } } glow(800, 430, 760, 'rgba(255,190,110,.3)');
  } else if (id === 'kitchen') {
    g.globalAlpha = 0.35; for (let y = 0; y < 9; y++) for (let x = 0; x < 17; x++) box((x + y) % 2 ? '#ffffff' : '#d9ece4', x * 98, y * 98, 92, 92, 8); g.globalAlpha = 1;
    box('#e9774f', 180, 90, 330, 300, 14); box('#cfeaf2', 200, 110, 290, 260, 6); box('#e9774f', 338, 110, 12, 260); box('#54807c', 1080, 80, 400, 250, 12); for (const x of [1110, 1300]) box('#6a9a94', x, 105, 155, 200, 8); for (const x of [620, 740, 860]) { box('#7d6a58', x, 60, 6, 90); dot('#c96a4a', x + 3, 190, 46); }
  } else if (id === 'bath') {
    g.globalAlpha = 0.5; for (let y = 0; y < 7; y++) for (let x = 0; x < 14; x++) box('#f7fdfb', x * 118 + (y % 2) * 59 - 40, y * 92, 110, 84, 8); g.globalAlpha = 1;
    box('#d0d9dc', 1290, 330, 30, 230, 10); box('#d0d9dc', 1180, 320, 140, 32, 14); dot('#e4574c', 1330, 320, 24); for (let i = 0; i < 40; i++) dot('rgba(255,255,255,.55)', rnd() * 1600, 610 + rnd() * 70, 22 + rnd() * 44); box('#58aecb', 0, 690, 1600, 220);
  } else if (id === 'attic') {
    g.fillStyle = '#221d36'; g.beginPath(); g.moveTo(0, 0); g.lineTo(560, 0); g.lineTo(0, 520); g.moveTo(1600, 0); g.lineTo(1040, 0); g.lineTo(1600, 520); g.fill(); dot('#f7c98b', 800, 290, 146); box('#221d36', 794, 140, 12, 300); box('#221d36', 650, 284, 300, 12);
    for (const [x, W, H] of [[90, 260, 200], [280, 180, 300], [1190, 210, 280], [1340, 230, 180]]) { box('#6b4a4f', x, 800 - H, W, H, 6); box('#86605c', x + W / 2 - 14, 800 - H, 28, H); } glow(800, 290, 520, 'rgba(255,190,130,.4)'); box('#2a2138', 0, 790, 1600, 110);
  } else if (id === 'garage') {
    box('#93754f', 130, 100, 1340, 470, 10); g.fillStyle = 'rgba(40,28,18,.4)'; for (let y = 0; y < 11; y++) for (let x = 0; x < 33; x++) { g.beginPath(); g.arc(155 + x * 40, 125 + y * 42, 4, 0, TAU); g.fill(); }
    g.globalAlpha = 0.75; for (const [x, c] of [[290, '#c44a3a'], [440, '#d6a13a'], [1130, '#3f7f8c'], [1290, '#c44a3a']]) { box(c, x - 13, 300, 26, 160, 10); box('#c4ccd0', x - 6, 190, 12, 120, 3); } g.globalAlpha = 1; box('rgba(0,0,0,.25)', 0, 740, 1600, 160);
  } else if (id === 'night') {
    for (let i = 0; i < 90; i++) dot(`rgba(255,246,210,${0.25 + rnd() * 0.6})`, rnd() * 1600, rnd() * 640, 1.5 + rnd() * 3); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.07)'; for (let i = 1; i < 8; i++) { g.beginPath(); g.arc(800, 450, i * 120, 0, TAU); g.stroke(); } glow(800, 470, 400, 'rgba(255,220,150,.5)');
  } else if (id === 'snow') {
    dot('#f8f3da', 1280, 170, 66); g.fillStyle = '#e9f2f8'; g.beginPath(); g.moveTo(0, 640); g.quadraticCurveTo(400, 480, 820, 640); g.quadraticCurveTo(1250, 500, 1600, 630); g.lineTo(1600, 900); g.lineTo(0, 900); g.fill();
    for (const [x, s] of [[150, 1.1], [330, 0.8], [1130, 0.8], [1420, 1.2]]) for (let k = 0; k < 3; k++) { g.fillStyle = ['#2c5a4c', '#34695a', '#3d7867'][k]; g.beginPath(); g.moveTo(x, 330 + k * 70 * s); g.lineTo(x - (60 + k * 26) * s, 480 + k * 72 * s); g.lineTo(x + (60 + k * 26) * s, 480 + k * 72 * s); g.fill(); }
    for (let i = 0; i < 90; i++) dot('rgba(255,255,255,.7)', rnd() * 1600, rnd() * 900, 2 + rnd() * 3);
  } else if (id === 'paper') {
    g.strokeStyle = 'rgba(90,150,190,.28)'; g.lineWidth = 2; for (let x = 0; x < 1600; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 900); g.stroke(); } for (let y = 0; y < 900; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(1600, y); g.stroke(); }
    g.strokeStyle = 'rgba(220,90,80,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(150, 0); g.lineTo(150, 900); g.stroke(); g.strokeStyle = 'rgba(60,60,80,.35)'; g.lineWidth = 5; g.beginPath(); g.arc(1300, 210, 60, 0, TAU); for (let i = 0; i < 9; i++) { const k = (i * TAU) / 9; g.moveTo(1300 + Math.cos(k) * 76, 210 + Math.sin(k) * 76); g.lineTo(1300 + Math.cos(k) * 104, 210 + Math.sin(k) * 104); } g.stroke();
  }
  return cv;
}

// ---------------------------------------------------------------- the ground you stand on
function solid(g, s, t) {
  const { x, y, w, h, k } = s;
  const block = (c, r = 12) => shape(g, c, rr(x, y, w, h, r), 5);
  if (k === 'felt') { block('#6b3f26', 26); shape(g, '#2f7556', rr(x + 9, y, w - 18, 34, 10), 4); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 30, y + 8, w - 60, 18, 8); g.stroke(); shape(g, '#8a5533', rr(x + 24, y + 58, w - 48, 13, 6), 0); }
  else if (k === 'check') { block('#5b3a24', 8); for (let i = 0; i < w / 43; i++) shape(g, i % 2 ? '#e9d6ae' : '#8a5a3a', rr(x + 4 + i * 43, y + 3, Math.min(43, w - 8 - i * 43), 30, 0), 0); line(g, INK, 4, [x, y + 35], [x + w, y + 35]); shape(g, '#d1a24a', rr(x < 0 ? x + w - 22 : x + 4, y + 56, 18, 34, 4), 3); }
  else if (k === 'books') { const c = ['#a8443a', '#e2cb95', '#35697a', '#c98f36']; for (let i = 0; i < 4; i++) { const ins = [0, 24, 8, 32][i]; shape(g, c[i], rr(x + ins, y + i * 42, w - ins * 2, 42, 7), 5); shape(g, 'rgba(255,255,255,.35)', rr(x + ins + 50, y + i * 42 + 16, 110, 9, 2), 0); } }
  else if (k === 'counter') { block('#d8c4a4', 8); shape(g, '#f5efe2', rr(x - 14, y, w + 28, 26, 8), 5); for (const q of [0.12, 0.62]) shape(g, '#c4ad8a', rr(x + w * q, y + 46, w * 0.26, 54, 6), 4); }
  else if (k === 'toaster') { const pop = t % 660, down = pop > 60 && pop < 620; shape(g, '#c9d2d6', rr(x, y, w, h + 4, 26), 5); shape(g, 'rgba(255,255,255,.6)', rr(x + 20, y + 16, 12, 50, 6), 0); shape(g, INK, rr(x + 50, y + 3, w - 100, 9, 4), 0); shape(g, down && pop > 440 ? '#ff5a35' : '#5b6468', rr(x + w - 13, y + (down ? 56 : 24), 24, 13, 4), 4); if (!down) shape(g, '#c98a4b', rr(x + 62, y - 26, 96, 34, [16, 16, 0, 0]), 4); if (pop > 440 && pop < 620) { g.fillStyle = `rgba(255,90,40,${0.3 + Math.sin(t / 5) * 0.2})`; g.beginPath(); g.roundRect(x + 50, y - 8, w - 100, 14, 5); g.fill(); } }
  else if (k === 'track') { block('#6a5a4a', 10); shape(g, '#5e8c5a', rr(x, y + 20, w, 26, 6), 4); for (let i = 0; i < w / 47; i++) shape(g, '#7b5236', rr(x + 8 + i * 47, y + 8, 28, 13, 2), 3); shape(g, '#aeb8bd', rr(x, y, w, 10, 3), 4); }
  else if (k === 'bench') { block('#8b6238', 6); shape(g, '#b98a53', rr(x - 12, y, w + 24, 32, 5), 5); for (let i = 0; i < 6; i++) line(g, 'rgba(60,35,15,.35)', 2.5, [x + 30 + i * 150, y + 12 + (i % 2) * 8], [x + 120 + i * 150, y + 12 + (i % 2) * 8]); shape(g, '#aeb6ba', rr(x + 60, y + 50, 90, 40, 5), 4); }
  else if (k === 'motor') { shape(g, '#3b3f58', rr(x, y, w, h, 34), 5); shape(g, '#d9b25a', rr(x + 24, y + 26, w - 48, 14, 7), 3.5); shape(g, '#fff2c2', circ(x + w / 2, y + h + 6, 28), 4); }
  else if (k === 'ginger') { block('#a8683a', 14); shape(g, '#fffaf2', (q) => { q.moveTo(x - 10, y); q.lineTo(x + w + 10, y); q.lineTo(x + w + 10, y + 18); for (let i = Math.floor(w / 46); i >= 0; i--) q.quadraticCurveTo(x + i * 46 + 34, y + 30 + ((i * 7) % 5) * 6, x + i * 46, y + 18); q.closePath(); }, 5); for (let i = 0; i < 9; i++) shape(g, ['#e4574c', '#4fae62', '#f0b62e'][i % 3], circ(x + 58 + i * 92, y + 84, 13), 4); }
  else { block('#fffdf4', 4); for (let i = 1; i < 4; i++) line(g, 'rgba(90,150,190,.5)', 2, [x + 6, y + i * 15], [x + w - 6, y + i * 15]); }
}
function plat(g, p, t) {
  const x = p.x - p.w / 2, y = p.y, w = p.w, k = p.k;
  if (k === 'chips') { for (let i = 2; i >= 0; i--) { shape(g, ['#d8453c', '#f3ead0', '#2f6fb5'][i], rr(x + i * 5, y + i * 12, w - i * 10, 13, 6), 4); for (let j = 0; j < 5; j++) shape(g, 'rgba(255,255,255,.6)', rr(x + 14 + j * (w / 5), y + i * 12 + 3, 12, 6, 2), 0); } }
  else if (k === 'card') { shape(g, '#faf5e4', rr(x, y, w, 12, 5), 4); shape(g, '#d8453c', rr(x + 8, y + 3, w - 16, 5, 2), 0); }
  else if (k === 'bishop') { shape(g, '#e7d3a4', rr(x, y, w, 15, 7), 4); shape(g, '#c3a870', poly([p.x - 22, y + 15], [p.x + 22, y + 15], [p.x + 9, y + 44], [p.x - 9, y + 44]), 4); }
  else if (k === 'book') { shape(g, '#7a3f60', rr(x, y, w, 24, 4), 4); shape(g, '#f4ead0', rr(p.bx < 0 ? x + w - 12 : x, y + 5, 12, 14, 1), 3); shape(g, '#e2b95a', rr(x + 34, y + 9, w - 68, 5, 2), 0); }
  else if (k === 'plate') { shape(g, '#f6f4ec', (q) => { q.moveTo(x, y); q.lineTo(x + w, y); q.quadraticCurveTo(p.x, y + 40, x, y); }, 4.5); line(g, '#4a7fb0', 4, [x + 20, y + 5], [x + w - 20, y + 5]); }
  else if (k === 'raft') { for (let i = 0; i < 7; i++) shape(g, i % 2 ? '#e9b75c' : '#e4574c', rr(x + (i * w) / 7, y, w / 7, 32, 12), 4.5); shape(g, 'rgba(255,255,255,.4)', rr(x + 14, y + 5, w - 28, 5, 3), 0); }
  else if (k === 'sponge') { shape(g, '#f0cf4d', rr(x, y, w, 38, 9), 5); for (let i = 0; i < 9; i++) shape(g, '#cda62c', circ(x + 18 + i * (w / 9), y + 13 + (i % 3) * 7, 3 + (i % 2) * 2), 0); shape(g, '#4fae62', rr(x + 3, y + 29, w - 6, 9, 4), 0); }
  else if (k === 'bubble') { shape(g, 'rgba(235,252,255,.5)', (q) => q.ellipse(p.x, y + 23, w / 2, 24, 0, 0, TAU), 3.5); shape(g, 'rgba(255,255,255,.85)', (q) => q.ellipse(p.x - w * 0.23, y + 13, 15, 5, -0.25, 0, TAU), 0); }
  else if (k === 'signal') { shape(g, '#444a55', rr(p.x - 5, y, 10, 200, 3), 4); shape(g, '#c9a24a', rr(x, y, w, 14, 4), 4.5); for (const s of [-1, 1]) shape(g, Math.floor(t / 30) % 2 === (s > 0 ? 1 : 0) && t % 900 > 400 && t % 900 < 800 ? '#ff4a35' : '#5a2320', circ(p.x + s * 18, y + 30, 10), 4); }
  else if (k === 'train') { shape(g, '#2f7556', rr(x, y, w, 56, 8), 5); shape(g, '#d8453c', rr(x - 6, y - 1, w + 12, 13, 5), 4.5); for (let i = 0; i < 4; i++) shape(g, '#ffe9a8', rr(x + 22 + i * 62, y + 20, 38, 22, 4), 4); shape(g, INK, poly([x + w, y + 30], [x + w + 26, y + 76], [x + w, y + 76]), 4); for (let i = 0; i < 5; i++) { const q = x + 34 + i * 65; shape(g, '#c9a24a', circ(q, y + 66, 16), 4.5); line(g, INK, 4, [q, y + 66], [q + Math.cos(t / 4) * 13, y + 66 + Math.sin(t / 4) * 13]); } shape(g, '#444a55', poly([x + w - 40, y], [x + w - 34, y - 28], [x + w - 50, y - 34], [x + w - 6, y - 34], [x + w - 20, y - 28], [x + w - 16, y]), 4.5); }
  else if (k === 'ruler') { shape(g, '#edc454', rr(x, y, w, 17, 3), 4.5); for (let i = 1; i < w / 11; i++) line(g, INK, 2, [x + i * 11, y + 2], [x + i * 11, y + (i % 4 ? 6 : 11)]); }
  else if (k === 'blade') { line(g, 'rgba(20,20,40,.35)', 10, [p.x, y + 12], [(p.bx || 0) * 0.4 + p.x * 0.6, (y + 12) * 0.6]); shape(g, '#9a6a44', rr(x, y, w, 19, 10), 4.5); line(g, '#7c5133', 3, [x + 18, y + 10], [x + w - 18, y + 10]); }
  else if (k === 'candy') { shape(g, '#fff', rr(x, y, w, 17, 9), 4.5); g.save(); g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, 13, 7); g.clip(); for (let i = 0; i < 9; i++) shape(g, '#d8453c', poly([x + i * 22, y], [x + i * 22 + 11, y], [x + i * 22 + 2, y + 18], [x + i * 22 - 9, y + 18]), 0); g.restore(); }
  else if (k === 'cookie') { shape(g, '#c98d4e', rr(x, y, w, 20, 10), 4.5); for (let i = 0; i < 6; i++) shape(g, '#5b3320', circ(x + 18 + i * 23, y + 9 + (i % 2) * 4, 4), 0); }
  else if (k === 'tile') { g.globalAlpha = p.life < 50 && p.life % 10 < 5 ? 0.35 : 1; shape(g, '#23222a', rr(x, y, w, 21, 5), 4.5); line(g, '#f0ead8', 3, [p.x, y + 3], [p.x, y + 18]); for (const q of [-0.3, -0.16, 0.2]) shape(g, '#f0ead8', circ(p.x + q * w, y + 10, 3.5), 0); g.globalAlpha = 1; }
  else { shape(g, '#b98a53', rr(x, y, w, 17, 5), 4.5); }
}

// ---------------------------------------------------------------- shots and gadgets
function pips(g, n, s, c) { const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }; for (const [x, y] of P[n] || []) shape(g, c, circ(x * s * 0.52, y * s * 0.52, s * 0.2), 0); }
export function die(g, x, y, s, n, rot = 0, c = '#f4f0e4', d = '#d8453c') { g.save(); g.translate(x, y); g.rotate(rot); shape(g, c, rr(-s, -s, s * 2, s * 2, s * 0.34), 4); pips(g, n, s, d); g.restore(); }
function shot(g, s, t) {
  const r = s.r, pal = (FIGHTERS[s.char] || FIGHTERS.tumble).pals[s.pal || 0], T = s.t || t, dir = s.dir || 1;
  g.save(); g.translate(s.x, s.y);
  switch (s.k) {
    case 'stone': g.rotate(T * 0.12); shape(g, '#8b8478', circ(0, 0, r)); shape(g, '#6d675d', circ(-r * 0.3, -r * 0.2, r * 0.25), 0); shape(g, '#6d675d', circ(r * 0.4, r * 0.3, r * 0.18), 0); break;
    case 'tower': shape(g, pal[0], poly([-r, r * 2], [-r * 0.8, -r * 1.4], [-r * 1.1, -r * 1.5], [-r * 1.1, -r * 2.2], [-r * 0.5, -r * 2.2], [-r * 0.5, -r * 1.9], [-r * 0.2, -r * 1.9], [-r * 0.2, -r * 2.2], [r * 0.2, -r * 2.2], [r * 0.2, -r * 1.9], [r * 0.5, -r * 1.9], [r * 0.5, -r * 2.2], [r * 1.1, -r * 2.2], [r * 1.1, -r * 1.5], [r * 0.8, -r * 1.4], [r, r * 2]), 6); shape(g, pal[1], rr(-r * 1.1, r * 1.5, r * 2.2, r * 0.5, 5), 5); break;
    case 'pip': shape(g, pal[1], circ(0, 0, r)); shape(g, 'rgba(255,255,255,.5)', circ(-r * 0.3, -r * 0.35, r * 0.24), 0); break;
    case 'die': die(g, 0, 0, r, s.num || 6, T * 0.1, pal[0], pal[1]); break;
    case 'card': g.rotate(T * 0.55); shape(g, pal[0], rr(-r * 0.75, -r * 1.05, r * 1.5, r * 2.1, 4), 3.5); shape(g, pal[1], poly([0, -r * 0.6], [r * 0.35, 0], [0, r * 0.6], [-r * 0.35, 0]), 0); break;
    case 'decoy': g.globalAlpha = 0.9; g.translate(0, 46); drawFighter(g, { char: s.char, pal: s.pal, face: s.face, size: 1, st: 'idle', t: 0, gnd: 1 }, 1); line(g, '#b9a27a', 5, [-20, 0], [20, 0]); break;
    case 'tile': g.rotate(T * 0.24); shape(g, pal[0], rr(-r * 0.7, -r * 1.3, r * 1.4, r * 2.6, 5)); line(g, pal[1], 3, [-r * 0.5, 0], [r * 0.5, 0]); shape(g, pal[1], circ(0, -r * 0.65, 4), 0); shape(g, pal[1], circ(0, r * 0.65, 4), 0); break;
    case 'topple': case 'bigtopple': { const H = r * (s.k === 'topple' ? 2.1 : 2.7), W = H * 0.5; g.translate(0, s.k === 'topple' ? 34 : 100); g.rotate(Math.min(1.35, (T / 16) ** 2 * 1.4) * (s.face || 1)); shape(g, pal[0], rr(-W * 0.22, -H, W * 0.44, H, 5), 5); line(g, pal[1], 3, [-W * 0.16, -H / 2], [W * 0.16, -H / 2]); for (const y of [0.25, 0.75]) shape(g, pal[1], circ(0, -H * y, W * 0.09), 0); break; }
    case 'wall': if (s.spin) g.rotate(T * 0.2 * dir); shape(g, pal[0], rr(-15, -50, 30, 84, 6), 4.5); line(g, pal[1], 3, [-10, -8], [10, -8]); for (const y of [-38, -22, 8, 22]) shape(g, pal[1], circ(y % 4 ? 5 : -5, y, 3.6), 0); break;
    case 'marble': shape(g, pal[0], circ(0, 0, r)); g.rotate(T * 0.2 * dir); g.lineWidth = r * 0.34; g.strokeStyle = pal[1]; g.beginPath(); g.arc(0, 0, r * 0.45, 0, 2.6); g.stroke(); shape(g, 'rgba(255,255,255,.75)', circ(-r * 0.35, -r * 0.35, r * 0.2), 0); break;
    case 'cork': g.rotate(Math.atan2(s.vy || 0, s.vx || 0)); shape(g, '#d9b27c', poly([-r * 1.2, -r * 0.62], [r * 1.1, -r * 0.85], [r * 1.1, r * 0.85], [-r * 1.2, r * 0.62])); shape(g, '#a97b45', circ(-r * 0.2, -r * 0.1, r * 0.15), 0); break;
    case 'keg': shape(g, '#b9c1c7', poly([-r * 0.8, -r], [r * 0.8, -r], [r, r], [-r, r])); for (let i = 0; i < 6; i++) shape(g, '#8a939a', circ(-r * 0.5 + (i % 3) * r * 0.5, i > 2 ? r * 0.45 : -r * 0.2, 2.5), 0); if (T % 8 < 5) shape(g, '#ffb13c', circ(Math.sin(T) * 3, -r * 1.5, 5 + (T % 3)), 2.5); break;
    case 'pin': g.rotate(Math.atan2(s.vy || 0, s.vx || 1)); line(g, INK, 7, [-19, 0], [15, 0]); line(g, '#dfe5ea', 3.5, [-19, 0], [15, 0]); shape(g, pal[0], circ(-19, 0, 6.5), 3); break;
    case 'hook': shape(g, pal[1], circ(0, 0, 11), 4); break;
    case 'tangle': g.lineWidth = 4.5; for (const [c, o] of [[pal[0], 0], [pal[1], 9]]) { g.strokeStyle = c; g.beginPath(); for (let i = 0; i < 34; i++) g.lineTo(Math.cos(i * 1.9 + o) * (r + 7) * (0.4 + (i % 4) / 6), 7 - Math.abs(Math.sin(i * 1.3 + o)) * 21); g.stroke(); } break;
    case 'fire': g.rotate(Math.atan2(s.vy || 0, s.vx || dir) + Math.PI / 2); flame(g, 0, r * 0.85, r * 1.75, pal[1], T); break;
    case 'wax': shape(g, pal[0], (q) => q.ellipse(0, 13, 21, 6, 0, 0, TAU), 3.5); flame(g, 0, 12, 24, pal[1], T + s.x); break;
    case 'sand': g.globalAlpha = 0.75; for (let i = 0; i < 9; i++) shape(g, i % 2 ? pal[1] : '#dcbc74', circ(Math.cos(i * 2.2 + T / 20) * r * 0.6, Math.sin(i * 3.1 + T / 16) * r * 0.42, r * (0.34 + (i % 3) * 0.08)), 0); break;
    case 'glove': case 'megaglove': { const big = s.k === 'megaglove'; g.scale(dir, 1); if (s.spring || big) { const L = big ? 1100 : Math.min(260, T * Math.abs(s.vx) + 20); g.lineWidth = big ? 26 : 7; g.strokeStyle = '#8d949c'; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(-r - (i / 40) * L, Math.sin(i * 1.4) * r * 0.42); g.stroke(); } shape(g, pal[0], rr(-r, -r * 0.85, r * 1.9, r * 1.7, r * 0.72), big ? 9 : 4.5); shape(g, pal[0], (q) => q.ellipse(-r * 0.05, r * 0.6, r * 0.5, r * 0.36, 0.2, 0, TAU), big ? 9 : 4); shape(g, '#fff', rr(-r * 1.25, -r * 0.55, r * 0.4, r * 1.1, 5), big ? 9 : 4); shape(g, 'rgba(255,255,255,.35)', (q) => q.ellipse(r * 0.2, -r * 0.45, r * 0.42, r * 0.16, 0, 0, TAU), 0); break; }
    case 'nut': g.rotate(T * 0.14 * dir); shape(g, '#a8743f', (q) => q.ellipse(0, 0, r * 1.05, r * 0.9, 0, 0, TAU)); g.lineWidth = 3; g.strokeStyle = '#6d4520'; g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * 0.4, -r * 0.4, r * 0.4, r * 0.4, r, 0); g.stroke(); break;
    case 'wave': g.scale(s.dir || 1, 1); shape(g, '#efe2c4', (q) => { q.moveTo(-26, 18); q.quadraticCurveTo(-6, -r * 1.4, 22, -r * 0.6); q.quadraticCurveTo(6, -4, 24, 18); q.closePath(); }); break;
    case 'soldier': g.translate(0, 44); drawFighter(g, { char: 'gnash', pal: s.pal, face: dir, size: 0.8, st: 'run', t: T, gnd: 1 }, T); break;
    case 'red': case 'blue': shape(g, s.k === 'red' ? '#e4433f' : '#3f78e0', circ(0, 0, r)); g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, r + 6 + (T % 12) / 2, T * 0.3, T * 0.3 + 2); g.stroke(); line(g, '#fff', 4.5, [-6, 0], [6, 0]); if (s.k === 'red') line(g, '#fff', 4.5, [0, -6], [0, 6]); break;
    case 'bolt': g.rotate(T * 0.2); shape(g, '#b9c1c7', (q) => { for (let i = 0; i < 6; i++) q.lineTo(Math.cos((i * TAU) / 6) * r, Math.sin((i * TAU) / 6) * r); q.closePath(); }, 3.5); shape(g, '#5b636a', circ(0, 0, r * 0.4), 2.5); break;
    case 'popper': g.rotate(T * 0.2); shape(g, '#e277ab', rr(-r * 0.6, -r, r * 1.2, r * 2, 5)); line(g, '#ffe08a', 5, [-r * 0.6, -4], [r * 0.6, 3]); break;
    default: shape(g, '#fff', circ(0, 0, r));
  }
  g.restore();
}
function item(g, it) {
  g.save(); g.translate(it.x, it.y + Math.sin(it.t / 12) * 2); if (it.t > 760 && it.t % 12 < 6) g.globalAlpha = 0.3;
  g.strokeStyle = 'rgba(255,240,180,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 26 + Math.sin(it.t / 9) * 2, 0, TAU); g.stroke();
  if (it.k === 'cookie') { shape(g, '#c98d4e', circ(0, 0, 17)); for (const [x, y] of [[-6, -5], [6, -2], [-2, 7], [8, 8]]) shape(g, '#5b3320', circ(x, y, 3.4), 0); } else if (it.k === 'token') { shape(g, '#f0b62e', circ(0, 0, 17)); shape(g, '#fff3c4', poly([0, -9], [9, 0], [0, 9], [-9, 0]), 3); } else if (it.k === 'feather') { g.rotate(0.6); shape(g, '#7fd0e0', (q) => q.ellipse(0, 0, 8, 19, 0, 0, TAU)); line(g, INK, 2.5, [0, -14], [0, 24]); } else { shape(g, '#e277ab', rr(-10, -17, 20, 34, 5)); line(g, '#ffe08a', 5, [-10, -4], [10, 3]); }
  g.restore();
}

// ---------------------------------------------------------------- the picture
export class View {
  constructor(canvas, o = {}) { this.cv = canvas; this.g = canvas.getContext('2d'); this.cam = { x: 0, y: -130, z: 0.8 }; this.fx = []; this.shake = 0; this.text = []; this.jit = {}; this.o = o; this.flash = 0; this.t = 0; }
  fit(w, h) {
    this.w = w; this.h = h;
    const d = Math.min(globalThis.devicePixelRatio || 1, 2, 1600 / w);   // TVs and phones both stay smooth
    this.dpr = d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.cv.style.width = `${w}px`; this.cv.style.height = `${h}px`;
  }
  reset(b) { this.fx = []; this.text = []; this.stage = stageById(b.opts?.stage || b.stage?.id); this.bg = backdrop(this.stage.sky, 1280, 720); this.cam = { x: 0, y: -150, z: 0.55 }; this.quilt = 0; this.stop = 0; this.shake = 0; }

  /** Turn a fight event into something to look at. */
  event(type, ...a) {
    const f = this.fx, [x, y] = a, R = (n) => (Math.random() - 0.5) * n;
    const bits = (n, c, sp, up = 0, s = 6, life = 26) => { for (let i = 0; i < n; i++) f.push({ k: 'bit', x, y, vx: R(sp), vy: R(sp) - up, c, s: s * (0.6 + Math.random() * 0.7), t: 0, life }); };
    switch (type) {
      case 'hit': { const [, , dmg, pow, who] = a, big = pow > 15 || dmg > 14; f.push({ k: 'star', x, y, r: 16 + dmg * 2.1 + (big ? 16 : 0), rot: R(3), t: 0, life: big ? 14 : 9, c: FIGHTERS[who]?.pals[0][1] || '#ffd75a' }); bits(Math.min(9, 3 + dmg / 3), '#fff3c4', 9 + pow * 0.35); if (big) this.shake = Math.max(this.shake, Math.min(15, pow * 0.45)); break; }
      case 'launch': f.push({ k: 'cone', x, y, a: a[3], t: 0, life: 18, r: 50 + a[2] * 2 }); this.shake = Math.max(this.shake, 9); break;
      case 'block': f.push({ k: 'ring', x, y, r: 45, t: 0, life: 10, c: '#fff' }); break;
      case 'counter': f.push({ k: 'ring', x, y, r: 85, t: 0, life: 18, c: '#ffe08a' }); this.text.push({ s: 'Nope!', x, y: y - 60, t: 0 }); break;
      case 'dust': case 'land': case 'jump': for (const s of [-1, 1]) f.push({ k: 'puff', x: x + s * 12, y, vx: s * 2.4, vy: -0.5, r: 9, t: 0, life: 18, c: '#f3ead0' }); break;
      case 'jump2': f.push({ k: 'ring', x, y, r: 32, flat: 1, t: 0, life: 14, c: '#fff' }); break;
      case 'quake': this.shake = Math.max(this.shake, 9); bits(9, '#efe2c4', 9, 6, 8); break;
      case 'thud': bits(6, '#efe2c4', 7, 2, 7); this.shake = Math.max(this.shake, 5); break;
      case 'poof': case 'smoke': for (let i = 0; i < 7; i++) f.push({ k: 'puff', x: x + R(40), y: y + R(56), vx: R(3), vy: -1 - Math.random(), r: 15 + Math.random() * 12, t: 0, life: 26, c: type === 'smoke' ? '#5b5560' : '#efe6fa' }); break;
      case 'burst': f.push({ k: 'burst', x, y, r: a[2], t: 0, life: 20 }); bits(12, '#ffb13c', 15, 2, 8); this.shake = Math.max(this.shake, Math.min(16, a[2] / 9)); break;
      case 'flame': f.push({ k: 'puff', x: x + R(26), y: y + R(10), vx: R(2), vy: 2, r: 15, t: 0, life: 18, c: Math.random() < 0.5 ? '#ff8a3c' : '#ffd75a' }); break;
      case 'fizz': f.push({ k: 'puff', x: x + R(16), y, vx: R(2), vy: 4, r: 9, t: 0, life: 22, c: '#fff' }); break;
      case 'spark': bits(3, '#ffe66d', 6, 0, 5, 14); break;
      case 'ring': f.push({ k: 'ring', x, y, r: 70, t: 0, life: 18, c: '#8fd0ff' }); break;
      case 'swing': break;
      case 'charge': f.push({ k: 'ring', x, y, r: 62 - a[2] * 22, t: 0, life: 12, c: '#ffd75a', inn: 1 }); break;
      case 'roll': this.text.push({ die: a[2], x, y, t: 0 }); break;
      case 'thread': f.push({ k: 'thread', x, y, x2: a[2], y2: a[3], t: 0, life: 20 }); break;
      case 'rewind': f.push({ k: 'thread', x, y, x2: a[2], y2: a[3], t: 0, life: 24, dash: 1 }); break;
      case 'fizzle': case 'tick': case 'item': bits(5, type === 'item' ? '#ffe08a' : '#fff', 6, 0, 5, 14); break;
      case 'muzzle': f.push({ k: 'puff', x, y, vx: 0, vy: 0, r: 13, t: 0, life: 10, c: '#fff' }); break;
      case 'break': f.push({ k: 'burst', x, y, r: 80, t: 0, life: 20 }); this.text.push({ s: 'Guard broken!', x, y: y - 70, t: 0 }); break;
      case 'ready': this.text.push({ s: 'Flip ready!', x, y: y - 20, t: 0, c: '#ffd75a' }); break;
      case 'flip': this.flipId = a[2]; this.flash = 62; this.shake = Math.max(this.shake, 8); break;
      case 'quilt': this.quilt = 84; break;
      case 'timestop': this.stop = 185; f.push({ k: 'ring', x, y, r: 900, t: 0, life: 34, c: '#fff' }); break;
      case 'toast': bits(8, '#c98a4b', 14, 12, 9); this.shake = 8; break;
      case 'whistle': this.text.push({ s: 'Here comes the train!', x: 0, y: -330, t: 0 }); break;
      case 'boing': f.push({ k: 'ring', x, y, r: 50, flat: 1, t: 0, life: 16, c: '#e277ab' }); break;
      case 'ko': f.push({ k: 'ko', x, y, t: 0, life: 40, id: a[2] }); this.shake = 22; break;
      default: break;
    }
  }
  tick() {
    this.t++;
    for (const p of this.fx) { p.t++; if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; p.vx *= 0.93; p.vy = p.vy * 0.95 + (p.k === 'bit' ? 0.35 : 0); } }
    this.fx = this.fx.filter((p) => p.t < p.life); if (this.fx.length > 240) this.fx.splice(0, this.fx.length - 240);
    for (const p of this.text) p.t++; this.text = this.text.filter((p) => p.t < 50);
    this.shake *= 0.86; if (this.flash > 0) this.flash--; if (this.quilt > 0) this.quilt--; if (this.stop > 0) this.stop--;
    for (const k in this.jit) this.jit[k] *= 0.85;
  }
  camera(b) {
    // Keep everybody in the picture, plus a bit of the stage.
    let x0 = -230, x1 = 230, y0 = -200, y1 = 60;
    for (const f of b.f) { if (f.st === 'out') continue; const y = clamp(f.y, -700, 330), x = clamp(f.x, -930, 930); x0 = Math.min(x0, x - 170); x1 = Math.max(x1, x + 170); y0 = Math.min(y0, y - 210); y1 = Math.max(y1, y + 70); }
    const hud = this.o.small ? 58 : 104, H = this.h - hud * 0.7, z = clamp(Math.min(this.w / (x1 - x0), H / (y1 - y0)), 0.22, (this.h / 720) * 1.35);
    const c = this.cam, k = 0.075; c.z += (z - c.z) * k; c.x += ((x0 + x1) / 2 - c.x) * k; c.y += ((y0 + y1) / 2 + (hud * 0.3) / z - c.y) * k;
  }

  draw(b, o = {}) {
    const g = this.g, { w, h, cam } = this; if (!w || !this.bg) return;
    this.camera(b);
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake, t = b.t;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.lineJoin = 'round'; g.lineCap = 'round';
    // The backdrop drifts a little with the camera.
    const bz = Math.max(w / 1280, h / 720) * (1.06 + cam.z * 0.09), bw = 1280 * bz, bh = 720 * bz;
    g.drawImage(this.bg, clamp((w - bw) / 2 - cam.x * 0.06, w - bw, 0), clamp((h - bh) / 2 - (cam.y + 150) * 0.05, h - bh, 0), bw, bh);
    g.save(); g.translate(w / 2 + sx, h / 2 + sy); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
    const st = this.stage;
    if (st.pend && b.pend) { const p = b.pend(); line(g, INK, 15, [st.pend.x, st.pend.y], [p.x, p.y]); line(g, '#b98a53', 8, [st.pend.x, st.pend.y], [p.x, p.y]); g.save(); g.translate(p.x, p.y); g.rotate(-p.th); shape(g, '#aeb6ba', rr(-44, -30, 88, 60, 9), 5); shape(g, '#8a9297', rr(-54, -22, 14, 44, 4), 4.5); g.restore(); }
    for (const p of b.temps) if (p.k === 'train') plat(g, p, t);
    for (const s of st.solids) solid(g, s, t);
    for (const p of st.pads || []) { shape(g, '#e277ab', (q) => { q.moveTo(p.x - p.w / 2, p.y); q.quadraticCurveTo(p.x - p.w / 2, p.y - 34, p.x, p.y - 34); q.quadraticCurveTo(p.x + p.w / 2, p.y - 34, p.x + p.w / 2, p.y); q.closePath(); }, 4.5); shape(g, 'rgba(255,255,255,.6)', circ(p.x - 9, p.y - 21, 5), 0); }
    for (const p of b.plats) plat(g, p, t);
    for (const p of b.temps) if (p.k !== 'train') plat(g, p, t);
    if (this.quilt > 0) this.drawQuilt(b);
    for (const s of b.shots) if (s.k === 'tangle' || s.k === 'wax' || s.k === 'wall' || s.k === 'decoy') shot(g, s, t);
    for (const it of b.items || []) item(g, it);
    for (const f of b.f) if (f.st !== 'out') this.fighter(f, b, o);
    for (const s of b.shots) if (!(s.k === 'tangle' || s.k === 'wax' || s.k === 'wall' || s.k === 'decoy')) { if (s.k === 'hook') { const f = b.f.find((q) => q.id === s.o); if (f) line(g, FIGHTERS.betty.pals[s.pal || 0][1], 5, [f.x, f.y - 48], [s.x, s.y]); } shot(g, s, t); }
    this.effects(b);
    for (const p of this.text) { const k = Math.min(1, p.t / 6), y = p.y - p.t * 0.8; g.globalAlpha = p.t > 38 ? (50 - p.t) / 12 : 1; if (p.die) die(g, p.x, y - 10, 21 * k, p.t < 10 ? 1 + (p.t % 6) : p.die, p.t < 10 ? p.t * 0.4 : 0); else this.label(p.s, p.x, y, 27 * k + 1, p.c || '#fff'); g.globalAlpha = 1; }
    g.restore();
    if (this.stop > 0) { g.fillStyle = `rgba(90,120,170,${Math.min(0.3, this.stop / 60)})`; g.fillRect(0, 0, w, h); }
    if (this.flash > 0) this.banner(b);
    if (!o.bare) this.hud(b, o);
  }
  label(s, x, y, size, c = '#fff', align = 'center') { const g = this.g; g.font = `800 ${size}px ${DISP}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineWidth = Math.max(3, size * 0.24); g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }

  fighter(f, b, o) {
    const g = this.g, H = f.h, col = f.team >= 0 ? TEAM[f.team] : COLORS[f.i % COLORS.length];
    if (f.ghost > 0) { g.globalAlpha = 0.13; }
    if (f.st === 'back') { shape(g, '#c79a63', (q) => q.ellipse(f.x, f.y + 7, 56, 13, 0, 0, TAU), 4.5); shape(g, '#a87a45', (q) => q.ellipse(f.x, f.y + 5, 38, 7, 0, 0, TAU), 0); for (const s of [-1, 1]) line(g, '#efe2c4', 3, [f.x + s * 46, f.y + 3], [f.x, f.y - 210]); }
    if (f.gnd && !f.ghost) { g.fillStyle = 'rgba(20,12,8,.25)'; g.beginPath(); g.ellipse(f.x, f.y + 2, f.w * 1.25, 6, 0, 0, TAU); g.fill(); }
    if (f.flip >= 100 && !f.ghost) { for (let i = 0; i < 5; i++) { const a = b.t * 0.06 + (i * TAU) / 5; shape(g, '#ffd75a', (q) => { const x = f.x + Math.cos(a) * f.w * 1.8, y = f.y - H * 0.5 + Math.sin(a * 1.3) * H * 0.62; q.moveTo(x, y - 9); q.lineTo(x + 5, y); q.lineTo(x, y + 9); q.lineTo(x - 5, y); q.closePath(); }, 2.5); } }
    if (f.inv > 0 && f.st !== 'roll' && f.st !== 'side' && f.st !== 'dodge' && b.t % 8 < 3) g.globalAlpha *= 0.45;
    g.save(); g.translate(f.x, f.y);
    if (f.st === 'move' && f.mv === 'u' && f.char === 'cork') { shape(g, '#5c9a63', rr(-14, -28, 28, 54, 9), 4.5); shape(g, '#f3ead0', rr(-14, -14, 28, 20, 2), 3); }
    if (f.st === 'move' && f.mv === 'u' && f.char === 'rookwell' && f.t > 7) shape(g, '#a99d83', rr(-20, -8, 40, Math.min(240, (f.t - 7) * 22), 4), 4.5);
    drawFighter(g, f, b.t + f.i * 9);
    g.restore(); g.globalAlpha = 1;
    // A smear where a swing passes through.
    const m = f.st === 'move' ? FIGHTERS[f.char].all[f.mv] : null;
    if (m && m.hits.length) for (const q of m.hits) if (f.t >= q.t0 && f.t <= q.t1 && Math.abs(q.x) + q.h > 60 && !m.spin) { const k = (f.t - q.t0 + 1) / (q.t1 - q.t0 + 2), hx = f.x + f.face * q.x * f.size, hy = f.y - q.h * f.size, a = Math.atan2(hy - (f.y - H * 0.45), hx - f.x); g.strokeStyle = `rgba(255,250,230,${0.75 * (1 - k)})`; g.lineWidth = q.r * 0.62 * f.size * (1 - k * 0.6); g.beginPath(); g.arc(f.x, f.y - H * 0.45, Math.hypot(hx - f.x, hy - (f.y - H * 0.45)), a - 0.85 * f.face * (1 - k * 0.5), a + 0.12 * f.face, f.face < 0); g.stroke(); break; }
    if (f.st === 'guard') { const k = Math.max(0.3, f.guard / 50), n = 10; for (let i = 0; i < n; i++) { if (i / n > f.guard / 50 + 0.05) continue; const a = b.t * 0.05 + (i * TAU) / n, rx = f.w * 1.35 + 20 * k, ry = H * 0.62; const x = f.x + Math.cos(a) * rx, y = f.y - H * 0.5 + Math.sin(a) * ry; shape(g, i % 2 ? '#fff6e0' : col, circ(x, y, 11.5), 3.5); shape(g, i % 2 ? col : '#fff6e0', circ(x, y, 5), 0); } }
    if (f.frozen > 0) { g.fillStyle = 'rgba(170,215,240,.45)'; g.beginPath(); g.ellipse(f.x, f.y - H / 2, f.w * 1.6, H * 0.66, 0, 0, TAU); g.fill(); }
    if (f.burn > 0 && f.burn % 3) flame(g, f.x + Math.sin(f.burn) * 14, f.y - H * 0.5, 20, '#ff8a3c', b.t);
    if (f.slow > 0) this.label('slow', f.x, f.y - H - 34, 15, '#f1d79a'); else if (f.fast > 0) for (let i = 1; i < 3; i++) line(g, 'rgba(255,224,130,.7)', 4, [f.x - f.face * (f.w + i * 13), f.y - H * (0.25 + i * 0.2)], [f.x - f.face * (f.w + 26 + i * 13), f.y - H * (0.25 + i * 0.2)]);
    if (f.root > 0) for (let i = 0; i < 3; i++) line(g, '#7a4a9c', 4, [f.x - f.w, f.y - 6 - i * 10], [f.x + f.w, f.y - 13 - i * 10]);
    if (f.loaded && f.st !== 'back') die(g, f.x, f.y - H - 40, 12, f.loaded);
    // Name tag.
    if (!o.noNames && !f.ghost) { const y = f.y - H * (f.size > 1 ? 1.06 : 1) - 21, sz = Math.max(17, 13 / this.cam.z); this.label(f.id === o.me ? 'You' : f.name || '', f.x, y - 6, sz, col); g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x - 7, y + sz * 0.45); g.lineTo(f.x + 7, y + sz * 0.45); g.lineTo(f.x, y + sz * 0.45 + 9); g.closePath(); g.stroke(); g.fill(); }
  }
  effects(b) {
    const g = this.g;
    for (const p of this.fx) {
      const k = p.t / p.life;
      if (p.k === 'bit') shape(g, p.c, circ(p.x, p.y, p.s * (1 - k)), 0);
      else if (p.k === 'puff') { g.globalAlpha = (1 - k) * 0.8; shape(g, p.c, circ(p.x, p.y, p.r * (0.6 + k)), 0); g.globalAlpha = 1; }
      else if (p.k === 'star') { const r = p.r * (0.7 + k * 0.5); g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = 1 - k * k; const star = (q) => { for (let i = 0; i < 16; i++) { const R = i % 2 ? r * 0.44 : r * (i % 4 ? 0.8 : 1.12); q.lineTo(Math.cos((i * TAU) / 16) * R, Math.sin((i * TAU) / 16) * R); } q.closePath(); }; shape(g, p.c, star, 4); g.scale(0.55, 0.55); shape(g, '#fffbe8', star, 0); g.restore(); }
      else if (p.k === 'ring') { g.globalAlpha = 1 - k; g.lineWidth = 7 * (1 - k) + 1; g.strokeStyle = p.c; const r = p.r * (p.inn ? 1 - k * 0.7 : 0.4 + k * 0.6); g.beginPath(); g.ellipse(p.x, p.y, r, p.flat ? r * 0.28 : r, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      else if (p.k === 'burst') { const r = p.r * (0.55 + k * 0.6); g.globalAlpha = 1 - k * k; const blob = (R) => (q) => { for (let i = 0; i < 12; i++) q.arc(p.x + Math.cos((i * TAU) / 12) * R * 0.7, p.y + Math.sin((i * TAU) / 12) * R * 0.7, R * 0.33, (i * TAU) / 12 - 1.4, (i * TAU) / 12 + 1.4); q.closePath(); }; shape(g, '#ff8a3c', blob(r), 5); shape(g, '#ffe08a', blob(r * 0.62), 0); g.globalAlpha = 1; }
      else if (p.k === 'cone') { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = 1 - k; for (let i = -2; i < 3; i++) line(g, '#fff', 5 - Math.abs(i), [-p.r * (0.3 + k), i * 15], [-p.r * (1.1 + k), i * 25]); g.restore(); g.globalAlpha = 1; }
      else if (p.k === 'thread') { g.globalAlpha = 1 - k; if (p.dash) g.setLineDash([14, 12]); line(g, p.dash ? '#f1d79a' : '#7a4a9c', 5, [p.x, p.y], [p.x2, p.y2]); g.setLineDash([]); g.globalAlpha = 1; }
      else if (p.k === 'ko') { const f = b.f.find((q) => q.id === p.id), c = f ? (f.team >= 0 ? TEAM[f.team] : COLORS[f.i % 8]) : '#fff', a = Math.atan2(-150 - p.y, -p.x), L = 900 * Math.min(1, k * 2.6), wd = 150 * (1 - k); g.save(); g.translate(p.x, p.y); g.rotate(a); g.globalAlpha = 1 - k * k; for (const [q, col] of [[1, c], [0.6, '#fff']]) { g.fillStyle = col; g.beginPath(); g.moveTo(-60, -wd * q); for (let i = 0; i <= 7; i++) g.lineTo(L * (i / 7), -wd * q * (i % 2 ? 0.35 : 0.8) * (1 - i / 9)); for (let i = 7; i >= 0; i--) g.lineTo(L * (i / 7), wd * q * (i % 2 ? 0.8 : 0.35) * (1 - i / 9)); g.closePath(); g.fill(); } g.restore(); g.globalAlpha = 1; }
    }
  }
  drawQuilt(b) { const g = this.g, f = b.f.find((q) => q.char === 'betty') || { x: 0, y: 0 }, k = Math.min(1, (84 - this.quilt) / 18), n = 14, s = 82, bump = this.quilt % 11 > 8 ? 9 : 0; g.globalAlpha = Math.min(0.92, this.quilt / 14); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const x = f.x + (i - n / 2) * s, y = f.y - 330 * k + j * s * k - (1 - k) * 560 + Math.sin(i + b.t / 5) * 7 - bump; shape(g, ['#e58a9b', '#6fa8c9', '#f0cf4d', '#a9b75a', '#c9a3de'][(i * 2 + j * 3) % 5], rr(x, y, s, s, 4), 3); g.setLineDash([7, 6]); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; g.strokeRect(x + 9, y + 9, s - 18, s - 18); g.setLineDash([]); } g.globalAlpha = 1; }
  /** Somebody used their big move: their name for it slides across. */
  banner(b) {
    const f = b.f.find((q) => q.id === this.flipId); if (!f) return;
    const g = this.g, { w, h } = this, k = 1 - this.flash / 62, inn = Math.min(1, k * 6), out = Math.max(0, (k - 0.8) * 5), bh = h * 0.23, y = h * 0.26, c = FIGHTERS[f.char], pal = c.pals[f.pal % c.pals.length], x = (1 - inn) * -w + out * w;
    g.fillStyle = `rgba(20,12,16,${0.35 * (1 - out)})`; g.fillRect(0, 0, w, h);
    g.save(); g.translate(x, 0); shape(g, pal[0], poly([-60, y + 18], [w + 60, y - 14], [w + 60, y + bh - 14], [-60, y + bh + 18]), 6); shape(g, pal[1], poly([-60, y + bh * 0.8 + 18], [w + 60, y + bh * 0.8 - 14], [w + 60, y + bh - 14], [-60, y + bh + 18]), 0);
    g.save(); g.beginPath(); g.moveTo(-60, y + 18); g.lineTo(w + 60, y - 14); g.lineTo(w + 60, y + bh - 14); g.lineTo(-60, y + bh + 18); g.clip(); g.translate(w * 0.17 + k * 22, y + bh * 1.75); const s = bh / 62; g.scale(s, s); drawFighter(g, { ...f, st: 'idle', mv: '', face: 1, size: 1, hp: 0 }, b.t); g.restore();
    this.label(c.moves.flip.n, w * 0.62, y + bh * 0.42, Math.min(h * 0.095, (w * 0.62) / (c.moves.flip.n.length * 0.56)), '#fff'); g.restore();
  }

  hud(b, o) {
    const g = this.g, { w, h } = this, list = b.f, n = list.length, small = this.o.small, ph = small ? 44 : Math.min(86, h * 0.125), pw = Math.min(small ? 150 : 250, (w - (small ? 330 : 40)) / n - 8), gap = 8, X = (w - n * (pw + gap) + gap) / 2, y = (small ? 6 : h - ph - 9);
    list.forEach((f, i) => {
      const x = X + i * (pw + gap), c = f.team >= 0 ? TEAM[f.team] : COLORS[f.i % 8], out = f.st === 'out', C = FIGHTERS[f.char];
      this.jit[f.id] ??= 0; if ((this.lastW ??= {})[f.id] < f.wob) this.jit[f.id] = Math.min(9, f.wob - this.lastW[f.id] + 2); this.lastW[f.id] = f.wob;
      g.globalAlpha = out ? 0.4 : 1;
      g.fillStyle = 'rgba(28,18,16,.8)'; g.beginPath(); g.roundRect(x, y, pw, ph, 13); g.fill(); g.lineWidth = 3; g.strokeStyle = c; g.stroke();
      const face = pw > 92; if (face) { g.save(); g.beginPath(); g.arc(x + ph * 0.5, y + ph * 0.5, ph * 0.41, 0, TAU); g.fillStyle = c; g.fill(); g.clip(); const s = ph / 98; g.translate(x + ph * 0.48, y + ph * 1.12); g.scale(s, s); drawFighter(g, { char: f.char, pal: f.pal, face: 1, size: 1, st: f.st === 'hurt' || out ? 'dizzy' : 'idle', t: 1, gnd: 1, wob: 0 }, 1); g.restore(); }
      const tx = x + (face ? ph + 4 : 9), jx = (Math.random() - 0.5) * this.jit[f.id], jy = (Math.random() - 0.5) * this.jit[f.id], fs = ph * 0.47;
      this.label(out ? 'out' : `${Math.round(f.wob)}`, tx + jx, y + ph * 0.36 + jy, fs, out ? '#cbb' : wobColor(f.wob), 'left');
      g.font = `700 ${Math.max(9, ph * 0.18)}px 'Atkinson Hyperlegible', sans-serif`; g.textAlign = 'left'; g.fillStyle = '#f3ead6'; g.save(); g.beginPath(); g.rect(tx, y, x + pw - tx - 4, ph); g.clip(); g.fillText(f.name || C.name, tx, y + ph * 0.7); g.restore();
      // Lives as little pawns (or knockoffs in a timed match), and the flip meter along the bottom.
      const rx = x + pw - 9; if (b.opts.lives) { if (f.lives > 5 || pw < 120) this.label(`×${f.lives}`, rx, y + ph * 0.27, ph * 0.22, '#fff', 'right'); else for (let j = 0; j < f.lives; j++) { const q = rx - 5 - j * ph * 0.17; shape(g, c, circ(q, y + ph * 0.19, ph * 0.065), 2); shape(g, c, poly([q - ph * 0.075, y + ph * 0.39], [q - ph * 0.02, y + ph * 0.23], [q + ph * 0.02, y + ph * 0.23], [q + ph * 0.075, y + ph * 0.39]), 2); } } else if (!b.opts.training) this.label(`${f.score - f.falls}`, rx, y + ph * 0.27, ph * 0.28, '#fff', 'right');
      const mw = x + pw - tx - 10; g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(tx, y + ph * 0.83, mw, ph * 0.085, 3); g.fill(); g.fillStyle = f.flip >= 100 ? (b.t % 16 < 8 ? '#fff3b0' : '#ffc53c') : '#c9973a'; g.beginPath(); g.roundRect(tx, y + ph * 0.83, Math.max(2, (mw * f.flip) / 100), ph * 0.085, 3); g.fill();
      g.globalAlpha = 1;
    });
    if (b.opts.time) { const s = Math.max(0, Math.ceil(b.opts.time - b.t / 60)); this.label(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, w / 2, small ? 68 : 34, small ? 24 : 40, s <= 10 ? '#ff7a5c' : '#fff'); }
  }
}
export function drawStagePic(cv, id) {
  const w = cv.width, h = cv.height, g = cv.getContext('2d'), st = stageById(id); g.drawImage(backdrop(st.sky, 480, 270), 0, 0, w, h);
  const z = w / 1330; g.save(); g.lineJoin = 'round'; g.translate(w / 2, h * 0.68); g.scale(z, z);
  if (st.pend) { line(g, '#b98a53', 12, [0, -500], [-190, -130]); shape(g, '#aeb6ba', rr(-236, -160, 88, 60, 9), 5); }
  for (const s of st.solids) solid(g, s, 0); for (const p of st.pads || []) shape(g, '#e277ab', circ(p.x, p.y - 8, 26), 4);
  for (const p of st.plats) { const q = { ...p, bx: p.x, by: p.y }; if (p.orb) { q.x = Math.cos((p.orb.ph + 0.08) * TAU) * p.orb.rx; q.y = p.y + Math.sin((p.orb.ph + 0.08) * TAU) * p.orb.ry; } plat(g, q, 0); }
  if (id === 'train') plat(g, { x: 60, y: -84, w: 330, k: 'train' }, 0); g.restore();
}
