// TV view for Life: the board with everyone's car, the spinner, and each player's stats.
import { nameOf } from '../../js/ui.js';
import { BOARD } from './rules.js';
import { lfStyles, boardSvg, pawnSvg, nodeXY, jobLine, thingsLine, spinnerHtml, money, PCOLORS, esc, W, H, pic, spacePic, facePic } from './shared.js';

let drawn = {}, animN = -1, timers = [], angle = 0, driving = '';
export function eventHtml(s, name) {
  const l = s.last;
  if (!l) return '<div class="lf-event">Spin to start your life!</div>';
  const amt = l.amt ? ` <span class="amt ${l.amt > 0 ? 'up' : 'down'}">${l.amt > 0 ? '+' : ''}${money(l.amt)}</span>` : '';
  const at = l.path?.length ? spacePic(BOARD[l.path[l.path.length - 1]].t) : '';
  return `<div class="lf-event">${at}${name(l.by)}${l.spin ? ` spun a ${l.spin}` : ''}${l.paid ? ` · payday +${money(l.paid)}` : ''}<br>${esc(l.text || '')}${amt}</div>`;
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
    drawn = {}; animN = -1; angle = 0; driving = '';
    timers.forEach(clearTimeout); timers = [];
    el.innerHTML = `<div style="text-align:center;display:grid;gap:.9rem;justify-items:center"><h2 style="margin:0;font:900 3rem var(--display)">The Game of Life</h2>${pic('family', 'lf-hero')}
      <p class="lf-note" style="font-size:1.2rem;max-width:46rem">Go to college or start working, get married, buy a house, have kids, and retire. Paydays pay your salary when you pass them. Most money at the end wins.</p>
      <button class="btn btn-primary btn-big" data-begin data-tv-primary>Start</button></div>`;
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  if (s.phase === 'over') {
    timers.forEach(clearTimeout); timers = []; driving = '';
    el.innerHTML = `<div class="lf-end">${pic('retired', 'lf-hero')}<div><div class="lf-big" style="font-size:2.2rem">${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 🏆</div>${finalHtml(s, name)}<button class="btn btn-primary btn-big" data-again data-tv-primary>Play again</button></div></div>`;
    el.querySelector('[data-again]').onclick = () => sendAction('game:play-again');
    return;
  }
  const l = s.last;
  const fresh = l && l.n !== animN && l.path?.length;
  const pos = (id) => (fresh && l.by === id ? drawn[id] ?? 0 : s.p[id]?.pos ?? 0);
  const xy = (id, p) => { const [x, y] = nodeXY(p); const same = s.seats.filter((o) => (o === id ? p : pos(o)) === p); const k = same.indexOf(id); return [x + (k - (same.length - 1) / 2) * 16, y - 10 + k * 6]; };
  // The board, the wheel and each car stay on screen; only what changed is redrawn.
  let tv = el.querySelector('.lf-tv');
  if (!tv) {
    el.innerHTML = `<div class="lf-tv"><div class="lf-boardwrap"><svg viewBox="0 0 ${W} ${H}">${boardSvg()}<g data-pawns></g></svg></div><div class="lf-side"><div data-wheel>${spinnerHtml(0)}</div><div data-info style="display:contents"></div></div></div>`;
    tv = el.querySelector('.lf-tv');
    tv.querySelector('.lf-arrow').style.transform = `rotate(${angle}deg)`;
  }
  const layer = tv.querySelector('[data-pawns]');
  for (const g of [...layer.children]) if (!s.seats.includes(g.dataset.pawn)) g.remove();
  const drawCar = (g, id, p) => {
    const flip = BOARD[p].b % 2 === 1, pl = s.p[id], key = `${s.seats.indexOf(id)}|${pl.married}|${pl.kids}|${flip}`;
    if (g.dataset.key !== key) { g.dataset.key = key; g.innerHTML = pawnSvg(s.seats.indexOf(id), pl, flip); }
    const [x, y] = xy(id, p); g.style.transform = `translate(${x}px,${y}px)`;
  };
  const cars = {};
  for (const id of s.seats) {
    let g = [...layer.children].find((c) => c.dataset.pawn === id);
    if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.dataset.pawn = id; layer.append(g); }
    cars[id] = g;
    // A car still driving finishes its own trip; don't jump it to the end.
    if (fresh || driving !== id) { drawn[id] = fresh && l.by === id ? drawn[id] ?? 0 : s.p[id].pos; drawCar(g, id, drawn[id]); }
  }
  const info = tv.querySelector('[data-info]');
  const side = `<div class="lf-big" style="text-align:center">${name(s.current)}'s turn</div>${eventHtml(s, name)}
      ${s.seats.map((id, i) => `<div class="lf-pl ${id === s.current ? 'now' : ''}" style="--k:${PCOLORS[i % 6]}">${facePic(s.p[id], i)}<div><b>${name(id)}<span>${jobLine(s.p[id])}</span></b><small>${thingsLine(s.p[id])}</small></div></div>`).join('')}`;
  if (info.dataset.html !== side) { info.dataset.html = side; info.innerHTML = side; }
  if (fresh) {
    animN = l.n;
    timers.forEach(clearTimeout); timers = [];
    driving = l.by;
    const arrow = tv.querySelector('.lf-arrow');
    angle = (Math.floor(angle / 360) + 3) * 360 + (l.spin - 1) * 36;
    requestAnimationFrame(() => { arrow.style.transform = `rotate(${angle}deg)`; });
    l.path.forEach((p, k) => timers.push(setTimeout(() => { drawn[l.by] = p; if (k === l.path.length - 1) driving = ''; if (cars[l.by].isConnected) drawCar(cars[l.by], l.by, p); }, 1300 + k * 260)));
  }
}
