// TV and phone views for Boggle.
import { esc, nameOf, injectStyles, countdown, scoreboard, setHtmlKeepingInputs } from '../../js/ui.js';

function styles() {
  injectStyles('boggle', `
    .bg { text-align: center; }
    .bg-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: clamp(.3rem, 1.2vh, .7rem); width: min(56vh, 92vw); margin: .6rem auto;
      padding: clamp(.4rem, 1.5vh, .9rem); background: #0f2f24; border-radius: 18px; box-shadow: inset 0 0 0 4px rgba(255,255,255,.08); }
    .bg-die { aspect-ratio: 1; display: grid; place-items: center; border-radius: 14%; background: var(--card); color: var(--ink);
      font: 800 clamp(1.6rem, 7vh, 3.6rem)/1 var(--display); box-shadow: 0 4px 0 var(--card-edge, #cdbf98); }
    .bg-die.qu { font-size: clamp(1.2rem, 5vh, 2.6rem); }
    .bg-top { display: flex; justify-content: center; align-items: center; gap: 1.2rem; font: 700 1.1rem var(--body); }
    .bg-top .timer { font: 800 clamp(1.6rem, 6vh, 2.6rem) var(--display); color: var(--gold); }
    .bg-counts { display: flex; flex-wrap: wrap; justify-content: center; gap: .4rem .9rem; margin: .4rem 0; font-weight: 700; }
    .bg-counts b { color: var(--gold); }
    .bg-results { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: .8rem; text-align: left; margin: .6rem 0; }
    .bg-player { background: rgba(0,0,0,.2); border-radius: 12px; padding: .6rem .8rem; }
    .bg-player h3 { margin: 0 0 .3rem; font: 800 1.1rem var(--display); display: flex; justify-content: space-between; }
    .bg-player ul { list-style: none; margin: 0; padding: 0; columns: 2; font: 600 .95rem var(--body); }
    .bg-player li.shared { opacity: .45; text-decoration: line-through; }
    .bg-player li span { color: var(--gold); font-size: .8rem; margin-left: .2rem; }
    .bg-missed { font-weight: 700; } .bg-missed b { color: var(--gold); letter-spacing: .04em; }
    .bg-actions { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; margin-top: .6rem; }
    .bg-phone .bg-grid { width: min(88vw, 22rem); }
    .bg-swipe { position: relative; width: min(88vw, 22rem, 52vh); margin: 0 auto; touch-action: none; user-select: none; -webkit-user-select: none; }
    .bg-swipe .bg-grid { width: 100%; margin: 0; }
    .bg-swipe .bg-die { transition: transform .08s, background .08s; }
    .bg-swipe .bg-die.on { background: var(--gold); transform: scale(.94); }
    .bg-trail { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
    .bg-trail polyline { fill: none; stroke: rgba(214, 69, 61, .75); stroke-width: 12; stroke-linecap: round; stroke-linejoin: round; }
    .bg-word { font: 800 clamp(1.4rem, 5vh, 2.2rem) var(--display); letter-spacing: .06em; min-height: 1.3em; color: var(--gold); }
    .bg-help { font-size: .8rem; margin: 0; }
    .bg-note { min-height: 1.4rem; font-weight: 700; }
    .bg-note.ok { color: #8be38b; } .bg-note.bad { color: #ffb3ad; }
    .bg-mine { display: flex; flex-wrap: wrap; gap: .3rem; justify-content: center; }
    .bg-mine span { background: rgba(255,255,255,.12); border-radius: 999px; padding: .15rem .6rem; font-weight: 700; font-size: .9rem; }
  `);
}

const gridHtml = (board) => `<div class="bg-grid">${board.map((f) => `<div class="bg-die ${f === 'QU' ? 'qu' : ''}">${f === 'QU' ? 'Qu' : f}</div>`).join('')}</div>`;

let endTimer = null;

