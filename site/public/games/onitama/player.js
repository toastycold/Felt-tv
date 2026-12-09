// Phone view for Onitama: the board turned so your pieces are at the bottom.
// Tap one of your pieces to see where it can go (gold = your left card, teal = your right card),
// then tap a square. If both cards reach that square, tap the card you want to use.
import { esc, nameOf } from '../../js/ui.js';
import { ARCH, OTHER, legalMoves } from './rules.js';
import { cardHtml, pieceHtml, onitamaStyles, COLOR } from './shared.js';
import { chooseMove } from './ai.js';

const TINT = ['#e0a91a', '#2aa79b'];
let ui = { key: '', from: null, ask: null };

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  onitamaStyles();
  if (!s.phase || s.phase === 'lobby' || !s.board?.length) { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  const color = s.red === me ? 'red' : s.blue === me ? 'blue' : null;
  const view = color || 'red';                          // watchers see it from Red's side
  const opp = OTHER[view];
  const isVip = players[0]?.id === me;
  const myTurn = s.phase === 'play' && color === s.turn;
  const key = `${s.moveN}|${s.phase}`;
  if (ui.key !== key) ui = { key, from: null, ask: null };

  const hand = s.hands[view];
  const legal = myTurn ? legalMoves(s.board, color, hand) : [];
  const fromHere = ui.from ? legal.filter((m) => m.from[0] === ui.from[0] && m.from[1] === ui.from[1]) : [];

  // Screen square (row, col) -> board square: Blue sees the board turned around.
  const toBoard = (r, c) => (view === 'red' ? [r, c] : [4 - r, 4 - c]);
  const L = s.last;
  const squares = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const [br, bc] = toBoard(r, c);
    const p = s.board[br][bc];
    const hits = fromHere.filter((m) => m.to[0] === br && m.to[1] === bc).map((m) => hand.indexOf(m.card));
    const cls = [br === ARCH.blue[0] && bc === 2 ? 'arch-blue' : '', br === ARCH.red[0] && bc === 2 ? 'arch-red' : '',
      L?.from && L.from[0] === br && L.from[1] === bc ? 'from' : '', L?.to && L.to[0] === br && L.to[1] === bc ? 'to' : '',
      myTurn && p && p[0] === color[0] ? 'mine' : '', ui.from && ui.from[0] === br && ui.from[1] === bc ? 'chosen' : '',
      hits.length ? `hit ${p ? 'cap' : ''} ${hits.length > 1 ? 'both' : ''}` : ''].join(' ');
    const tint = hits.length === 1 ? `--tint:${TINT[hits[0]]}` : hits.length > 1 ? `--ta:${TINT[0]};--tb:${TINT[1]};--tint:#fff` : '';
    squares.push(`<div class="on-sq ${cls}" data-sq="${br},${bc}" style="${tint}">${pieceHtml(p)}</div>`);
  }

  let banner, hint = '', acts = '';
  if (s.phase === 'over') {
    banner = s.winner === color ? 'You win! 🏆' : color ? 'You lost' : `${esc(nameOf(s[s.winner], players))} wins`;
    hint = s.how === 'stone' ? 'The Master was captured.' : 'A Master reached the Temple.';
    if (isVip) acts = '<button class="btn btn-primary btn-big" id="on-again">Play again</button><button class="btn btn-ghost" id="on-swap">Swap colors</button>';
  } else if (!color) {
    banner = 'Watching'; hint = 'Onitama is for 2 players. Follow along on the TV.';
  } else if (myTurn) {
    banner = 'Your move';
    if (!legal.length) { hint = "No piece can move. Tap a card to pass it on."; }
    else hint = ui.from ? (fromHere.length ? 'Tap a highlighted square.' : "That piece can't move with these cards.") : 'Tap one of your pieces.';
  } else {
    banner = `${esc(nameOf(s[s.turn], players))}'s move`;
    hint = `You're ${view === 'red' ? 'Red' : 'Blue'}. Your Temple is the bottom middle square; get your Master to theirs at the top, or capture their Master.`;
  }

  const err = s.error?.to === me ? s.error.text : '';
  const myCards = hand.map((c, i) => cardHtml(c, { tint: myTurn ? TINT[i] : COLOR[view], cls: myTurn && !legal.length ? 'pick' : '', attrs: `data-card="${c}"` })).join('');
  const oppCards = s.hands[opp].map((c) => cardHtml(c, { tint: COLOR[opp], cls: 'flip' })).join('');
  const sideFlip = (s.turn === view) ? '' : 'flip';
  const ask = ui.ask ? `<div class="on-pickcard"><div><p><strong>Which card?</strong></p><div class="row">${ui.ask.map((m) => cardHtml(m.card, { tint: TINT[hand.indexOf(m.card)], cls: 'pick', attrs: `data-use="${m.card}"` })).join('')}</div><button class="btn btn-ghost" id="on-cancel">Cancel</button></div></div>` : '';

  el.innerHTML = `<div class="on on-phone">
    <div class="banner">${banner}</div>
    <div class="row opp">${oppCards}<div style="--cw:min(30vw,120px)">${cardHtml(s.side, { tint: '#8a7b55', cls: sideFlip })}</div></div>
    <div class="on-board ${view === 'blue' ? 'flipped' : ''}">${squares.join('')}</div>
    <div class="err">${esc(err)}</div><p class="hint">${hint}</p>
    <div class="row">${myCards}</div>
    <div class="row" style="margin-top:.6rem">${acts}</div>${ask}</div>`;

  el.querySelectorAll('[data-sq]').forEach((d) => (d.onclick = () => {
    if (!myTurn) return;
    const [r, c] = d.dataset.sq.split(',').map(Number);
    const p = s.board[r][c];
    if (p && p[0] === color[0]) { ui.from = ui.from && ui.from[0] === r && ui.from[1] === c ? null : [r, c]; rerender(); return; }
    const ms = fromHere.filter((m) => m.to[0] === r && m.to[1] === c);
    if (ms.length === 1) sendAction('game:move', ms[0]);
    else if (ms.length > 1) { ui.ask = ms; rerender(); }
  }));
  el.querySelectorAll('[data-use]').forEach((b) => (b.onclick = () => { const m = ui.ask.find((x) => x.card === b.dataset.use); ui.ask = null; sendAction('game:move', m); }));
  el.querySelector('#on-cancel')?.addEventListener('click', () => { ui.ask = null; rerender(); });
  if (myTurn && !legal.length) el.querySelectorAll('[data-card]').forEach((b) => (b.onclick = () => sendAction('game:move', { card: b.dataset.card })));
  el.querySelector('#on-again')?.addEventListener('click', () => sendAction('game:again'));
  el.querySelector('#on-swap')?.addEventListener('click', () => sendAction('game:again', { swap: true }));

}

// ---------- test bots ----------
// A bot phone plays real Onitama: it looks 5 moves ahead.
let botSent = -1;
export function botMove({ state: s, me, sendAction }) {
  if (s.phase !== 'play') return true;
  const color = s.red === me ? 'red' : s.blue === me ? 'blue' : null;
  if (!color || s.turn !== color || botSent === s.moveN) return true;
  botSent = s.moveN;
  sendAction('game:move', chooseMove(s, color, 5));
  return true;
}
export { soloMove } from './solo.js';
