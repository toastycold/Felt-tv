// Phone view for Rook: bid, bury the nest and name trump, then tap a card and Play it.
import { rkStyles, rcard, nameFor, trumpTag, sortHand, COLORS, COLOR_NAMES } from './shared.js';
import { legal, teamOf } from './rules.js';
import { dragCards } from '../../js/drag.js';

let ui = { k: '', sel: null, bury: [], trump: -1, amt: 0 };
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  rkStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  const name = (id) => nameFor(s, players, id, me);
  const seat = s.seats.indexOf(me), myTeam = teamOf(seat), partner = s.seats[(seat + 2) % 4];
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="rk-phone"><div class="rk-big">Rook</div><p class="rk-note">Your partner: <b>${name(partner)}</b> (sitting across from you)</p>
      ${vip ? `<div class="rk-pick">To <button class="btn btn-ghost ${s.target === 300 ? 'on' : ''}" data-t="300">300</button><button class="btn btn-ghost ${s.target === 500 ? 'on' : ''}" data-t="500">500</button></div>
      <div class="rk-pick">Lowest bid <button class="btn btn-ghost ${s.minBid === 70 ? 'on' : ''}" data-m="70">70</button><button class="btn btn-ghost ${s.minBid === 100 ? 'on' : ''}" data-m="100">100</button></div><button class="btn btn-primary btn-big" data-begin>Start</button>` : '<p class="rk-note">Waiting for the host to start…</p>'}</div>`;
    el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => sendAction('game:set', { target: Number(b.dataset.t) })));
    el.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => sendAction('game:set', { minBid: Number(b.dataset.m) })));
    el.querySelector('[data-begin]')?.addEventListener('click', () => sendAction('game:begin'));
    return;
  }
  const scores = `<div class="rk-team"><span>You & ${name(partner)}</span><b>${s.scores[myTeam]}</b></div><div class="rk-team"><span>${s.seats.filter((_, k) => teamOf(k) !== myTeam).map(name).join(' & ')}</span><b>${s.scores[1 - myTeam]}</b></div>`;
  if (s.phase === 'handover' || s.phase === 'over') {
    const bt = teamOf(s.seats.indexOf(s.bidder));
    el.innerHTML = `<div class="rk-phone"><div class="rk-big">${s.phase === 'over' ? (s.winnerTeam === myTeam ? 'You win! 🎉' : 'The other team wins') : 'Hand over'}</div>
      <p class="rk-note">${bt === myTeam ? (s.made ? `Your team made the ${s.high.amt} bid.` : `Your team went set: −${s.high.amt}.`) : (s.made ? `They made their ${s.high.amt} bid.` : `They went set on ${s.high.amt}!`)} You took ${s.taken[myTeam]} points.</p>
      ${scores}${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next hand'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }
  const hand = priv.hand || [], mine = s.current === me;
  const k = `${s.moveN}|${hand.length}|${s.phase}`;
  if (ui.k !== k) ui = { k, sel: null, bury: s.phase === 'nest' && ui.k.endsWith('nest') ? ui.bury : [], trump: s.phase === 'nest' ? ui.trump : -1, amt: s.high ? s.high.amt + 5 : s.minBid };
  let say = '', btns = '', extra = '', cards = '';
  const sorted = sortHand(hand, s.trump);
  if (s.phase === 'bid') {
    const floor = s.high ? s.high.amt + 5 : s.minBid;
    ui.amt = Math.max(ui.amt, floor);
    say = mine ? (s.high ? `High bid is ${s.high.amt} (${name(s.high.by)}). Your bid?` : 'You bid first') : `${name(s.current)} is bidding${s.high ? ` · high bid ${s.high.amt}` : ''}`;
    if (mine) btns = `<button class="btn btn-ghost" data-amt="-5" ${ui.amt <= floor ? 'disabled' : ''}>−5</button><span class="rk-amt">${ui.amt}</span><button class="btn btn-ghost" data-amt="5" ${ui.amt >= 200 ? 'disabled' : ''}>+5</button><button class="btn btn-primary" data-bid>Bid ${ui.amt}</button><button class="btn btn-ghost" data-pass>Pass</button>`;
    cards = sorted.map((id) => rcard(id)).join('');
  } else if (s.phase === 'nest') {
    if (!mine) { say = `${name(s.bidder)} took the bid at ${s.high.amt} and is picking trump…`; cards = sorted.map((id) => rcard(id)).join(''); }
    else {
      say = ui.bury.length < 5 ? `You got the nest! Tap 5 cards to bury (${ui.bury.length}/5)` : ui.trump < 0 ? 'Now pick trump' : 'Ready?';
      extra = `<div class="rk-btns">${COLORS.map((c, i) => `<button class="rk-col ${ui.trump === i ? 'on' : ''}" style="--k:${c}" data-trump="${i}">${COLOR_NAMES[i]}</button>`).join('')}</div>`;
      btns = `<button class="btn btn-primary" data-nest ${ui.bury.length === 5 && ui.trump >= 0 ? '' : 'disabled'}>Bury & name trump</button>`;
      cards = sortHand(hand, ui.trump).map((id) => rcard(id, { attr: `data-c="${id}"`, cls: ui.bury.includes(id) ? 'bury' : '' })).join('');
    }
  } else {
    const ok = mine && !s.trickDone ? legal(hand, s.trick, s.trump) : [];
    say = s.trickDone ? 'Trick done' : mine ? (s.trick.length ? 'Your turn: follow the color if you can' : 'Your lead') : `${name(s.current)}'s turn`;
    if (mine && ui.sel != null) btns = `<button class="btn btn-primary" data-play>Play it</button>`;
    cards = sorted.map((id) => rcard(id, { attr: ok.includes(id) ? `data-c="${id}"` : '', cls: `${mine && !ok.includes(id) ? 'dim' : ''} ${ui.sel === id ? 'sel' : ''}` })).join('');
    extra = `<div class="rk-mini">${s.trick.map((t) => `<span>${rcard(t.card)}${name(t.by)}</span>`).join('') || '<small class="rk-note">No cards played yet</small>'}</div>`;
  }
  el.innerHTML = `<div class="rk-phone"><div>${trumpTag(s.trump)} ${s.high && s.phase !== 'bid' ? `<small>Bid ${s.high.amt} · ${name(s.bidder)}</small>` : ''}</div><div class="rk-big">${say}</div>
    ${s.phase === 'play' ? extra : ''}<div class="rk-btns">${btns}</div>${s.phase === 'nest' && mine ? extra : ''}<div class="rk-hand">${cards}</div>
    ${s.phase === 'play' ? `<p class="rk-note" style="font-size:.8rem">This hand: your team ${s.taken[myTeam]} pts (${s.tricks[myTeam]} tricks), them ${s.taken[1 - myTeam]}</p>` : ''}${scores}</div>`;
  const redraw = () => renderPlayer(el, ctx);
  el.querySelectorAll('[data-amt]').forEach((b) => (b.onclick = () => { ui.amt += Number(b.dataset.amt); redraw(); }));
  el.querySelector('[data-bid]')?.addEventListener('click', () => sendAction('game:bid', { amt: ui.amt }));
  el.querySelector('[data-pass]')?.addEventListener('click', () => sendAction('game:bid', { pass: true }));
  el.querySelectorAll('[data-trump]').forEach((b) => (b.onclick = () => { ui.trump = Number(b.dataset.trump); redraw(); }));
  el.querySelector('[data-nest]')?.addEventListener('click', () => sendAction('game:nest', { cards: ui.bury, trump: ui.trump }));
  el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
    const id = Number(b.dataset.c);
    if (s.phase === 'nest') ui.bury = ui.bury.includes(id) ? ui.bury.filter((x) => x !== id) : ui.bury.length < 5 ? [...ui.bury, id] : ui.bury;
    else ui.sel = ui.sel === id ? null : id;
    redraw();
  }));
  el.querySelector('[data-play]')?.addEventListener('click', () => sendAction('game:play', { card: ui.sel }));
  // Drag a card into the middle to play it.
  dragCards(el, {
    from: '[data-c]',
    what: (b) => (s.phase === 'play' && mine && !s.trickDone ? Number(b.dataset.c) : null),
    targets: () => [el.querySelector('.rk-mini')],
    drop: (c) => sendAction('game:play', { card: c }),
  });
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  if (s.current !== me || botSent === `${s.moveN}`) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = `${s.moveN}`; setTimeout(() => sendAction(mv[0], mv[1]), 900); return true;
}
