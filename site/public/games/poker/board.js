// TV view for poker: the table with everyone's seat, chips, the board and the pot.
import { esc, nameOf } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
import { pokerStyles, cardImg, backImg, slot, chips, money } from './shared.js';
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

export function renderBoard(el, { state: s, players, sendAction }) {
  pokerStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const n = s.seats.length;
  const name = (id) => esc(nameOf(id, players));
  const cur = s.turn >= 0 ? s.seats[s.turn] : null;
  const winners = new Set((s.result?.pots || []).flatMap((p) => p.winners));
  const winCards = new Set((s.result?.pots?.[0]?.cards) || []);
  const pot = Object.values(s.committed || {}).reduce((a, b) => a + b, 0);
  // In the middle: what's already been gathered. This round's bets sit in front of each seat until the round ends.
  const gathered = pot - Object.values(s.bets || {}).reduce((a, b) => a + b, 0);
  const owe = cur ? Math.max(0, ...Object.values(s.bets)) - (s.bets[cur] || 0) : 0;

  let banner;
  if (s.phase === 'setup') banner = 'Texas Hold’em';
  else if (s.phase === 'play') banner = `Hand ${s.hand} · ${STREETS[s.street]} · ${cur ? `${name(cur)}${owe ? ` · ${money(owe)} to call` : ''}` : s.runout ? 'All in!' : ''}`;
  else if (s.phase === 'showdown') banner = resultLine(s, name);
  else banner = s.winner ? `🏆 ${name(s.winner)} wins the game with all ${money(s.stacks[s.winner])} chips!` : 'Game over';

  const seats = s.seats.map((id, i) => {
    const a = angle(i, n), x = 50 + 42 * Math.cos(a), y = 50 + 36 * Math.sin(a);
    const out = s.out.includes(id), fold = s.folded?.includes(id);
    const person = players.find((p) => p.id === id)?.person;
    const pose = s.phase === 'over' ? (id === s.winner ? 'cheering' : out ? 'eliminated' : 'idle') : winners.has(id) ? 'cheering' : id === cur ? 'thinking' : out ? 'eliminated' : 'idle';
    const shown = s.shown?.[id];
    const hole = out || s.phase === 'setup' ? '' : shown ? shown.map((c) => cardImg(c, winners.has(id) && winCards.has(c) ? 'win' : '')).join('') : fold ? '' : backImg() + backImg();
    const badges = s.phase === 'play' || s.phase === 'showdown'
      ? `${i === s.button ? '<span class="pk-badge d">D</span>' : ''}${i === s.sb && n > 2 ? '<span class="pk-badge b">SB</span>' : ''}${i === s.bb ? '<span class="pk-badge b">BB</span>' : ''}` : '';
    const mv = out ? 'Out' : s.phase === 'showdown' && s.result?.names?.[id] ? `<span class="hn">${esc(s.result.names[id])}</span>` : esc(s.lastMove?.[id] || '');
    return `<div class="pk-seat ${id === cur ? 'now' : ''} ${winners.has(id) || id === s.winner ? 'won' : ''} ${fold ? 'fold' : ''} ${out ? 'out' : ''}" style="left:${x}%;top:${y}%" data-key="seat${id}">
      ${spriteHtml(person, pose, 52)}
      <div class="nm">${badges}<span>${name(id)}</span></div>
      <div class="pk-hole">${hole}</div>
      <div class="stk">${out ? '' : money(s.stacks[id])}</div>
      <div class="mv">${mv}</div></div>`;
  }).join('');

  // Bets sit between each seat and the middle.
  const bets = s.phase === 'play' ? s.seats.map((id, i) => {
    if (!s.bets?.[id]) return '';
    const a = angle(i, n);
    return `<div class="pk-chipspot" style="left:${50 + 25 * Math.cos(a)}%;top:${48 + 20 * Math.sin(a)}%" data-key="b${id}">${chips(s.bets[id])}</div>`;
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
  else if (s.phase === 'over') center = `<div class="pk-msg">${banner}</div>`;
  else center = `<div class="pk-boardrow">${boardCards}</div>
    <div class="pk-pot">${chips(s.phase === 'play' ? gathered : pot)}<small>${s.phase === 'play' && gathered ? 'in the pot' : ''}</small></div>
    ${s.phase === 'showdown' ? `<div class="pk-msg">${banner}</div>` : ''}`;

  const live = s.seats.filter((id) => !s.out.includes(id));
  const order = [...live].sort((a, b) => s.stacks[b] - s.stacks[a]);
  const btn = s.phase === 'showdown' ? 'Next hand' : s.phase === 'over' ? 'Play again' : '';
  el.innerHTML = `<div class="pk"><div class="pk-banner">${banner}</div>
    <div class="pk-tv">
      <div class="pk-table">${seats}${bets}<div class="pk-center">${center}</div></div>
      <div class="pk-side">
        ${s.phase !== 'setup' ? `<div class="pk-info"><div><span>Blinds</span><b>${s.blinds[0]} / ${s.blinds[1]}</b></div>
          <div><span>Hand</span><b>${s.hand}</b></div>
          ${order.map((id) => `<div><span>${name(id)}</span><b>${money(s.stacks[id])}</b></div>`).join('')}</div>` : ''}
        <ul class="pk-log">${(s.log || []).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        ${btn ? `<button class="btn btn-primary btn-big" id="pk-next">${btn}</button>` : ''}
        ${s.phase === 'play' && cur ? '<button class="btn btn-ghost small" id="pk-skip">Play for them</button>' : ''}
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
