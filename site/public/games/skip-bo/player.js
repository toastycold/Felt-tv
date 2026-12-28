// Phone view for Skip-Bo: drag a card (hand, stockpile top or a discard top) onto a building pile,
// or tap it and then tap the pile.
// To end your turn, tap a hand card and then one of your discard piles.
import { nameOf } from '../../js/ui.js';
import { flyNew } from '../../js/fly.js';
import { skStyles, card, buildHtml, areaHtml, setupHtml, wireSetup, esc } from './shared.js';
import { fits } from './rules.js';
import { dragCards } from '../../js/drag.js';

let ui = { k: '', sel: null };
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  skStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  if (s.phase === 'setup') { el.innerHTML = `<div class="sk-phone">${setupHtml(s, vip)}</div>`; wireSetup(el, sendAction); return; }
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  if (s.phase === 'over') {
    el.innerHTML = `<div class="sk-phone"><div class="sk-big">${s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} wins`}</div>${vip ? '<button class="btn btn-primary btn-big" data-again>Play again</button>' : ''}</div>`;
    el.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:play-again'));
    return;
  }
  const hand = priv.hand || [], mine = s.current === me;
  const k = `${s.moveN}|${hand.join(',')}`;
  if (ui.k !== k) ui = { k, sel: null };
  const sel = ui.sel;
  const selV = sel ? (sel.from === 'hand' ? hand[sel.i] : sel.from === 'stock' ? s.stock[me].top : s.discards[me][sel.i].at(-1)) : null;
  const okPiles = sel ? s.build.map((p, b) => fits(selV, p.length) ? b : -1).filter((b) => b >= 0) : [];
  let say;
  if (!mine) say = `${name(s.current)}'s turn`;
  else if (!sel) say = 'Your turn: drag a card onto a pile (or tap it)';
  else if (sel.from === 'hand') say = okPiles.length ? 'Tap a building pile, or one of your discard piles to end your turn' : 'Tap one of your discard piles to end your turn';
  else say = okPiles.length ? 'Tap a building pile' : 'That can\'t go anywhere yet';
  el.innerHTML = `<div class="sk-phone"><div class="sk-big">${say}</div>
    <div class="sk-note">Building piles</div>${buildHtml({ build: s.build.map((p, b) => p) }, { tap: mine && okPiles.length > 0 }).replace(/data-to="(\d)"/g, (m, b) => (okPiles.includes(Number(b)) ? m : ''))}
    <div class="sk-note">Your stockpile and discard piles</div>${areaHtml(s, me, { tapStock: mine, tapDisc: mine, sel, discTarget: mine && sel?.from === 'hand' })}
    <div class="sk-note">Your hand</div><div class="sk-hand">${hand.map((v, i) => card(v, { attr: mine ? `data-h="${i}"` : '', cls: sel?.from === 'hand' && sel.i === i ? 'sel' : '' })).join('')}</div>
    <div class="sk-others">${s.seats.filter((x) => x !== me).map((x) => `<span class="${x === s.current ? 'now' : ''}">${name(x)}: ${s.stock[x].n} left</span>`).join('')}</div></div>`;
  flyNew(el, 'sk-hand', hand, [...el.querySelectorAll('.sk-hand .sk-card')], null);
  const redraw = () => renderPlayer(el, ctx);
  const pick = (v) => { ui.sel = ui.sel && JSON.stringify(ui.sel) === JSON.stringify(v) ? null : v; redraw(); };
  el.querySelectorAll('[data-h]').forEach((b) => (b.onclick = () => pick({ from: 'hand', i: Number(b.dataset.h) })));
  el.querySelectorAll('[data-src]').forEach((b) => (b.onclick = () => (b.dataset.src === 'stock' ? pick({ from: 'stock' }) : pick({ from: 'disc', i: Number(b.dataset.i) }))));
  el.querySelectorAll('[data-to]').forEach((b) => (b.onclick = () => { if (!ui.sel) return; navigator.vibrate?.(10); sendAction('game:play', { ...ui.sel, to: Number(b.dataset.to) }); }));
  el.querySelectorAll('[data-pile]').forEach((b) => (b.onclick = () => { if (ui.sel?.from !== 'hand') return; sendAction('game:discard', { i: ui.sel.i, pile: Number(b.dataset.pile) }); }));
  // Dragging: pick up a card and drop it on a building pile (or, from your hand, a discard pile).
  const valueOf = (p) => (p.from === 'hand' ? hand[p.i] : p.from === 'stock' ? s.stock[me].top : s.discards[me][p.i].at(-1));
  dragCards(el, {
    from: '[data-h], [data-src]',
    what: (b) => (!mine ? null : b.dataset.h != null ? { from: 'hand', i: Number(b.dataset.h) } : b.dataset.src === 'stock' ? { from: 'stock' } : { from: 'disc', i: Number(b.dataset.i) }),
    targets: (p) => {
      const v = valueOf(p), slots = [...el.querySelectorAll('.sk-build .sk-slot')];
      const t = s.build.map((pile, b) => (fits(v, pile.length) ? slots[b] : null));
      if (p.from === 'hand') t.push(...el.querySelectorAll('.sk-discs .sk-disc'));
      return t;
    },
    drop: (p, t) => {
      const slot = [...el.querySelectorAll('.sk-build .sk-slot')].indexOf(t);
      if (slot >= 0) return sendAction('game:play', { ...p, to: slot });
      const pile = [...el.querySelectorAll('.sk-discs .sk-disc')].indexOf(t);
      if (pile >= 0 && p.from === 'hand') sendAction('game:discard', { i: p.i, pile });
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
