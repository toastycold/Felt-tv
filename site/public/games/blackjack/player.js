// Phone view for blackjack: place your bet with chip buttons, then Hit / Stand / Double / Split.
import { esc, nameOf } from '../../js/ui.js';
import { bjStyles, handHtml, dealerHtml, money, chips, CHIP_COLORS } from './shared.js';
import { cardValue } from './rules.js';
import { MIN_BET, LOAN } from './engine.js';
import { soloMove } from './solo.js';

const CHIPS = [5, 25, 100, 500];
let hist = [], histRound = -1, buzzed = '';

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  bjStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const noTv = !!ctx.peek || !!ctx.noTv;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const isVip = players[0]?.id === me || noTv;
  if (!s.seats.includes(me)) {
    el.innerHTML = '<div class="pk bj-phone"><div class="bj-status">Watching</div><p class="pk-wait">The table seats 7. You’ll get a seat when one opens.</p></div>';
    return;
  }
  if (histRound !== s.round) { hist = []; histRound = s.round; }
  const chipsNow = s.chips[me] || 0, bet = s.bets[me] || 0, hs = s.hands[me];
  const cur = s.turn?.id, myTurn = s.phase === 'play' && cur === me;
  const res = s.results[me];
  const ready = s.ready.includes(me);

  // The felt: dealer at the top, the others (when there's no TV), your spot at the bottom.
  const others = noTv ? `<div class="bj-others">${s.seats.filter((id) => id !== me && s.hands[id]).map((id) => `<div class="bj-o ${id === cur ? 'now' : ''}"><b>${name(id)}</b>${s.hands[id].map((h, k) => handHtml(h, { result: s.results[id]?.[k], bet: false })).join('')}</div>`).join('')}</div>` : '';
  let spot;
  if (s.phase === 'bet') spot = `<div class="bj-circle ${ready ? 'ready' : ''}">${bet ? chips(bet) : `<span class="empty">${chipsNow < MIN_BET ? 'No chips' : 'Tap chips to bet'}</span>`}</div>`;
  else if (hs) spot = `<div class="bj-hands">${hs.map((h, k) => handHtml(h, { result: res?.[k], active: myTurn && s.turn.i === k })).join('')}</div>`;
  else spot = '<p class="pk-wait">Sitting out this round</p>';
  const felt = `<div class="bj-felt">
    <div class="dl"><span>Dealer</span>${s.dealer.length ? dealerHtml(s.dealer) : ''}</div>
    ${others}
    <div class="bj-spot">${spot}</div></div>`;

  let status = '', bottom = '';
  if (s.phase === 'bet') {
    if (chipsNow < MIN_BET && !bet) {
      status = 'Out of chips';
      bottom = `<p class="pk-wait">The bank will lend you ${LOAN}. Everyone can see what you owe.</p><button class="bj-deal" data-loan>Borrow ${LOAN}</button>`;
    } else if (ready) {
      status = 'Bet placed';
      bottom = `<p class="pk-wait">Waiting for the others…</p><div class="bj-tools" style="grid-template-columns:1fr${isVip ? ' 1fr' : ''}"><button data-unready>Change bet</button>${isVip ? '<button data-deal>Deal now</button>' : ''}</div>`;
    } else {
      status = 'Place your bet';
      bottom = `<div class="bj-tray">${CHIPS.map((v) => `<button style="--c:${CHIP_COLORS[v]}" data-chip="${v}" ${bet + v > chipsNow ? 'disabled' : ''}>${v}</button>`).join('')}</div>
        <div class="bj-tools"><button data-undo ${hist.length ? '' : 'disabled'}>Undo</button><button data-clear ${bet ? '' : 'disabled'}>Clear</button><button data-dbl ${bet && bet * 2 <= chipsNow ? '' : 'disabled'}>×2</button></div>
        <button class="bj-deal" data-deal-me ${bet >= MIN_BET ? '' : 'disabled'}>${bet >= MIN_BET ? `Bet ${money(bet)}` : `Smallest bet is ${MIN_BET}`}</button>`;
    }
  } else {
    if (s.phase === 'play') status = myTurn ? (hs.length > 1 ? `Your turn · hand ${s.turn.i + 1} of ${hs.length}` : 'Your turn') : !hs ? '' : cur ? `${name(cur)} is playing…` : '';
    else if (s.phase === 'dealer') status = 'Dealer’s turn…';
    else {
      const net = (res || []).reduce((a, r) => a + r.net, 0);
      status = !res ? 'Round over' : net > 0 ? `You won ${money(net)}! 🎉` : net < 0 ? `You lost ${money(-net)}` : 'Push: your bet comes back';
    }
    if (s.phase === 'done') bottom = isVip ? '<button class="bj-deal" data-next>Next round</button>' : '<p class="pk-wait">Waiting for the next round…</p>';
    else {
      const h = myTurn ? hs[s.turn.i] : null, two = h?.cards.length === 2;
      const canDouble = !!h && two && chipsNow >= h.bet;
      const canSplit = !!h && two && cardValue(h.cards[0]) === cardValue(h.cards[1]) && hs.length < 4 && chipsNow >= h.bet;
      bottom = `<div class="bj-acts">
        <button class="double" data-move="double" ${canDouble ? '' : 'disabled'}><i>×2</i>Double</button>
        <button class="hit" data-move="hit" ${myTurn ? '' : 'disabled'}><i>+</i>Hit</button>
        <button class="stand" data-move="stand" ${myTurn ? '' : 'disabled'}><i>✋</i>Stand</button>
        <button class="split" data-move="split" ${canSplit ? '' : 'disabled'}><i>⇆</i>Split</button></div>`;
    }
  }

  el.innerHTML = `<div class="pk bj-phone">
    <div class="pk-head ${location.pathname.includes('solo') ? 'solo' : ''}"><span>Round ${s.round}</span><span>Chips <b>${money(chipsNow)}</b>${s.loans[me] ? ` · owes ${money(s.loans[me])}` : ''}</span></div>
    ${felt}
    <div class="bj-status">${status}</div>
    <div class="pk-err">${s.error?.to === me ? esc(s.error.text) : ''}</div>
    ${bottom}</div>`;

  const setBet = (v, push = true) => { if (push) hist.push(bet); sendAction('game:bet', { amount: Math.max(0, Math.min(chipsNow, v)) }); };
  el.querySelectorAll('[data-chip]').forEach((b) => (b.onclick = () => setBet(bet + Number(b.dataset.chip))));
  el.querySelector('[data-undo]')?.addEventListener('click', () => setBet(hist.pop() ?? 0, false));
  el.querySelector('[data-clear]')?.addEventListener('click', () => setBet(0));
  el.querySelector('[data-dbl]')?.addEventListener('click', () => setBet(bet * 2));
  el.querySelector('[data-deal-me]')?.addEventListener('click', () => sendAction('game:ready'));
  el.querySelector('[data-unready]')?.addEventListener('click', () => setBet(bet, false));
  el.querySelector('[data-loan]')?.addEventListener('click', () => sendAction('game:loan'));
  el.querySelector('[data-deal]')?.addEventListener('click', () => sendAction('game:deal'));
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction('game:next'));
  el.querySelectorAll('[data-move]').forEach((b) => (b.onclick = () => sendAction('game:move', { move: b.dataset.move })));
  const k = `${s.round}|${JSON.stringify(s.turn)}`;
  if (myTurn && buzzed !== k) { buzzed = k; if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([30, 40, 30]); }
}

// ---------- test bots: a bot phone plays basic strategy ----------
let botSent = '';
export function botMove({ state: s, me, sendAction }) {
  const m = soloMove({ state: s, me, level: 'hard' });
  if (m) {
    const key = `${s.round}|${s.phase}|${JSON.stringify(s.turn)}|${JSON.stringify(s.hands[me]?.map((h) => h.cards.length))}|${s.bets[me]}|${s.ready.length}`;
    if (botSent !== key) { botSent = key; setTimeout(() => sendAction(m[0], m[1]), 500); }
  }
  return true;
}
export { soloMove };
