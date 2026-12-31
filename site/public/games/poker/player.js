// Phone view for poker: your two cards, what it costs to stay in, and Fold / Check / Call / Raise.
import { esc, nameOf } from '../../js/ui.js';
import { pokerStyles, cardImg, backImg, slot, chips, money } from './shared.js';
import { setupHtml, wireSetup, resultLine } from './board.js';
import { best } from './rules.js';
import { STREETS } from './engine.js';

let ui = { key: '', amt: 0, open: false };

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  pokerStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const noTv = !!ctx.peek || !!ctx.noTv;
  const rerender = () => renderPlayer(el, ctx);
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const isVip = players[0]?.id === me || noTv;
  if (!s.seats.includes(me)) {
    el.innerHTML = '<div class="pk pk-phone"><div class="pk-banner">Watching</div><p class="pk-wait">Poker seats up to 8. Follow along on the TV.</p></div>';
    return;
  }
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="pk pk-phone"><div class="pk-banner">Texas Hold’em</div>${setupHtml(s, isVip)}</div>`;
    wireSetup(el, sendAction);
    return;
  }

  const hole = priv.hole || [];
  const cur = s.turn >= 0 ? s.seats[s.turn] : null;
  const myTurn = s.phase === 'play' && cur === me;
  const top = Math.max(0, ...Object.values(s.bets || {}));
  const mine = s.bets?.[me] || 0, owe = Math.max(0, top - mine), stack = s.stacks[me] || 0;
  const pot = Object.values(s.committed || {}).reduce((a, b) => a + b, 0);
  const out = s.out.includes(me), folded = s.folded?.includes(me);
  const minTo = Math.min(top + s.minRaise, mine + stack);
  const maxTo = mine + stack;
  const key = `${s.hand}|${s.street}|${top}|${myTurn}`;
  if (ui.key !== key) ui = { key, amt: minTo, open: false };
  ui.amt = Math.max(minTo, Math.min(maxTo, ui.amt));
  const made = hole.length === 2 && s.board?.length >= 3 ? best(hole.concat(s.board)).name : '';
  const winners = new Set((s.result?.pots || []).flatMap((p) => p.winners));

  let banner;
  if (s.phase === 'over') banner = s.winner === me ? 'You win the game! 🏆' : `${name(s.winner)} wins the game`;
  else if (s.phase === 'showdown') banner = winners.has(me) ? 'You win the pot! 🎉' : out ? 'You’re out of chips' : 'Hand over';
  else if (out) banner = 'You’re out of chips';
  else if (folded) banner = 'You folded';
  else if (myTurn) banner = owe ? `${money(owe)} to call` : 'Your turn';
  else banner = cur ? `${name(cur)}’s turn` : s.runout ? 'All in! Dealing the rest…' : STREETS[s.street];

  // No TV in the room: the table goes on the phone too.
  const others = noTv ? `<div class="pk-others">${s.seats.filter((id) => id !== me).map((id) => {
    const shown = s.shown?.[id];
    return `<div class="pk-o ${id === cur ? 'now' : ''} ${s.folded?.includes(id) ? 'fold' : ''} ${s.out.includes(id) ? 'out' : ''}">
      <b>${name(id)}</b><span>${s.out.includes(id) ? 'out' : money(s.stacks[id])}</span>
      ${shown ? `<span>${shown.map((c) => cardImg(c)).join('')}</span>` : ''}
      <span class="mv">${s.bets?.[id] ? `bet ${money(s.bets[id])}` : esc(s.lastMove?.[id] || '')}</span></div>`;
  }).join('')}</div>` : '';
  const felt = noTv || s.board?.length ? `<div class="pk-felt"><div class="pk-boardrow">${Array.from({ length: 5 }, (_, i) => (s.board?.[i] ? cardImg(s.board[i]) : slot())).join('')}</div>
    <div class="pk-pot">${chips(pot)}<small>pot</small></div>
    ${s.phase === 'showdown' && noTv ? `<div class="pk-wait">${resultLine(s, name)}</div>` : ''}</div>` : '';

  let acts = '';
  if (myTurn) {
    const callLabel = owe ? (owe >= stack ? `All in ${money(stack)}` : `Call ${money(owe)}`) : 'Check';
    const canRaise = stack > owe;
    acts = `<div class="pk-acts">
      <button class="btn btn-ghost btn-big" data-move="fold" ${owe ? '' : 'disabled'}>Fold</button>
      <button class="btn btn-primary btn-big" data-move="${owe ? 'call' : 'check'}">${callLabel}</button>
      <button class="btn btn-ghost btn-big" data-open ${canRaise ? '' : 'disabled'}>${top ? 'Raise' : 'Bet'}</button></div>
      ${ui.open && canRaise ? `<div class="pk-raise">
        <div class="pk-amt"><button data-step="-1" aria-label="Less">−</button><span>${top ? 'Raise to' : 'Bet'} ${money(ui.amt)}</span><button data-step="1" aria-label="More">+</button></div>
        <div class="pk-pre">
          <button data-to="${minTo}">Min</button>
          <button data-to="${top + Math.round(pot / 2)}">½ pot</button>
          <button data-to="${top + pot}">Pot</button>
          <button data-to="${maxTo}">All in</button></div>
        <button class="btn btn-primary btn-big" data-move="raise">${ui.amt >= maxTo ? 'All in' : `${top ? 'Raise to' : 'Bet'} ${money(ui.amt)}`}</button></div>` : ''}`;
  } else if ((s.phase === 'showdown' || s.phase === 'over') && isVip) {
    acts = `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next hand'}</button>`;
  } else if (s.phase === 'showdown') acts = `<p class="pk-wait">Waiting for the next hand…</p>`;

  el.innerHTML = `<div class="pk pk-phone">
    <div class="pk-top ${location.pathname.includes('solo') ? 'solo' : ''}"><span>Hand ${s.hand} · ${s.blinds[0]}/${s.blinds[1]}</span><span>Chips <b>${money(stack)}</b>${mine ? ` · in ${money(mine)}` : ''}</span></div>
    <div class="pk-banner">${banner}</div>
    ${others}${felt}
    <div class="pk-mine">${out ? '' : hole.length ? hole.map((c) => cardImg(c, folded ? 'dim' : '')).join('') : backImg() + backImg()}</div>
    <div class="pk-hand-name">${!folded && !out ? esc(made) : ''}</div>
    <div class="pk-err">${s.error?.to === me ? esc(s.error.text) : ''}</div>
    ${acts}</div>`;

  el.querySelectorAll('[data-move]').forEach((b) => (b.onclick = () => {
    const move = b.dataset.move;
    sendAction('game:act', move === 'raise' ? { move, to: ui.amt } : { move });
    ui.open = false;
  }));
  el.querySelector('[data-open]')?.addEventListener('click', () => { ui.open = !ui.open; rerender(); });
  const step = Math.max(s.blinds[1], 5);
  el.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => { ui.amt += Number(b.dataset.step) * step; rerender(); }));
  el.querySelectorAll('[data-to]').forEach((b) => (b.onclick = () => { ui.amt = Number(b.dataset.to); rerender(); }));
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction('game:next'));
}

// ---------- test bots: a bot phone plays like a medium robot ----------
import { soloMove } from './solo.js';
let botSent = '';
export function botMove({ state: s, priv = {}, me, sendAction }) {
  const m = soloMove({ state: s, priv, me, level: 'medium' });
  if (m) {
    const key = `${s.hand}|${s.street}|${JSON.stringify(s.bets)}|${s.turn}`;
    if (botSent !== key) { botSent = key; setTimeout(() => sendAction(m[0], m[1]), 500); }
  }
  return true;
}
export { soloMove };
