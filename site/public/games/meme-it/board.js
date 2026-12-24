// TV view for Meme It.
import { esc, nameOf, countdown } from '../../js/ui.js';
import { memeStyles, memeHtml, STARS } from './shared.js';

export function renderBoard(el, { state: s, players, sendAction, media }) {
  memeStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  const board = (key) => {
    const ids = [...s.seats].sort((a, b) => (s.scores[b] || 0) - (s.scores[a] || 0));
    const top = s.scores[ids[0]] || 0;
    return `<div class="mi-board">${ids.map((id) => `<div class="${key === 'over' && (s.scores[id] || 0) === top ? 'won' : ''}"><span>${name(id)}${s.roundPts?.[id] ? ` <small>+${s.roundPts[id]}</small>` : ''}</span><b>${s.scores[id] || 0}</b></div>`).join('')}</div>`;
  };
  let html;
  if (s.phase === 'loading') html = '<div class="mi"><div class="mi-head">Grabbing memes…</div></div>';
  else if (s.phase === 'write') {
    html = `<div class="mi"><div class="mi-head">Round ${s.round} of ${s.rounds}: write your captions! ${countdown(s.deadline)}</div>
      <div class="mi-note">Look at your phone. Drag your text where you want it. One 🔀 new picture per round.</div>
      <div class="mi-done">${s.seats.map((id) => `<span class="${s.done[id] ? 'on' : ''}">${s.done[id] ? '✓ ' : ''}${name(id)}</span>`).join('')}</div></div>`;
  } else if (s.phase === 'vote' || s.phase === 'reveal') {
    const m = s.memes[s.idx];
    const r = s.phase === 'reveal' ? s.reveal : null;
    html = `<div class="mi mi-big"><div class="mi-head">Meme ${s.idx + 1} of ${s.memes.length} ${r ? '' : countdown(s.deadline)}</div>
      ${memeHtml(m.tpl, m.caps, media)}
      ${r ? `<div class="mi-by">${name(r.by)} made this! ${r.n ? `${STARS[Math.round(r.avg) - 1] || ''} ${r.avg} · +${r.pts}` : ''}</div>`
        : `<div class="mi-note">Rate it on your phone: ${STARS.join(' ')} · ${s.rated} of ${s.seats.length - 1} rated</div>`}</div>`;
  } else {
    const over = s.phase === 'over';
    const list = over ? s.hall : s.best;
    html = `<div class="mi"><div class="mi-head">${over ? 'Final scores' : `After round ${s.round} of ${s.rounds}`}</div>
      <div class="mi-row">${board(s.phase)}<div class="mi-hall ${list.length === 1 ? 'one' : ''}">${list.map((m, i) => `<figure>${memeHtml(m.tpl, m.caps, media)}<figcaption>${over ? ['🥇', '🥈', '🥉'][i] : '🏆 Best meme'} ${name(m.by)} · ${m.avg}</figcaption></figure>`).join('')}</div></div>
      <button class="btn btn-primary btn-big" data-next>${over ? 'Play again' : 'Next round'}</button></div>`;
  }
  el.innerHTML = html;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next'));
}