/** Drag through touching letters to spell a word; let go to send it. Sliding back over the last letter takes it off. */
function swipe(box, wordEl, board, send) {
  const dice = [...box.querySelectorAll('.bg-die')], line = box.querySelector('polyline');
  let path = [], pid = null;
  const adj = (a, b) => a !== b && Math.abs((a >> 2) - (b >> 2)) <= 1 && Math.abs((a & 3) - (b & 3)) <= 1;
  const word = () => path.map((i) => board[i]).join('');
  const show = () => {
    dice.forEach((d, i) => d.classList.toggle('on', path.includes(i)));
    const b = box.getBoundingClientRect();
    box.querySelector('svg').setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
    line.setAttribute('points', path.map((i) => { const r = dice[i].getBoundingClientRect(); return `${r.left - b.left + r.width / 2},${r.top - b.top + r.height / 2}`; }).join(' '));
    wordEl.textContent = path.length ? word().replace('QU', 'Qu') : '\u00a0';
  };
  // Which die is under the finger: only near its middle, so cutting a corner for a diagonal works.
  const hit = (x, y) => {
    const a = dice[0].getBoundingClientRect(), z = dice[15].getBoundingClientRect();
    const r = { left: a.left, top: a.top }, cw = (z.right - a.left) / 4, ch = (z.bottom - a.top) / 4;
    const c = Math.floor((x - r.left) / cw), rr = Math.floor((y - r.top) / ch);
    if (c < 0 || c > 3 || rr < 0 || rr > 3) return -1;
    const dx = (x - r.left) - (c + 0.5) * cw, dy = (y - r.top) - (rr + 0.5) * ch;
    return Math.hypot(dx / cw, dy / ch) < 0.4 ? rr * 4 + c : -1;
  };
  const visit = (i) => {
    if (i < 0) return;
    const last = path[path.length - 1];
    if (i === last) return;
    if (path.length > 1 && i === path[path.length - 2]) { path.pop(); show(); return; }   // backing up
    if (path.includes(i) || (path.length && !adj(last, i))) return;
    path.push(i); navigator.vibrate?.(8); show();
  };
  box.addEventListener('pointerdown', (e) => { if (pid !== null) return; e.preventDefault(); pid = e.pointerId; box.setPointerCapture?.(e.pointerId); path = []; visit(hit(e.clientX, e.clientY)); });
  box.addEventListener('pointermove', (e) => { if (e.pointerId === pid) visit(hit(e.clientX, e.clientY)); });
  const end = (e) => {
    if (pid === null || (e && e.pointerId !== pid)) return;
    pid = null;
    const w = word();
    if (w.length >= 3) send(w);
    path = []; show();
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end); box.addEventListener('lostpointercapture', end);
}

export function renderBoard(el, { state: s, players, sendAction }) {
  styles();
  if (!s.board?.length) { el.innerHTML = '<p class="center muted">Shaking the cubes…</p>'; return; }
  clearTimeout(endTimer);

  if (s.phase === 'play') {
    // The TV ends the round when time runs out, even if the host page was reloaded.
    endTimer = setTimeout(() => sendAction('game:end-round'), Math.max(0, s.deadline - Date.now()) + 600);
    el.innerHTML = `<div class="bg">
      <div class="bg-top"><span>Round ${s.round}</span>${countdown(s.deadline)}<span>Find words on your phone!</span></div>
      ${gridHtml(s.board)}
      <div class="bg-counts">${players.map((p) => `<span>${esc(p.name)} <b>${s.counts?.[p.id] || 0}</b></span>`).join('')}</div>
      <div class="bg-actions"><button class="btn btn-ghost" id="bg-end">End round now</button></div></div>`;
    el.querySelector('#bg-end').onclick = () => sendAction('game:end-round');
    return;
  }

  const res = s.results || {};
  const roundPts = (id) => (res[id] || []).reduce((n, x) => n + x.pts, 0);
  el.innerHTML = `<div class="bg">
    <div class="bg-top"><span>Round ${s.round} results</span></div>
    <div class="bg-results">${players.map((p) => `<div class="bg-player"><h3><span>${esc(p.name)}</span><span>+${roundPts(p.id)}</span></h3>
      <ul>${(res[p.id] || []).map((x) => `<li class="${x.shared ? 'shared' : ''}">${esc(x.word)}${x.pts ? `<span>${x.pts}</span>` : ''}</li>`).join('') || '<li class="muted">No words</li>'}</ul></div>`).join('')}</div>
    ${s.missed?.length ? `<p class="bg-missed">Nobody found: ${s.missed.map((w) => `<b>${esc(w)}</b>`).join(', ')}</p>` : ''}
    <p class="muted">Crossed-out words were found by more than one person, so they don't score.</p>
    ${scoreboard(players.map((p) => ({ name: p.name, score: s.scores[p.id] || 0 })))}
    <div class="bg-actions"><button class="btn btn-primary btn-big" id="bg-next">Next round</button></div></div>`;
  el.querySelector('#bg-next').onclick = () => sendAction('game:next-round');
}

