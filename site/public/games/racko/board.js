// TV view for Racko: the deck and discard pile, whose turn, scores. Racks stay secret until the round ends.
import { nameOf } from '../../js/ui.js';
import { rkStyles, rcard, rackHtml, setupHtml, wireSetup, lastLine, esc } from './shared.js';
import { inOrder } from './rules.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  rkStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  if (s.phase === 'setup') { el.innerHTML = setupHtml(s, true); wireSetup(el, sendAction); return; }
  const name = (id) => esc(nameOf(id, players));
  const scores = [...s.seats].sort((a, b) => (s.phase === 'play' ? 0 : s.totals[b] - s.totals[a])).map((id) => `<div class="rk-score ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)}${s.phase !== 'play' ? ` <small>+${s.roundPts[id]}</small>` : ''}</span><b>${s.totals[id]}</b></div>`).join('');
  let main;
  if (s.phase === 'play') {
    const top = s.discard[s.discard.length - 1];
    main = `<div class="rk-big" style="font-size:1.8rem">${name(s.current)}'s turn</div>
      <div class="rk-piles"><div>${rcard(null, s.max)}<span>Deck · ${s.deckLeft}</span></div><div>${s.from ? (s.from === 'discard' ? rcard(s.drawn, s.max, { cls: 'sel' }) : rcard(null, s.max, { cls: 'sel' })) : ''}${s.from ? `<span>${s.from === 'deck' ? 'Drew from the deck' : 'Took it'}</span>` : ''}</div><div>${top != null ? rcard(top, s.max) : ''}<span>Discard</span></div></div>
      <p class="rk-note">${esc(lastLine(s, (x) => nameOf(x, players)))}</p><p class="rk-note">Cards 1 to ${s.max}. First to ${s.target}. Rack-O = 75 points; everyone else gets 5 per card in order from the front.</p>`;
  } else {
    main = `<div class="rk-big" style="font-size:1.8rem">${s.phase === 'over' ? `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 🎉` : `${name(s.roundOut)} called RACK-O!`}</div>
      <div class="rk-racks" style="--cols:${s.seats.length}">${s.seats.map((id) => `<div><h3>${name(id)}</h3>${rackHtml(s.racks[id], s.max, { good: inOrder(s.racks[id]) })}</div>`).join('')}</div>
      <button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>`;
  }
  el.innerHTML = `<div class="rk-tv"><div class="rk-main">${main}</div><div class="rk-side"><div class="rk-scores">${scores}</div></div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
