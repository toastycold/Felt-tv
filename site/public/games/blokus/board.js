// TV view for Blokus.
import { esc, nameOf } from '../../js/ui.js';
import { bkStyles, boardHtml, colorsHtml, pieceSvg } from './shared.js';
import { COLOR_NAMES, COLORS } from './rules.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  bkStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const over = s.phase === 'over';
  const head = over
    ? `<div class="bk-turn">${s.winner.map((id) => esc(nameOf(id, players))).join(' & ')} win${s.winner.length > 1 ? '' : 's'}!</div>`
    : `<div class="bk-turn">${esc(nameOf(s.current, players))}'s turn <span style="color:${COLORS[s.curColor]}">(${COLOR_NAMES[s.curColor]})</span></div>`;
  const tray = !over && s.curColor >= 0 ? `<div class="bk-tray-tv">${s.left[s.curColor].map((p) => `<span>${pieceSvg(p, s.curColor)}</span>`).join('')}</div>` : '';
  el.innerHTML = `<div class="bk">${boardHtml(s)}<div class="bk-side">${head}
    <div class="bk-note">Each new piece has to touch its own color at a corner, never along a side.</div>
    ${colorsHtml(s, players)}${tray}
    <div class="bk-note">Score: −1 for every square left. +15 for placing everything (+20 if the last piece was the single square).</div>
    ${over ? '<button class="btn btn-primary btn-big" id="bk-again">Play again</button>' : ''}</div></div>`;
  el.querySelector('.bk-board').style.setProperty('--bk', `${Math.max(360, Math.min(720, innerHeight - 150))}px`);
  el.querySelector('#bk-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
