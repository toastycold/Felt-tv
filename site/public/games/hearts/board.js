// TV view for Hearts: the table with everyone's seat, the trick in the middle, and the scores.
import { esc, nameOf } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
import { cardImg, backImg, heartsStyles } from './shared.js';
import { passWord, TARGETS } from './engine.js';

let seen = new Set(), sweptKey = '';

// Seat i sits around the oval, clockwise from the bottom (so "left" is the next seat).
const angle = (i, n) => Math.PI / 2 + (i * 2 * Math.PI) / n;

export function renderBoard(el, { state: s, players, sendAction }) {
  heartsStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const n = s.seats.length;
  const name = (id) => esc(nameOf(id, players));
  const cur = s.turn >= 0 ? s.seats[s.turn] : null;

  let banner;
  if (s.phase === 'pass') banner = `Pass 3 cards ${passWord(n, s.hand)} · ${s.passed.length} of ${n} ready`;
  else if (s.phase === 'play') banner = cur ? `${name(cur)}'s turn` : `${name(trickWinnerOf(s))} takes the trick`;
  else if (s.phase === 'handover') banner = s.moon ? `🌙 ${name(s.moon)} shot the moon!` : `Hand ${s.hand + 1} done`;
  else banner = `🏆 ${s.winner.map(name).join(' & ')} win${s.winner.length === 1 ? 's' : ''} with ${s.scores[s.winner[0]]} points!`;

  const seats = s.seats.map((id, i) => {
    const a = angle(i, n);
    const x = 50 + 41 * Math.cos(a), y = 50 + 35 * Math.sin(a);
    const person = players.find((p) => p.id === id)?.person;
    const pose = s.phase === 'over' ? (s.winner.includes(id) ? 'cheering' : 'idle') : id === cur ? 'thinking' : 'idle';
    const backs = Math.min(s.counts[id] || 0, 13);
    const ready = s.phase === 'pass' ? `<span class="ht-pass">${s.passed.includes(id) ? '✔ passed' : 'choosing…'}</span>` : '';
    return `<div class="ht-seat ${id === cur ? 'now' : ''} ${s.winner.includes(id) ? 'won' : ''}" style="left:${x}%;top:${y}%">
      ${spriteHtml(person, pose, 64)}
      <div class="nm">${name(id)}</div>
      <div class="ht-backs">${Array.from({ length: backs }, () => backImg()).join('')}</div>
      <div class="meta">${s.handPts[id] ? `${s.handPts[id]} pts this hand` : ''} ${ready}</div></div>`;
  }).join('');

  // Cards in the middle: each sits a little toward the seat that played it.
  const spot = (t, cls) => {
    const i = s.seats.indexOf(t.id), a = angle(i, n);
    const c = Math.cos(a), sn = Math.sin(a);
    const rot = ((t.card.charCodeAt(0) * 7 + parseInt(t.card.slice(1), 10) * 13) % 16) - 8;
    return `<div class="ht-play ${cls}" style="--x:calc(var(--cw) * ${(c * 0.9).toFixed(3)});--y:calc(var(--cw) * ${(sn * 0.7).toFixed(3)});--r:${rot}deg;--fx:calc(var(--cw) * ${(c * 3.6).toFixed(3)});--fy:calc(var(--cw) * ${(sn * 2.6).toFixed(3)})">${cardImg(t.card)}</div>`;
  };
  let mid = '';
  const trickKey = `${s.hand}:${s.leader}:`;
  if (s.trick.length) {
    mid = s.trick.map((t) => { const k = trickKey + t.card; const cls = seen.has(k) ? '' : 'new'; seen.add(k); return spot(t, cls); }).join('');
  } else if (s.lastTrick && s.phase === 'play') {
    // Sweep the finished trick toward whoever took it.
    const k = `${s.hand}:${s.lastTrick.cards.map((t) => t.card).join(',')}`;
    if (sweptKey !== k) {
      sweptKey = k;
      const wi = s.seats.indexOf(s.lastTrick.winner), a = angle(wi, n);
      mid = s.lastTrick.cards.map((t) => spot(t, 'sweep').replace(/--fx:[^;]+;--fy:[^"]+/, `--fx:calc(var(--cw) * ${(Math.cos(a) * 3.6).toFixed(3)});--fy:calc(var(--cw) * ${(Math.sin(a) * 2.6).toFixed(3)})`)).join('');
    }
    seen = new Set();
  }
  let center = '';
  if (s.phase === 'pass') center = `<div class="ht-center-msg">Pass 3 cards ${passWord(n, s.hand)}</div>`;
  else if (s.phase === 'handover' || s.phase === 'over') {
    const last = s.history[s.history.length - 1] || {};
    center = `<div class="ht-center-msg">${s.seats.map((id) => `${name(id)} +${last[id] ?? 0}`).join('<br>')}</div>`;
  }

  const order = [...s.seats].sort((a, b) => s.scores[a] - s.scores[b]);
  const low = Math.min(...Object.values(s.scores));
  const showTarget = s.hand === 0 && (s.phase === 'pass' || (s.phase === 'play' && s.firstTrick && !s.trick.length));
  const btn = s.phase === 'handover' ? 'Next hand' : s.phase === 'over' ? 'Play again' : '';

  el.innerHTML = `<div class="ht"><div class="ht-banner">${banner}</div>
    <div class="ht-tv">
      <div class="ht-table">${seats}<div class="ht-mid">${mid}</div>${center}</div>
      <div class="ht-side">
        <table class="ht-scores"><thead><tr><th>Player</th><th>Hand</th><th>Total</th></tr></thead><tbody>
          ${order.map((id) => `<tr class="${s.scores[id] === low && s.hand + (s.phase === 'play' || s.phase === 'pass' ? 0 : 1) > 0 ? 'lead' : ''}"><td>${name(id)}</td><td>${s.handPts[id] || 0}</td><td>${s.scores[id]}</td></tr>`).join('')}
        </tbody></table>
        <p class="ht-broken">${s.broken ? '💔 Hearts are broken' : '♥ Hearts not broken yet'} · Game to ${s.target}</p>
        ${showTarget ? `<div class="ht-target">Play to ${TARGETS.map((t) => `<button data-target="${t}" class="${s.target === t ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}
        <ul class="ht-log">${s.log.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        ${btn ? `<button class="btn btn-primary btn-big" id="ht-next">${btn}</button>` : ''}
        ${s.phase === 'play' && cur ? '<button class="btn btn-ghost small" id="ht-skip">Play for them</button>' : ''}
      </div>
    </div></div>`;
  el.querySelectorAll('[data-target]').forEach((b) => (b.onclick = () => sendAction('game:target', { target: Number(b.dataset.target) })));
  el.querySelector('#ht-next')?.addEventListener('click', () => sendAction('game:next'));
  const skip = el.querySelector('#ht-skip');
  if (skip) skip.onclick = () => {
    if (skip.dataset.armed) { sendAction('game:skip'); return; }
    skip.dataset.armed = '1'; skip.textContent = `Press again to play ${nameOf(cur, players)}'s lowest card`;
    setTimeout(() => { if (skip.isConnected) { delete skip.dataset.armed; skip.textContent = 'Play for them'; } }, 4000);
  };
}

function trickWinnerOf(s) {
  const t = s.trick;
  if (!t.length) return s.lastTrick?.winner;
  const led = t[0].card[0];
  return t.filter((x) => x.card[0] === led).reduce((a, b) => (+b.card.slice(1) > +a.card.slice(1) ? b : a)).id;
}

