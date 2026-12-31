// TV view for blackjack: the dealer at the top, everyone's seats around the curve of the table.
import { esc, nameOf } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
import { bjStyles, handHtml, dealerHtml, chips, money } from './shared.js';
import { handValue } from './rules.js';
import { MIN_BET } from './engine.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  bjStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  const n = s.seats.length;
  const cur = s.turn?.id;
  let banner;
  if (s.phase === 'bet') banner = `Round ${s.round} · Place your bets · ${s.ready.length} of ${s.seats.filter((id) => s.chips[id] >= MIN_BET).length} ready`;
  else if (s.phase === 'play') banner = cur ? `${name(cur)}’s turn` : 'Dealing…';
  else if (s.phase === 'dealer') banner = `Dealer ${handValue(s.dealer).total > 21 ? 'busts!' : 'plays'}`;
  else {
    const d = handValue(s.dealer).total;
    banner = d > 21 ? 'Dealer busts! Everyone still in wins' : `Dealer has ${d}`;
  }

  const seats = s.seats.map((id, i) => {
    // Spread the seats along the bottom curve, from left to right.
    const t = n === 1 ? 0.5 : i / (n - 1);
    const a = Math.PI * (0.92 - 0.84 * t);
    const x = 50 + 42 * Math.cos(a), y = 34 + 50 * Math.sin(a);
    const person = players.find((p) => p.id === id)?.person;
    const hs = s.hands[id];
    const res = s.results[id];
    const won = res?.some((r) => r.net > 0), lost = res && res.every((r) => r.net < 0);
    const pose = id === cur ? 'thinking' : won ? 'cheering' : lost ? 'eliminated' : 'idle';
    let status = '';
    if (s.phase === 'bet') status = s.chips[id] < MIN_BET ? 'Out of chips' : s.ready.includes(id) ? '✔ Ready' : 'Betting…';
    else if (!hs) status = 'Sitting out';
    const hands = hs ? hs.map((h, k) => handHtml(h, { result: res?.[k], active: cur === id && s.turn.i === k && s.phase === 'play', key: `${id}${k}` })).join('') : '';
    return `<div class="bj-seat ${id === cur ? 'now' : ''}" style="left:${x}%;top:${y}%" data-key="s${id}">
      <div class="bj-hands">${hands}</div>
      ${s.phase === 'bet' && s.bets[id] ? chips(s.bets[id]) : hs ? chips(hs.reduce((a, h) => a + h.bet, 0)) : ''}
      ${spriteHtml(person, pose, 48)}
      <div class="nm">${name(id)}</div>
      <div class="stk">${money(s.chips[id])}</div>
      ${status ? `<div class="st">${status}</div>` : ''}</div>`;
  }).join('');

  const standings = [...s.seats].sort((a, b) => (s.chips[b] - (s.loans[b] || 0)) - (s.chips[a] - (s.loans[a] || 0)));
  const btn = s.phase === 'done' ? 'Next round' : s.phase === 'bet' && s.ready.length ? `Deal${s.ready.length < s.seats.length ? ' now' : ''}` : '';
  el.innerHTML = `<div class="pk"><div class="pk-banner">${banner}</div>
    <div class="bj-tv">
      <div class="bj-table">
        <div class="bj-dealer"><span>Dealer</span>${s.dealer.length ? dealerHtml(s.dealer) : ''}</div>
        <div class="bj-rule">Blackjack pays 3 to 2 · Dealer stands on 17</div>
        ${s.phase === 'bet' ? '<div class="bj-msg">Place your bets on your phone</div>' : ''}
        ${seats}
      </div>
      <div class="pk-side">
        <div class="pk-info"><div><span>Round</span><b>${s.round}</b></div>
          ${standings.map((id) => `<div><span>${name(id)}</span><b>${money(s.chips[id])}${s.loans[id] ? ` <small style="opacity:.6">(owes ${money(s.loans[id])})</small>` : ''}</b></div>`).join('')}</div>
        <ul class="pk-log">${(s.log || []).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        ${btn ? `<button class="btn btn-primary btn-big" id="bj-go">${btn}</button>` : ''}
        ${s.phase === 'play' && cur ? '<button class="btn btn-ghost small" id="bj-skip">Stand for them</button>' : ''}
      </div>
    </div></div>`;
  el.querySelector('#bj-go')?.addEventListener('click', () => sendAction(s.phase === 'done' ? 'game:next' : 'game:deal'));
  const skip = el.querySelector('#bj-skip');
  if (skip) skip.onclick = () => {
    if (skip.dataset.armed) { sendAction('game:skip'); return; }
    skip.dataset.armed = '1'; skip.textContent = `Press again to stand for ${nameOf(cur, players)}`;
    setTimeout(() => { if (skip.isConnected) { delete skip.dataset.armed; skip.textContent = 'Stand for them'; } }, 4000);
  };
}
