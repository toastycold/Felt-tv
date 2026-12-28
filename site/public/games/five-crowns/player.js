// Phone view for Five Crowns. Draw from the deck or the discard, then tap a card to throw away.
// The phone sorts your hand into books and runs for you and tells you when you can go out.
import { nameOf } from '../../js/ui.js';
import { flyNew } from '../../js/fly.js';
import { dragCards } from '../../js/drag.js';
import { fcStyles, fcard, laidHtml, sortHand, esc, rankName } from './shared.js';
import { arrange, goOutCard } from './rules.js';

let ui = { k: '', sel: null };
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  fcStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="fc-phone"><div class="fc-big">Five Crowns</div><p class="fc-note">Round 1 deals 3 cards and 3s are wild, up to 13 cards with Kings wild. Lay everything into books and runs to go out.</p>
      ${vip ? `<div class="fc-pick"><button class="btn btn-ghost ${!s.short ? 'on' : ''}" data-short="0">11 rounds</button><button class="btn btn-ghost ${s.short ? 'on' : ''}" data-short="1">Short (5)</button></div><button class="btn btn-primary btn-big" data-begin>Start</button>` : '<p class="fc-note">Waiting for the host to start…</p>'}</div>`;
    el.querySelectorAll('[data-short]').forEach((b) => (b.onclick = () => sendAction('game:set', { short: b.dataset.short === '1' })));
    el.querySelector('[data-begin]')?.addEventListener('click', () => sendAction('game:begin'));
    return;
  }
  const seats = s.seats.map((id) => `<div class="fc-seat ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)} <small>${s.phase === 'play' ? `${s.handCounts[id]} cards` : `+${s.roundPts[id]}`}</small></span><b>${s.scores[id]}</b></div>`).join('');
  const wildLine = `<span class="fc-wild">Round ${s.round}/${s.lastRound} · <span style="color:var(--gold)">${rankName(s.wild)}s wild</span></span>`;
  if (s.phase !== 'play') {
    el.innerHTML = `<div class="fc-phone">${wildLine}<div class="fc-big">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win! 👑' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : s.outBy === me ? 'You went out! 👑' : `${name(s.outBy)} went out`}</div>
      <div style="--cw:2rem">${laidHtml(s.reveal[me], s.wild)}</div><p class="fc-note">You scored ${s.roundPts[me]} this round.</p>${seats}${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }
  const hand = priv.hand || [], mine = s.current === me, wr = s.wild;
  const k = `${s.moveN}|${hand.join(',')}`;
  if (ui.k !== k) ui = { k, sel: null };
  // Show the hand laid out: books and runs first, then the cards that don't fit yet.
  const a = arrange(hand, wr);
  const ordered = [...a.melds.flat(), ...sortHand(a.dead, wr)];
  const inMeld = new Set(a.melds.flat());
  const top = s.discard[s.discard.length - 1];
  const canOut = mine && s.drew && !s.outBy ? goOutCard(hand, wr) : null;
  const selOut = ui.sel != null && !s.outBy && arrange(hand.filter((i) => i !== ui.sel), wr).pts === 0;
  let say, btns = '';
  if (!mine) say = s.outBy ? (s.finalLeft.includes(me) ? `${name(s.outBy)} went out! You get one last turn.` : 'Waiting for the last turns…') : `${name(s.current)}'s turn`;
  else if (!s.drew) { say = s.outBy ? 'Last turn! Draw a card' : 'Draw a card'; btns = `<button class="btn btn-primary" data-draw="deck">Draw from the deck</button>${top != null ? '<button class="btn btn-ghost" data-draw="discard">Take the discard</button>' : ''}`; }
  else {
    say = canOut != null ? 'You can go out! Tap the card to throw away' : 'Tap a card to throw away';
    if (ui.sel != null) btns = selOut ? `<button class="btn btn-primary" data-out>Throw it & go out 👑</button>` : `<button class="btn btn-primary" data-discard>Throw it away</button>`;
  }
  el.innerHTML = `<div class="fc-phone">${wildLine}<div class="fc-big">${say}</div><div class="fc-btns">${btns}</div>
    <div class="fc-hand">${ordered.map((id) => fcard(id, { wr, attr: mine && s.drew ? `data-c="${id}"` : '', cls: `${ui.sel === id ? 'sel' : ''} ${inMeld.has(id) ? '' : ''}` })).join('')}</div>
    <p class="fc-note" style="font-size:.8rem">${a.melds.length ? `${a.melds.length} group${a.melds.length > 1 ? 's' : ''} ready` : 'No books or runs yet'} · ${a.dead.length} card${a.dead.length === 1 ? '' : 's'} left over (${a.pts} pts)</p>
    <div class="fc-piles"><div>${top != null ? fcard(top, { wr }) : ''}<span>Discard</span></div><div class="fc-note">Deck · ${s.deckLeft}</div></div>${seats}</div>`;
  flyNew(el, 'fc-hand', ordered, [...el.querySelectorAll('.fc-hand .fc-card')], el.querySelector(s.last?.kind === 'take' && s.last.by === me ? '.fc-piles > div:first-child' : '.fc-piles .fc-note'));
  el.querySelectorAll('[data-draw]').forEach((b) => (b.onclick = () => sendAction('game:draw', { from: b.dataset.draw })));
  // Drag: the discard into your hand to take it; a card from your hand onto the discard to throw it away.
  dragCards(el, {
    from: '.fc-piles > div:first-child .fc-card, [data-c]',
    what: (b) => (!mine ? null : b.dataset.c != null ? (s.drew ? Number(b.dataset.c) : null) : (!s.drew && top != null ? 'pile' : null)),
    targets: (p) => [p === 'pile' ? el.querySelector('.fc-hand') : el.querySelector('.fc-piles > div:first-child')],
    drop: (p) => {
      if (p === 'pile') return sendAction('game:draw', { from: 'discard' });
      const out = !s.outBy && arrange(hand.filter((i) => i !== p), wr).pts === 0;
      sendAction('game:discard', { card: p, out });
    },
  });
  el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { const id = Number(b.dataset.c); ui.sel = ui.sel === id ? null : id; renderPlayer(el, ctx); }));
  el.querySelector('[data-discard]')?.addEventListener('click', () => sendAction('game:discard', { card: ui.sel }));
  el.querySelector('[data-out]')?.addEventListener('click', () => sendAction('game:discard', { card: ui.sel, out: true }));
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
