// TV view for Onitama: the board in the middle, Blue's cards at the top left, Red's at the bottom
// left (like sitting at the table), the side card and the story so far on the right.
import { esc, nameOf } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
import { ARCH } from './rules.js';
import { cardHtml, pieceHtml, onitamaStyles, COLOR } from './shared.js';

let lastK = -1;

export function renderBoard(el, { state: s, players, sendAction }) {
  onitamaStyles();
  if (!s.phase || s.phase === 'lobby' || !s.board?.length) { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  const person = (id) => players.find((p) => p.id === id)?.person;
  const L = s.last, fresh = L && L.k !== lastK; lastK = L?.k ?? -1;

  const squares = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const cls = [r === ARCH.blue[0] && c === 2 ? 'arch-blue' : '', r === ARCH.red[0] && c === 2 ? 'arch-red' : '',
      L?.from && L.from[0] === r && L.from[1] === c ? 'from' : '', L?.to && L.to[0] === r && L.to[1] === c ? 'to' : ''].join(' ');
    const landing = fresh && L?.to && L.to[0] === r && L.to[1] === c;
    squares.push(`<div class="on-sq ${cls}">${pieceHtml(s.board[r][c], landing ? 'land' : '')}</div>`);
  }

  const pose = (color) => (s.phase === 'over' ? (s.winner === color ? 'cheering' : 'eliminated') : s.turn === color ? 'thinking' : 'idle');
  const player = (color, flip) => `<div class="on-pl ${s.phase === 'play' && s.turn === color ? 'now' : ''}" style="--tint:${COLOR[color]}">
      ${flip ? '' : `<div class="cards">${s.hands[color].map((c) => cardHtml(c, { tint: COLOR[color] })).join('')}</div>`}
      <div class="who">${spriteHtml(person(s[color]), pose(color), 44)}${name(s[color])} <small>(${color === 'red' ? 'Red' : 'Blue'})</small></div>
      ${flip ? `<div class="cards">${s.hands[color].map((c) => cardHtml(c, { tint: COLOR[color], cls: 'flip' })).join('')}</div>` : ''}</div>`;

  // The side card faces whoever is about to get it (the player whose turn it is).
  const sideCard = cardHtml(s.side, { tint: COLOR[s.turn], cls: `${s.turn === 'blue' ? 'flip' : ''} ${fresh ? 'used' : ''}` });
  const banner = s.phase === 'over'
    ? `🏆 ${name(s[s.winner])} wins by ${s.how === 'stone' ? 'capturing the Master' : 'reaching the Temple'}!`
    : `${name(s[s.turn])}'s move`;

  el.innerHTML = `<div class="on on-tv">
    <div class="on-side">${player('blue', true)}${player('red', false)}</div>
    <div class="on-board">${squares.join('')}</div>
    <div class="on-mid">
      <div class="on-banner">${banner}</div>
      <div class="lbl">Next card for ${name(s[s.turn])}</div>${sideCard}
      <div class="on-score">${name(s.red)} ${s.wins.red} – ${s.wins.blue} ${name(s.blue)}</div>
      <ul class="on-log">${s.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      ${s.phase === 'over' ? '<button class="btn btn-primary btn-big" id="on-again">Play again</button><button class="btn btn-ghost" id="on-swap">Play again, swap colors</button>' : ''}
    </div></div>`;
  el.querySelector('#on-again')?.addEventListener('click', () => sendAction('game:again'));
  el.querySelector('#on-swap')?.addEventListener('click', () => sendAction('game:again', { swap: true }));

}
