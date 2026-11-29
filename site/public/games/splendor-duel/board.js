// TV view for Splendor Duel: the token board, the card pyramid, royal cards and both players.
import { esc, nameOf } from '../../js/ui.js';
import { boardHtml, cardHtml, deckHtml, royalHtml, panelHtml, duelStyles, RPS, scrollIcon } from './shared.js';
import { WIN } from './engine.js';

const WHY = { points: `${WIN.points} points`, crowns: `${WIN.crowns} crowns`, color: `${WIN.color} points in one color` };
const STEP = { pick: 'taking a matching token', steal: 'taking a token from their opponent', royal: 'picking a royal card', discard: 'putting tokens back' };

export function renderBoard(el, { state: s, players, sendAction }) {
  duelStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  if (s.phase === 'rps') {
    const r = s.rps, show = r.show;
    const hand = (id) => (show ? `<div class="hand ${r.winner === id ? 'won' : ''}">${RPS[show[id]]}</div>` : `<div class="hand ${r.in.includes(id) ? '' : 'wait'}">${r.in.includes(id) ? '✔️' : '🤔'}</div>`);
    const line = !show ? 'Pick on your phones! The winner goes first, and the loser gets a privilege.'
      : r.winner ? `${esc(nameOf(r.winner, players))} wins and goes first!` : "It's a tie. Go again!";
    el.innerHTML = `<div class="sd sd-rps"><div class="display-l">Rock, paper, scissors${r.ties ? ` (round ${r.ties + 1})` : ''}</div>
      <div class="sd-rps-duel"><div class="who">${hand(s.seats[0])}${esc(nameOf(s.seats[0], players))}</div><div class="vs">vs</div><div class="who">${hand(s.seats[1])}${esc(nameOf(s.seats[1], players))}</div></div>
      <p class="lede">${line}</p></div>`;
    return;
  }
  const cur = s.seats[s.turn];
  const banner = s.phase === 'over'
    ? `<div class="sd-banner">🏆 ${esc(nameOf(s.winner, players))} wins with ${WHY[s.winBy] || 'the most points'}! <button class="btn btn-primary" id="sd-again">Play again</button></div>`
    : `<div class="sd-banner">${esc(nameOf(cur, players))}'s turn${STEP[s.phase] ? ` · ${STEP[s.phase]}` : ''}</div>`;

  el.innerHTML = `<div class="sd">${banner}
    <div class="sd-table">
      <div>
        ${boardHtml(s.board)}
        <p class="sd-scrolls center">${scrollIcon()} ${s.scrolls} privilege${s.scrolls === 1 ? '' : 's'} left · 👜 ${s.bag} in the bag</p>
        <div class="sd-royals">${s.royals.map((r) => royalHtml(r)).join('')}</div>
        <p class="sd-win">Win with ${WIN.points} points, ${WIN.crowns} crowns, or ${WIN.color} points in one color. Royal cards come at 3 and 6 crowns.</p>
      </div>
      <div class="sd-pyr">${[3, 2, 1].map((t) => `<div class="sd-pyr-row">${deckHtml(t, s.decks[t])}${s.pyramid[t].map((c) => cardHtml(c)).join('')}</div>`).join('')}</div>
      <div>
        ${s.seats.map((id, i) => panelHtml(s.players[id], { name: esc(nameOf(id, players)), now: i === s.turn && s.phase !== 'over' })).join('<div style="height:.5rem"></div>')}
        <ul class="sd-log">${s.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        ${s.phase !== 'over' ? '<button class="btn btn-ghost small" id="sd-skip">Skip this turn</button>' : ''}
      </div>
    </div></div>`;
  el.querySelector('#sd-again')?.addEventListener('click', () => sendAction('game:play-again'));
  const skip = el.querySelector('#sd-skip');
  if (skip) skip.onclick = () => {
    // Ask on the page (TV apps handle pop-up dialogs badly): second press within 4 seconds skips.
    if (skip.dataset.armed) { sendAction('game:skip'); return; }
    skip.dataset.armed = '1'; skip.textContent = `Press again to skip ${nameOf(cur, players)}`;
    setTimeout(() => { if (skip.isConnected) { delete skip.dataset.armed; skip.textContent = 'Skip this turn'; } }, 4000);
  };
}
