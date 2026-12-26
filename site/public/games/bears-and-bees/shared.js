// Drawing bits for The Bears and the Bees: hex cards, the hive, and styles.
import { injectStyles, esc } from '../../js/ui.js';
import { DECK, COLORS, COLOR_NAMES, HONEY, BEAR, NAMES, kindOf } from './rules.js';

const R3 = Math.sqrt(3);
// Pointy-top hex corners; side d runs from corner d to corner d+1 (E, SE, SW, W, NW, NE).
const CORNER = Array.from({ length: 6 }, (_, i) => [Math.cos(((60 * i - 30) * Math.PI) / 180), Math.sin(((60 * i - 30) * Math.PI) / 180)]);
const pt = ([x, y], s = 1) => `${(x * s).toFixed(3)},${(y * s).toFixed(3)}`;

/** One card's colored sides (turns with the card), centered on 0,0 with radius 1. */
export function cardShapes(id) {
  const c = DECK[id];
  let out = '';
  for (let d = 0; d < 6; d++) {
    const v = c.sides[d];
    const fill = v === HONEY ? 'url(#bb-honey)' : v === BEAR ? '#7a5230' : COLORS[v];
    out += `<polygon points="0,0 ${pt(CORNER[d], 0.96)} ${pt(CORNER[(d + 1) % 6], 0.96)}" fill="${fill}"/>`;
  }
  return out + `<polygon points="${CORNER.map((p) => pt(p, 0.97)).join(' ')}" fill="none" stroke="#3b2a12" stroke-width=".07" stroke-linejoin="round"/>`;
}

const ART = 'games/bears-and-bees/art/';
/** The picture in the middle (always upright). */
export function cardCenter(id) {
  const c = DECK[id];
  const art = c.kind === 'flower' ? `flower-${COLOR_NAMES[c.sides[0]]}` : c.kind;
  const big = c.kind === 'comb' ? 0.3 : 0.47;
  return `<circle r="${big}" fill="${c.kind === 'bear' ? '#f3e2c4' : c.kind === 'comb' ? 'rgba(255,244,214,.75)' : '#fff6dc'}" stroke="#3b2a12" stroke-width=".05"/>
    <image href="${ART}${art}.webp" x="${-big * 0.92}" y="${-big * 0.92}" width="${big * 1.84}" height="${big * 1.84}" preserveAspectRatio="xMidYMid meet"/>`;
}

export const DEFS = `<defs><pattern id="bb-honey" width=".3" height=".52" patternUnits="userSpaceOnUse"><rect width=".3" height=".52" fill="#e5951c"/>
  <path d="M0 .13 L.075 0 L.225 0 L.3 .13 L.225 .26 L.075 .26 Z M.075 .26 L0 .39 L.075 .52 M.225 .26 L.3 .39 L.225 .52" fill="none" stroke="#a85f05" stroke-width=".035"/></pattern></defs>`;

/** A single card on its own (for hands). */
export function cardSvg(id, rot = 0, cls = '') {
  return `<svg viewBox="-1.05 -1.05 2.1 2.1" class="bb-card ${cls}">${DEFS}<g transform="rotate(${rot * 60})">${cardShapes(id)}</g>${cardCenter(id)}</svg>`;
}

export const xy = (q, r) => [R3 * (q + r / 2), 1.5 * r];

