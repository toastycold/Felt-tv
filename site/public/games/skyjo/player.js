// Phone view for Skyjo: your grid plus the draw/swap controls.
import { esc, nameOf } from '../../js/ui.js';
import { cardHtml, gridHtml, gridSum, skyjoStyles, totalsTable } from './shared.js';

let seenMove = -1;
let tossing = false; // after drawing from the deck: "toss it and flip one" mode

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  skyjoStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const grid = s.grids[me];
  const isVip = players[0]?.id === me;
  if (!grid) { el.innerHTML = '<p class="center">You joined mid-game. You can play from the next game.</p>'; return; }

  const myTurn = s.phase === 'play' && s.seats[s.turn] === me;
  if (!myTurn || s.step !== 'deck') tossing = false;
  let status = '', controls = '', tappable = () => false, action = null;

  if (s.phase === 'setup') {
    const flipped = grid.filter((c) => c.v !== null).length;
    status = flipped < 2 ? `Flip ${2 - flipped} card${flipped === 1 ? '' : 's'}` : 'Waiting for the others…';
    if (flipped < 2) { tappable = (c) => c.v === null; action = 'game:flip'; }
  } else if (s.phase === 'play' && !myTurn) {
    status = `${esc(nameOf(s.seats[s.turn], players))}'s turn${s.closer ? ' · last turns!' : ''}`;
  } else if (myTurn && s.step === 'choose') {
    status = s.closer ? 'Your last turn!' : 'Your turn';
    const top = s.discard[s.discard.length - 1];
    controls = `<div class="sk-center">
      <button class="btn btn-primary" id="sk-deck">Draw from deck</button>
      ${top !== undefined ? `<button class="btn btn-ghost" id="sk-discard">Take the ${top}</button>` : ''}
    </div>`;
  } else if (myTurn && (s.step === 'deck' || s.step === 'discard')) {
    status = tossing ? 'Tap a face-down card to flip it' : 'Tap a card to swap it out';
    controls = `<div class="sk-center">${cardHtml(s.drawn, { cls: 'sk-hand' })}
      ${s.step === 'deck' ? `<button class="btn btn-ghost" id="sk-toss">${tossing ? 'Swap instead' : 'Toss it and flip one'}</button>` : ''}
    </div>`;
    if (tossing) { tappable = (c) => c.v === null; action = 'game:toss-and-flip'; }
    else { tappable = () => true; action = 'game:swap'; }
  } else if (s.phase === 'round-over' || s.phase === 'over') {
    status = s.phase === 'over' ? 'Game over' : `Round ${s.round} done`;
    controls = totalsTable(s, players, nameOf)
      + (isVip ? `<div class="row-center"><button class="btn btn-primary btn-big" id="${s.phase === 'over' ? 'sk-again' : 'sk-next'}">${s.phase === 'over' ? 'Play again' : 'Deal the next round'}</button></div>` : '');
  }

  // Solo (no TV): the robots' boards sit in a strip at the top.
  const solo = !!ctx.peek;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const opps = solo ? s.seats.filter((id) => id !== me) : [];
  const strip = opps.length ? `<div class="sk-opps">${opps.map((id) => `<div class="sk-opp ${s.phase === 'play' && s.seats[s.turn] === id ? 'now' : ''}">
      <div class="sk-opp-name"><span>${name(id)}</span><b>${gridSum(s.grids[id])}</b></div>${gridHtml(s.grids[id], { small: true, owner: id })}</div>`).join('')}</div>` : '';
  // The last move, so you can see what got tossed.
  const m = s.move;
  const fresh = m && m.k !== seenMove;
  const chip = (v, cls = '') => cardHtml(v, { cls: `sk-chip ${cls}` });
  const last = m && s.phase === 'play' ? `<div class="sk-last ${fresh ? 'fresh' : ''}"><span>${name(m.id)}</span>
      ${m.kind === 'swap' ? `kept ${chip(m.got)} tossed ${chip(m.tossed, 'tossed')}` : `tossed ${chip(m.tossed, 'tossed')} flipped ${chip(m.flipped)}`}</div>` : '';
  const top = s.discard[s.discard.length - 1];
  const piles = s.phase === 'play' || s.phase === 'setup' ? `<div class="sk-piles">
      <div class="sk-pile">${cardHtml(null, { k: 'deck' })}<small>${s.deckCount} left</small></div>
      <div class="sk-pile">${top !== undefined ? cardHtml(top, { k: 'discard' }) : '<div class="sk-card sk-gone"></div>'}<small>Discard</small></div>
      ${last}</div>` : '';

  el.innerHTML = `<div class="sk-phone">
    <div class="game-head"><span>Round ${s.round} · total ${s.totals[me]}</span><span>showing ${gridSum(grid)}</span></div>
    ${strip}${piles}
    <div class="sk-status">${status}</div>
    ${controls}
    <div class="sk-mine">${gridHtml(grid, { tappable, owner: me })}</div></div>`;
  if (m) seenMove = m.k;
  // Fill the screen exactly: your grid takes whatever room is left.
  const box = el.querySelector('.sk-phone');
  box.style.height = `${Math.max(380, innerHeight - box.getBoundingClientRect().top - 4)}px`;
  const extra = document.scrollingElement.scrollHeight - innerHeight;
  if (extra > 0) box.style.height = `${Math.max(380, box.offsetHeight - extra)}px`;

  el.querySelectorAll('button[data-i]').forEach((b) => (b.onclick = () => {
    el.querySelectorAll('button[data-i]').forEach((x) => (x.disabled = true));
    sendAction(action, { index: Number(b.dataset.i) });
  }));
  el.querySelector('#sk-deck')?.addEventListener('click', () => sendAction('game:draw-deck'));
  el.querySelector('#sk-discard')?.addEventListener('click', () => sendAction('game:take-discard'));
  el.querySelector('#sk-toss')?.addEventListener('click', () => { tossing = !tossing; renderPlayer(el, ctx); });
  el.querySelector('#sk-next')?.addEventListener('click', () => sendAction('game:next-round'));
  el.querySelector('#sk-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
export { soloMove } from './solo.js';
