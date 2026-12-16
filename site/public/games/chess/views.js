// Felt Chess screens. TV: the board under the lamp, both players' plaques and clocks, and the scoresheet.
// Phone: the board turned so your pieces are at the bottom; tap a piece, then where it goes.
import { esc, nameOf } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
import { fromFen, legalMoves, colorOf, other, san } from './rules.js';
import { LESSONS, CATEGORIES, lessonById, sanWords } from './lessons.js';
import { pieceSvg } from './pieces.js';
import { chooseMove } from './ai.js';
import { boardHtml, captured, takenHtml, clockText, clockLeft, tickClocks, animateLast, chessStyles, CLOCKS, COLOR_NAME } from './shared.js';

const REASON = {
  checkmate: 'by checkmate', resign: 'by resignation', time: 'on time',
  stalemate: 'Stalemate', material: 'Not enough pieces left to checkmate', fifty: 'Fifty moves without a capture or pawn move',
  repetition: 'The same position three times', agreed: 'Draw agreed',
};

let current = {};
const ctxState = () => current;

function plaque(s, color, players, { now = false, size = 46 } = {}) {
  const id = s[color];
  const person = players.find((p) => p.id === id)?.person;
  // Lessons that start from a set-up position have no "captured" pieces to show.
  const showTaken = s.fen && s.phase !== 'setup' && !(s.lesson && lessonById(s.lesson.id)?.fen);
  const { took, lead } = showTaken ? captured(s.fen) : { took: { w: [], b: [] }, lead: 0 };
  const myLead = color === 'w' ? lead : -lead;
  const pose = s.phase === 'over' ? (s.result === color ? 'cheering' : s.result === 'draw' ? 'idle' : 'eliminated') : now ? 'thinking' : 'idle';
  return `<div class="ch-plaque ${now ? 'now' : ''}">
    ${spriteHtml(person, pose, size)}
    <div class="who"><span class="nm">${esc(nameOf(id, players))}</span>
      <span class="side"><i class="dot ${color}" style="display:inline-block;vertical-align:-.1em"></i> ${COLOR_NAME[color]} · ${s.wins?.[id] || 0} win${s.wins?.[id] === 1 ? '' : 's'}</span>
      ${showTaken ? takenHtml(took[color], myLead) : ''}</div>
    ${s.time ? `<span class="ch-clock" data-c="${color}">${clockText(clockLeft(s, color))}</span>` : ''}
  </div>`;
}

function sheetHtml(s, rows = 999) {
  const pairs = [];
  for (let i = 0; i < s.moves.length; i += 2) pairs.push([s.moves[i], s.moves[i + 1]]);
  const shown = pairs.slice(-rows);
  const offset = pairs.length - shown.length;
  const last = s.moves.length - 1;
  return `<div class="ch-sheet"><h4>${esc(s.opening || 'Score sheet')}</h4><div class="body"><ol>${shown.map(([a, b], k) => {
    const n = offset + k;
    return `<li><span class="n">${n + 1}.</span><span class="mv ${n * 2 === last ? 'latest' : ''}">${esc(a)}</span><span class="mv ${n * 2 + 1 === last ? 'latest' : ''}">${esc(b || '')}</span></li>`;
  }).join('')}</ol></div></div>`;
}

/** When a named opening first appears, its name glides across the board for a moment. */
const shownOpening = new WeakMap();
const PLAIN = ["King's Pawn Opening", "Queen's Pawn Opening", 'Open Game', 'Indian Defense', "King's Knight Opening"];
function flourish(el, s) {
  if (!s.opening || s.openingK !== s.moveN || shownOpening.get(el) === s.openingK) return;
  const plain = PLAIN.includes(s.opening);
  const first = !shownOpening.has(el) && s.moveN > 1;
  shownOpening.set(el, s.openingK);
  if (first || plain) return;   // no fanfare for an old opening (page opened mid-game) or a plain first move
  const frame = el.querySelector('.ch-frame');
  if (!frame) return;
  const tag = document.createElement('div');
  tag.className = 'ch-flourish';
  tag.innerHTML = `<span>${esc(s.opening.split(': ')[0])}</span>${s.opening.includes(': ') ? `<small>${esc(s.opening.split(': ').slice(1).join(': '))}</small>` : ''}`;
  frame.appendChild(tag);
  tag.animate([{ opacity: 0, transform: 'translate(-50%, -40%) scale(.94)' }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: 0.15 },
    { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: 0.8 }, { opacity: 0, transform: 'translate(-50%, -58%) scale(1)' }],
  { duration: 2600, easing: 'ease-out', fill: 'forwards' }).onfinish = () => tag.remove();
}