const landed = new Set();
/** The hive as one SVG. opts: { spots: [[q,r]], ghost: { id, q, r, rot, ok }, last } */
export function hiveSvg(cells, { spots = [], ghost = null, last = null, pick = false } = {}) {
  const pts = [...cells.map(([q, r]) => xy(q, r)), ...spots.map(([q, r]) => xy(q, r))];
  if (ghost) pts.push(xy(ghost.q, ghost.r));
  const minX = Math.min(...pts.map((p) => p[0])) - 1.2, maxX = Math.max(...pts.map((p) => p[0])) + 1.2;
  const minY = Math.min(...pts.map((p) => p[1])) - 1.2, maxY = Math.max(...pts.map((p) => p[1])) + 1.2;
  let body = '';
  const lk = last ? `${last.n}|${last.cell}` : '';
  const fresh = last && !landed.has(lk);
  if (fresh) landed.add(lk);
  for (const [q, r, id, rot] of cells) {
    const [x, y] = xy(q, r);
    const isLast = last && last.cell?.[0] === q && last.cell?.[1] === r;
    body += `<g transform="translate(${x.toFixed(3)} ${y.toFixed(3)})" class="${isLast ? 'bb-last' : ''} ${isLast && fresh ? 'bb-drop' : ''}"><g transform="rotate(${rot * 60})">${cardShapes(id)}</g>${cardCenter(id)}${isLast ? `<polygon points="${CORNER.map((p) => pt(p, 1.02)).join(' ')}" fill="none" stroke="#fff" stroke-width=".09"/>` : ''}</g>`;
  }
  for (const [q, r] of spots) {
    const [x, y] = xy(q, r);
    body += `<polygon class="bb-spot" ${pick ? `data-q="${q}" data-r="${r}"` : ''} transform="translate(${x.toFixed(3)} ${y.toFixed(3)})" points="${CORNER.map((p) => pt(p, 0.9)).join(' ')}"/>`;
  }
  if (ghost) {
    const [x, y] = xy(ghost.q, ghost.r);
    body += `<g transform="translate(${x.toFixed(3)} ${y.toFixed(3)})" class="bb-ghost ${ghost.ok ? 'ok' : 'bad'}" ${pick ? `data-q="${ghost.q}" data-r="${ghost.r}"` : ''}><g transform="rotate(${ghost.rot * 60})">${cardShapes(ghost.id)}</g>${cardCenter(ghost.id)}<polygon points="${CORNER.map((p) => pt(p, 1.03)).join(' ')}" fill="none" stroke="${ghost.ok ? '#ffe08a' : '#ff6b6b'}" stroke-width=".12"/></g>`;
  }
  return `<svg class="bb-hive" viewBox="${minX.toFixed(2)} ${minY.toFixed(2)} ${(maxX - minX).toFixed(2)} ${(maxY - minY).toFixed(2)}" preserveAspectRatio="xMidYMid meet">${DEFS}${body}</svg>`;
}

const earn = (l) => (l.earned > 1 ? ` ${l.earned} bonus plays!` : l.earned ? ' Bonus play!' : '');

