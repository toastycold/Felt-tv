// TV view for Rook: the table with the four seats and the trick, the bid, trump, and the team scores.
import { rkStyles, rcard, nameFor, trumpTag, COLOR_NAMES } from './shared.js';
import { teamOf } from './rules.js';

const POS = [[50, 88], [10, 50], [50, 12], [90, 50]];        // seat label spots: bottom, left, top, right
const CARD = [[50, 66], [30, 50], [50, 34], [70, 50]];       // where each seat's card lands
export function renderBoard(el, { state: s, players, sendAction }) {
  rkStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => nameFor(s, players, id);
  const teamNames = (t) => s.seats.filter((_, k) => teamOf(k) === t).map(name).join(' & ');
  if (s.phase === 'setup') {
    el.innerHTML = `<div style="text-align:center;display:grid;gap:.8rem;justify-items:center"><h2 style="margin:0;font:900 3rem var(--display)">Rook</h2>
      <p class="rk-note" style="font-size:1.2rem">Partners sit across: <b style="color:#79b8ff">${teamNames(0)}</b> vs <b style="color:#ff9f80">${teamNames(1)}</b></p>
      <div class="rk-pick">Play to <button class="btn btn-ghost ${s.target === 300 ? 'on' : ''}" data-t="300">300</button><button class="btn btn-ghost ${s.target === 500 ? 'on' : ''}" data-t="500">500</button>
      &nbsp; Lowest bid <button class="btn btn-ghost ${s.minBid === 70 ? 'on' : ''}" data-m="70">70</button><button class="btn btn-ghost ${s.minBid === 100 ? 'on' : ''}" data-m="100">100</button></div>
      <button class="btn btn-primary btn-big" data-begin data-tv-primary>Start</button></div>`;
    el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => sendAction('game:set', { target: Number(b.dataset.t) })));
    el.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => sendAction('game:set', { minBid: Number(b.dataset.m) })));
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  const bt = s.bidder ? teamOf(s.seats.indexOf(s.bidder)) : -1;
  const seatInfo = (id, k) => {
    let sub = `${s.handCounts[id] ?? 0} cards`;
    if (s.phase === 'bid') sub = s.bids[id] === 'pass' ? 'passed' : s.bids[id] ? `bid ${s.bids[id]}` : '…';
    if (id === s.bidder) sub = `bid ${s.high.amt} · ${sub}`;
    return `<div class="rk-seat t${teamOf(k)} ${id === s.current ? 'now' : ''}" style="left:${POS[k][0]}%;top:${POS[k][1]}%">${name(id)}<small>${sub}</small></div>`;
  };
  const trick = s.trick.map((t) => { const k = s.seats.indexOf(t.by); return `<div class="rk-play" style="left:${CARD[k][0]}%;top:${CARD[k][1]}%">${rcard(t.card)}</div>`; }).join('');
  let center = '';
  if (s.phase === 'bid') center = `<div class="rk-play" style="left:50%;top:50%;text-align:center"><div class="rk-big" style="font-size:1.6rem">${s.high ? `High bid: ${s.high.amt}<br><small style="font-size:.7em">${name(s.high.by)}</small>` : 'Bidding'}</div><div style="display:flex;gap:4px;justify-content:center;--cw:2.4rem;margin-top:.4rem">${[0, 1, 2, 3, 4].map(() => rcard(null)).join('')}</div><small>The nest</small></div>`;
  if (s.phase === 'nest') center = `<div class="rk-play" style="left:50%;top:50%;text-align:center"><div class="rk-big" style="font-size:1.5rem">${name(s.bidder)} took the bid at ${s.high.amt}</div><p class="rk-note">Picking up the nest and naming trump…</p></div>`;
  if (s.phase === 'handover' || s.phase === 'over') {
    const res = (t) => `<b style="color:${t ? '#ff9f80' : '#79b8ff'}">${teamNames(t)}</b>: took ${s.taken[t]}${t === bt ? (s.made ? ` · made the ${s.high.amt} bid ✓` : ` · went set, −${s.high.amt}`) : ''}`;
    center = `<div class="rk-play" style="left:50%;top:50%;text-align:center;display:grid;gap:.5rem;width:70%"><div class="rk-big" style="font-size:1.8rem">${s.phase === 'over' ? `${teamNames(s.winnerTeam)} win! 🐦‍⬛` : 'Hand over'}</div><div>${res(0)}</div><div>${res(1)}</div>
      <div style="display:flex;gap:4px;justify-content:center;--cw:2.2rem;align-items:center"><small>Nest:&nbsp;</small>${(s.discardsShown || []).map((i) => rcard(i)).join('')}</div>
      <div><button class="btn btn-primary btn-big" data-next data-tv-primary>${s.phase === 'over' ? 'Play again' : 'Next hand'}</button></div></div>`;
  }
  const team = (t) => `<div class="rk-team ${s.winnerTeam === t ? 'won' : ''}" style="border-left:5px solid ${t ? '#ff9f80' : '#79b8ff'}"><span>${teamNames(t)}<br><small>${s.phase === 'play' ? `${s.tricks[t]} tricks · ${s.taken[t]} pts this hand` : s.phase === 'handover' || s.phase === 'over' ? `${s.handPts[t] >= 0 ? '+' : ''}${s.handPts[t]} this hand` : ''}</small></span><b style="font-size:1.4rem">${s.scores[t]}</b></div>`;
  el.innerHTML = `<div class="rk-tv"><div class="rk-table">${s.seats.map(seatInfo).join('')}${trick}${center}</div>
    <div class="rk-side">${s.trump >= 0 ? `<div>${trumpTag(s.trump)}</div>` : ''}${s.high && s.phase !== 'bid' ? `<div>Bid: <b>${s.high.amt}</b> by ${name(s.bidder)}</div>` : ''}${team(0)}${team(1)}
      ${s.lastTrick && s.phase === 'play' ? `<div style="display:grid;gap:.2rem;justify-items:center"><small>Last trick: ${name(s.lastTrick.winner)}</small><div style="display:flex;gap:3px;--cw:2rem">${s.lastTrick.cards.map((t) => rcard(t.card)).join('')}</div></div>` : ''}
      <p class="rk-note" style="font-size:.85rem">Play to ${s.target}. Counters: 5s 5 · 10s & 14s 10 · 1s 15 · Rook 20 · last trick 20</p></div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
  void COLOR_NAMES;
}
