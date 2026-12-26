// Drawing bits shared by the TV and phones: tiles, the board, and styles.
import { injectStyles, esc } from '../../js/ui.js';
import { COLORS, colorOf, shapeOf, key } from './rules.js';

const star = (n, r1, r2) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? r2 : r1;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const SHAPE_SVG = [
  '<circle cx="50" cy="50" r="31"/>',
  '<rect x="21" y="21" width="58" height="58" rx="5"/>',
  '<polygon points="50,12 88,50 50,88 12,50"/>',
  '<circle cx="50" cy="31" r="17"/><circle cx="69" cy="50" r="17"/><circle cx="50" cy="69" r="17"/><circle cx="31" cy="50" r="17"/><circle cx="50" cy="50" r="14"/>',
  `<polygon points="${star(4, 40, 13)}"/>`,
  `<polygon points="${star(8, 40, 21)}"/>`,
];

/** One tile. */
export function tileSvg(t) {
  return `<svg viewBox="0 0 100 100" class="qw-svg"><rect x="3" y="3" width="94" height="94" rx="13" fill="#1d1b19"/><rect x="3" y="3" width="94" height="94" rx="13" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="3"/><g fill="${COLORS[colorOf(t)]}">${SHAPE_SVG[shapeOf(t)]}</g></svg>`;
}

// Tiles that already did their little drop, so a redraw doesn't replay it.
const landed = new Set();
/**
 * The board as an absolutely-placed grid. opts: { pending: [{x,y,t}], spots: [[x,y]], pad, last, cell }.
 * Returns { html, cols, rows, minX, minY }.
 */
export function boardHtml(cells, { pending = [], spots = [], pad = 1, last = null, minCols = 7, minRows = 7, cell = 40 } = {}) {
  const all = [...cells.map(([x, y]) => [x, y]), ...pending.map((p) => [p.x, p.y]), ...spots];
  if (!all.length) all.push([0, 0]);
  let minX = Math.min(...all.map((c) => c[0])) - pad, maxX = Math.max(...all.map((c) => c[0])) + pad;
  let minY = Math.min(...all.map((c) => c[1])) - pad, maxY = Math.max(...all.map((c) => c[1])) + pad;
  while (maxX - minX + 1 < minCols) { minX--; if (maxX - minX + 1 < minCols) maxX++; }
  while (maxY - minY + 1 < minRows) { minY--; if (maxY - minY + 1 < minRows) maxY++; }
  const cols = maxX - minX + 1, rows = maxY - minY + 1;
  const lastSet = new Set((last?.cells || []).map(([x, y]) => key(x, y)));
  const pos = (x, y) => `left:${(x - minX) * cell}px;top:${(y - minY) * cell}px;width:${cell}px;height:${cell}px`;
  let html = '';
  for (const [x, y, t] of cells) {
    const k = `${last?.n}|${key(x, y)}`;
    const fresh = lastSet.has(key(x, y)) && !landed.has(k);
    if (fresh) landed.add(k);
    html += `<div class="qw-t ${lastSet.has(key(x, y)) ? 'last' : ''} ${fresh ? 'drop' : ''}" style="${pos(x, y)}">${tileSvg(t)}</div>`;
  }
  for (const p of pending) html += `<div class="qw-t pend" data-pend="${p.i}" style="${pos(p.x, p.y)}">${tileSvg(p.t)}</div>`;
  for (const [x, y] of spots) html += `<div class="qw-spot" data-x="${x}" data-y="${y}" style="${pos(x, y)}"><i></i></div>`;
  return { html: `<div class="qw-board" style="width:${cols * cell}px;height:${rows * cell}px">${html}</div>`, cols, rows, minX, minY };
}

export function scoresHtml(s, players, me) {
  const name = (id) => (id === me ? 'You' : esc(players.find((p) => p.id === id)?.name || '?'));
  return s.seats.map((id) => `<div class="qw-score ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}">
    <b>${name(id)}</b><span class="qw-pts">${s.scores[id] || 0}</span><small>${s.handCounts?.[id] ?? 0} tiles${s.qwirkles?.[id] ? ` · ${s.qwirkles[id]}× Qwirkle` : ''}</small></div>`).join('');
}

