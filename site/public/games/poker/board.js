// TV view for poker: the table with everyone's seat, chips, the board and the pot.
import { esc, nameOf } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
import { pokerStyles, cardImg, backImg, slot, chips, money, avatar } from './shared.js';
import { STACKS, SPEEDS, STREETS } from './engine.js';

const angle = (i, n) => Math.PI / 2 + (i * 2 * Math.PI) / n;   // seat 0 at the bottom, clockwise
let seen = new Set();

export const SPEED_WORDS = { off: 'Never', slow: 'Slowly', normal: 'Every 10 hands', fast: 'Quickly' };

export function setupHtml(s, can) {
  return `<div class="pk-setup"><h3>Table settings</h3>
    <div>Everyone starts with</div>
    <div class="pk-opts">${STACKS.map((v) => `<button data-start="${v}" class="${s.start === v ? 'on' : ''}" ${can ? '' : 'disabled'}>${money(v)} chips</button>`).join('')}</div>
    <div>Blinds go up</div>
    <div class="pk-opts">${Object.keys(SPEEDS).map((k) => `<button data-speed="${k}" class="${s.speed === k ? 'on' : ''}" ${can ? '' : 'disabled'}>${SPEED_WORDS[k]}</button>`).join('')}</div>
    ${can ? '<button class="btn btn-primary btn-big" data-deal>Deal</button>' : '<p class="muted">The VIP or the TV can deal.</p>'}</div>`;
}
export function wireSetup(el, sendAction) {
  el.querySelectorAll('[data-start]').forEach((b) => (b.onclick = () => sendAction('game:setup', { start: Number(b.dataset.start) })));
  el.querySelectorAll('[data-speed]').forEach((b) => (b.onclick = () => sendAction('game:setup', { speed: b.dataset.speed })));
  el.querySelector('[data-deal]')?.addEventListener('click', () => sendAction('game:deal'));
}

/** Who won what, for banners: "Sarah wins 340 with a flush". */
export function resultLine(s, name) {
  const r = s.result;
  if (!r) return '';
  return r.pots.map((p, i) => `${p.winners.map(name).join(' & ')} ${p.winners.length > 1 ? 'split' : 'wins'} ${r.pots.length > 1 ? (i ? 'a side pot of ' : 'the main pot of ') : ''}${money(p.amount)}${p.name ? ` with ${p.name.toLowerCase()}` : ''}`).join(' · ');
}

/** The little bubble over a seat: what they just did, or their hand at the showdown. */
export function actBubble(s, id) {
  if (s.out?.includes(id)) return '';
  const hn = s.phase === 'showdown' && s.result?.names?.[id];
  if (hn) return `<span class="pk-act hand">${esc(hn)}</span>`;
  const m = s.lastMove?.[id];
  if (!m || s.phase !== 'play') return '';
  const cls = m === 'Fold' ? 'fold' : m === 'All in' ? 'allin' : /^(Raise|Bet)/.test(m) ? 'raise' : /^Call/.test(m) ? 'call' : '';
  return `<span class="pk-act ${cls}">${esc(m)}</span>`;
}

