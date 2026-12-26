// TV view for Azul: factories and the middle, plus everyone's board.
import { nameOf } from '../../js/ui.js';
import { azStyles, atile, boardHtml, esc } from './shared.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  azStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  if (s.phase === 'setup') {
    el.innerHTML = `<div style="text-align:center;display:grid;gap:.8rem;justify-items:center"><h2 style="margin:0;font:900 3rem var(--display)">Azul</h2>
      <p class="az-note" style="font-size:1.2rem;max-width:44rem">Take tiles from the factories, fill your pattern lines, and tile your wall. A finished horizontal row ends the game.</p>
      <button class="btn btn-primary btn-big" data-begin data-tv-primary>Start</button></div>`;
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  const facs = s.factories.map((f) => `<div class="az-fac ${f.length ? "" : "az-done"}">${[0, 1, 2, 3].map((k) => atile(f[k] ?? -1)).join('')}</div>`).join('');
  const center = `<div class="az-center">${s.center.length ? [...s.center].sort((a, b) => (a === 'F' ? -1 : b === 'F' ? 1 : a - b)).map((t) => atile(t)).join('') : '<small class="az-note">The middle is empty</small>'}</div>`;
  let head = '';
  if (s.phase === 'play') head = `<div class="az-big" style="font-size:1.6rem">Round ${s.round} · ${name(s.current)}'s turn</div>`;
  else head = `<div class="az-big" style="font-size:1.7rem">${s.phase === 'over' ? `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 🎉` : `Round ${s.round} scored`}</div><button class="btn btn-primary btn-big" data-next data-tv-primary>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>`;
  const tallyLine = (id) => { const t = s.tally?.[id]; if (!t) return ''; return `<small>+${t.pts} wall${t.floor ? ` · ${t.floor} floor` : ''}${t.bonus ? ` · +${t.bonus.pts} bonus` : ''}</small>`; };
  const ps = s.seats.map((id) => `<div class="az-pcard ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><div class="az-pname"><span>${name(id)} ${tallyLine(id)}</span><b>${s.scores[id]}</b></div>${boardHtml(s.boards[id], { fresh: s.tally?.[id]?.placed || [] })}</div>`).join('');
  el.innerHTML = `<div class="az-tv"><div class="az-mid">${head}<div class="az-facs">${facs}</div>${center}<p class="az-note" style="font-size:.85rem">Bonuses at the end: row +2 · column +7 · all five of a color +10</p></div><div class="az-players" style="${s.seats.length <= 2 ? 'grid-template-columns:1fr;--az:clamp(1.3rem,4.2vh,2.2rem)' : ''}">${ps}</div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
