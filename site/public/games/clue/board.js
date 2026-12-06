// TV view for Clue: the mansion map with pawns and weapons, the dice, and the latest suggestion.
import { esc, nameOf } from '../../js/ui.js';
import { ROOMS, WEAPONS, SUSPECTS, PASSAGES, NAME } from './cards.js';
import { cardHtml, backHtml, pawnHtml, weaponIcon, dieHtml, clueStyles, artSrc } from './shared.js';

let lastRoll = 0;

export function renderBoard(el, { state: s, players, sendAction }) {
  clueStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  const cur = s.seats[s.turn];
  const curSus = s.as[cur];
  const who = Object.fromEntries(Object.entries(s.as).map(([id, sid]) => [sid, id]));

  const rooms = ROOMS.map((r) => {
    const pawns = SUSPECTS.filter((x) => s.pos[x.id]?.room === r.id).map((x) => pawnHtml(x.id, x.id === curSus && s.phase === 'play' ? 'now' : '')).join('');
    const weaps = WEAPONS.filter((w) => s.weapons[w.id] === r.id).map((w) => weaponIcon(w.id)).join('');
    return `<div class="cl-room ${s.pos[curSus]?.room === r.id ? 'here' : ''}" style="grid-row:${r.r + 1}${r.span ? ` / span ${r.span}` : ''};grid-column:${r.c + 1};background-image:url(${artSrc(r.id)})">
      <div class="nm">${esc(r.name)}</div>${PASSAGES[r.id] ? `<div class="pass" title="Secret passage to the ${NAME[PASSAGES[r.id]]}">🚪↗</div>` : ''}
      <div class="tok">${pawns}${weaps}</div></div>`;
  }).join('');

  // Suspects out in the hallways.
  const hall = SUSPECTS.filter((x) => !s.pos[x.id]?.room).map((x) => {
    const p = s.pos[x.id], near = p.near ? `→ ${NAME[p.near]} (${p.hall[p.near]})` : 'start';
    return who[x.id] ? `<span>${pawnHtml(x.id, x.id === curSus ? 'now' : '')} <small>${esc(near)}</small></span>` : '';
  }).join('');
  const fresh = s.rollN !== lastRoll; lastRoll = s.rollN;
  const dice = s.dice ? `<div class="cl-dice">${dieHtml(s.dice[0], fresh ? 'roll' : '')}${dieHtml(s.dice[1], fresh ? 'roll' : '')}</div>` : '';

  const STEP = { move: 'rolling', walk: 'choosing where to walk', suggest: 'making a suggestion', show: '', after: 'finishing their turn' };
  let banner;
  if (s.phase === 'over') banner = s.winner ? `🔎 ${name(s.winner)} solved the case!` : 'The culprit got away!';
  else if (s.step === 'show') banner = `${name(s.suggestion.shower)} is choosing a card to show ${name(s.suggestion.by)}…`;
  else banner = `${name(cur)}'s turn <small style="opacity:.7">· ${STEP[s.step]}</small>`;

  const g = s.suggestion;
  const sugg = g && !g.old ? `<div class="cl-sugg"><p>${name(g.by)} suggests…</p>
      <div class="row">${cardHtml(g.suspect)}${cardHtml(g.weapon)}${cardHtml(g.room)}</div>
      <p>${g.shower === '' ? 'Nobody could show a card! 😮' : g.card ? `${name(g.shower)} showed ${name(g.by)} a card 🤫` : g.shower ? `Waiting for ${name(g.shower)}…` : ''}</p></div>` : '';

  const list = s.seats.map((id, i) => `<div class="${i === s.turn && s.phase === 'play' ? 'now' : ''} ${s.out.includes(id) ? 'out' : ''}">${pawnHtml(s.as[id])}${name(id)}<small>${esc(NAME[s.as[id]])} · ${s.counts?.[id] ?? 0} cards</small></div>`).join('');
  const faceUp = s.faceUp.length ? `<div class="cl-faceup">Everyone can see: ${s.faceUp.map((c) => cardHtml(c, { small: true })).join('')}</div>` : '';

  let reveal = '';
  if (s.phase === 'over' && s.answer) {
    reveal = `<div class="cl-reveal"><div><div class="display-l">${s.winner ? `${name(s.winner)} solved it!` : 'Nobody solved it!'}</div>
      <p class="lede">It was ${esc(NAME[s.answer.suspect])} with the ${esc(NAME[s.answer.weapon])} in the ${esc(NAME[s.answer.room])}.</p>
      <div class="row">${cardHtml(s.answer.suspect)}${cardHtml(s.answer.weapon)}${cardHtml(s.answer.room)}</div>
      <button class="btn btn-primary btn-big" id="cl-again">Play again</button></div></div>`;
  }

  el.innerHTML = `<div class="cl cl-tv">
    <div class="cl-map">${rooms}<div class="cl-mid"><div class="cl-env3">${backHtml()}${backHtml()}${backHtml()}</div><div class="cl-envlbl">The envelope</div>${dice}<div class="cl-hall">${hall}</div></div></div>
    <div class="cl-side">
      <div class="cl-banner">${banner}</div>
      ${sugg}
      <div class="cl-players">${list}</div>
      ${faceUp}
      <ul class="cl-log">${s.log.slice(0, sugg ? 3 : 5).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      ${s.phase === 'play' ? '<button class="btn btn-ghost small" id="cl-skip">Skip</button>' : ''}
    </div>${reveal}</div>`;
  el.querySelector('#cl-again')?.addEventListener('click', () => sendAction('game:again'));
  const skip = el.querySelector('#cl-skip');
  if (skip) skip.onclick = () => {
    if (skip.dataset.armed) { sendAction('game:skip'); return; }
    skip.dataset.armed = '1'; skip.textContent = s.step === 'show' ? `Press again to show a card for ${nameOf(g.shower, players)}` : `Press again to skip ${nameOf(cur, players)}`;
    setTimeout(() => { if (skip.isConnected) { delete skip.dataset.armed; skip.textContent = 'Skip'; } }, 4000);
  };
}
