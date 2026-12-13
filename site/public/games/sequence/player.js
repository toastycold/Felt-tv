// Phone view for Sequence: your hand plus the board, so you can tap where your chip goes.
import { esc, nameOf } from '../../js/ui.js';
import { sequenceStyles, boardHtml, cardFace, cardName } from './shared.js';
import { targets, isDead, isRed, isJack, isOneEyed, isTwoEyed } from './rules.js';
import { TEAM_NAMES } from './engine.js';

let selected = -1, selKey = '';

export function renderPlayer(el, { state: s, priv = {}, me, players, sendAction }) {
  sequenceStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const hand = priv.hand || [];
  const myTeam = s.teamOf?.[me];
  const mine = s.phase === 'play' && s.current === me;
  const isVip = players[0]?.id === me;
  // Forget the selected card once the hand changes.
  const key = `${s.moveN}|${hand.join(',')}`;
  if (key !== selKey) { selKey = key; selected = -1; }
  if (!mine) selected = -1;
  const card = hand[selected];
  const tg = mine && card ? targets(card, s.chips, myTeam, s.locked) : [];
  const dead = card && isDead(card, s.chips);

  let status;
  if (s.phase === 'over') status = `<div class="sq-status ${s.winner.includes(me) ? 'mine' : ''}">${s.winner.includes(me) ? 'You win!' : `${TEAM_NAMES[s.winTeam] || ''} wins`}</div>`;
  else if (mine) status = `<div class="sq-status mine">Your turn${card ? `: ${esc(cardName(card))}` : ' — pick a card'}</div>`;
  else status = `<div class="sq-status">${esc(nameOf(s.current, players))}'s turn</div>`;

  let hint = '';
  if (mine && card) {
    if (dead) hint = s.traded ? 'Both spaces are taken. You already traded a card this turn.' : 'Both spaces for this card are taken.';
    else if (isTwoEyed(card)) hint = 'Wild! Tap any open space.';
    else if (isOneEyed(card)) hint = tg.length ? 'Tap an opponent\'s chip to remove it.' : 'No chips you can remove.';
    else hint = 'Tap a glowing space.';
  } else if (mine && s.stuck) hint = 'None of your cards can be played. Pick one to throw away.';

  const teamLine = `<div class="sq-mini">${Array.from({ length: s.teams }, (_, t) => `<span><i class="sq-dot t${t}"></i>${TEAM_NAMES[t]}${t === myTeam ? ' (you)' : ''} ${s.sequences.filter((q) => q.team === t).length}/${s.need}</span>`).join('')}</div>`;

  el.innerHTML = `<div class="sq-phone">
    ${status}
    ${teamLine}
    ${boardHtml(s, { targets: tg, pick: true })}
    ${s.phase === 'play' ? `<div class="sq-hand">${hand.map((c, i) => `<button data-card="${i}" class="${i === selected ? 'on' : ''} ${isDead(c, s.chips) ? 'dead' : ''} ${isJack(c) ? 'jack' : ''}"><span class="sq-card ${isRed(c) ? 'red' : ''}">${cardFace(c)}</span></button>`).join('')}</div>` : ''}
    ${hint ? `<div class="sq-note">${hint}</div>` : ''}
    ${mine && dead && !s.traded ? '<button class="btn btn-primary" id="sq-trade">Trade it for a new card</button>' : ''}
    ${mine && s.stuck && card ? '<button class="btn btn-primary" id="sq-discard">Throw this one away</button>' : ''}
    ${s.phase === 'over' && isVip ? '<button class="btn btn-primary btn-big" id="sq-again">Play again</button>' : ''}
  </div>`;

  el.querySelectorAll('[data-card]').forEach((b) => (b.onclick = () => {
    if (!mine) return;
    selected = Number(b.dataset.card) === selected ? -1 : Number(b.dataset.card);
    renderPlayer(el, { state: s, priv, me, players, sendAction });
  }));
  el.querySelectorAll('[data-cell]').forEach((c) => (c.onclick = () => {
    if (!mine || selected < 0) return;
    sendAction('game:play', { card: selected, cell: Number(c.dataset.cell) });
    selected = -1;
  }));
  el.querySelector('#sq-trade')?.addEventListener('click', () => { sendAction('game:trade', { card: selected }); selected = -1; });
  el.querySelector('#sq-discard')?.addEventListener('click', () => { sendAction('game:discard', { card: selected }); selected = -1; });
  el.querySelector('#sq-again')?.addEventListener('click', () => sendAction('game:play-again'));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';

/** Test robots on a real phone play like a medium solo robot. */
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase !== 'play') return s.phase !== 'over';
  if (s.current !== me) return true;
  const k = `${s.moveN}|${s.traded}`;
  if (botSent === k) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = k;
  sendAction(mv[0], mv[1]);
  return true;
}
