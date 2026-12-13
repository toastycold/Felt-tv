// TV view for Sequence.
import { esc, nameOf } from '../../js/ui.js';
import { sequenceStyles, boardHtml, teamsHtml, cardFace, cardName } from './shared.js';
import { isRed } from './rules.js';
import { TEAM_NAMES } from './engine.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  sequenceStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const who = (id) => esc(nameOf(id, players));
  const last = s.last;
  const lastHtml = last ? `<div class="sq-last"><span class="sq-card ${isRed(last.card) ? 'red' : ''}">${cardFace(last.card)}</span>
    <div>${who(last.by)} ${last.kind === 'remove' ? 'removed a chip with a' : last.kind === 'trade' ? 'traded in a dead' : 'played the'} ${esc(cardName(last.card))}${last.made ? `<br><b>Sequence!</b>` : ''}</div></div>` : '';
  const over = s.phase === 'over';
  const head = over
    ? `<div class="sq-turn">${s.winTeam >= 0 ? `${TEAM_NAMES[s.winTeam]} wins!` : 'Game over'}</div><div>${s.winner.map(who).join(' & ')}</div>`
    : `<div class="sq-turn">${who(s.current)}'s turn</div><div class="sq-note">${s.need === 2 ? 'First team to 2 sequences wins.' : 'First team to make a sequence wins.'}</div>`;
  el.innerHTML = `<div class="sq">
    ${boardHtml(s)}
    <div class="sq-side">
      ${head}
      ${teamsHtml(s, players)}
      ${lastHtml}
      <div class="sq-note">Two-eyed Jacks (♦ ♣) go anywhere. One-eyed Jacks (♥ ♠) remove a chip. Corners count for everyone. ${s.deckLeft} cards left in the deck.</div>
      ${over ? '<button class="btn btn-primary btn-big" id="sq-again">Play again</button>' : ''}
    </div></div>`;
  // Size the board to the TV's height.
  const size = Math.max(360, Math.min(640, innerHeight - 150));
  el.querySelector('.sq-board').style.setProperty('--sq-size', `${size}px`);
  el.querySelector('#sq-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