function bannerHtml(s, players) {
  const nm = (c) => esc(nameOf(s[c], players));
  if (s.phase === 'over') {
    if (s.result === 'draw') return `<div class="ch-banner">Draw<small>${REASON[s.reason] || ''}</small></div>`;
    return `<div class="ch-banner">${nm(s.result)} ${nm(s.result) === 'You' ? 'win' : 'wins'}<small>${COLOR_NAME[s.result]} wins ${REASON[s.reason] || ''}</small></div>`;
  }
  const offer = s.drawOffer ? `<small>${nm(s.drawOffer)} offers a draw</small>` : '';
  return `<div class="ch-banner">${s.check ? 'Check! ' : ''}${nm(s.turn)} to move${offer || `<small>${COLOR_NAME[s.turn]}'s move ${Math.floor(s.moveN / 2) + 1}</small>`}</div>`;
}

let learnOpen = false, learnCat = '';   // the "Learn an opening" list is showing on the setup screen
function setupHtml(s, players, canStart, tv) {
  const learn = learnOpen || !!s.lessonId;
  const dis = canStart ? '' : 'disabled';
  const tabs = `<div class="ch-clocks ch-modes"><button type="button" class="${learn ? '' : 'on'}" data-mode="play" ${dis}>♟ Play a game</button><button type="button" class="${learn ? 'on' : ''}" data-mode="learn" ${dis}>📖 Learn an opening</button></div>`;
  const first = esc(nameOf(players[0]?.id, players));
  const cat = learnCat || lessonById(s.lessonId)?.cat || 'open';
  const body = learn
    ? `<div class="ch-cats">${CATEGORIES.map(([k, label]) => `<button type="button" class="${cat === k ? 'on' : ''}" data-cat="${k}">${label}</button>`).join('')}</div>
      <div class="ch-lessons">${LESSONS.filter((l) => l.cat === cat).map((l) => `<button type="button" class="${s.lessonId === l.id ? 'on' : ''}" data-lesson="${l.id}" ${dis}><b>${esc(l.name)}</b><small>as ${l.side === 'w' ? 'White' : 'Black'}</small></button>`).join('')}</div>
      <p class="ch-lesson-blurb">${s.lessonId ? `${esc(lessonById(s.lessonId).blurb)} ${players[0]?.id && first === 'You' ? 'You play' : `${first} plays`} ${lessonById(s.lessonId).side === 'w' ? 'White' : 'Black'} and follow${first === 'You' ? '' : 's'} the glowing moves.` : 'Pick an opening to learn, move by move.'}</p>`
    : `<div class="vs">${plaque(s, 'w', players, { size: tv ? 96 : 46 })}<span>versus</span>${plaque(s, 'b', players, { size: tv ? 96 : 46 })}</div>
      <div class="ch-clocks">${Object.entries(CLOCKS).map(([k, c]) => `<button type="button" class="${s.clock === k ? 'on' : ''}" ${canStart ? `data-clock="${k}"` : 'disabled'}>${c.label}</button>`).join('')}</div>`;
  const go = learn ? (s.lessonId ? 'Start the lesson' : '') : 'Start the game';
  return `<div class="ch-root ch-room ch-setup ${tv ? 'ch-tv-setup' : 'ch-phone-setup'}">
    <div class="ch-title">Chess <em>at Felt</em></div>
    ${tabs}${body}
    ${canStart ? (go ? `<button class="btn btn-primary btn-big" id="ch-begin">${go}</button>` : '') : '<p class="ch-banner"><small>Waiting for the game to start…</small></p>'}
  </div>`;
}