export function renderPlayer(el, { state: s, priv = {}, me, players, sendAction }) {
  styles();
  if (!s.board?.length) { el.innerHTML = '<p class="center muted">Shaking the cubes…</p>'; return; }
  const isVip = players[0]?.id === me;
  const found = priv.found || [];

  if (s.phase === 'play') {
    const note = priv.note || '';
    // The grid is built once per round, so a swipe in progress never gets interrupted by updates.
    const key = `${s.round}|${s.board.join('')}`;
    if (el.dataset.bgKey !== key || !el.querySelector('.bg-swipe')) {
      el.dataset.bgKey = key;
      el.innerHTML = `<div class="bg bg-phone">
        <div class="bg-top"><span class="bg-clock"></span><span class="bg-count"></span></div>
        <div class="bg-word">&nbsp;</div>
        <div class="bg-swipe">${gridHtml(s.board)}<svg class="bg-trail"><polyline points=""/></svg></div>
        <p class="bg-note"></p>
        <p class="muted bg-help">Swipe across touching letters, then let go to add the word.</p>
        <div class="bg-mine"></div></div>`;
      swipe(el.querySelector('.bg-swipe'), el.querySelector('.bg-word'), s.board, (w) => sendAction('game:word', { word: w }));
    }
    el.querySelector('.bg-clock').innerHTML = countdown(s.deadline);
    el.querySelector('.bg-count').textContent = `${found.length} word${found.length === 1 ? '' : 's'}`;
    const n = el.querySelector('.bg-note');
    n.className = `bg-note ${note.startsWith('✓') ? 'ok' : 'bad'}`; n.textContent = note;
    const mineHtml = found.map((w) => `<span>${esc(w)}</span>`).join('');
    const m = el.querySelector('.bg-mine'); if (m.dataset.k !== mineHtml) { m.dataset.k = mineHtml; m.innerHTML = mineHtml; }
    return;
  }
  delete el.dataset.bgKey;

  const mine = s.results?.[me] || [];
  const pts = mine.reduce((n, x) => n + x.pts, 0);
  setHtmlKeepingInputs(el, `<div class="bg bg-phone">
    <h2>Time's up!</h2>
    <p>You scored <b>${pts}</b> this round. Total: <b>${s.scores?.[me] || 0}</b></p>
    <div class="bg-mine">${mine.map((x) => `<span style="${x.shared ? 'opacity:.45;text-decoration:line-through' : ''}">${esc(x.word)}</span>`).join('')}</div>
    ${isVip ? '<div class="bg-actions"><button class="btn btn-primary btn-big" id="bg-next">Next round</button></div>' : '<p class="muted">Look at the TV for everyone\'s words.</p>'}</div>`);
  el.querySelector('#bg-next')?.addEventListener('click', () => sendAction('game:next-round'));
}
