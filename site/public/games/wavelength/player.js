// Phone view for Wavelength.
import { esc, nameOf, setHtmlKeepingInputs } from '../../js/ui.js';
import { dialSvg, wavelengthStyles, wireDrag } from './dial.js';
import { rating, scoreScale } from './board.js';

let draft = null; // { round, value } — where this phone's needle is, before the server catches up

export function renderPlayer(el, { state: s, priv = {}, me, players, sendAction }) {
  wavelengthStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  let html;

  if (s.phase === 'over') {
    html = `<div class="display-l">${s.score} points</div><p>${rating(s.score, s.history.length)}</p>
      ${scoreScale(s.score, s.history.length)}
      <p class="muted">Play again from the TV.</p>`;
  } else if (s.phase === 'clues') {
    const cards = priv.cards || [];
    if (s.written.includes(me)) {
      // Nothing secret stays on screen once your clues are in.
      html = `<div class="display-l">Clues sent!</div>
        <p class="muted">Waiting for ${players.length - s.written.length} more…</p>`;
    } else if (!cards.length) {
      html = '<div class="display-l">Everyone is writing clues…</div><p class="muted">You\'ll get cards next game.</p>';
    } else {
      html = `<div class="display-l">Your secret cards</div>
        <p class="muted">Only you can see these targets. Write a clue for each one.</p>
        <form id="wl-clue" class="stack">
          <div class="wl-pair">${cards.map((c, k) => `<div class="wl-card">
            <h3>Card ${k + 1}</h3>
            ${dialSvg({ spectrum: c.spectrum, target: c.target })}
            <input id="wl-clue-${k}" class="big-text-input" maxlength="60" placeholder="Clue for card ${k + 1}" autocomplete="off" required>
            ${priv.skipped ? '' : `<button type="button" class="btn btn-ghost wl-skip" data-k="${k}">Swap (once)</button>`}
          </div>`).join('')}</div>
          <button class="btn btn-primary btn-big">Send both clues</button>
        </form>
        ${priv.skipped ? '<p class="muted small">You already used your swap.</p>' : ''}`;
    }
  } else if (s.phase === 'guess' && me === s.psychic) {
    // No dial here: someone peeking at your phone would see where your target is.
    const locked = Object.values(s.guesses).filter((g) => g.locked).length;
    html = `<div class="wl-clue">${esc(s.clue)}</div>
      <div class="wl-ends-only"><span>${esc(s.spectrum[0])}</span><span>${esc(s.spectrum[1])}</span></div>
      <p>It's your clue! No hints now.</p>
      <p class="muted">${locked} locked in so far. Keep a straight face.</p>`;
  } else if (s.phase === 'guess') {
    const mine = s.guesses[me];
    if (!draft || draft.round !== s.round) draft = { round: s.round, value: mine?.value ?? 50 };
    if (mine && mine.locked) draft.value = mine.value;
    html = `<div class="wl-clue">${esc(s.clue)}</div>
      <p class="muted">${esc(nameOf(s.psychic, players))}'s clue. ${mine?.locked ? 'Locked in.' : 'Drag the needle to where you think it points.'}</p>
      ${dialSvg({ spectrum: s.spectrum, needle: draft.value, drag: !mine?.locked })}
      ${mine?.locked
        ? '<p>Waiting for the others…</p><button class="btn btn-ghost" id="wl-unlock">Change my guess</button>'
        : '<button class="btn btn-primary btn-big" id="wl-lock">Lock it in</button>'}`;
  } else {
    // reveal: keep your own needle up next to the team's
    const mine = s.guesses[me];
    html = `<div class="wl-clue">${esc(s.clue)}</div>
      ${dialSvg({ spectrum: s.spectrum, target: s.target, team: s.teamGuess, needle: mine ? mine.value : null })}
      <p class="wl-legend">${mine ? 'Black is your guess, <b class="wl-blue">blue</b> is the team\'s.' : '<b class="wl-blue">Blue</b> is the team\'s guess.'}</p>
      <div class="display-l">+${s.points}</div>
      <p class="muted">${s.next === me ? 'Your clue is next!' : s.next ? `${esc(nameOf(s.next, players))}'s clue is next.` : 'That was the last clue.'}</p>`;
  }

  setHtmlKeepingInputs(el, `<div class="wl">
    <div class="game-head"><span>Clue ${Math.max(1, Math.min(s.round, s.total))} of ${s.total}</span><span>Score ${s.score}</span></div>
    ${html}</div>`);

  if (s.phase === 'guess' && me !== s.psychic && !s.guesses[me]?.locked) {
    wireDrag(el, draft.value, (v) => { draft.value = v; }, (v) => sendAction('game:dial', { value: v, lock: false }));
  }
  el.querySelector('#wl-lock')?.addEventListener('click', () => sendAction('game:dial', { value: draft.value, lock: true }));
  el.querySelector('#wl-unlock')?.addEventListener('click', () => sendAction('game:dial', { value: s.guesses[me].value, lock: false }));
  const clueForm = el.querySelector('#wl-clue');
  if (clueForm) clueForm.onsubmit = (e) => {
    e.preventDefault();
    const texts = (priv.cards || []).map((_, k) => el.querySelector(`#wl-clue-${k}`).value);
    sendAction('game:clue', { texts });
  };
  el.querySelectorAll('.wl-skip').forEach((b) => b.addEventListener('click', () => {
    const input = el.querySelector(`#wl-clue-${b.dataset.k}`);
    if (input) input.value = '';   // the old clue was for the old card
    sendAction('game:skip-card', { k: Number(b.dataset.k) });
  }));
}
