// Phone view for blackjack: place your bet with chip buttons, then Hit / Stand / Double / Split.
import { esc, nameOf } from '../../js/ui.js';
import { bjStyles, handHtml, dealerHtml, money } from './shared.js';
import { cardValue, handValue } from './rules.js';
import { MIN_BET, LOAN } from './engine.js';
import { soloMove } from './solo.js';

const CHIPS = [[5, '#c8352e'], [25, '#1f8a4c'], [100, '#1d1d1d'], [500, '#7a3fbf']];

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  bjStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const noTv = !!ctx.peek || !!ctx.noTv;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const isVip = players[0]?.id === me || noTv;
  if (!s.seats.includes(me)) {
    el.innerHTML = '<div class="pk pk-phone"><div class="pk-banner">Watching</div><p class="pk-wait">The table seats 7. You’ll get a seat when one opens.</p></div>';
    return;
  }
  const chipsNow = s.chips[me] || 0, bet = s.bets[me] || 0, hs = s.hands[me];
  const cur = s.turn?.id, myTurn = s.phase === 'play' && cur === me;
  const res = s.results[me];

  let banner, body = '', acts = '';
  if (s.phase === 'bet') {
    const ready = s.ready.includes(me);
    if (chipsNow < MIN_BET) {
      banner = 'Out of chips';
      body = `<p class="pk-wait">The bank will lend you ${LOAN} chips. It keeps track of what you owe.</p>`;
      acts = `<button class="btn btn-primary btn-big" data-loan>Borrow ${LOAN}</button>`;
    } else {
      banner = ready ? 'Bet placed' : 'Place your bet';
      body = `<div class="bj-betbox">
        <div class="bj-betamt">${money(bet)}</div>
        ${ready ? '<p class="pk-wait">Waiting for the others…</p>' : `<div class="bj-chipbtns">${CHIPS.map(([v, c]) => `<button style="--c:${c}" data-add="${v}" ${bet + v > chipsNow ? 'disabled' : ''}>${v}</button>`).join('')}</div>
        <div class="bj-row"><button class="btn btn-ghost small" data-clear>Clear</button><button class="btn btn-ghost small" data-half>½</button><button class="btn btn-ghost small" data-dbl ${bet * 2 > chipsNow ? 'disabled' : ''}>×2</button><button class="btn btn-ghost small" data-all>All in</button></div>`}</div>`;
      acts = ready ? `<button class="btn btn-ghost btn-big" data-unready>Change bet</button>`
        : `<button class="btn btn-primary btn-big" data-ready ${bet >= MIN_BET ? '' : 'disabled'}>${bet >= MIN_BET ? `Bet ${money(bet)}` : `Smallest bet is ${MIN_BET}`}</button>`;
      if (isVip && s.ready.length && !ready) acts += '';
      if (isVip && ready && s.ready.length < s.seats.filter((id) => s.chips[id] >= MIN_BET).length) acts += `<button class="btn btn-primary btn-big" data-deal style="margin-top:.4rem">Deal now</button>`;
    }
  } else {
    if (s.phase === 'play') banner = myTurn ? 'Your turn' : !hs ? 'Sitting out this round' : cur ? `${name(cur)}’s turn` : '';
    else if (s.phase === 'dealer') banner = 'Dealer’s turn';
    else {
      const net = (res || []).reduce((a, r) => a + r.net, 0);
      banner = !res ? 'Round over' : net > 0 ? `You won ${money(net)}! 🎉` : net < 0 ? `You lost ${money(-net)}` : 'Push: you get your bet back';
    }
    const dealer = `<div class="bj-felt"><span class="lbl">Dealer</span>${dealerHtml(s.dealer)}
      ${noTv ? `<div class="bj-others">${s.seats.filter((id) => id !== me && s.hands[id]).map((id) => `<div class="bj-o ${id === cur ? 'now' : ''}"><b>${name(id)}</b>${s.hands[id].map((h, k) => handHtml(h, { result: s.results[id]?.[k] })).join('')}</div>`).join('')}</div>` : ''}</div>`;
    body = `${dealer}<div class="bj-mine">${hs ? hs.map((h, k) => handHtml(h, { result: res?.[k], active: myTurn && s.turn.i === k })).join('') : ''}</div>`;
    if (myTurn) {
      const h = hs[s.turn.i], two = h.cards.length === 2;
      const canDouble = two && chipsNow >= h.bet;
      const canSplit = two && cardValue(h.cards[0]) === cardValue(h.cards[1]) && hs.length < 4 && chipsNow >= h.bet;
      acts = `<div class="bj-acts">
        <button class="btn btn-primary btn-big" data-move="hit">Hit</button>
        <button class="btn btn-primary btn-big" data-move="stand">Stand</button>
        <button class="btn btn-ghost btn-big" data-move="double" ${canDouble ? '' : 'disabled'}>Double</button>
        <button class="btn btn-ghost btn-big" data-move="split" ${canSplit ? '' : 'disabled'}>Split</button></div>
        <p class="pk-wait">You have ${handValue(h.cards).total}. The dealer shows ${s.dealer[0] ? cardValue(s.dealer[0]) === 11 ? 'an ace' : cardValue(s.dealer[0]) : '?'}.</p>`;
    } else if (s.phase === 'done' && isVip) acts = '<button class="btn btn-primary btn-big" data-next>Next round</button>';
    else if (s.phase === 'done') acts = '<p class="pk-wait">Waiting for the next round…</p>';
  }

  el.innerHTML = `<div class="pk bj-phone">
    <div class="pk-top ${location.pathname.includes('solo') ? 'solo' : ''}"><span>Round ${s.round}</span><span>Chips <b>${money(chipsNow)}</b>${s.loans[me] ? ` · owes ${money(s.loans[me])}` : ''}</span></div>
    <div class="pk-banner">${banner}</div>
    ${body}
    <div class="pk-err">${s.error?.to === me ? esc(s.error.text) : ''}</div>
    ${acts}</div>`;

  const setBet = (v) => sendAction('game:bet', { amount: Math.max(0, Math.min(chipsNow, v)) });
  el.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => setBet(bet + Number(b.dataset.add))));
  el.querySelector('[data-clear]')?.addEventListener('click', () => setBet(0));
  el.querySelector('[data-half]')?.addEventListener('click', () => setBet(Math.round(bet / 2 / 5) * 5));
  el.querySelector('[data-dbl]')?.addEventListener('click', () => setBet(bet * 2));
  el.querySelector('[data-all]')?.addEventListener('click', () => setBet(chipsNow));
  el.querySelector('[data-ready]')?.addEventListener('click', () => sendAction('game:ready'));
  el.querySelector('[data-unready]')?.addEventListener('click', () => setBet(bet));
  el.querySelector('[data-loan]')?.addEventListener('click', () => sendAction('game:loan'));
  el.querySelector('[data-deal]')?.addEventListener('click', () => sendAction('game:deal'));
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction('game:next'));
  el.querySelectorAll('[data-move]').forEach((b) => (b.onclick = () => sendAction('game:move', { move: b.dataset.move })));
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