export function renderBoard(el, { state: s, players, sendAction }) {
  pokerStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const n = s.seats.length;
  const name = (id) => esc(nameOf(id, players));
  const cur = s.turn >= 0 ? s.seats[s.turn] : null;
  const winners = new Set((s.result?.pots || []).flatMap((p) => p.winners));
  const winCards = new Set((s.result?.pots?.[0]?.cards) || []);
  const pot = Object.values(s.committed || {}).reduce((a, b) => a + b, 0);
  const gathered = pot - Object.values(s.bets || {}).reduce((a, b) => a + b, 0);
  const owe = cur ? Math.max(0, ...Object.values(s.bets)) - (s.bets[cur] || 0) : 0;

  const seats = s.seats.map((id, i) => {
    const a = angle(i, n), x = 50 + 43 * Math.cos(a), y = 48 + 36 * Math.sin(a);
    const out = s.out.includes(id), fold = s.folded?.includes(id);
    const person = players.find((p) => p.id === id)?.person;
    const pose = s.phase === 'over' ? (id === s.winner ? 'cheering' : out ? 'eliminated' : 'idle') : winners.has(id) ? 'cheering' : id === cur ? 'thinking' : out ? 'eliminated' : 'idle';
    const shown = s.shown?.[id];
    const hole = out || s.phase === 'setup' ? '' : shown ? shown.map((c) => cardImg(c, winners.has(id) && winCards.has(c) ? 'win' : '')).join('') : fold ? '' : backImg() + backImg();
    return `<div class="pk-seat ${id === cur ? 'now' : ''} ${winners.has(id) || id === s.winner ? 'won' : ''} ${fold ? 'fold' : ''} ${out ? 'out' : ''}" style="left:${x}%;top:${y}%" data-key="seat${id}">
      ${actBubble(s, id)}
      <div class="pk-hole">${hole}</div>
      ${avatar(person, nameOf(id, players), pose, 58)}
      <div class="pk-plate"><span class="nm">${name(id)}</span><span class="stk">${out ? 'Out' : money(s.stacks[id])}</span></div></div>`;
  }).join('');

  // Bets (and the dealer button) sit between each seat and the middle of the table.
  const spots = s.phase === 'play' || s.phase === 'showdown' ? s.seats.map((id, i) => {
    const bet = s.phase === 'play' ? s.bets?.[id] : 0;
    const d = i === s.button;
    if (!bet && !d) return '';
    const a = angle(i, n);
    return `<div class="pk-chipspot" style="left:${50 + 27 * Math.cos(a)}%;top:${48 + 21 * Math.sin(a)}%" data-key="b${id}">${d ? '<span class="pk-dealer">D</span>' : ''}${bet ? chips(bet) : ''}</div>`;
  }).join('') : '';

  const boardKey = `${s.hand}:`;
  const boardCards = Array.from({ length: 5 }, (_, i) => {
    const c = s.board?.[i];
    if (!c) return slot();
    const k = boardKey + c, isNew = !seen.has(k);
    seen.add(k);
    return cardImg(c, `${isNew ? 'new' : ''} ${s.phase === 'showdown' && winCards.size && !winCards.has(c) ? 'dim' : ''}`);
  }).join('');
  if (!s.board?.length) seen = new Set();

  let center;
  if (s.phase === 'setup') center = setupHtml(s, true);
  else if (s.phase === 'over') center = `<div class="pk-msg">🏆 ${name(s.winner)} wins with all ${money(s.stacks[s.winner])} chips!</div>`;
  else {
    const msg = s.phase === 'showdown' ? resultLine(s, name)
      : cur ? `${name(cur)}${owe ? ` · ${money(owe)} to call` : ' to act'}` : s.runout ? 'All in!' : '';
    center = `<div class="pk-pot">${chips(s.phase === 'play' ? gathered : pot) || '&nbsp;'}</div>
      <div class="pk-boardrow">${boardCards}</div>
      <div class="pk-msg">${msg}</div>`;
  }

  const btn = s.phase === 'showdown' ? 'Next hand' : s.phase === 'over' ? 'Play again' : '';
  el.innerHTML = `<div class="pk"><div class="pk-tvwrap">
      <div class="pk-table"></div>
      ${s.phase !== 'setup' ? `<div class="pk-hud"><span>Hand ${s.hand}</span><span>Blinds ${s.blinds[0]} / ${s.blinds[1]}</span>${s.phase === 'play' ? `<span>${STREETS[s.street]}</span>` : ''}</div>` : ''}
      ${spots}${seats}
      <div class="pk-center">${center}</div>
      <div class="pk-corner">
        ${s.phase === 'play' && cur ? '<button class="btn btn-ghost small" id="pk-skip">Play for them</button>' : ''}
        ${btn ? `<button class="btn btn-primary btn-big" id="pk-next">${btn}</button>` : ''}
      </div>
    </div></div>`;
  wireSetup(el, sendAction);
  el.querySelector('#pk-next')?.addEventListener('click', () => sendAction('game:next'));
  const skip = el.querySelector('#pk-skip');
  if (skip) skip.onclick = () => {
    if (skip.dataset.armed) { sendAction('game:skip'); return; }
    skip.dataset.armed = '1'; skip.textContent = `Press again to ${owe ? 'fold' : 'check'} for ${nameOf(cur, players)}`;
    setTimeout(() => { if (skip.isConnected) { delete skip.dataset.armed; skip.textContent = 'Play for them'; } }, 4000);
  };
}