/** Lesson card: what the last move did, and what to play next (with the move glowing on the board). */
function lessonHtml(s, players, me) {
  const lesson = s.lesson && lessonById(s.lesson.id);
  if (!lesson) return '';
  const nm = (c) => (s[c] === me ? 'You' : esc(nameOf(s[c], players)));
  const ply = s.lesson.ply;
  const start = lesson.fen ? fromFen(lesson.fen).turn : 'w';
  const lastNote = ply > 0 ? `<p class="last"><b>${nm((ply - 1) % 2 ? other(start) : start)}: ${esc(sanWords(lesson.moves[ply - 1][0]))}.</b> ${esc(lesson.moves[ply - 1][1])}</p>` : `<p class="last">${esc(lesson.blurb)}</p>`;
  let next;
  if (s.lesson.done) next = `<p class="next done">${esc(lesson.done)} <b>Now play it out!</b></p>`;
  else {
    const [want, why] = lesson.moves[ply];
    next = s[s.turn] === me
      ? `<p class="next"><b>Your move: ${esc(sanWords(want))}.</b> ${esc(why)}</p>`
      : `<p class="next wait">Next, ${nm(s.turn)} plays ${esc(sanWords(want))}.</p>`;
  }
  return `<div class="ch-lesson"><h4>📖 ${esc(lesson.name)} <span>${Math.min(ply, lesson.moves.length)} / ${lesson.moves.length}</span></h4>${lastNote}${next}</div>`;
}

/** The book move to play now, as { from, to }, or null. */
function lessonMove(s) {
  const lesson = s.lesson && !s.lesson.done && lessonById(s.lesson.id);
  if (!lesson || s.phase !== 'play') return null;
  const pos = fromFen(s.fen);
  return legalMoves(pos).find((m) => san(pos, m) === lesson.moves[s.lesson.ply][0]) || null;
}

function wireSetup(el, sendAction) {
  el.querySelectorAll('[data-clock]').forEach((b) => (b.onclick = () => sendAction('game:clock', { clock: b.dataset.clock })));
  el.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => {
    learnOpen = b.dataset.mode === 'learn';
    if (!learnOpen) sendAction('game:lesson', { id: '' }); else el.dispatchEvent(new CustomEvent('ch-redraw'));
  }));
  el.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { learnCat = b.dataset.cat; el.dispatchEvent(new CustomEvent('ch-redraw')); }));
  el.querySelectorAll('[data-lesson]').forEach((b) => (b.onclick = () => sendAction('game:lesson', { id: b.dataset.lesson })));
  el.querySelector('#ch-begin')?.addEventListener('click', () => sendAction('game:begin'));
}

/* ----------------------------------- TV ----------------------------------- */
export function renderBoard(el, { state: s, players, sendAction }) {
  chessStyles();
  current = s;
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  if (s.phase === 'setup') {
    el.innerHTML = setupHtml(s, players, true, true); wireSetup(el, sendAction);
    el.addEventListener('ch-redraw', () => renderBoard(el, { state: s, players, sendAction }), { once: true });
    return;
  }
  learnOpen = false; learnCat = '';
  const hint = lessonMove(s);
  const teaching = s.lesson && s.phase === 'play';
  el.innerHTML = `<div class="ch-root ch-room ch-tv">
    ${boardHtml(s.fen, { view: 'w', last: s.last, check: s.check, hintFrom: hint?.from ?? -1, hintTo: hint?.to ?? -1 })}
    <div class="ch-col">
      ${plaque(s, 'b', players, { now: s.phase === 'play' && s.turn === 'b', size: 80 })}
      ${bannerHtml(s, players)}
      ${teaching ? lessonHtml(s, players, '') : ''}
      ${sheetHtml(s, 40)}
      ${s.phase === 'over' ? `<div class="acts"><button class="btn btn-primary btn-big" id="ch-again">${s.lesson ? 'Back to the lessons' : 'Play again (swap colors)'}</button></div>` : ''}
      ${plaque(s, 'w', players, { now: s.phase === 'play' && s.turn === 'w', size: 80 })}
    </div></div>`;
  el.querySelector('#ch-again')?.addEventListener('click', () => sendAction('game:again'));
  // A long game: keep the latest moves in view at the bottom of the score sheet.
  const body = el.querySelector('.ch-sheet .body');
  if (body && body.scrollHeight > body.clientHeight + 2) body.style.justifyContent = 'flex-end';
  animateLast(el, s.last);
  flourish(el, s);
  tickClocks(ctxState);
}

