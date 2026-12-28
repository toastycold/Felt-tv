// Phone view for Racko: take the discard or draw from the deck, then tap the slot to put it in
// (or throw a deck card away).
import { nameOf } from '../../js/ui.js';
import { flyNew } from '../../js/fly.js';
import { dragCards } from '../../js/drag.js';
import { rkStyles, rcard, rackHtml, setupHtml, wireSetup, lastLine, esc } from './shared.js';
import { inOrder } from './rules.js';

let lastSlot = { n: -1, slot: -1 };
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  rkStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  if (s.phase === 'setup') { el.innerHTML = `<div class="rk-phone">${setupHtml(s, vip)}</div>`; wireSetup(el, sendAction); return; }
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const scores = s.seats.map((id) => `<div class="rk-score ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)}${s.phase !== 'play' ? ` <small>+${s.roundPts[id]}</small>` : ''}</span><b>${s.totals[id]}</b></div>`).join('');
  if (s.phase !== 'play') {
    el.innerHTML = `<div class="rk-phone"><div class="rk-big">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : s.roundOut === me ? 'RACK-O! 🎉' : `${name(s.roundOut)} called RACK-O`}</div>
      ${rackHtml(s.racks[me], s.max, { good: inOrder(s.racks[me]) })}<div class="rk-scores">${scores}</div>${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }
  const rack = priv.rack || [], mine = s.current === me, top = s.discard[s.discard.length - 1];
  const pop = s.last?.kind === 'swap' && s.last.by === me && lastSlot.n !== s.last.n ? s.last.slot : -1;
  if (s.last?.kind === 'swap') lastSlot = { n: s.last.n };
  let say, piles;
  if (!mine) { say = `${name(s.current)}'s turn`; piles = `<div>${top != null ? rcard(top, s.max) : ''}<span>Discard</span></div>`; }
  else if (!s.from) { say = 'Take the discard or draw from the deck'; piles = `<div>${rcard(null, s.max, { attr: 'data-act="draw"' })}<span>Deck</span></div><div>${top != null ? rcard(top, s.max, { attr: 'data-act="take"' }) : ''}<span>Take it</span></div>`; }
  else { say = s.from === 'deck' ? 'Tap a slot to swap it in, or throw it away' : 'Tap a slot to swap it in'; piles = `<div>${rcard(priv.drawn, s.max, { cls: 'sel' })}<span>${s.from === 'deck' ? 'You drew' : 'You took'}</span></div>${s.from === 'deck' ? '<div><button class="btn btn-ghost" data-act="toss">Throw it away</button></div>' : ''}`; }
  el.innerHTML = `<div class="rk-phone"><div class="rk-big">${say}</div><div class="rk-piles">${piles}</div>
    ${rackHtml(rack, s.max, { tap: mine && !!s.from, good: inOrder(rack), pop })}
    <p class="rk-note">${esc(lastLine(s, (x) => (x === me ? 'You' : nameOf(x, players))))}</p><div class="rk-scores">${scores}</div></div>`;
  flyNew(el, 'rk-drawn', mine && s.from ? [priv.drawn] : [], [el.querySelector('.rk-piles .sel')], null);
  el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => { navigator.vibrate?.(10); sendAction(`game:${b.dataset.act}`, {}); }));
  el.querySelectorAll('[data-slot]').forEach((b) => (b.onclick = () => sendAction('game:swap', { slot: Number(b.dataset.slot) })));
  // Drag the discard (or the card you drew) straight into a slot of your rack.
  dragCards(el, {
    from: '.rk-piles [data-act="take"], .rk-piles .sel',
    what: (b) => (!mine ? null : b.dataset.act === 'take' ? 'take' : s.from ? 'held' : null),
    targets: (k) => [...el.querySelectorAll('.rk-rack [data-si]'), k === 'held' && s.from === 'deck' ? el.querySelector('[data-act="toss"]') : null],
    drop: (k, t) => {
      if (t.dataset.act === 'toss') return sendAction('game:toss', {});
      const slot = Number(t.dataset.si);
      if (k === 'take') sendAction('game:take', {});
      sendAction('game:swap', { slot });
    },
  });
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
