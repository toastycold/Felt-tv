// Drawing bits for Blokus: the board, little piece pictures, and styles.
import { injectStyles, esc } from '../../js/ui.js';
import { N, COLORS, COLOR_NAMES, ORIENTS, SIZE } from './rules.js';

const landed = new Set();
/** The board. opts: { ghost: { cells, ok }, dots: [[x,y]], tap } */
export function boardHtml(s, { ghost = null, dots = [], tap = false } = {}) {
  const lastSet = new Set((s.last?.cells || []).map(([x, y]) => y * N + x));
  const ghostSet = new Set((ghost?.cells || []).map(([x, y]) => y * N + x));
  const dotSet = new Set(dots.map(([x, y]) => y * N + x));
  const k = `${s.last?.n}`;
  const fresh = s.last && !landed.has(k);
  if (fresh) landed.add(k);
  let html = '';
  for (let i = 0; i < N * N; i++) {
    const c = s.board[i];
    const cls = ['bk-c', c >= 0 ? `col${c}` : '', lastSet.has(i) ? 'last' : '', lastSet.has(i) && fresh ? 'drop' : '', ghostSet.has(i) ? (ghost.ok ? 'gh ok' : 'gh bad') : '', dotSet.has(i) ? 'dot' : ''].join(' ');
    html += `<i class="${cls}" ${tap ? `data-i="${i}"` : ''}></i>`;
  }
  const corner = (c, x, y) => `<b class="bk-start col${c}" style="left:${x * 5}%;top:${y * 5}%"></b>`;
  const starts = (s.colors || []).filter((c) => s.first?.[c]).map((c) => corner(c, [0, N - 1, N - 1, 0][c], [0, 0, N - 1, N - 1][c])).join('');
  return `<div class="bk-board" style="${ghost ? `--gc:${COLORS[ghost.color]}` : ''}">${html}${starts}</div>`;
}

/** A small picture of one piece in one orientation. */
export function pieceSvg(piece, color, rot = 0, flip = 0) {
  const o = ORIENTS[piece].find((q) => q.rot === rot && q.flip === flip) || ORIENTS[piece][0];
  const w = Math.max(...o.cells.map((c) => c[0])) + 1, h = Math.max(...o.cells.map((c) => c[1])) + 1;
  return `<svg viewBox="-0.1 -0.1 ${w + 0.2} ${h + 0.2}" class="bk-svg" style="aspect-ratio:${w + 0.2}/${h + 0.2}">${o.cells.map(([x, y]) => `<rect x="${x + 0.05}" y="${y + 0.05}" width=".9" height=".9" rx=".14" fill="${COLORS[color]}" stroke="rgba(0,0,0,.35)" stroke-width=".06"/>`).join('')}</svg>`;
}

export function colorsHtml(s, players, me) {
  const name = (id) => (id === me ? 'You' : esc(players.find((p) => p.id === id)?.name || '?'));
  return s.colors.map((c) => {
    const left = s.left[c] || [];
    const sq = left.reduce((a, p) => a + SIZE[p], 0);
    return `<div class="bk-row ${c === s.curColor ? 'now' : ''} ${s.done[c] ? 'out' : ''}"><i class="bk-sw col${c}"></i>
      <div><b>${COLOR_NAMES[c]}</b> · ${name(s.owner[c])}<small>${s.done[c] ? (left.length ? 'Out of moves' : 'All placed!') : `${left.length} pieces, ${sq} squares left`}</small></div>
      <span class="bk-pts">${s.colorScores?.[c] ?? 0}</span></div>`;
  }).join('');
}

