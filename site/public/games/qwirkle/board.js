// TV view for Qwirkle.
import { esc, nameOf } from '../../js/ui.js';
import { qwStyles, boardHtml, scoresHtml, lastLine } from './shared.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  qwStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const over = s.phase === 'over';
  const head = over
    ? `<div class="qw-turn">${s.winner.map((id) => esc(nameOf(id, players))).join(' & ')} win${s.winner.length > 1 ? '' : 's'}!</div>`
    : `<div class="qw-turn">${esc(nameOf(s.current, players))}'s turn</div>`;
  el.innerHTML = `<div class="qw"><div class="qw-felt"></div><div class="qw-side">${head}
    <div class="qw-note">${esc(lastLine(s, players)) || 'Make lines that share a color or a shape. Six in a line is a Qwirkle: +6!'}</div>
    ${scoresHtml(s, players)}
    <div class="qw-note">${s.bagLeft} tiles left in the bag.</div>
    ${over ? '<button class="btn btn-primary btn-big" id="qw-again">Play again</button>' : ''}</div></div>`;
  const felt = el.querySelector('.qw-felt');
  const r = felt.getBoundingClientRect();
  const probe = boardHtml(s.cells, { minCols: 9, minRows: 7 });
  const cell = Math.max(14, Math.min(64, Math.floor(Math.min((r.width - 20) / probe.cols, (r.height - 20) / probe.rows))));
  const b = boardHtml(s.cells, { minCols: 9, minRows: 7, cell, last: s.last });
  felt.innerHTML = b.html;
  felt.style.setProperty('--qc', `${cell}px`);
  el.querySelector('#qw-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
