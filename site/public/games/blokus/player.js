// Phone view for Blokus: pick a piece, turn or flip it, tap the board where it goes, then Place.
import { esc, nameOf } from '../../js/ui.js';
import { bkStyles, boardHtml, pieceSvg } from './shared.js';
import { N, COLORS, COLOR_NAMES, ORIENTS, legal, anchors, moves } from './rules.js';

let ui = { k: '', piece: -1, rot: 0, flip: 0, pos: null };

const orient = (piece, rot, flip) => ORIENTS[piece].find((q) => q.rot === rot && q.flip === flip) || ORIENTS[piece][0];
// Turning or flipping: transform what's on screen and find that orientation.
function step(piece, rot, flip, dRot, dFlip) {
  let c = orient(piece, rot, flip).cells.map(([x, y]) => (dFlip ? [-x, y] : [-y, x]));
  const mx = Math.min(...c.map((q) => q[0])), my = Math.min(...c.map((q) => q[1]));
  const id = JSON.stringify(c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]));
  return ORIENTS[piece].find((q) => JSON.stringify(q.cells) === id) || orient(piece, rot, flip);
}

/** Put the piece so it covers the tapped square, legally if any way of covering it is legal. */
function placeAt(s, c, piece, rot, flip, tx, ty) {
  const o = orient(piece, rot, flip);
  const cx = o.cells.reduce((a, q) => a + q[0], 0) / o.cells.length, cy = o.cells.reduce((a, q) => a + q[1], 0) / o.cells.length;
  const order = [...o.cells].sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
  let firstFit = null;
  for (const [ox, oy] of order) {
    const x = tx - ox, y = ty - oy;
    const cells = o.cells.map(([dx, dy]) => [x + dx, y + dy]);
    if (cells.some(([a, b]) => a < 0 || b < 0 || a >= N || b >= N)) continue;
    firstFit ||= { x, y };
    if (legal(s.board, c, cells, s.first[c])) return { x, y };
  }
  if (firstFit) return firstFit;
  const [ox, oy] = order[0];
  return { x: Math.max(0, Math.min(N - 1, tx - ox)), y: Math.max(0, Math.min(N - 1, ty - oy)) };
}

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  bkStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const k = `${s.moveN}|${s.phase}|${s.curColor}`;
  if (ui.k !== k) ui = { k, piece: -1, rot: 0, flip: 0, pos: null };
  const mine = s.phase === 'play' && s.current === me;
  const c = s.curColor;
  const myColors = s.colors.filter((x) => s.owner[x] === me);
  let ghost = null, ok = false;
  if (mine && ui.piece >= 0 && ui.pos) {
    const o = orient(ui.piece, ui.rot, ui.flip);
    const cells = o.cells.map(([dx, dy]) => [ui.pos.x + dx, ui.pos.y + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N);
    ok = cells.length === o.cells.length && legal(s.board, c, cells, s.first[c]);
    ghost = { cells, ok, color: c };
  }
  const dots = mine ? anchors(s.board, c, s.first[c]) : [];

  let status, hint = '';
  if (s.phase === 'over') status = `<div class="bk-status ${s.winner.includes(me) ? 'mine' : ''}">${s.winner.includes(me) ? 'You win!' : `${s.winner.map((id) => esc(nameOf(id, players))).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`}</div>`;
  else if (mine) status = `<div class="bk-status mine">Your turn: <span style="color:${COLORS[c]}">${COLOR_NAMES[c]}</span></div>`;
  else status = `<div class="bk-status">${esc(nameOf(s.current, players))} is playing ${COLOR_NAMES[c]}</div>`;
  if (mine) {
    if (ui.piece < 0) hint = s.first[c] ? `Pick a piece. Your first one has to cover your ${COLOR_NAMES[c].toLowerCase()} corner circle.` : 'Pick a piece. Dots show your open corners.';
    else if (!ui.pos) hint = 'Tap the board where it goes. Turn or flip it first if you like.';
    else hint = ok ? 'Looks good. Tap Place, or tap somewhere else to move it.' : 'It can\'t go there: it has to touch your color only at a corner.';
  } else if (s.phase === 'play' && myColors.length) hint = `You're ${myColors.map((x) => COLOR_NAMES[x]).join(' and ')}.`;

  const mini = s.colors.map((x) => `<span class="${x === c && s.phase === 'play' ? 'now' : ''}"><i style="background:${COLORS[x]}"></i>${s.owner[x] === me ? 'You' : esc(nameOf(s.owner[x], players))} ${s.colorScores?.[x] ?? 0}</span>`).join('');
  const trayColor = mine ? c : myColors[0];
  const tray = s.phase === 'play' && trayColor !== undefined
    ? `<div class="bk-tray">${(s.left[trayColor] || []).map((p) => `<button data-piece="${p}" class="${mine && p === ui.piece ? 'on' : ''}" ${mine ? '' : 'disabled'}>${pieceSvg(p, trayColor, mine && p === ui.piece ? ui.rot : 0, mine && p === ui.piece ? ui.flip : 0)}</button>`).join('')}</div>` : '';
  let tools = '';
  if (mine && ui.piece >= 0) tools = `<button class="btn btn-ghost" data-act="rot">⟳ Turn</button><button class="btn btn-ghost" data-act="flip">⇋ Flip</button><button class="btn btn-primary" data-act="place" ${ok ? '' : 'disabled'}>Place</button>`;
  else if (mine) tools = '<button class="btn btn-ghost" data-act="help">💡 Show me a spot</button>';
  else if (s.phase === 'over' && players[0]?.id === me) tools = '<button class="btn btn-primary btn-big" data-act="again">Play again</button>';

  el.innerHTML = `<div class="bk-phone">${status}<div class="bk-mini">${mini}</div>${boardHtml(s, { ghost, dots: ghost ? [] : dots, tap: mine })}
    <div class="bk-hint">${esc(hint)}</div><div class="bk-tools">${tools}</div>${tray}</div>`;
  el.querySelector('.bk-board').style.setProperty('--gc', COLORS[c] || '#888');

  const redraw = () => renderPlayer(el, ctx);
  el.querySelectorAll('[data-piece]').forEach((b) => (b.onclick = () => {
    const p = Number(b.dataset.piece);
    if (ui.piece === p) { const o = step(p, ui.rot, ui.flip, 1, 0); ui.rot = o.rot; ui.flip = o.flip; }
    else { ui.piece = p; ui.rot = 0; ui.flip = 0; }
    if (ui.pos) ui.pos = placeAt(s, c, ui.piece, ui.rot, ui.flip, ui.tap.x, ui.tap.y);
    redraw();
  }));
  el.querySelectorAll('[data-i]').forEach((d) => (d.onclick = () => {
    if (ui.piece < 0) return;
    const i = Number(d.dataset.i), tx = i % N, ty = Math.floor(i / N);
    ui.tap = { x: tx, y: ty };
    ui.pos = placeAt(s, c, ui.piece, ui.rot, ui.flip, tx, ty);
    redraw();
  }));
  el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => {
    const a = b.dataset.act;
    if (a === 'rot' || a === 'flip') {
      const o = step(ui.piece, ui.rot, ui.flip, a === 'rot' ? 1 : 0, a === 'flip' ? 1 : 0);
      ui.rot = o.rot; ui.flip = o.flip;
      if (ui.tap) ui.pos = placeAt(s, c, ui.piece, ui.rot, ui.flip, ui.tap.x, ui.tap.y);
    } else if (a === 'place') { if (ok) sendAction('game:place', { piece: ui.piece, rot: ui.rot, flip: ui.flip, x: ui.pos.x, y: ui.pos.y }); return; }
    else if (a === 'help') {
      const mv = moves(s.board, c, s.left[c], s.first[c]);
      if (mv.length) {
        const big = mv.filter((m) => m.cells.length === Math.max(...mv.map((q) => q.cells.length)));
        const m = big[Math.floor(Math.random() * big.length)];
        Object.assign(ui, { piece: m.piece, rot: m.rot, flip: m.flip, pos: { x: m.x, y: m.y }, tap: { x: m.cells[0][0], y: m.cells[0][1] } });
      }
    } else if (a === 'again') { sendAction('game:play-again'); return; }
    redraw();
  }));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';

let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase !== 'play') return s.phase !== 'over';
  if (s.current !== me) return true;
  if (botSent === `${s.moveN}`) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = `${s.moveN}`;
  sendAction(mv[0], mv[1]);
  return true;
}
