// TV view for Monopoly Deal: everyone's bank and properties, the deck and discard, and what's happening.
import { esc, nameOf } from '../../js/ui.js';
import { cardHtml, tableHtml, bankLine, dealStyles, PLAYER_COLORS } from './shared.js';
import { PLAYS, SETS_TO_WIN, fullColors } from './engine.js';

export function pendingText(s, players) {
  const pd = s.pending;
  if (!pd) return '';
  const waiting = Object.entries(pd.targets).filter(([, t]) => t.stage !== 'done');
  const parts = waiting.map(([id, t]) => t.stage === 'counter' ? `${esc(nameOf(pd.actor, players))} deciding on ${esc(nameOf(id, players))}'s Just Say No`
    : t.stage === 'pay' ? `${esc(nameOf(id, players))} paying $${pd.amount}M` : `${esc(nameOf(id, players))} deciding`);
  return parts.length ? `Waiting: ${parts.join(' · ')}` : '';
}

export function renderBoard(el, { state: s, players, sendAction }) {
  dealStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const cur = s.seats[s.turn];
  const banner = s.phase === 'over'
    ? `<div class="md-banner">🏆 ${esc(nameOf(s.winner, players))} wins with ${SETS_TO_WIN} full sets! <button class="btn btn-primary" id="md-again" style="margin-left:1rem">Play again</button></div>`
    : `<div class="md-banner">${esc(nameOf(cur, players))}'s turn · ${s.phase === 'discard' ? 'discarding down to 7' : `${Math.max(0, PLAYS - s.plays)} play${PLAYS - s.plays === 1 ? '' : 's'} left`}</div>`;
  const compact = s.seats.length >= 4;
  el.innerHTML = `<div class="md">${banner}<div class="md-tv">
    <div class="md-players">${s.seats.map((id) => {
      const pl = s.players[id];
      return `<div class="md-pl ${id === cur && s.phase !== 'over' ? 'now' : ''}">
        <h4 style="background:${PLAYER_COLORS[s.seats.indexOf(id) % PLAYER_COLORS.length]};margin:-.5rem -.7rem .4rem;padding:.35rem .7rem;border-radius:9px 9px 0 0"><span>${esc(nameOf(id, players))}</span><span class="small">${bankLine(pl)} · ✋ ${pl.hand} · ${fullColors(pl).size}/${SETS_TO_WIN} sets</span></h4>
        ${tableHtml(pl, { compact })}</div>`;
    }).join('')}</div>
    <div class="md-side">
      <div class="md-piles"><div class="md-deck">${s.deck} left</div>${s.discardTop ? cardHtml(s.discardTop) : '<div class="md-card" style="opacity:.3">Discard</div>'}</div>
      ${s.pending ? `<div class="md-wait">${pendingText(s, players)}</div>` : ''}
      <ul class="md-log">${s.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      <p class="small muted">First to ${SETS_TO_WIN} full property sets of different colors wins. Up to 3 plays a turn.</p>
      ${s.phase !== 'over' ? '<button class="btn btn-ghost small" id="md-skip">Move things along</button>' : ''}
    </div></div></div>`;
  el.querySelector('#md-again')?.addEventListener('click', () => sendAction('game:play-again'));
  const skip = el.querySelector('#md-skip');
  if (skip) skip.onclick = () => {
    // Asks on the page (TV apps handle pop-ups badly): press twice within 4 seconds.
    if (skip.dataset.armed) { sendAction('game:skip'); return; }
    skip.dataset.armed = '1';
    skip.textContent = s.pending ? 'Press again: anyone still deciding accepts and pays' : `Press again to skip ${nameOf(cur, players)}'s turn`;
    setTimeout(() => { if (skip.isConnected) { delete skip.dataset.armed; skip.textContent = 'Move things along'; } }, 4000);
  };
}
