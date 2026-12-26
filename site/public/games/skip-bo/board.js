// TV view for Skip-Bo: the four building piles, and everyone's stockpile and discard piles.
import { nameOf } from '../../js/ui.js';
import { skStyles, buildHtml, areaHtml, setupHtml, wireSetup, esc } from './shared.js';

let seen = -1;
export function renderBoard(el, { state: s, players, sendAction }) {
  skStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  if (s.phase === 'setup') { el.innerHTML = setupHtml(s, true); wireSetup(el, sendAction); return; }
  const name = (id) => esc(nameOf(id, players));
  const hot = s.last?.kind === 'play' && s.last.n !== seen ? s.last.to : null; seen = s.last?.n ?? -1;
  const head = s.phase === 'over' ? `<div class="sk-big" style="font-size:2rem">${s.winner.map(name).join(' & ')} wins! 🎉</div><button class="btn btn-primary btn-big" data-again>Play again</button>`
    : `<div class="sk-big">${name(s.current)}'s turn</div>`;
  const cols = s.seats.length <= 2 ? 2 : s.seats.length <= 4 ? 2 : 3;
  el.innerHTML = `<div class="sk-tv"><div class="sk-center">${head}${buildHtml(s, { hot })}<p class="sk-note">${s.deckLeft} cards in the draw pile</p></div>
    <div class="sk-players" style="--cols:${cols}">${s.seats.map((id) => `<div class="sk-p ${id === s.current ? 'now' : ''}"><h3>${name(id)} <small>· ${s.handCounts[id]} in hand</small></h3>${areaHtml(s, id)}</div>`).join('')}</div></div>`;
  el.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:play-again'));
}