/* ---------------------------------- Phone --------------------------------- */
let ui = { key: '', sel: -1, promo: null, resign: false };

/** The phone's status bar matches the room while chess is on screen. */
let oldTheme = null;
function themeBar(on) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  if (on) { if (oldTheme === null) oldTheme = meta.content; meta.content = '#1c120b'; }
  else if (oldTheme !== null) { meta.content = oldTheme; oldTheme = null; }
}

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  chessStyles();
  themeBar(!!s.phase && s.phase !== 'lobby');
  current = s;
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const isVip = players[0]?.id === me;
  const color = s.w === me ? 'w' : s.b === me ? 'b' : '';
  if (s.phase === 'setup') {
    el.innerHTML = setupHtml(s, players, isVip, false); wireSetup(el, sendAction);
    el.addEventListener('ch-redraw', () => renderPlayer(el, ctx), { once: true });
    return;
  }
  learnOpen = false; learnCat = '';
  const rerender = () => renderPlayer(el, ctx);
  const view = color || 'w';
  const key = `${s.moveN}|${s.phase}`;
  if (ui.key !== key) ui = { key, sel: -1, promo: null, resign: false, msg: '' };
  const myTurn = s.phase === 'play' && color && s.turn === color;
  const pos = fromFen(s.fen);
  const legal = myTurn ? legalMoves(pos) : [];
  const from = legal.filter((m) => m.from === ui.sel);
  const targets = [...new Set(from.map((m) => m.to))];

  let hint = '';
  if (s.phase === 'over') hint = '';   // the banner says who won
  else if (!color) hint = 'Watching. Chess is for 2 players.';
  else if (s.drawOffer && s.drawOffer !== color) hint = `${esc(nameOf(s[s.drawOffer], players))} offers a draw.`;
  else if (myTurn) hint = s.check ? 'Check! Get your king out of danger.' : ui.sel >= 0 ? (targets.length ? 'Tap where it goes.' : "That piece can't move.") : 'Your move. Tap a piece.';
  else hint = `${esc(nameOf(s[s.turn], players))} is thinking…`;
  const err = ui.msg || (s.error?.to === me ? esc(s.error.text) : '');
  if (err) hint = `<span class="err">${err}</span>`;
  else if (s.lesson && s.phase === 'play' && !s.lesson.done && color) hint = '';
  const teaching = s.lesson && s.phase === 'play';
  const book = myTurn ? lessonMove(s) : null;

  let acts = '';
  if (s.phase === 'over') acts = isVip ? `<button class="btn btn-primary btn-big" id="ch-again">${s.lesson ? 'Back to the lessons' : 'Play again (swap colors)'}</button>` : '';
  else if (color) {
    if (s.drawOffer && s.drawOffer !== color) acts = '<button class="btn btn-primary" id="ch-accept">Accept draw</button><button class="btn btn-ghost" id="ch-decline">Keep playing</button>';
    else acts = `${s.lesson ? '' : `<button class="btn btn-ghost" id="ch-offer" ${s.drawOffer === color ? 'disabled' : ''}>${s.drawOffer === color ? 'Draw offered' : '½ Offer draw'}</button>`}
      <button class="btn ${ui.resign ? 'btn-danger' : 'btn-ghost'}" id="ch-resign">${ui.resign ? 'Tap again to resign' : '🏳 Resign'}</button>`;
  }

  const promo = ui.promo ? `<div class="ch-promo"><div>${'QRBN'.split('').map((t) => `<button type="button" data-promo="${t}">${pieceSvg(color === 'w' ? t : t.toLowerCase())}</button>`).join('')}</div></div>` : '';
  el.innerHTML = `<div class="ch-root ch-room ch-phone" style="position:relative">
    ${plaque(s, other(view), players, { now: s.phase === 'play' && s.turn === other(view) })}
    ${boardHtml(s.fen, { view, last: s.last, check: s.check, sel: ui.sel, targets, mine: myTurn ? color : '', hintFrom: book?.from ?? -1, hintTo: book?.to ?? -1 })}
    ${plaque(s, view, players, { now: s.phase === 'play' && s.turn === view })}
    ${hint ? `<p class="hint">${hint}</p>` : ''}
    ${s.phase === 'over' ? bannerHtml(s, players) : ''}
    ${teaching ? lessonHtml(s, players, me) : ''}
    <div class="acts">${acts}</div>
    ${s.moves.length && !teaching ? sheetHtml(s, 2) : ''}
    ${promo}
  </div>`;

  el.querySelectorAll('[data-sq]').forEach((d) => (d.onclick = () => {
    if (!myTurn) return;
    const i = Number(d.dataset.sq);
    const p = pos.b[i];
    if (targets.includes(i)) {
      const ms = from.filter((m) => m.to === i);
      if (book && !ms.some((m) => m.from === book.from && m.to === book.to)) {
        ui.msg = 'Not quite. Try the glowing move.'; ui.sel = -1; rerender(); return;
      }
      if (ms.some((m) => m.promo)) { ui.promo = { from: ui.sel, to: i }; rerender(); return; }
      sendAction('game:move', { from: ui.sel, to: i });
      return;
    }
    ui.sel = p && colorOf(p) === color && ui.sel !== i ? i : -1;
    ui.msg = '';
    rerender();
  }));
  el.querySelectorAll('[data-promo]').forEach((b) => (b.onclick = () => { const pr = ui.promo; ui.promo = null; sendAction('game:move', { ...pr, promo: b.dataset.promo }); }));
  el.querySelector('.ch-promo')?.addEventListener('click', (e) => { if (e.target.classList.contains('ch-promo')) { ui.promo = null; rerender(); } });
  el.querySelector('#ch-again')?.addEventListener('click', () => sendAction('game:again'));
  el.querySelector('#ch-offer')?.addEventListener('click', () => sendAction('game:draw'));
  el.querySelector('#ch-accept')?.addEventListener('click', () => sendAction('game:draw'));
  el.querySelector('#ch-decline')?.addEventListener('click', () => sendAction('game:decline'));
  el.querySelector('#ch-resign')?.addEventListener('click', () => {
    if (ui.resign) { ui.resign = false; sendAction('game:resign'); } else { ui.resign = true; rerender(); setTimeout(() => { if (ui.resign) { ui.resign = false; rerender(); } }, 3000); }
  });
  animateLast(el, s.last);
  flourish(el, s);
  tickClocks(ctxState);
}

