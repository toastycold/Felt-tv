// Phone view for Blank Slate: type one word to finish the cue card.
import { nameOf } from '../../js/ui.js';
import { bsStyles, cueHtml, esc } from './shared.js';

let typed = { k: '', v: '' };
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  bsStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="bs-phone"><div class="bs-big">Blank Slate</div><p class="bs-note">Finish the cue with one word. Match exactly one other person for 3 points.</p>
      ${vip ? `<div class="bs-pick">Play to ${[15, 25, 35].map((n) => `<button class="btn btn-ghost ${s.target === n ? 'on' : ''}" data-t="${n}">${n}</button>`).join('')}</div><button class="btn btn-primary btn-big" data-begin>Start</button>` : '<p class="bs-note">Waiting for the host to start…</p>'}</div>`;
    el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => sendAction('game:set', { target: Number(b.dataset.t) })));
    el.querySelector('[data-begin]')?.addEventListener('click', () => sendAction('game:begin'));
    return;
  }
  const k = `${s.round}|${s.card?.p}`;
  if (typed.k !== k) typed = { k, v: '' };
  if (s.phase === 'write') {
    const done = s.done[me];
    const existing = el.querySelector('#bs-word');
    if (existing && !done && el.dataset.k === k && document.activeElement === existing) {   // keep the keyboard up while others answer
      el.querySelector('#bs-count').textContent = `${Object.keys(s.done).length} of ${s.seats.length} done`;
      return;
    }
    el.dataset.k = k;
    el.innerHTML = `<div class="bs-phone"><div class="bs-big">Round ${s.round}</div>${cueHtml(s.card, done ? priv.mine : '')}
      ${done ? `<p class="bs-note">Locked in! You can change it until everyone's done.</p><button class="btn btn-ghost" data-change>Change it</button>` : `<input id="bs-word" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="One word" value="${esc(typed.v)}"><button class="btn btn-primary btn-big" data-send>Lock it in</button>`}
      <p class="bs-note" id="bs-count">${Object.keys(s.done).length} of ${s.seats.length} done</p>${vip && !done ? '' : ''}</div>`;
    const inp = el.querySelector('#bs-word');
    if (inp) {
      inp.oninput = () => (typed.v = inp.value);
      inp.onkeydown = (e) => { if (e.key === 'Enter') send(); };
    }
    const send = () => { const w = (inp?.value || '').trim().split(/\s+/)[0]; if (w) sendAction('game:answer', { word: w }); };
    el.querySelector('[data-send]')?.addEventListener('click', send);
    el.querySelector('[data-change]')?.addEventListener('click', () => { typed.v = priv.mine || ''; el.innerHTML = `<div class="bs-phone">${cueHtml(s.card)}<input id="bs-word" maxlength="24" autocomplete="off" value="${esc(typed.v)}"><button class="btn btn-primary btn-big" data-send>Lock it in</button></div>`; const i2 = el.querySelector('#bs-word'); i2.focus(); i2.oninput = () => (typed.v = i2.value); el.querySelector('[data-send]').onclick = () => { const w = i2.value.trim().split(/\s+/)[0]; if (w) sendAction('game:answer', { word: w }); }; });
    return;
  }
  el.dataset.k = '';
  const r = s.reveal, pts = r?.pts[me] || 0;
  const mineG = r?.groups.find((g) => g.ids.includes(me));
  el.innerHTML = `<div class="bs-phone"><div class="bs-big">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : pts === 3 ? 'Perfect match! +3' : pts === 1 ? 'Matched a crowd: +1' : 'No match this time'}</div>
    ${cueHtml(s.card, mineG?.word || '')}${mineG && mineG.ids.length > 1 ? `<p class="bs-note">Same as ${mineG.ids.filter((x) => x !== me).map(name).join(', ')}</p>` : ''}
    ${[...s.seats].sort((a, b) => s.scores[b] - s.scores[a]).map((id) => `<div class="bs-seat ${s.winner?.includes(id) ? 'won' : ''}" style="width:min(20rem,92%)"><span>${name(id)}</span><b>${s.scores[id]}</b></div>`).join('')}
    ${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next card'}</button>` : ''}</div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  if (s.phase !== 'write' || s.done?.[me] || botSent === `${s.round}`) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = `${s.round}`; setTimeout(() => sendAction(mv[0], mv[1]), 900); return true;
}
