// TV view for Phase 10: laid-down phases, the discard pile, everyone's phase and score.
import { nameOf } from '../../js/ui.js';
import { p10Styles, pcard, groupsHtml, PHASE_LIST, esc, phaseName } from './shared.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  p10Styles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  if (s.phase === 'setup') {
    el.innerHTML = `<div style="text-align:center;display:grid;gap:.6rem;justify-items:center"><h2 style="margin:0;font:900 3rem var(--display)">Phase 10</h2><p class="p10-note">Make all ten phases, in order. Everyone gets 10 cards.</p><ol class="p10-list" style="font-size:1.15rem">${PHASE_LIST.map((x) => `<li>${x.replace(/^\d+\. /, '')}</li>`).join('')}</ol><button class="btn btn-primary btn-big" data-begin>Start</button></div>`;
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  const seats = [...s.seats].sort((a, b) => (s.phase === 'over' ? s.phases[b] - s.phases[a] || s.scores[a] - s.scores[b] : 0)).map((id) => `<div class="p10-seat ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)}<br><small>${s.phase === 'play' ? `${s.handCounts[id]} cards${s.skipped?.[id] ? ' · skipped next' : ''}` : `+${s.roundPts[id]}`}</small></span><span class="ph ${s.made?.[id] ? 'made' : ''}">Phase ${Math.min(10, s.phases[id] + 1)}</span><b>${s.scores[id]}</b></div>`).join('');
  let head;
  if (s.phase === 'play') {
    const top = s.discard[s.discard.length - 1];
    head = `<div class="p10-big" style="font-size:1.6rem">${name(s.current)}'s turn · on phase ${s.phases[s.current] + 1}: ${phaseName(s.phases[s.current])}</div>
      <div class="p10-piles"><div>${pcard(null)}<span>Deck · ${s.deckLeft}</span></div><div>${top != null ? pcard(top) : ''}<span>Discard</span></div></div>`;
  } else {
    head = `<div class="p10-big" style="font-size:1.8rem">${s.phase === 'over' ? `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 🎉` : `${name(s.wentOut)} went out! Hand ${s.hand} is over.`}</div>
      <div><button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next hand'}</button></div>`;
  }
  el.innerHTML = `<div class="p10-tv"><div class="p10-main">${head}${groupsHtml(s, name, { hot: s.last?.kind === 'hit' ? s.last.group : -1 })}</div><div class="p10-side">${seats}<p class="p10-note">Cards left at the end: 1-9 = 5, 10-12 = 10, Skip = 15, Wild = 25.</p></div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
