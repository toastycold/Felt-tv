// TV view for The Bears and the Bees.
import { esc, nameOf } from '../../js/ui.js';
import { bbStyles, hiveSvg, lastLine, setupHtml, wireSetup, rulesLine } from './shared.js';
import { OPTS } from './engine.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  bbStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  if (s.phase === 'setup') { el.innerHTML = setupHtml(s, OPTS, true); wireSetup(el, sendAction); return; }
  const ROUNDS = s.rounds || 3;
  const name = (id) => esc(nameOf(id, players));
  const between = s.phase === 'roundover' || s.phase === 'over';
  let head;
  if (s.phase === 'over') head = `<div class="bb-turn">${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}!</div><div class="bb-note">${ROUNDS === 1 ? 'First one out wins.' : `Lowest score after ${ROUNDS} rounds wins.`}</div>`;
  else if (s.phase === 'roundover') head = `<div class="bb-turn">${s.roundOut ? `${name(s.roundOut)} went out!` : 'Nobody can play.'}</div><div class="bb-note">Round ${s.round} of ${ROUNDS} is over. Cards left in your hand cost points.</div>`;
  else head = `<div class="bb-turn">${name(s.current)}'s turn${s.bonusN > 1 ? `: ${s.bonusN} bonus plays` : s.bonusN ? ': bonus play!' : s.played && s.connAvail ? ': connected play?' : ''}</div><div class="bb-note">${esc(lastLine(s, (id) => nameOf(id, players))) || 'Touch 2 or more cards with every side matching. Honey matches anything.'}</div>`;
  const ids = between ? [...s.seats].sort((a, b) => s.totals[a] - s.totals[b]) : s.seats;
  const rows = ids.map((id) => `<div class="bb-row ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><div><b>${name(id)}</b>
    <small>${between ? `+${s.roundPts[id] || 0} this round` : `${s.handCounts?.[id] ?? 0} cards`}</small></div><span class="bb-n">${s.totals[id] || 0}</span></div>`).join('');
  el.innerHTML = `<div class="bb"><div class="bb-felt">${hiveSvg(s.cells, { last: s.last })}</div><div class="bb-side">${head}${rows}
    <div class="bb-note">Round ${s.round} of ${ROUNDS} · ${s.deckLeft} cards in the deck. Lowest total wins. Honeycomb 5, Drone/Worker/Flower 10, Bear 15. ${esc(rulesLine(s, OPTS))}</div>
    ${between ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
