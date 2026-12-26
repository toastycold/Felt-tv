// Game of Life drawing: the board (SVG), pawns, spinner, player panels.
import { injectStyles, esc } from '../../js/ui.js';
import { BOARD, BAND_W, BANDS } from './rules.js';

export const PCOLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00'];
const TYPE = {
  start: ['#f2c230', '🚗'], grad: ['#f2c230', '🎓'], marry: ['#f2c230', '💍'], house: ['#f2c230', '🏡'], fork: ['#f2c230', '🔀'], retire: ['#f2c230', '🏖️'],
  pay: ['#2e9e4f', '$'], act: ['#ef8c00', '!'], big: ['#c62828', '🎲'], life: ['#7b3fbf', 'L'], baby: ['#ec6aa0', '👶'], twins: ['#ec6aa0', '👶'], tax: ['#607d8b', 'T'],
};
export const W = 1000, H = 600;
export function nodeXY(id) {
  const n = BOARD[id], bandH = H / BANDS, cw = (W - 80) / (BAND_W - 1);
  const col = n.b % 2 === 0 ? n.x : BAND_W - 1 - n.x;
  return [40 + col * cw, bandH * (n.b + 0.5) + n.lane * bandH * 0.27];
}
export function boardSvg() {
  let lines = '', dots = '';
  BOARD.forEach((n, id) => {
    const [x, y] = nodeXY(id);
    for (const nx of n.next) { const [x2, y2] = nodeXY(nx); lines += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}"/>`; }
  });
  BOARD.forEach((n, id) => {
    const [x, y] = nodeXY(id), [c, g] = TYPE[n.t] || ['#999', ''], stop = ['start', 'grad', 'marry', 'house', 'fork', 'retire'].includes(n.t);
    const r = stop ? 25 : 17;
    dots += `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#fff" stroke-width="${stop ? 4 : 2.5}"/><text x="${x}" y="${y + (stop ? 8 : 6)}" font-size="${stop ? 22 : 16}" text-anchor="middle" fill="#fff" font-weight="900">${g}</text></g>`;
  });
  const signs = [[0, 'College', 'Career'], [BOARD.findIndex((n) => n.t === 'fork'), 'Family', 'Risky']].map(([id, a, b]) => {
    const t0 = BOARD[id].next[0], t1 = BOARD[id].next[1];
    const [x0, y0] = nodeXY(t0), [x1, y1] = nodeXY(t1);
    return `<text x="${x0}" y="${y0 - 24}" class="lf-sign">${a}</text><text x="${x1}" y="${y1 + 36}" class="lf-sign">${b}</text>`;
  }).join('');
  return `<g class="lf-road">${lines}</g>${dots}${signs}`;
}
export function pawnSvg(i, pegs) {
  return `<g class="lf-pawn"><rect x="-17" y="-10" width="34" height="20" rx="8" fill="${PCOLORS[i % 6]}" stroke="#fff" stroke-width="2.5"/><circle cx="-9" cy="11" r="4" fill="#222"/><circle cx="9" cy="11" r="4" fill="#222"/>${Array.from({ length: Math.min(pegs, 6) }, (_, k) => `<circle cx="${-11 + k * 4.5}" cy="-2" r="2.2" fill="#fff"/>`).join('')}</g>`;
}
export const money = (k) => `${k < 0 ? '−' : ''}$${Math.abs(k) >= 1000 ? (Math.abs(k) / 1000).toFixed(2) + 'M' : Math.abs(k) + 'k'}`;
export function statLine(pl) {
  return `${pl.career ? `${pl.career.e} ${esc(pl.career.n)} · $${pl.career.s}k` : pl.college ? '🎓 In college' : 'No job yet'} · 💵 ${money(pl.money)}${pl.loans ? ` · 🏦 ${pl.loans} loan${pl.loans > 1 ? 's' : ''}` : ''}${pl.kids ? ` · 👶×${pl.kids}` : ''}${pl.house ? ` · ${pl.house.e}` : ''}${pl.life ? ` · L×${pl.life}` : ''}${pl.done ? ' · 🏖️' : ''}`;
}
export function spinnerHtml(n) {
  const segs = Array.from({ length: 10 }, (_, k) => `<div class="lf-seg" style="transform:rotate(${k * 36}deg)"><span>${k + 1}</span></div>`).join('');
  return `<div class="lf-spinner"><div class="lf-wheel" style="transform:rotate(${n ? -((n - 1) * 36) : 0}deg)">${segs}</div><div class="lf-tick">▼</div></div>`;
}
export { esc };
export function lfStyles() {
  injectStyles('life', `
    .lf-road line { stroke: rgba(255,255,255,.55); stroke-width: 9; stroke-linecap: round; }
    .lf-sign { fill: #ffe27a; font: 900 17px var(--display); text-anchor: middle; }
    .lf-pawn { transition: transform .22s ease-in-out; }
    .lf-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .lf-note { opacity: .85; margin: 0; }
    .lf-tv { display: flex; gap: 1rem; height: calc(100vh - 120px); }
    .lf-tv .lf-boardwrap { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; }
    .lf-tv svg { width: 100%; height: 100%; }
    .lf-tv .lf-side { width: 330px; display: flex; flex-direction: column; gap: .4rem; justify-content: center; }
    .lf-pl { padding: .35rem .6rem; border-radius: 10px; background: rgba(0,0,0,.28); text-align: left; border-left: 6px solid var(--k); }
    .lf-pl.now { box-shadow: inset 0 0 0 3px #ffe27a; } .lf-pl.won { background: rgba(242,194,48,.3); }
    .lf-pl b { display: block; } .lf-pl small { opacity: .9; font-size: .78rem; }
    .lf-event { padding: .5rem .7rem; border-radius: 12px; background: rgba(255,255,255,.1); font-weight: 700; text-align: center; min-height: 3.2rem; }
    .lf-event .amt { font-weight: 900; } .amt.up { color: #8be08b; } .amt.down { color: #ff8a80; }
    .lf-spinner { position: relative; width: 120px; height: 120px; margin: 0 auto; }
    .lf-wheel { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from -18deg, #e53935 0 10%, #fb8c00 0 20%, #fdd835 0 30%, #43a047 0 40%, #1e88e5 0 50%, #8e24aa 0 60%, #e53935 0 70%, #fb8c00 0 80%, #43a047 0 90%, #1e88e5 0); border: 5px solid #fff; transition: transform 1.3s cubic-bezier(.2,.8,.3,1); }
    .lf-seg { position: absolute; left: 50%; top: 0; height: 50%; transform-origin: 50% 100%; width: 0; }
    .lf-seg span { position: absolute; left: -10px; top: 6px; width: 20px; text-align: center; color: #fff; font: 900 17px var(--display); text-shadow: 0 1px 2px #000; }
    .lf-tick { position: absolute; left: 50%; top: -14px; transform: translateX(-50%); color: #fff; font-size: 20px; text-shadow: 0 1px 2px #000; }
    .lf-phone { display: flex; flex-direction: column; gap: .6rem; text-align: center; align-items: center; }
    .lf-choices { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; width: 100%; }
    .lf-choice { flex: 1 1 9rem; max-width: 12rem; border: 0; border-radius: 14px; padding: .8rem .5rem; background: #fffdf5; color: #2a2a2a; font-weight: 800; cursor: pointer; display: grid; gap: .2rem; box-shadow: 0 3px 0 rgba(0,0,0,.25); }
    .lf-choice .e { font-size: 2rem; } .lf-choice small { font-weight: 600; opacity: .8; }
    .lf-spinbtn { width: 9rem; height: 9rem; border-radius: 50%; font: 900 1.8rem var(--display); }
    .lf-final { width: 100%; border-collapse: collapse; } .lf-final td, .lf-final th { padding: .2rem .4rem; text-align: right; } .lf-final td:first-child, .lf-final th:first-child { text-align: left; }
  `);
}