export function lastLine(s, players, me) {
  const l = s.last;
  if (!l) return '';
  const who = l.by === me ? 'You' : esc(players.find((p) => p.id === l.by)?.name || '?');
  if (l.swapped) return `${who} swapped ${l.swapped} tile${l.swapped > 1 ? 's' : ''}.`;
  if (l.passed) return `${who} passed.`;
  return `${who} scored ${l.score}${l.qwirkles ? ' with a QWIRKLE!' : ''}${l.out ? ' and went out (+6)!' : '.'}`;
}

export function qwStyles() {
  injectStyles('qwirkle', `
    .qw-svg { display: block; width: 100%; height: 100%; }
    .qw-board { position: relative; margin: auto; background-image: radial-gradient(circle, rgba(255,255,255,.13) 1.5px, transparent 1.6px); background-size: var(--qc, 40px) var(--qc, 40px); }
    .qw-t { position: absolute; padding: 2%; }
    .qw-t.last::after { content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0; border-radius: 16%; box-shadow: 0 0 0 3px var(--gold); }
    .qw-t.drop { animation: qw-drop .45s cubic-bezier(.2,1.4,.4,1) both; }
    .qw-t.pend { cursor: pointer; filter: drop-shadow(0 0 6px #ffe08a); }
    .qw-t.pend::after { content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0; border-radius: 16%; box-shadow: 0 0 0 3px #ffe08a; }
    @keyframes qw-drop { from { transform: scale(1.6) translateY(-20%); opacity: 0; } }
    .qw-spot { position: absolute; display: grid; place-items: center; cursor: pointer; }
    .qw-spot i { width: 70%; height: 70%; border-radius: 18%; border: 3px dashed rgba(255,224,138,.8); background: rgba(255,224,138,.15); }
    .qw-score { background: rgba(0,0,0,.25); border-radius: 12px; padding: .45rem .7rem; display: grid; grid-template-columns: 1fr auto; align-items: center; }
    .qw-score small { grid-column: 1 / -1; opacity: .8; font-size: .8rem; }
    .qw-score.now { box-shadow: inset 0 0 0 3px var(--gold); }
    .qw-score.won { background: rgba(242,194,48,.3); }
    .qw-pts { font: 800 1.5rem var(--display); color: var(--gold); }
    /* TV */
    .qw { display: flex; gap: 1.2rem; height: calc(100vh - 120px); align-items: stretch; }
    .qw-felt { flex: 1; min-width: 0; display: flex; overflow: hidden; border-radius: 18px; background: rgba(0,0,0,.18); }
    .qw-side { width: 300px; display: flex; flex-direction: column; gap: .6rem; text-align: left; }
    .qw-turn { font: 800 1.7rem/1.1 var(--display); }
    .qw-note { opacity: .85; font-size: .95rem; }
    /* Phone */
    .qw-phone { display: flex; flex-direction: column; gap: .4rem; height: var(--qh, calc(100dvh - 5rem)); text-align: center; user-select: none; -webkit-user-select: none; }
    .qw-phone .qw-felt { flex: 1; min-height: 0; border-radius: 14px; }
    .qw-status { font: 800 1.15rem var(--display); }
    .qw-status.mine { color: var(--gold); }
    .qw-mini { display: flex; gap: .3rem; justify-content: center; flex-wrap: wrap; font-size: .8rem; font-weight: 700; }
    .qw-mini span { background: rgba(0,0,0,.25); padding: .1rem .5rem; border-radius: 99px; }
    .qw-mini span.now { box-shadow: inset 0 0 0 2px var(--gold); }
    .qw-hand { display: flex; gap: .35rem; justify-content: center; }
    .qw-hand button { flex: 0 1 3.6rem; aspect-ratio: 1; padding: 0; border: 0; background: none; border-radius: 14%; cursor: pointer; transition: transform .12s; }
    .qw-hand button.on { transform: translateY(-8px); filter: drop-shadow(0 0 6px #ffe08a); }
    .qw-hand button.used { opacity: .25; }
    .qw-hand button.mark { outline: 3px solid #ff8a80; border-radius: 14%; }
    .qw-hand button.empty { visibility: hidden; }
    .qw-btns { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; }
    .qw-hint { font-size: .85rem; opacity: .85; min-height: 1.1em; }
  `);
}
