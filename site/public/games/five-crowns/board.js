// TV view for Five Crowns: the round, the wild card, the piles, and everyone's score.
import { nameOf } from '../../js/ui.js';
import { fcStyles, fcard, laidHtml, esc, rankName } from './shared.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  fcStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  if (s.phase === 'setup') {
    el.innerHTML = `<div style="text-align:center;display:grid;gap:.8rem;justify-items:center"><h2 style="margin:0;font:900 3rem var(--display)">Five Crowns</h2>
      <p class="fc-note" style="font-size:1.2rem;max-width:44rem">Round 1 deals 3 cards and 3s are wild. Each round deals one more card, up to 13 cards with Kings wild. Lay your whole hand into books and runs to go out. Lowest score wins.</p>
      <div class="fc-pick"><button class="btn btn-ghost ${!s.short ? 'on' : ''}" data-short="0">All 11 rounds</button><button class="btn btn-ghost ${s.short ? 'on' : ''}" data-short="1">Short game (5 rounds)</button></div>
      <button class="btn btn-primary btn-big" data-begin data-tv-primary>Start</button></div>`;
    el.querySelectorAll('[data-short]').forEach((b) => (b.onclick = () => sendAction('game:set', { short: b.dataset.short === '1' })));
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  const order = s.phase === 'over' ? [...s.seats].sort((a, b) => s.scores[a] - s.scores[b]) : s.seats;
  const seats = order.map((id) => `<div class="fc-seat ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)}<br><small>${s.phase === 'play' ? `${s.handCounts[id]} cards${id === s.outBy ? ' · went out!' : s.outBy && s.finalLeft.includes(id) ? ' · last turn' : ''}` : `+${s.roundPts[id]}`}</small></span><b>${s.scores[id]}</b></div>`).join('');
  const wild = `<span class="fc-wild">Round ${s.round} of ${s.lastRound} · ${s.round + 2} cards · <span style="color:var(--gold)">${rankName(s.wild)}s are wild</span></span>`;
  let main;
  if (s.phase === 'play') {
    const top = s.discard[s.discard.length - 1];
    main = `${wild}<div class="fc-big" style="font-size:1.8rem">${s.outBy ? `${name(s.outBy)} went out! Last turns: ${name(s.current)}` : `${name(s.current)}'s turn`}</div>
      <div class="fc-piles"><div>${fcard(null)}<span>Deck · ${s.deckLeft}</span></div><div>${top != null ? fcard(top, { wr: s.wild }) : ''}<span>Discard</span></div></div>`;
  } else {
    main = `${wild}<div class="fc-big" style="font-size:1.8rem">${s.phase === 'over' ? `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 👑` : `${name(s.outBy)} went out`}</div>
      ${s.seats.map((id) => `<div class="fc-rev"><b>${name(id)}</b>${laidHtml(s.reveal[id], s.wild)}<b>+${s.roundPts[id]}</b></div>`).join('')}
      <button class="btn btn-primary btn-big" data-next data-tv-primary>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>`;
  }
  el.innerHTML = `<div class="fc-tv"><div class="fc-main">${main}</div><div class="fc-side">${seats}<p class="fc-note">Cards that don't fit count: face value, J 11, Q 12, K 13, wild rank 20, Joker 50.</p></div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
