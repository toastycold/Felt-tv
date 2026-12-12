// Phone view for You Must Be an Idiot!.
import { esc, nameOf } from '../../js/ui.js';
import { idiotStyles } from './styles.js';
import { LEVELS } from './engine.js';

const L = 'ABCD';

function roleCard(role) {
  if (role === 'idiot') return '<div class="yi-role idiot">You must be an IDIOT!<small>Answer wrong, then don\'t get caught.</small></div>';
  if (role === 'brainiac') return '<div class="yi-role brainiac">You\'re a Brainiac<small>Try to answer right.</small></div>';
  return '';
}

export function renderPlayer(el, { state: s, priv = {}, me, players, sendAction }) {
  idiotStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const isGenius = me === s.genius;
  const isVip = players[0]?.id === me;
  const genius = esc(nameOf(s.genius, players));
  let html = '';

  if (s.phase === 'pick') {
    if (isGenius) {
      html = `<div class="yi-role genius">You're the Genius<small>Pick the question everyone answers. Only you see the answers.</small></div>
        <div class="yi-btns">${[1, 2, 3, 4].map((l) => `<button data-level="${l}"><span><span class="yi-lvl l${l}">${LEVELS[l]} · ${l} pt${l > 1 ? 's' : ''}</span>
          <span class="q">${esc(priv.card?.[l]?.q)}</span><span class="a">Answer: ${esc(priv.card?.[l]?.a)}</span></span></button>`).join('')}</div>
        <p class="yi-sub">You score if some Brainiacs get it right and some get it wrong.</p>`;
    } else {
      html = `${roleCard(priv.role)}<p class="yi-sub">${genius} is picking a question…</p>`;
    }
  } else if (s.phase === 'answer') {
    if (isGenius) {
      const waiting = s.waiting.length;
      html = `<div class="yi-role genius">You're the Genius</div>
        <div class="yi-card"><p class="yi-q">${esc(s.question)}</p><p>Answer: <strong>${esc(priv.answer)}</strong></p></div>
        <p class="yi-sub">Waiting on ${waiting} answer${waiting === 1 ? '' : 's'}…</p>
        ${isVip && s.answered.length ? '<button class="btn btn-ghost" id="yi-stop">Stop waiting</button>' : ''}`;
    } else {
      html = `${roleCard(priv.role)}
        <div class="yi-card"><span class="yi-lvl l${s.level}">${LEVELS[s.level]}</span><p class="yi-q">${esc(s.question)}</p></div>
        <div class="yi-btns">${s.options.map((o, i) => `<button data-ans="${i}" class="${priv.mine === i ? 'on' : ''}"><b>${L[i]}</b>${esc(o)}</button>`).join('')}</div>
        ${priv.mine !== undefined ? '<p class="yi-sub">Locked in. You can change it until everyone answers.</p>' : ''}
        ${isVip && s.answered.length && s.waiting.length ? '<button class="btn btn-ghost" id="yi-stop">Stop waiting</button>' : ''}`;
    }
  } else if (s.phase === 'accuse') {
    const done = s.doneAccusing.includes(me);
    const mine = s.accusations[me] || [];
    const suspects = Object.keys(s.answers).filter((id) => s.answers[id] !== s.correct && id !== me);
    html = `${roleCard(priv.role)}
      <div class="yi-h" style="font-size:1.6rem">Who's the Idiot?</div>
      <p class="yi-sub">The right answer was <strong>${L[s.correct]}: ${esc(s.options[s.correct])}</strong>. Tap anyone you think answered wrong on purpose. +1 for each Idiot you catch.</p>
      ${suspects.length ? `<div class="yi-btns">${suspects.map((id) => `<button data-acc="${id}" class="${mine.includes(id) ? 'on' : ''}" ${done ? 'disabled' : ''}>
        <b>${mine.includes(id) ? '!' : ''}</b>${esc(nameOf(id, players))}<small>said ${L[s.answers[id]]}</small></button>`).join('')}</div>`
        : '<p class="yi-sub">Nobody else answered wrong.</p>'}
      ${done ? '<p class="yi-sub">Done. Waiting on the others…</p>' : `<button class="btn btn-primary btn-big" id="yi-done">${mine.length ? `Accuse ${mine.length}` : 'Accuse nobody'}</button>`}
      ${isVip && done && s.waiting.length ? '<button class="btn btn-ghost" id="yi-stop">Stop waiting</button>' : ''}`;
  } else if (s.phase === 'reveal') {
    const g = s.gains[me] || [];
    const pts = g.reduce((a, x) => a + x.pts, 0);
    const role = isGenius ? 'genius' : s.idiots.includes(me) ? 'idiot' : 'brainiac';
    html = `<div class="yi-role ${role}">${role === 'idiot' ? 'You were an IDIOT!' : role === 'genius' ? 'You were the Genius' : 'You were a Brainiac'}</div>
      <div class="yi-mine">+${pts}</div>
      <p class="yi-sub">${g.map((x) => esc(x.why)).join(' · ') || 'No points this round.'}</p>
      <p class="yi-sub">Score: <strong>${s.scores[me] || 0}</strong></p>
      ${isVip ? `<button class="btn btn-primary btn-big" id="yi-next">${s.round >= s.rounds ? 'Final scores' : 'Next round'}</button>` : ''}`;
  } else if (s.phase === 'over') {
    const sorted = [...players].sort((a, b) => (s.scores[b.id] || 0) - (s.scores[a.id] || 0));
    html = `<div class="yi-h">${s.winner.includes(me) ? 'You win!' : `${s.winner.map((id) => esc(nameOf(id, players))).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`}</div>
      <table class="yi-res">${sorted.map((p, i) => `<tr><td>${i + 1}. ${esc(p.name)}</td><td><span class="pts">${s.scores[p.id] || 0}</span></td></tr>`).join('')}</table>
      ${isVip ? '<button class="btn btn-primary btn-big" id="yi-again">Play again</button>' : ''}`;
  }

  el.innerHTML = `<div class="yi yi-phone"><div class="yi-meta"><span>Round ${s.round}/${s.rounds}</span><span>${s.scores?.[me] ?? 0} pts</span></div>${html}</div>`;
  el.querySelectorAll('[data-level]').forEach((b) => (b.onclick = () => sendAction('game:pick', { level: b.dataset.level })));
  el.querySelectorAll('[data-ans]').forEach((b) => (b.onclick = () => sendAction('game:answer', { i: Number(b.dataset.ans) })));
  el.querySelectorAll('[data-acc]').forEach((b) => (b.onclick = () => sendAction('game:accuse', { id: b.dataset.acc })));
  el.querySelector('#yi-done')?.addEventListener('click', () => sendAction('game:done-accusing'));
  el.querySelector('#yi-stop')?.addEventListener('click', () => sendAction('game:stop-waiting'));
  el.querySelector('#yi-next')?.addEventListener('click', () => sendAction('game:next'));
  el.querySelector('#yi-again')?.addEventListener('click', () => sendAction('game:play-again'));
}

/** Test robots: answer sensibly (Brainiacs usually right, Idiots wrong) and accuse at random. */
export function botMove({ state: s, priv = {}, me, sendAction }) {
  const key = `${s.phase}|${s.round}`;
  if (botDone[me] === key) return true;
  if (s.phase === 'pick' && me === s.genius) {
    botDone[me] = key; sendAction('game:pick', { level: 1 + Math.floor(Math.random() * 4) }); return true;
  }
  if (s.phase === 'answer' && me !== s.genius && priv.role) {
    botDone[me] = key;
    // Robots don't know the answer either; Idiots just avoid the one they think is right.
    const n = s.options.length;
    const i = Math.floor(Math.random() * n);
    sendAction('game:answer', { i }); return true;
  }
  if (s.phase === 'accuse') {
    botDone[me] = key;
    const sus = Object.keys(s.answers).filter((id) => s.answers[id] !== s.correct && id !== me);
    for (const id of sus) if (Math.random() < 0.5) sendAction('game:accuse', { id });
    setTimeout(() => sendAction('game:done-accusing'), 400); return true;
  }
  return false;
}
const botDone = {};
