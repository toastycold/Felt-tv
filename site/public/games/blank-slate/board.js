// TV view for Blank Slate: the cue card, who's done, then the matches.
import { nameOf } from '../../js/ui.js';
import { bsStyles, cueHtml, esc } from './shared.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  bsStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  if (s.phase === 'setup') {
    el.innerHTML = `<div style="text-align:center;display:grid;gap:.9rem;justify-items:center"><h2 style="margin:0;font:900 3rem var(--display)">Blank Slate</h2>
      <p class="bs-note" style="font-size:1.25rem;max-width:44rem">Finish the cue card with one word. Match exactly one other person for 3 points. Match more than one for 1 point. Nobody matches? Zero.</p>
      <div class="bs-pick">Play to ${[15, 25, 35].map((n) => `<button class="btn btn-ghost ${s.target === n ? 'on' : ''}" data-t="${n}">${n}</button>`).join('')}</div>
      <button class="btn btn-primary btn-big" data-begin data-tv-primary>Start</button></div>`;
    el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => sendAction('game:set', { target: Number(b.dataset.t) })));
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  const order = s.phase === 'write' ? s.seats : [...s.seats].sort((a, b) => s.scores[b] - s.scores[a]);
  const seats = order.map((id) => `<div class="bs-seat ${s.phase === 'write' && s.done[id] ? 'done' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)}${s.phase === 'write' ? (s.done[id] ? ' ✓' : ' …') : s.reveal?.pts[id] ? ` <span class="bs-pts">+${s.reveal.pts[id]}</span>` : ''}</span><b>${s.scores[id]}</b></div>`).join('');
  let main;
  if (s.phase === 'write') {
    const n = Object.keys(s.done).length;
    main = `<div class="bs-big" style="font-size:1.5rem">Round ${s.round} · write one word on your phone</div>${cueHtml(s.card)}
      <p class="bs-note" style="font-size:1.2rem">${n} of ${s.seats.length} done</p>
      <div class="bs-pick"><button class="btn btn-ghost" data-new>New card</button>${n >= 2 && n < s.seats.length ? '<button class="btn btn-ghost" data-now>Reveal now</button>' : ''}</div>`;
  } else {
    const r = s.reveal;
    main = `${s.phase === 'over' ? `<div class="bs-big" style="font-size:2rem">${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 🎉</div>` : ''}${cueHtml(s.card)}
      <div class="bs-groups">${r.groups.map((g) => `<div class="bs-group ${g.ids.length === 2 ? 'p3' : g.ids.length > 2 ? 'p1' : ''}"><b>${esc(g.word)}</b><small>${g.ids.map(name).join(', ')}</small><span class="bs-pts">${g.ids.length === 2 ? '+3 each' : g.ids.length > 2 ? '+1 each' : 'no match'}</span></div>`).join('')}</div>
      <button class="btn btn-primary btn-big" data-next data-tv-primary>${s.phase === 'over' ? 'Play again' : 'Next card'}</button>`;
  }
  el.innerHTML = `<div class="bs-tv"><div class="bs-main">${main}</div><div class="bs-side">${seats}<p class="bs-note" style="font-size:.85rem">First to ${s.target} wins.</p></div></div>`;
  el.querySelector('[data-new]')?.addEventListener('click', () => sendAction('game:new-card'));
  el.querySelector('[data-now]')?.addEventListener('click', () => sendAction('game:reveal-now'));
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
