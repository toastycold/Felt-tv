// Phone view for Meme It: caption your picture (drag the text around), then rate everyone else's.
import { esc, nameOf, countdown } from '../../js/ui.js';
import { memeStyles, memeHtml, defaultSpots, STARS } from './shared.js';
import { robotCaption } from './captions.js';

let ed = { k: '', caps: [] };
let rated = { k: '', v: 0 };

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction, media } = ctx;
  memeStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));

  if (s.phase === 'write' && !s.done?.[me]) {
    const tpl = s.assigned?.[me];
    if (!tpl) { el.innerHTML = '<div class="mi-phone"><div class="mi-status">Hang on…</div></div>'; return; }
    const k = `${s.round}|${tpl.id}`;
    if (ed.k !== k) ed = { k, caps: defaultSpots(Math.max(1, Math.min(4, tpl.boxes || 2))).map(([x, y]) => ({ t: '', x, y })) };
    // Keep the text boxes (and the keyboard) where they are: only build the page once per picture.
    if (el.dataset.k !== k || !el.querySelector('.mi-edit')) {
      el.dataset.k = k;
      el.innerHTML = `<div class="mi-phone mi-edit"><div class="mi-status">Round ${s.round}: make it funny ${countdown(s.deadline)}</div>
        <div class="mi-prev"></div>
        <div class="mi-caps">${ed.caps.map((c, i) => `<input class="big-text-input" data-t="${i}" maxlength="90" placeholder="Text ${i + 1}${i === 0 && ed.caps.length > 1 ? ' (top)' : i === ed.caps.length - 1 && ed.caps.length > 1 ? ' (bottom)' : ''}" value="${esc(c.t)}" autocomplete="off">`).join('')}</div>
        <div class="mi-hint">Drag the text on the picture to move it. Leave a box empty to skip it.</div>
        <div class="mi-btns"><button class="btn btn-ghost" data-reroll ${s.rerolled?.[me] ? 'disabled' : ''}>🔀 New picture</button><button class="btn btn-primary" data-submit>Send it</button></div></div>`;
      const prev = el.querySelector('.mi-prev');
      const paint = () => {
        prev.innerHTML = memeHtml(tpl, ed.caps, media, { edit: true });
        prev.querySelectorAll('[data-cap]').forEach((box) => {
          box.onpointerdown = (e) => {
            e.preventDefault();
            box.setPointerCapture(e.pointerId);
            box.classList.add('drag');
            const r = prev.querySelector('.mm').getBoundingClientRect();
            const i = Number(box.dataset.cap);
            box.onpointermove = (ev) => {
              ed.caps[i].x = Math.max(5, Math.min(95, ((ev.clientX - r.left) / r.width) * 100));
              ed.caps[i].y = Math.max(3, Math.min(97, ((ev.clientY - r.top) / r.height) * 100));
              box.style.left = `${ed.caps[i].x}%`; box.style.top = `${ed.caps[i].y}%`;
            };
            box.onpointerup = box.onpointercancel = () => { box.onpointermove = null; box.classList.remove('drag'); };
          };
        });
      };
      paint();
      el._paint = paint;
      el.querySelectorAll('[data-t]').forEach((inp) => (inp.oninput = () => { ed.caps[Number(inp.dataset.t)].t = inp.value; paint(); }));
      el.querySelector('[data-reroll]').onclick = () => sendAction('game:reroll', {});
      el.querySelector('[data-submit]').onclick = () => {
        if (!ed.caps.some((c) => c.t.trim())) { el.querySelector('.mi-hint').textContent = 'Write something first!'; return; }
        sendAction('game:submit', { caps: ed.caps });
      };
    } else if (tpl.media && !el.querySelector('.mi-prev img')) el._paint?.();   // a family picture just finished loading
    return;
  }
  el.dataset.k = '';

  let html;
  if (s.phase === 'loading') html = '<div class="mi-status">Grabbing memes…</div>';
  else if (s.phase === 'write') html = `<div class="mi-status">Sent! ${countdown(s.deadline)}</div><div class="mi-hint">Waiting for everyone else to finish their memes.</div>`;
  else if (s.phase === 'vote' || s.phase === 'reveal') {
    const m = s.memes[s.idx];
    const rk = `${s.round}|${s.idx}`;
    if (rated.k !== rk) rated = { k: rk, v: 0 };
    let bottom;
    if (s.phase === 'reveal') bottom = `<div class="mi-status">${name(s.reveal.by)} made this!${s.reveal.n ? ` +${s.reveal.pts}` : ''}</div>`;
    else if (ed.k.startsWith(`${s.round}|`) && sameMeme(m, ed)) bottom = '<div class="mi-status">That\'s yours! Sit back.</div>';
    else bottom = `<div class="mi-status">How funny is it? ${countdown(s.deadline)}</div><div class="mi-stars">${STARS.map((e, i) => `<button data-star="${i + 1}" class="${rated.v === i + 1 ? 'on' : ''}">${e}</button>`).join('')}</div>`;
    html = `<div class="mi-hint">Meme ${s.idx + 1} of ${s.memes.length}</div>${memeHtml(m.tpl, m.caps, media)}${bottom}`;
  } else {
    const ids = [...s.seats].sort((a, b) => (s.scores[b] || 0) - (s.scores[a] || 0));
    html = `<div class="mi-status">${s.phase === 'over' ? (s.scores[ids[0]] === s.scores[me] ? 'You win! 🏆' : `${name(ids[0])} wins!`) : `After round ${s.round}`}</div>
      <div class="mi-board">${ids.map((id) => `<div><span>${name(id)}</span><b>${s.scores[id] || 0}</b></div>`).join('')}</div>
      ${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : '<div class="mi-hint">Look at the TV!</div>'}`;
  }
  el.innerHTML = `<div class="mi-phone">${html}</div>`;
  el.querySelectorAll('[data-star]').forEach((b) => (b.onclick = () => { rated.v = Number(b.dataset.star); sendAction('game:rate', { stars: rated.v, idx: s.idx }); renderPlayer(el, ctx); }));
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next'));
}

/** Is the meme on screen the one I made? (Authors stay secret until the reveal, so compare captions.) */
function sameMeme(m, e) {
  return m.caps.length === e.caps.length && m.caps.every((c, i) => c.t === String(e.caps[i]?.t || '').slice(0, 90));
}

// Test robots: caption with a stock line, rate everything a 2 to 5.
let botSent = '';
export function botMove({ state: s, me, sendAction }) {
  if (s.phase === 'over') return false;
  if (s.phase === 'write' && !s.done?.[me] && s.assigned?.[me]) {
    const k = `w${s.round}`;
    if (botSent === k) return true;
    botSent = k;
    const tpl = s.assigned[me];
    const n = Math.max(1, Math.min(4, tpl.boxes || 2));
    const lines = robotCaption(n);
    const spots = defaultSpots(n);
    setTimeout(() => sendAction('game:submit', { caps: spots.map(([x, y], i) => ({ t: lines[i] || '', x, y })) }), 2500 + Math.random() * 4000);
  } else if (s.phase === 'vote') {
    const k = `v${s.round}|${s.idx}`;
    if (botSent === k) return true;
    botSent = k;
    setTimeout(() => sendAction('game:rate', { stars: 2 + Math.floor(Math.random() * 4), idx: s.idx }), 1500 + Math.random() * 3000);
  }
  return true;
}