/** The start screen: one round or three, and the rulebook's advanced rules. */
export function setupHtml(s, opts, boss) {
  const b = (attr, on, label, sub = '') => `<button class="bb-opt ${on ? 'on' : ''}" ${attr} ${boss ? '' : 'disabled'}><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  return `<div class="bb-setup"><h2>🐝 The Bears and the Bees</h2>
    <div class="bb-optrow">${b('data-rounds="3"', s.rounds !== 1, '3 rounds', 'Lowest total wins')}${b('data-rounds="1"', s.rounds === 1, 'Quick game', 'One round: first out wins')}</div>
    <div class="bb-optlabel">Advanced rules (ages 10+)</div>
    <div class="bb-optrow">${Object.entries(opts).map(([k, o]) => b(`data-opt="${k}"`, s.opts?.[k], `${s.opts?.[k] ? '✓ ' : ''}${o.name}`, o.text)).join('')}</div>
    ${boss ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="bb-note">The host is picking the rules…</p>'}</div>`;
}
export function wireSetup(root, send) {
  root.querySelectorAll('[data-rounds]').forEach((x) => (x.onclick = () => send('game:set', { rounds: Number(x.dataset.rounds) })));
  root.querySelectorAll('[data-opt]').forEach((x) => (x.onclick = () => send('game:set', { opt: x.dataset.opt })));
  root.querySelector('[data-begin]')?.addEventListener('click', () => send('game:begin'));
}
/** Which advanced rules are on, in a few words. */
export const rulesLine = (s, opts) => { const on = Object.keys(opts).filter((k) => s.opts?.[k]).map((k) => opts[k].name); return on.length ? `Advanced: ${on.join(', ')}.` : ''; };

export function lastLine(s, name) {
  const l = s.last;
  if (!l) return '';
  const who = name(l.by);
  switch (l.kind) {
    case 'draw': return `${who} drew a card.`;
    case 'swap': return `${who} threw one away and drew two.`;
    case 'pass': return `${who} passed.`;
    case 'worker': return `${who} played a Worker Bee: ${name(l.target)} draws ${l.drawN > 1 ? `${l.drawN} cards` : 'a card'}!${earn(l)}`;
    case 'flower': return `${who} played a Flower: everyone else draws ${l.drawN > 1 ? l.drawN : 'one'}!${earn(l)}`;
    case 'bear': return `${who} played a Bear and gave ${name(l.target)} a card!`;
    default: return `${who} played a ${NAMES[l.kind]}${l.six ? ' touching all 6 sides: hand gone, round over!' : l.earned ? ` touching ${l.touch}:${earn(l)}` : '.'}`;
  }
}

export function bbStyles() {
  injectStyles('bears-bees', `
    .bb-card { display: block; width: 100%; height: 100%; overflow: visible; }
    .bb-hive { display: block; width: 100%; height: 100%; }
    .bb-spot { fill: rgba(255,224,138,.16); stroke: rgba(255,224,138,.85); stroke-width: .06; stroke-dasharray: .16 .1; cursor: pointer; }
    .bb-ghost { cursor: pointer; } .bb-ghost.bad { opacity: .55; }
    .bb-drop { animation: bb-drop .5s cubic-bezier(.2,1.4,.4,1) both; transform-box: fill-box; transform-origin: center; }
    @keyframes bb-drop { from { opacity: 0; scale: 1.7; } }
    .bb-felt { flex: 1; min-height: 0; background: url(games/bears-and-bees/art/meadow.webp) center / cover, #5a9a2a; border-radius: 18px; box-shadow: inset 0 0 0 3px rgba(0,0,0,.15); }
    .bb-row { display: flex; align-items: center; gap: .5rem; background: rgba(0,0,0,.25); border-radius: 12px; padding: .4rem .7rem; text-align: left; }
    .bb-row.now { box-shadow: inset 0 0 0 3px var(--gold); }
    .bb-row.won { background: rgba(242,194,48,.3); }
    .bb-row small { display: block; opacity: .8; font-size: .8rem; }
    .bb-row .bb-n { margin-left: auto; text-align: right; font: 800 1.3rem var(--display); color: var(--gold); }
    /* TV */
    .bb { display: flex; gap: 1.2rem; height: calc(100vh - 120px); }
    .bb .bb-felt { display: flex; }
    .bb-side { width: 310px; display: flex; flex-direction: column; gap: .6rem; text-align: left; }
    .bb-turn { font: 800 1.7rem/1.1 var(--display); }
    .bb-note { opacity: .85; font-size: .95rem; }
    /* Phone */
    .bb-phone { display: flex; flex-direction: column; gap: .4rem; height: var(--bh, calc(100dvh - 5rem)); text-align: center; user-select: none; -webkit-user-select: none; }
    .bb-status { font: 800 1.15rem var(--display); }
    .bb-status.mine { color: var(--gold); }
    .bb-mini { display: flex; gap: .3rem; justify-content: center; flex-wrap: wrap; font-size: .78rem; font-weight: 700; }
    .bb-mini span { background: rgba(0,0,0,.25); padding: .1rem .5rem; border-radius: 99px; }
    .bb-mini span.now { box-shadow: inset 0 0 0 2px var(--gold); }
    .bb-hand { display: flex; flex-wrap: wrap; gap: .1rem .25rem; justify-content: center; }
    .bb-hand button { width: var(--hw, 3.4rem); aspect-ratio: .87; padding: 0; border: 0; background: none; cursor: pointer; transition: transform .12s; }
    .bb-hand button.on { transform: translateY(-6px) scale(1.08); filter: drop-shadow(0 0 5px #ffe08a); }
    .bb-hand button.dead { opacity: .45; }
    .bb-btns { display: flex; gap: .35rem; justify-content: center; flex-wrap: wrap; }
    .bb-btns .btn { padding: .45rem .8rem; }
    .bb-hint { font-size: .85rem; opacity: .85; min-height: 1.1em; }
    .bb-pick { display: flex; gap: .3rem; justify-content: center; flex-wrap: wrap; align-items: center; font-size: .85rem; }
    .bb-pick button.on { box-shadow: inset 0 0 0 3px var(--gold); }
    .bb-setup { display: flex; flex-direction: column; gap: .6rem; align-items: center; text-align: center; max-width: 52rem; margin: 0 auto; padding: .5rem; }
    .bb-setup h2 { margin: 0; font: 800 clamp(1.3rem, 4vh, 2.2rem) var(--display); }
    .bb-optrow { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
    .bb-optlabel { font-weight: 800; opacity: .85; margin-top: .3rem; }
    .bb-opt { display: grid; gap: .15rem; max-width: 16rem; padding: .5rem .8rem; border-radius: 14px; border: 2px solid rgba(255,255,255,.3); background: rgba(0,0,0,.25); color: inherit; font: inherit; cursor: pointer; text-align: left; }
    .bb-opt b { font-size: 1rem; } .bb-opt small { font-size: .78rem; opacity: .85; line-height: 1.25; }
    .bb-opt.on { border-color: var(--gold); background: rgba(242,194,48,.25); }
    .bb-opt:focus-visible, .bb-opt:focus { outline: 3px solid var(--gold); outline-offset: 2px; }
    .bb-opt[disabled] { cursor: default; }
  `);
}
export { kindOf, esc };
