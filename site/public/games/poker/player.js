// Phone view for poker: your two cards, what it costs to stay in, and Fold / Check / Call / Raise.
import { esc, nameOf } from '../../js/ui.js';
import { pokerStyles, cardImg, backImg, slot, chips, money, avatar } from './shared.js';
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
  const head = (right) => `<div class="pk-head ${location.pathname.includes('solo') ? 'solo' : ''}"><span>${s.phase === 'setup' ? 'Texas Hold’em' : `Hand ${s.hand} · Blinds ${s.blinds[0]}/${s.blinds[1]}`}</span><span>${right}</span></div>`;
  if (!s.seats.includes(me)) {
    el.innerHTML = '<div class="pk pk-phone"><div class="pk-status">Watching</div><p class="pk-wait">Poker seats up to 8. Follow along on the TV.</p></div>';
    return;
  }
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="pk pk-phone">${head('')}${setupHtml(s, isVip)}</div>`;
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
  const minTo = Math.min(top + s.minRaise, mine + stack), maxTo = mine + stack;
  const key = `${s.hand}|${s.street}|${top}|${myTurn}`;
  if (ui.key !== key) ui = { key, amt: minTo, open: false };
  ui.amt = Math.max(minTo, Math.min(maxTo, ui.amt));
  const made = hole.length === 2 && s.board?.length >= 3 && !folded && !out ? best(hole.concat(s.board)).name : '';
  const winners = new Set((s.result?.pots || []).flatMap((p) => p.winners));

  let status;
  if (s.phase === 'over') status = s.winner === me ? 'You win the game! 🏆' : `${name(s.winner)} wins the game`;
  else if (s.phase === 'showdown') status = winners.has(me) ? `You win ${money(s.result.pots.filter((p) => p.winners.includes(me)).reduce((a, p) => a + Math.floor(p.amount / p.winners.length), 0))}! 🎉` : resultLine(s, name);
  else if (out) status = 'You’re out of chips';
  else if (folded) status = 'You folded this hand';
  else if (myTurn) status = owe ? `Your turn · ${money(owe)} to call` : 'Your turn';
  else status = cur ? `${name(cur)} is thinking…` : s.runout ? 'All in! Dealing the rest…' : '';

  // No TV in the room: everyone else sits around the top of your screen.
  const ring = noTv ? `<div class="pk-ring">${s.seats.filter((id) => id !== me).map((id) => {
    const p = players.find((x) => x.id === id);
    const shown = s.shown?.[id];
    const tag = s.out.includes(id) ? '' : s.phase === 'showdown' && s.result?.names?.[id] ? s.result.names[id] : s.bets?.[id] ? `Bet ${money(s.bets[id])}` : s.lastMove?.[id] || '';
    return `<div class="pk-o ${id === cur ? 'now' : ''} ${s.folded?.includes(id) ? 'fold' : ''} ${s.out.includes(id) ? 'out' : ''}" data-key="o${id}">
      ${avatar(p?.person, p?.name, winners.has(id) ? 'cheering' : 'idle', 36)}
      <div class="pk-plate"><span class="nm">${name(id)}</span><span class="stk">${s.out.includes(id) ? 'Out' : money(s.stacks[id])}</span></div>
      ${shown ? `<div class="shown">${shown.map((c) => cardImg(c)).join('')}</div>` : tag ? `<span class="tag">${esc(tag)}</span>` : ''}
      ${s.seats.indexOf(id) === s.button ? '<span class="pk-dealer" style="position:absolute;top:0;right:.3rem;font-size:.6rem">D</span>' : ''}</div>`;
  }).join('')}</div>` : '';
  const felt = `<div class="pk-felt">${ring}
    <div class="pk-pot">${chips(pot) || '&nbsp;'}</div>
    <div class="pk-boardrow">${Array.from({ length: 5 }, (_, i) => (s.board?.[i] ? cardImg(s.board[i]) : slot())).join('')}</div></div>`;

  let bottom;
  if (s.phase === 'showdown' || s.phase === 'over') {
    bottom = isVip ? `<button class="pk-next" data-next>${s.phase === 'over' ? 'Play again' : 'Next hand'}</button>` : '<p class="pk-wait">Waiting for the next hand…</p>';
  } else {
    const canRaise = myTurn && stack > owe;
    const callTxt = owe ? (owe >= stack ? `All in<small>${money(stack)}</small>` : `Call<small>${money(owe)}</small>`) : 'Check';
    const sheet = ui.open && canRaise ? `<div class="pk-sheet">
      <div class="amt"><span data-amt>${ui.amt >= maxTo ? 'All in' : money(ui.amt)}</span><small>${top ? 'raise to' : 'bet'}</small></div>
      <input type="range" min="${minTo}" max="${maxTo}" step="${Math.max(1, s.blinds[0])}" value="${ui.amt}" aria-label="Bet amount" data-slide>
      <div class="pk-pre">${[['Min', minTo], ['½ pot', top + Math.round(pot / 2)], ['¾ pot', top + Math.round(pot * 0.75)], ['Pot', top + pot], ['All in', maxTo]].map(([t, v]) => `<button data-to="${Math.max(minTo, Math.min(maxTo, v))}">${t}</button>`).join('')}</div>
      <button class="go" data-move="raise">${top ? 'Raise' : 'Bet'}</button></div>` : '';
    bottom = `${sheet}<div class="pk-bar">
      <button class="f" data-move="fold" ${myTurn && owe ? '' : 'disabled'}>Fold</button>
      <button class="c" data-move="${owe ? 'call' : 'check'}" ${myTurn ? '' : 'disabled'}>${callTxt}</button>
      <button class="r" data-open ${canRaise ? '' : 'disabled'}>${ui.open ? 'Close' : top ? 'Raise' : 'Bet'}</button></div>`;
  }

  el.innerHTML = `<div class="pk pk-phone">
    ${head(`Chips <b>${money(stack)}</b>`)}
    ${felt}
    <div class="pk-status">${status}</div>
    <div class="pk-me"><div class="cards">${out ? '' : hole.length ? hole.map((c) => cardImg(c, folded ? 'dim' : '')).join('') : backImg() + backImg()}</div></div>
    <div style="text-align:center"><span class="pk-handname">${esc(made)}</span></div>
    <div class="pk-err">${s.error?.to === me ? esc(s.error.text) : ''}</div>
    ${bottom}</div>`;

  el.querySelectorAll('[data-move]').forEach((b) => (b.onclick = () => {
    const move = b.dataset.move;
    sendAction('game:act', move === 'raise' ? { move, to: ui.amt } : { move });
    ui.open = false;
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(15);
  }));
  el.querySelector('[data-open]')?.addEventListener('click', () => { ui.open = !ui.open; rerender(); });
  const slide = el.querySelector('[data-slide]');
  if (slide) slide.oninput = () => {
    ui.amt = Number(slide.value);
    el.querySelector('[data-amt]').textContent = ui.amt >= maxTo ? 'All in' : money(ui.amt);
  };
  el.querySelectorAll('[data-to]').forEach((b) => (b.onclick = () => { ui.amt = Number(b.dataset.to); rerender(); }));
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction('game:next'));
  if (myTurn && ui.buzz !== key) { ui.buzz = key; if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([30, 40, 30]); }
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
