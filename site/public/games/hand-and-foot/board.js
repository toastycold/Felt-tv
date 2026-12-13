// TV view for Hand and Foot.
import { esc, nameOf } from '../../js/ui.js';
import { handFootStyles, cardHtml, backHtml, pileHtml, booksHtml, teamName, TEAM_COLORS } from './shared.js';
import { CLEAN_BONUS, DIRTY_BONUS, OUT_BONUS } from './rules.js';

export function resultsHtml(s, players) {
  const last = s.roundScores[s.roundScores.length - 1] || [];
  const rows = last.map((r, t) => `<tr><td><i class="hf-dot" style="background:${TEAM_COLORS[t]}"></i> ${teamName(s, t, players)}</td>
    <td>${r.books}</td><td>${r.cards}</td><td>${r.minus}</td><td>${r.out || ''}</td><td class="tot">${r.total > 0 ? '+' : ''}${r.total}</td><td class="tot">${s.scores[t]}</td></tr>`).join('');
  return `<table class="hf-res"><tr><th></th><th>Piles</th><th>Cards</th><th>Left in hand</th><th>Out</th><th>Round</th><th>Total</th></tr>${rows}</table>`;
}

export function renderBoard(el, { state: s, players, sendAction }) {
  handFootStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const who = (id) => esc(nameOf(id, players));
  const top = s.discard[s.discard.length - 1];
  const curTeam = s.teamOf[s.current];

  if (s.phase === 'roundover' || s.phase === 'over') {
    const end = s.phase === 'over';
    const winTeam = end ? s.teamOf[s.winner[0]] : -1;
    el.innerHTML = `<div class="hf" style="align-items:center;text-align:center">
      <div class="display-l">${end ? `${teamName(s, winTeam, players)} win${s.winner.length > 1 ? '' : 's'}!` : `Round ${s.round} done`}</div>
      <p>${s.outBy ? `${who(s.outBy)} went out (+${OUT_BONUS}).` : 'The deck ran out.'} Clean piles are ${CLEAN_BONUS}, dirty piles ${DIRTY_BONUS}.</p>
      ${resultsHtml(s, players)}
      <button class="btn btn-primary btn-big" id="hf-next">${end ? 'Play again' : `Round ${s.round + 1}: need ${[50, 90, 120, 150][s.round]}`}</button></div>`;
    el.querySelector('#hf-next').onclick = () => sendAction(end ? 'game:play-again' : 'game:next-round');
    return;
  }

  const teams = Array.from({ length: s.teams }, (_, t) => {
    const piles = s.piles[t];
    return `<div class="hf-team ${t === curTeam ? 'turn' : ''}" style="--tc:${TEAM_COLORS[t]}">
      <h3>${teamName(s, t, players)} ${booksHtml(piles)}<span class="sc">${s.scores[t]}</span></h3>
      ${piles.length ? `<div class="hf-piles">${piles.map((p, i) => pileHtml(p, i)).join('')}</div>`
        : `<div class="meta">${s.down[t] ? '' : `Hasn't laid down yet (needs ${s.minimum})`}</div>`}</div>`;
  }).join('');

  el.innerHTML = `<div class="hf">
    <div class="hf-top"><span>Round ${s.round + 1} of ${s.rounds}</span><span class="need">Need ${s.minimum} to lay down</span><span>${s.teamMode ? 'Teams' : 'Everyone for themselves'}</span></div>
    <div class="hf-mid">
      <div class="hf-teams" style="${s.teams > 2 ? 'grid-template-columns:1fr 1fr' : ''}">${teams}</div>
      <div class="hf-center">
        <div class="hf-stacks"><div>${backHtml(s.deckLeft)}<small>Draw 2</small></div>
          <div>${top ? cardHtml(top) : '<span class="hf-card back" style="opacity:.3"></span>'}<small>Discard · ${s.discard.length}</small></div></div>
        <div class="hf-who">${s.seats.map((id) => `<div class="${id === s.current ? 'turn' : ''}"><i class="hf-dot" style="background:${TEAM_COLORS[s.teamOf[id]]}"></i>${who(id)}
          <span class="f">${s.inFoot[id] ? `🦶 ${s.handCounts[id]}` : `✋ ${s.handCounts[id]} · 🦶 ${s.footCounts[id]}`}</span></div>`).join('')}</div>
        <ul class="hf-log">${s.log.slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      </div>
    </div>
    <div style="text-align:center;font-weight:800;font-family:var(--display);font-size:1.3rem">${who(s.current)}'s turn: ${s.step === 'draw' ? 'draw 2 or pick up' : 'play, then discard'}</div>
  </div>`;
}
