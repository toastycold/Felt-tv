// TV view for Greedy: the dice tray, this turn's points, and everyone's totals.
import { nameOf } from '../../js/ui.js';
import { grStyles, die, setupHtml, wireSetup, lastLine, colorOf, esc, SCORING } from './shared.js';

let seenRoll = -1;
export function renderBoard(el, { state: s, players, sendAction }) {
  grStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  if (s.phase === 'setup') { el.innerHTML = setupHtml(s, true); wireSetup(el, sendAction); return; }
  const name = (id) => esc(nameOf(id, players));
  const rolling = s.rollN !== seenRoll && s.dice.length; if (s.dice.length) seenRoll = s.rollN;
  const c = s.phase === 'play' ? colorOf(s, s.current) : '#888';
  const seats = [...s.seats].sort((a, b) => (s.phase === 'over' ? s.totals[b] - s.totals[a] : 0)).map((id) => `<div class="gr-seat ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}" style="--c:${colorOf(s, id)}"><span>${name(id)}</span><b>${s.totals[id].toLocaleString()}</b><span class="gr-bar"><i style="width:${Math.min(100, s.totals[id] / s.target * 100)}%"></i></span></div>`).join('');
  let main;
  if (s.phase === 'over') main = `<div class="gr-turn">${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 🎉</div><div><button class="btn btn-primary btn-big" data-again>Play again</button></div>`;
  else main = `<div class="gr-turn">${name(s.current)}'s turn${s.endsAt != null ? ' <small>(last turns!)</small>' : ''}</div>
    <div class="gr-tray" style="--c:${c}">${s.dice.map((v, i) => die(v, { cls: rolling ? 'roll' : '', d: i })).join('') || `<span class="gr-note">${s.left === 6 && s.turnPts ? 'Hot dice! Rolling all six again…' : 'Waiting for a roll…'}</span>`}</div>
    <div class="gr-kept" style="--c:${c}">${s.kept.map((v) => die(v)).join('')}</div>
    <div class="gr-big">${s.farkle ? 'FARKLE! 💥' : `This turn: ${s.turnPts.toLocaleString()}`}</div>
    <p class="gr-note">${esc(lastLine(s, (x) => nameOf(x, players)))}</p><p class="gr-note gr-score-help">${SCORING}</p>`;
  el.innerHTML = `<div class="gr-tv"><div class="gr-main">${main}</div><div class="gr-side"><div class="gr-note">First to ${s.target.toLocaleString()}${s.entry ? ' · 500 to get on the board' : ''}</div><div class="gr-seats">${seats}</div></div></div>`;
  el.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:play-again'));
}
