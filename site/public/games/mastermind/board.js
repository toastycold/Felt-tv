// TV view for Mastermind: everyone's board side by side. During the round only the feedback pegs show.
import { nameOf } from '../../js/ui.js';
import { mmStyles, peg, fbHtml, setupHtml, wireSetup, scoresHtml, esc } from './shared.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  mmStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  if (s.phase === 'setup') { el.innerHTML = setupHtml(s, true); wireSetup(el, sendAction); return; }
  const name = (id) => esc(nameOf(id, players));
  const reveal = s.reveal;
  const cols = Math.min(s.seats.length, s.seats.length > 6 ? 4 : 3);
  const boards = s.seats.map((id) => {
    const rows = s.boards[id] || [], d = s.done[id];
    const lines = Array.from({ length: s.max }, (_, i) => {
      const fb = rows[i], g = reveal?.guesses?.[id]?.[i]?.g;
      return `<div class="mm-line" style="--ps:${s.seats.length > 3 ? '.9rem' : '1.15rem'};--fs:${s.seats.length > 3 ? '.42rem' : '.5rem'}"><span class="pegs">${fb ? (g ? g.map((c) => peg(c)).join('') : Array.from({ length: s.len }, () => peg(-1, 'hole')).join('')) : ''}</span>${fb ? fbHtml(fb, s.len) : ''}</div>`;
    }).join('');
    return `<div class="mm-board ${d ? 'done' : ''}"><h3><span>${name(id)}</span><small>${d ? (d.solved ? `✓ in ${d.n}` : '✗') : `${rows.length} guess${rows.length === 1 ? '' : 'es'}`}</small></h3>${lines}</div>`;
  }).join('');
  let side;
  if (s.phase === 'play') {
    const done = s.seats.filter((id) => s.done[id]).length;
    side = `<div class="mm-turn">Crack the code!</div><div class="mm-secret">${Array.from({ length: s.len }, () => peg(-1, 'hole')).join('')}</div>
      <p class="mm-note">Round ${s.round} of ${s.rounds}. ${s.len} pegs, ${s.colors} colors${s.dupes ? ', repeats allowed' : ''}. ⚫ right color in the right spot, ⚪ right color in the wrong spot.</p>
      <p class="mm-note">${done} of ${s.seats.length} done</p>${done ? '<button class="btn btn-ghost" data-end>Stop waiting</button>' : ''}`;
  } else {
    side = `<div class="mm-turn">${s.phase === 'over' ? `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}!` : `Round ${s.round} of ${s.rounds}`}</div>
      <div class="mm-secret" style="--ps:2rem">${reveal.code.map((c) => peg(c)).join('')}</div>${scoresHtml(s, name)}
      <p class="mm-note">Points are guesses used. Lowest total wins.</p><button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>`;
  }
  el.innerHTML = `<div class="mm-tv"><div class="mm-boards" style="--cols:${cols}">${boards}</div><div class="mm-side">${side}</div></div>`;
  el.querySelector('[data-end]')?.addEventListener('click', () => sendAction('game:end-round'));
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
