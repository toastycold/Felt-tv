// TV view for Life: the board with everyone's car, the spinner, and each player's stats.
import { nameOf } from '../../js/ui.js';
import { lfStyles, boardSvg, pawnSvg, nodeXY, statLine, spinnerHtml, money, PCOLORS, esc, W, H } from './shared.js';

let drawn = {}, animN = -1, timers = [];
export function eventHtml(s, name) {
  const l = s.last;
  if (!l) return '<div class="lf-event">Spin to start your life!</div>';
  const amt = l.amt ? ` <span class="amt ${l.amt > 0 ? 'up' : 'down'}">${l.amt > 0 ? '+' : ''}${money(l.amt)}</span>` : '';
  return `<div class="lf-event">${name(l.by)}${l.spin ? ` spun a ${l.spin}` : ''}${l.paid ? ` · payday +${money(l.paid)}` : ''}<br>${esc(l.text || '')}${amt}</div>`;
}
export function finalHtml(s, name) {
  const rows = [...s.seats].sort((a, b) => s.final[b].total - s.final[a].total).map((id) => { const f = s.final[id]; return `<tr><td>${name(id)}${s.winner.includes(id) ? ' 🏆' : ''}</td><td>${money(f.cash)}</td><td>${money(f.house)}</td><td>${money(f.kids)}</td><td>${money(f.life)}</td><td>${f.loans ? '−' + money(f.loans) : '-'}</td><td><b>${money(f.total)}</b></td></tr>`; }).join('');
  return `<table class="lf-final"><tr><th></th><th>Cash</th><th>House</th><th>Kids</th><th>LIFE</th><th>Loans</th><th>Total</th></tr>${rows}</table>`;
}
export function renderBoard(el, { state: s, players, sendAction }) {
  lfStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  if (s.phase === 'setup') {
    drawn = {}; animN = -1;
    el.innerHTML = `<div style="text-align:center;display:grid;gap:.9rem;justify-items:center"><h2 style="margin:0;font:900 3rem var(--display)">The Game of Life</h2>
      <p class="lf-note" style="font-size:1.2rem;max-width:46rem">Go to college or start working, get married, buy a house, have kids, and retire. Paydays pay your salary when you pass them. Most money at the end wins.</p>
      <button class="btn btn-primary btn-big" data-begin data-tv-primary>Start</button></div>`;
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  const l = s.last;
  const fresh = l && l.n !== animN && l.path?.length;
  const pos = (id) => (fresh && l.by === id ? drawn[id] ?? 0 : s.p[id]?.pos ?? 0);
  const xy = (id, p) => { const [x, y] = nodeXY(p); const same = s.seats.filter((o) => (o === id ? p : pos(o)) === p); const k = same.indexOf(id); return [x + (k - (same.length - 1) / 2) * 14, y - 4 + k * 5]; };
  const pawns = s.seats.map((id, i) => { const [x, y] = xy(id, pos(id)); return `<g data-pawn="${id}" style="transform:translate(${x}px,${y}px)">${pawnSvg(i, 1 + (s.p[id].married ? 1 : 0) + s.p[id].kids)}</g>`; }).join('');
  const side = s.phase === 'over'
    ? `<div class="lf-big" style="font-size:1.7rem">${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 🏆</div>${finalHtml(s, name)}<button class="btn btn-primary btn-big" data-again data-tv-primary>Play again</button>`
    : `${spinnerHtml(fresh ? drawn.__spin || 0 : l?.spin || 0)}<div class="lf-big" style="text-align:center">${name(s.current)}'s turn</div>${eventHtml(s, name)}
      ${s.seats.map((id, i) => `<div class="lf-pl ${id === s.current ? 'now' : ''}" style="--k:${PCOLORS[i % 6]}"><b>${name(id)}</b><small>${statLine(s.p[id])}</small></div>`).join('')}`;
  el.innerHTML = `<div class="lf-tv"><div class="lf-boardwrap"><svg viewBox="0 0 ${W} ${H}">${boardSvg()}${pawns}</svg></div><div class="lf-side">${side}</div></div>`;
  el.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:play-again'));
  for (const id of s.seats) if (!(fresh && l.by === id)) drawn[id] = s.p[id].pos;
  if (fresh) {
    animN = l.n;
    timers.forEach(clearTimeout); timers = [];
    const wheel = el.querySelector('.lf-wheel');
    requestAnimationFrame(() => { if (wheel) wheel.style.transform = `rotate(${-(l.spin - 1) * 36 - 720}deg)`; });
    drawn.__spin = l.spin;
    const g = el.querySelector(`[data-pawn="${CSS.escape(l.by)}"]`);
    l.path.forEach((p, k) => timers.push(setTimeout(() => { const [x, y] = xy(l.by, p); if (g) g.style.transform = `translate(${x}px,${y}px)`; drawn[l.by] = p; }, 1300 + k * 260)));
  }
}
