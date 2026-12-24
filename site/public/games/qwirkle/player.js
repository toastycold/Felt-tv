// Phone view for Qwirkle: your 6 tiles, the table, and tap-to-place.
import { esc, nameOf } from '../../js/ui.js';
import { qwStyles, boardHtml, tileSvg, lastLine } from './shared.js';
import { toMap, evaluate, frontier, key, allMoves } from './rules.js';

let ui = { k: '', pending: [], sel: -1, swap: false, marks: new Set() };

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  qwStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const hand = priv.hand || [];
  const k = `${s.moveN}|${s.phase}|${hand.join(',')}`;
  if (ui.k !== k) ui = { k, pending: [], sel: -1, swap: false, marks: new Set() };
  const mine = s.phase === 'play' && s.current === me;
  const board = toMap(s.cells);
  const pend = ui.pending.map((p) => ({ ...p, t: hand[p.i] }));
  const ev = pend.length ? evaluate(board, pend) : null;
  // Where the picked tile could go.
  let spots = [];
  if (mine && !ui.swap && ui.sel >= 0) {
    const m = new Map(board);
    for (const p of pend) m.set(key(p.x, p.y), p.t);
    spots = frontier(m).filter(([x, y]) => evaluate(board, [...pend, { i: ui.sel, x, y, t: hand[ui.sel] }]).ok);
  }
  const stuck = mine && !s.bagLeft && !allMoves(board, hand, 30).length;

  let status, hint = '';
  if (s.phase === 'over') status = `<div class="qw-status ${s.winner.includes(me) ? 'mine' : ''}">${s.winner.includes(me) ? 'You win!' : `${s.winner.map((id) => esc(nameOf(id, players))).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`}</div>`;
  else if (mine) status = `<div class="qw-status mine">Your turn</div>`;
  else status = `<div class="qw-status">${esc(nameOf(s.current, players))}'s turn</div>`;
  if (mine) {
    if (ui.swap) hint = 'Tap the tiles you want to trade back into the bag.';
    else if (ui.sel >= 0) hint = spots.length ? 'Tap a glowing spot.' : 'That tile doesn\'t fit anywhere with the ones you\'ve placed.';
    else if (pend.length) hint = ev?.ok ? `That's worth ${ev.score}${ev.qwirkles ? ' (Qwirkle!)' : ''}. Add more or tap Play.` : ev?.why || '';
    else hint = stuck ? 'Nothing fits and the bag is empty. Pass.' : 'Tap a tile, then a glowing spot.';
  } else hint = lastLine(s, players, me);

  const mini = s.seats.map((id) => `<span class="${id === s.current ? 'now' : ''}">${id === me ? 'You' : esc(nameOf(id, players))} ${s.scores[id] || 0}</span>`).join('');
  const used = new Set(ui.pending.map((p) => p.i));
  const handHtml = s.phase === 'play' ? `<div class="qw-hand">${Array.from({ length: 6 }, (_, i) => i < hand.length
    ? `<button data-tile="${i}" class="${i === ui.sel ? 'on' : ''} ${used.has(i) ? 'used' : ''} ${ui.marks.has(i) ? 'mark' : ''}">${tileSvg(hand[i])}</button>`
    : '<button class="empty"></button>').join('')}</div>` : '';
  let btns = '';
  if (mine && ui.swap) btns = `<button class="btn btn-ghost" data-act="cancel">Cancel</button><button class="btn btn-primary" data-act="doswap" ${ui.marks.size ? '' : 'disabled'}>Swap ${ui.marks.size || ''} tile${ui.marks.size === 1 ? '' : 's'}</button>`;
  else if (mine && pend.length) btns = `<button class="btn btn-ghost" data-act="undo">↩ Take back</button><button class="btn btn-primary" data-act="play" ${ev?.ok ? '' : 'disabled'}>Play${ev?.ok ? ` +${ev.score}` : ''}</button>`;
  else if (mine && stuck) btns = '<button class="btn btn-primary" data-act="pass">Pass</button>';
  else if (mine) btns = `<button class="btn btn-ghost" data-act="swap" ${s.bagLeft ? '' : 'disabled'}>🔄 Swap tiles</button>`;
  else if (s.phase === 'over' && players[0]?.id === me) btns = '<button class="btn btn-primary btn-big" data-act="again">Play again</button>';

  el.innerHTML = `<div class="qw-phone">${status}<div class="qw-mini">${mini}</div><div class="qw-felt"></div>
    <div class="qw-hint">${esc(hint)}</div>${handHtml}<div class="qw-btns">${btns}</div></div>`;
  const root = el.querySelector('.qw-phone');
  root.style.setProperty('--qh', `${Math.max(380, innerHeight - root.getBoundingClientRect().top - scrollY - 10)}px`);
  const felt = el.querySelector('.qw-felt');
  const r = felt.getBoundingClientRect();
  const opts = { pending: pend, spots, last: s.last, minCols: 5, minRows: 5 };
  const probe = boardHtml(s.cells, opts);
  const cell = Math.max(16, Math.min(56, Math.floor(Math.min((r.width - 8) / probe.cols, (r.height - 8) / probe.rows))));
  felt.innerHTML = boardHtml(s.cells, { ...opts, cell }).html;
  felt.style.setProperty('--qc', `${cell}px`);

  const redraw = () => renderPlayer(el, ctx);
  el.querySelectorAll('[data-tile]').forEach((b) => (b.onclick = () => {
    if (!mine) return;
    const i = Number(b.dataset.tile);
    if (ui.swap) { ui.marks.has(i) ? ui.marks.delete(i) : ui.marks.add(i); return redraw(); }
    if (used.has(i)) { ui.pending = ui.pending.filter((p) => p.i !== i); ui.sel = i; return redraw(); }
    ui.sel = ui.sel === i ? -1 : i; redraw();
  }));
  el.querySelectorAll('[data-x]').forEach((d) => (d.onclick = () => {
    if (ui.sel < 0) return;
    ui.pending.push({ i: ui.sel, x: Number(d.dataset.x), y: Number(d.dataset.y) });
    // Pick the next unused tile so laying a line is tap-tap-tap.
    ui.sel = -1;
    redraw();
  }));
  el.querySelectorAll('[data-pend]').forEach((d) => (d.onclick = () => { const i = Number(d.dataset.pend); ui.pending = ui.pending.filter((p) => p.i !== i); ui.sel = i; redraw(); }));
  el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => {
    const a = b.dataset.act;
    if (a === 'undo') { ui.pending.pop(); ui.sel = -1; }
    else if (a === 'play') { sendAction('game:place', { place: ui.pending }); return; }
    else if (a === 'swap') { ui.swap = true; ui.pending = []; ui.sel = -1; }
    else if (a === 'cancel') { ui.swap = false; ui.marks = new Set(); }
    else if (a === 'doswap') { sendAction('game:swap', { idx: [...ui.marks] }); return; }
    else if (a === 'pass') { sendAction('game:pass', {}); return; }
    else if (a === 'again') { sendAction('game:play-again'); return; }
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
