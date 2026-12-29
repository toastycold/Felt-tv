// Game of Life drawing: the board (SVG), pawns, spinner, player panels.
import { injectStyles, esc } from '../../js/ui.js';
import { BOARD, BAND_W, BANDS, CAREERS, COLLEGE_CAREERS, HOUSES } from './rules.js';

// Seat order matches the car art: red, blue, green, yellow, white, orange.
export const PCOLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#f3eddc', '#fb8c00'];
const CARS = [0, 1, 2, 3, 5, 4];
const ART = '/games/life/art/';
export const art = (n) => `${ART}${n}.webp`;
export const pic = (n, cls = 'lf-i') => `<img class="${cls}" src="${art(n)}" alt="" draggable="false">`;
export const careerPic = (c, cls) => { const i = CAREERS.findIndex((x) => x.n === c.n), g = COLLEGE_CAREERS.findIndex((x) => x.n === c.n); return pic(i >= 0 ? `c${i}` : `g${g}`, cls); };
export const housePic = (h, cls) => pic(`house${HOUSES.findIndex((x) => x.n === h.n)}`, cls);
const badge = (t) => `s-${t === 'twins' ? 'baby' : t}`;
export const spacePic = (t, cls) => pic(badge(t), cls);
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
    const [x, y] = nodeXY(id), stop = ['start', 'grad', 'marry', 'house', 'fork', 'retire'].includes(n.t), r = stop ? 28 : 21;
    dots += `<image href="${art(badge(n.t))}" x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}"/>`;
  });
  const signs = [[0, 'College', 'Career'], [BOARD.findIndex((n) => n.t === 'fork'), 'Family', 'Risky']].map(([id, a, b]) => {
    const t0 = BOARD[id].next[0], t1 = BOARD[id].next[1];
    const [x0, y0] = nodeXY(t0), [x1, y1] = nodeXY(t1);
    return `<text x="${x0}" y="${y0 + 37}" class="lf-sign">${a}</text><text x="${x1}" y="${y1 + 38}" class="lf-sign">${b}</text>`;
  }).join('');
  return `<image href="${art('board')}" width="${W}" height="${H}" preserveAspectRatio="none"/><g class="lf-road edge">${lines}</g><g class="lf-road">${lines}</g>${dots}${signs}`;
}
// Where the six peg holes are on the car art (as a share of its width and height), back row first.
const HOLES = [[0.363, 0.128], [0.474, 0.165], [0.589, 0.209], [0.257, 0.231], [0.383, 0.286], [0.509, 0.333]];
const SEATS = [5, 2, 4, 1, 3, 0];   // driver, partner, then the kids fill in behind
/** A car with its peg people. pl = { married, kids }; flip = driving right to left. */
export function pawnSvg(i, pl, flip) {
  const w = 58, h = w * 0.783, riders = [`peg${[0, 3, 1, 4, 2, 5][i % 6]}`];
  if (pl.married) riders.push(`peg${[3, 0, 4, 1, 5, 2][i % 6]}`);
  for (let k = 0; k < pl.kids; k++) riders.push(`kid${[0, 4, 2, 5, 1, 3][(k + i) % 6]}`);
  const pegs = riders.slice(0, 6).map((n, k) => [SEATS[k], n]).sort((a, b) => a[0] - b[0]).map(([hole, n]) => {
    const ph = n.startsWith('kid') ? 17 : 23, pw = ph * 0.56, [hx, hy] = HOLES[hole];
    return `<image href="${art(n)}" x="${hx * w - pw / 2}" y="${hy * h - ph + 3}" width="${pw}" height="${ph}"/>`;
  }).join('');
  return `<g class="lf-pawn" transform="scale(${flip ? -1 : 1},1) translate(${-w / 2},${-h / 2})"><image href="${art(`car${CARS[i % 6]}`)}" width="${w}" height="${h}"/>${pegs}</g>`;
}
export const money = (k) => `${k < 0 ? '−' : ''}$${Math.abs(k) >= 1000 ? (Math.abs(k) / 1000).toFixed(2) + 'M' : Math.abs(k) + 'k'}`;
export const jobLine = (pl) => (pl.career ? `${esc(pl.career.n)} · $${pl.career.s}k` : pl.college ? 'In college' : 'No job yet');
export const thingsLine = (pl) => `${pic('coins')}${money(pl.money)}${pl.loans ? ` · ${pic('loan')}×${pl.loans}` : ''}${pl.kids ? ` · ${pic('kid0')}×${pl.kids}` : ''}${pl.house ? ` · ${housePic(pl.house)}` : ''}${pl.life ? ` · ${pic('tile')}×${pl.life}` : ''}${pl.done ? ` · ${spacePic('retire')}` : ''}`;
export const statLine = (pl) => `${jobLine(pl)}<br>${thingsLine(pl)}`;
/** The player's job portrait (or their car before they have one). */
export const facePic = (pl, i) => (pl.career ? careerPic(pl.career, 'lf-face') : pic(`car${CARS[i % 6]}`, 'lf-face'));
// The wheel stays put (so the numbers stay upright) and the arrow spins.
export function spinnerHtml(n) {
  return `<div class="lf-spinner">${pic('spinner', 'lf-wheel')}<svg class="lf-arrow" viewBox="-50 -50 100 100" style="transform:rotate(${n ? (n - 1) * 36 : 0}deg)"><path d="M-3.5 9 L-3.5 -12 L-9 -12 L0 -27 L9 -12 L3.5 -12 L3.5 9 Z" fill="#fff" stroke="#3a1d10" stroke-width="2" stroke-linejoin="round"/><circle r="5" fill="#f2c230" stroke="#3a1d10" stroke-width="1.6"/></svg></div>`;
}
export { esc };
export function lfStyles() {
  injectStyles('life', `
    .lf-road line { stroke: #fff3cf; stroke-width: 13; stroke-linecap: round; } .lf-road.edge line { stroke: #6b4a2b; stroke-width: 19; }
    .lf-tv svg .lf-sign, .lf-sign { paint-order: stroke; stroke: #3a1d10; stroke-width: 5px; stroke-linejoin: round; }
    .lf-i { height: 1.45em; width: auto; vertical-align: -.35em; margin-right: .15em; }
    .lf-sign { fill: #ffe27a; font: 900 17px var(--display); text-anchor: middle; }
    [data-pawn] { transition: transform .22s ease-in-out; }
    .lf-hero { width: min(100%, 60vh * 1.5); max-height: 52vh; object-fit: cover; border-radius: 18px; box-shadow: 0 8px 26px rgba(0,0,0,.4); }
    .lf-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .lf-note { opacity: .85; margin: 0; }
    .lf-tv { display: flex; gap: 1rem; height: calc(100vh - 120px); }
    .lf-tv .lf-boardwrap { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; }
    .lf-boardwrap svg { width: 100%; height: 100%; max-height: 100%; }
    .lf-tv .lf-side { width: 330px; display: flex; flex-direction: column; gap: .3rem; justify-content: center; }
    .lf-pl { flex: none; padding: .22rem .5rem; border-radius: 10px; background: rgba(0,0,0,.28); text-align: left; border-left: 6px solid var(--k); display: flex; gap: .5rem; align-items: center; }
    .lf-pl > div { min-width: 0; flex: 1; } .lf-pl b, .lf-pl small { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.3; } .lf-pl b span { font-weight: 600; opacity: .85; font-size: .8rem; margin-left: .35rem; } .lf-pl small { display: block; }
    .lf-pl .lf-i { height: 1.35em; margin-left: .3em; } .lf-side .lf-event { flex: none; font-size: .88rem; line-height: 1.3; padding: .3rem .6rem; min-height: 0; } .lf-side .lf-event .lf-i { height: 1.6em; }
    .lf-side .lf-face { width: 38px; height: 38px; } .lf-face { width: 44px; height: 44px; object-fit: contain; flex: none; }
    .lf-pl.now { box-shadow: inset 0 0 0 3px #ffe27a; } .lf-pl.won { background: rgba(242,194,48,.3); }
    .lf-pl b { display: block; } .lf-pl small { opacity: .9; font-size: .78rem; }
    .lf-event { padding: .5rem .7rem; border-radius: 12px; background: rgba(255,255,255,.1); font-weight: 700; text-align: center; min-height: 3.2rem; }
    .lf-event .amt { font-weight: 900; } .amt.up { color: #8be08b; } .amt.down { color: #ff8a80; }
    .lf-spinner { position: relative; width: min(190px, 19vh); aspect-ratio: 1; margin: 0 auto; flex: none; }
    .lf-wheel, .lf-arrow { position: absolute; inset: 0; width: 100%; height: 100%; } .lf-arrow { transition: transform 1.25s cubic-bezier(.2,.8,.3,1); filter: drop-shadow(0 2px 2px rgba(0,0,0,.4)); }
    .lf-phone { display: flex; flex-direction: column; gap: .6rem; text-align: center; align-items: center; }
    .lf-me { width: 100%; display: flex; gap: .6rem; align-items: center; justify-content: center; }
    .lf-choices { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; width: 100%; }
    .lf-choice { flex: 1 1 9rem; max-width: 12rem; border: 0; border-radius: 14px; padding: .8rem .5rem; background: #fffdf5; color: #2a2a2a; font-weight: 800; cursor: pointer; display: grid; gap: .2rem; box-shadow: 0 3px 0 rgba(0,0,0,.25); }
    .lf-choice .e { height: 5.4rem; width: auto; max-width: 100%; object-fit: contain; justify-self: center; }
    .lf-tiles { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; } .lf-tile { width: 4rem; aspect-ratio: .95; display: grid; place-items: center; background: url(/games/life/art/tile-front.webp) center / 100% 100%; color: #3a1d10; font-weight: 900; } .lf-choice small { font-weight: 600; opacity: .8; }
    .lf-spinbtn { width: 9rem; height: 9rem; border-radius: 50%; font: 900 1.8rem var(--display); }
    .lf-end { min-height: calc(100vh - 130px); display: flex; gap: 1.6rem; align-items: center; justify-content: center; } .lf-end .lf-hero { width: 48%; } .lf-end > div { flex: 1; max-width: 640px; display: grid; gap: .8rem; justify-items: center; }
    .lf-final { width: 100%; border-collapse: collapse; } .lf-final td, .lf-final th { white-space: nowrap; }
    .lf-phone .lf-final { font-size: .72rem; } .lf-phone .lf-final td, .lf-phone .lf-final th { padding: .3rem .12rem; } .lf-phone .lf-final td:first-child { max-width: 5.2em; overflow: hidden; text-overflow: ellipsis; } .lf-final td, .lf-final th { padding: .2rem .4rem; text-align: right; } .lf-final td:first-child, .lf-final th:first-child { text-align: left; }
    .lf-phone .lf-hero { max-height: 26vh; }
  `);
}