export function bkStyles() {
  injectStyles('blokus', `
    .bk-board { position: relative; display: grid; grid-template-columns: repeat(20, 1fr); gap: 1px; background: #8a8f99; padding: 1px; border-radius: 10px;
      box-shadow: 0 0 0 6px #d9dce2, 0 8px 0 6px #9fa4ad; aspect-ratio: 1; width: var(--bk, 600px); flex: none; }
    .bk-c { background: #e9ebef; aspect-ratio: 1; display: block; border-radius: 1px; }
    .bk-c.col0, .col0.bk-sw, .col0.bk-start { --cc: #2f7bd6; } .bk-c.col1, .col1.bk-sw, .col1.bk-start { --cc: #f2c230; }
    .bk-c.col2, .col2.bk-sw, .col2.bk-start { --cc: #d6453d; } .bk-c.col3, .col3.bk-sw, .col3.bk-start { --cc: #3fa64b; }
    .bk-c[class*="col"] { background: var(--cc); box-shadow: inset 0 0 0 2px rgba(255,255,255,.25), inset -2px -2px 0 rgba(0,0,0,.18); }
    .bk-c.last { outline: 2px solid #fff; z-index: 1; }
    .bk-c.drop { animation: bk-drop .4s cubic-bezier(.2,1.4,.4,1) both; }
    @keyframes bk-drop { from { transform: scale(1.8); opacity: 0; } }
    .bk-c.gh.ok { background: var(--gc); opacity: .75; box-shadow: inset 0 0 0 2px #fff; }
    .bk-c.gh.bad { background: #ff8a80; opacity: .8; }
    .bk-c.dot { background-image: radial-gradient(circle, var(--gc, #888) 28%, transparent 32%); }
    .bk-start { position: absolute; width: 5%; height: 5%; border-radius: 50%; box-shadow: inset 0 0 0 3px var(--cc); pointer-events: none; }
    .bk-svg { display: block; height: 100%; max-width: 100%; margin: auto; }
    .bk-row { display: flex; align-items: center; gap: .6rem; background: rgba(0,0,0,.25); border-radius: 12px; padding: .45rem .7rem; text-align: left; }
    .bk-row small { display: block; opacity: .8; font-size: .8rem; }
    .bk-row.now { box-shadow: inset 0 0 0 3px var(--gold); }
    .bk-row.out { opacity: .6; }
    .bk-sw { width: 1.4rem; height: 1.4rem; border-radius: 5px; background: var(--cc); flex: none; }
    .bk-pts { margin-left: auto; font: 800 1.4rem var(--display); color: var(--gold); }
    /* TV */
    .bk { display: flex; gap: 2rem; align-items: center; justify-content: center; }
    .bk-side { width: 330px; display: flex; flex-direction: column; gap: .6rem; text-align: left; }
    .bk-turn { font: 800 1.7rem/1.1 var(--display); }
    .bk-note { opacity: .85; font-size: .95rem; }
    .bk-tray-tv { display: flex; flex-wrap: wrap; gap: .3rem; }
    .bk-tray-tv span { height: 1.6rem; width: 2.2rem; }
    /* Phone */
    .bk-phone { display: flex; flex-direction: column; align-items: center; gap: .4rem; text-align: center; user-select: none; -webkit-user-select: none; }
    .bk-phone .bk-board { --bk: min(94vw, calc(100dvh - 360px), 560px); box-shadow: 0 0 0 4px #d9dce2; }
    .bk-status { font: 800 1.15rem var(--display); }
    .bk-status.mine { color: var(--gold); }
    .bk-mini { display: flex; gap: .3rem; justify-content: center; flex-wrap: wrap; font-size: .8rem; font-weight: 700; }
    .bk-mini span { background: rgba(0,0,0,.25); padding: .1rem .5rem; border-radius: 99px; display: inline-flex; align-items: center; gap: .3rem; }
    .bk-mini span.now { box-shadow: inset 0 0 0 2px var(--gold); }
    .bk-mini i { width: .7rem; height: .7rem; border-radius: 3px; }
    .bk-tray { display: grid; grid-template-columns: repeat(11, 1fr); gap: .25rem; width: min(96vw, 560px); }
    .bk-tray button { aspect-ratio: 1; padding: .15rem; border: 0; border-radius: 8px; background: rgba(0,0,0,.25); cursor: pointer; }
    .bk-tray button.on { background: rgba(255,224,138,.35); box-shadow: inset 0 0 0 2px var(--gold); }
    .bk-tools { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; align-items: center; }
    .bk-tools .btn { padding: .45rem .8rem; }
    .bk-hint { font-size: .85rem; opacity: .85; min-height: 1.1em; }
  `);
}
