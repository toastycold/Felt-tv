// TV view for blackjack: the dealer at the top, each player's betting spot along the curve of the table.
import { esc, nameOf } from '../../js/ui.js';
import { bjStyles, handHtml, dealerHtml, chips, money, avatar } from './shared.js';
import { handValue } from './rules.js';
import { MIN_BET } from './engine.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  bjStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  const n = s.seats.length;
  const cur = s.turn?.id;
  const betting = s.seats.filter((id) => s.chips[id] >= MIN_BET);
  let msg = '';
  if (s.phase === 'bet') msg = `Place your bets · ${s.ready.length} of ${betting.length} ready`;
  else if (s.phase === 'play') msg = cur ? `${name(cur)}’s turn` : '';
  else if (s.phase === 'dealer') msg = 'Dealer plays…';
  else { const d = handValue(s.dealer).total; msg = d > 21 ? 'Dealer busts!' : `Dealer stands on ${d}`; }

  const seats = s.seats.map((id, i) => {
    // Spread the spots along the bottom curve, left to right.
    const t = n === 1 ? 0.5 : i / (n - 1);
    const a = Math.PI * (0.9 - 0.8 * t);
    const x = 50 + 41 * Math.cos(a), y = 40 + 55 * Math.sin(a);
    const p = players.find((q) => q.id === id);
    const hs = s.hands[id], res = s.results[id];
    const won = res?.some((r) => r.net > 0), lost = res && res.every((r) => r.net < 0);
    const pose = id === cur ? 'thinking' : won ? 'cheering' : lost ? 'eliminated' : 'idle';
    let spot;
    if (hs) spot = `<div class="bj-hands">${hs.map((h, k) => handHtml(h, { result: res?.[k], active: cur === id && s.turn.i === k && s.phase === 'play', key: `${id}${k}` })).join('')}</div>`;
    else if (s.phase === 'bet') spot = `<div class="bj-circle ${s.ready.includes(id) ? 'ready' : ''}">${s.bets[id] ? chips(s.bets[id]) : ''}</div>`;
    else spot = '<div class="bj-circle"></div>';
    const idle = (s.phase === 'bet' && s.chips[id] < MIN_BET) || (s.phase !== 'bet' && !hs);
    return `<div class="bj-seat ${id === cur ? 'now' : ''} ${idle ? 'idle' : ''}" style="left:${x}%;top:${y}%" data-key="s${id}">
      ${spot}
      <div class="who">${avatar(p?.person, p?.name, pose, 50)}
        <div class="pk-plate"><span class="nm">${name(id)}</span><span class="stk">${money(s.chips[id])}</span></div></div></div>`;
  }).join('');

  const btn = s.phase === 'done' ? 'Next round' : s.phase === 'bet' && s.ready.length ? 'Deal' : '';
  el.innerHTML = `<div class="pk"><div class="bj-wrap">
      <div class="bj-table"></div>
      <div class="bj-dealer"><span>Dealer</span>${s.dealer.length ? dealerHtml(s.dealer) : ''}</div>
      <div class="bj-rule">Blackjack pays 3 to 2<br>Dealer stands on all 17s</div>
      <div class="pk-hud"><span>Round ${s.round}</span></div>
      <div class="bj-msg">${msg}</div>
      ${seats}
      <div class="pk-corner">
        ${s.phase === 'play' && cur ? '<button class="btn btn-ghost small" id="bj-skip">Stand for them</button>' : ''}
        ${btn ? `<button class="btn btn-primary btn-big" id="bj-go">${btn}</button>` : ''}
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
