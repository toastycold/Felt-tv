// Phone view for Life: spin, and make the big choices (college or career, which job, which house,
// which path).
import { nameOf } from '../../js/ui.js';
import { lfStyles, statLine, money, esc, pic, spacePic, careerPic, housePic, facePic } from './shared.js';
import { eventHtml, finalHtml } from './board.js';

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  lfStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="lf-phone"><div class="lf-big">The Game of Life</div>${pic('family', 'lf-hero')}<p class="lf-note">College or career, marriage, a house, kids, then retire with the most money.</p>${vip ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="lf-note">Waiting for the host to start…</p>'}</div>`;
    el.querySelector('[data-begin]')?.addEventListener('click', () => sendAction('game:begin'));
    return;
  }
  if (s.phase === 'over') {
    el.innerHTML = `<div class="lf-phone"><div class="lf-big">${s.winner.includes(me) ? 'You win! 🏆' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`}</div>${pic('retired', 'lf-hero')}${finalHtml(s, name)}
      <p class="lf-note">Your LIFE tiles${s.final[me]?.tiles.length ? '' : ': none'}</p><div class="lf-tiles">${(s.final[me]?.tiles || []).map((v) => `<span class="lf-tile">${money(v)}</span>`).join('')}</div>${vip ? '<button class="btn btn-primary btn-big" data-again>Play again</button>' : ''}</div>`;
    el.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:play-again'));
    return;
  }
  const pl = s.p[me], mine = s.current === me;
  let body = '';
  if (!pl) body = '<p class="lf-note">Watching this game.</p>';
  else if (pl.done) body = `<div class="lf-big">You're retired!</div>${spacePic('retire', 'lf-face')}<p class="lf-note">Kick back while everyone else gets there.</p>`;
  else if (!mine) body = `<p class="lf-note">${name(s.current)}'s turn</p>`;
  else if (s.need === 'start') body = `<div class="lf-big">How do you want to start?</div><div class="lf-choices">
      <button class="lf-choice" data-start="1">${spacePic('grad', 'e')}College<small>−$100k in loans, better-paying careers</small></button>
      <button class="lf-choice" data-start="0">${spacePic('pay', 'e')}Career<small>Start earning right away</small></button></div>`;
  else if (s.need === 'career') body = `<div class="lf-big">Pick your career</div><div class="lf-choices">${s.offer.map((c, i) => `<button class="lf-choice" data-career="${i}">${careerPic(c, 'e')}${esc(c.n)}<small>Salary $${c.s}k</small></button>`).join('')}</div>`;
  else if (s.need === 'house') body = `<div class="lf-big">Buy a house?</div><p class="lf-note">You have ${money(pl.money)}. Short on cash? The bank lends $50k at a time (pay back $60k each at the end).</p><div class="lf-choices">${s.offer.map((h, i) => `<button class="lf-choice" data-house="${i}">${housePic(h, 'e')}${esc(h.n)}<small>Costs $${h.c}k · sells for $${h.v}k</small></button>`).join('')}</div><button class="btn btn-ghost" data-house="-1">Keep renting</button>`;
  else if (s.need === 'fork') body = `<div class="lf-big">Which way?</div><div class="lf-choices"><button class="lf-choice" data-fork="0">${spacePic('baby', 'e')}Family path<small>Babies and LIFE tiles</small></button><button class="lf-choice" data-fork="1">${spacePic('big', 'e')}Risky road<small>Huge wins, huge losses</small></button></div>`;
  else body = '<button class="btn btn-primary lf-spinbtn" data-spin>SPIN</button>';
  el.innerHTML = `<div class="lf-phone">${pl ? `<div class="lf-event lf-me">${facePic(pl, s.seats.indexOf(me))}<small>${statLine(pl)}</small></div>` : ''}${body}${eventHtml(s, name)}
    <p class="lf-note" style="font-size:.8rem">${s.seats.filter((id) => id !== me).map((id) => `${name(id)} ${money(s.p[id].money)}`).join(' · ')}</p></div>`;
  el.querySelector('[data-spin]')?.addEventListener('click', (e) => { e.target.disabled = true; sendAction('game:spin'); });
  el.querySelectorAll('[data-start]').forEach((b) => (b.onclick = () => sendAction('game:start', { college: b.dataset.start === '1' })));
  el.querySelectorAll('[data-career]').forEach((b) => (b.onclick = () => sendAction('game:career', { i: Number(b.dataset.career) })));
  el.querySelectorAll('[data-house]').forEach((b) => (b.onclick = () => sendAction('game:house', { i: Number(b.dataset.house) })));
  el.querySelectorAll('[data-fork]').forEach((b) => (b.onclick = () => sendAction('game:fork', { risky: b.dataset.fork === '1' })));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  if (s.phase !== 'play' || s.current !== me || botSent === `${s.moveN}`) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = `${s.moveN}`; setTimeout(() => sendAction(mv[0], mv[1]), 900); return true;
}