/* ------------------------------ Robots / test bots ------------------------------ */
let thought = { key: '', m: null };
export function soloMove({ state: s, me, level = 'medium' }) {
  if (s.phase === 'setup') return null;
  if (s.phase !== 'play') return null;
  const color = s.w === me ? 'w' : s.b === me ? 'b' : '';
  if (s.drawOffer && s.drawOffer !== color) return ['game:decline', {}, 900];
  if (!color || s.turn !== color) return null;
  const book = lessonMove(s);   // in a lesson, the robot plays the book reply (slowly, so you can read why)
  if (book) return ['game:move', { from: book.from, to: book.to, promo: book.promo }, 2200];
  // The robot is asked twice (once to plan, once to play): think only once per position.
  const key = `${s.fen}|${level}`;
  if (thought.key !== key) thought = { key, m: chooseMove(fromFen(s.fen), level, { timeMs: level === 'hard' ? 1300 : 700 }) };
  const m = thought.m;
  if (!m) return null;
  // An opening name just popped up over the board: wait until it's gone so it can be read.
  const named = s.opening && s.openingK === s.moveN && !PLAIN.includes(s.opening);
  return ['game:move', { from: m.from, to: m.to, promo: m.promo }, (named ? 2900 : 400) + Math.random() * 500];
}

let botSent = -1;
export function botMove({ state: s, me, sendAction }) {
  if (s.phase === 'setup' && s.w === me) { sendAction('game:begin'); return true; }
  const mv = soloMove({ state: s, me, level: 'easy' });
  if (!mv || botSent === `${s.moveN}${mv[0]}`) return true;
  botSent = `${s.moveN}${mv[0]}`;
  sendAction(mv[0], mv[1]);
  return true;
}
