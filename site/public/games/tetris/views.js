// TV shows everyone's board; each phone plays its own game.
import { esc, nameOf, injectStyles } from '../../js/ui.js';
import { Tetris, paint, bevel, W, H, COLORS, PREVIEW } from './game.js';
import { spriteHtml } from '../../js/people.js';
import { sfx, loadSounds, isMuted, setMuted } from './sound.js';

function styles() {
  injectStyles('tetris', `
    .tt { text-align: center; container-type: inline-size; }
    body.in-game .page:has(.tt) { max-width: none; }
    /* Everyone in one row, as big as the screen allows; each player's character and name sit under their board. */
    .tt-boards { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-end; gap: .6rem var(--gap, 1.2rem);
      max-width: calc(var(--per) * (var(--bh) / 2 + var(--gap)) + 1rem); margin: 0 auto; }
    .tt-boards.one-row { flex-wrap: nowrap; }
    .tt-p { display: flex; flex-direction: column; align-items: center; gap: .15rem; min-width: 0; }
    .tt-p canvas { height: var(--bh, 60vh); width: auto; aspect-ratio: 1 / 2; border-radius: 8px; box-shadow: 0 0 0 3px rgba(255,255,255,.1); display: block; }
    .tt-who { display: flex; align-items: center; justify-content: center; gap: .2rem; margin-top: .15rem; }
    .tt-who .sprite { margin: -.5rem -.2rem -.4rem -.4rem; }
    .tt-p.dead canvas { filter: grayscale(1) brightness(.6); }
    .tt-p.win canvas { box-shadow: 0 0 0 4px var(--gold); }
    .tt-name { font: 800 1.05rem var(--display); }
    .tt-stat { font: 700 .85rem var(--body); opacity: .85; }
    .tt-place { font: 800 .95rem var(--display); color: var(--gold); min-height: 1.2rem; }
    .tt-log { min-height: 1.4rem; font: 700 clamp(.9rem, 2.6vh, 1.15rem) var(--body); color: #ffb37a; margin: .3rem 0; }
    .tt-count { position: fixed; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; pointer-events: none; z-index: 900;
      font: 900 30vh/1 var(--display); color: var(--gold); text-shadow: 0 .04em 0 rgba(0,0,0,.4); }
    .tt-actions { display: flex; justify-content: center; gap: .6rem; margin-top: .6rem; }
    .tt-match { font: 800 clamp(.9rem, 2.4vh, 1.2rem) var(--display); opacity: .85; }
    .tt-wins { font-size: .9rem; letter-spacing: .15em; color: var(--gold); min-height: 1rem; }
    .tt-choose { display: grid; gap: 1rem; justify-items: center; padding-top: 6vh; }
    .tt-choose .opts { display: flex; gap: 1.2rem; flex-wrap: wrap; justify-content: center; }
    .tt-choose .opts .btn { min-width: 12rem; flex-direction: column; }
    .tt-choose .opts small { display: block; font: 700 .85rem var(--body); opacity: .75; margin-top: .2rem; }
    .tt-phone .tt-choose .opts { flex-direction: column; width: 100%; }
    .tt-champ { font: 800 clamp(1.6rem, 5vh, 2.6rem) var(--display); color: var(--gold); }
    .sheet .tt-champ { color: #a8740a; font-size: 1.7rem; line-height: 1.1; }
    .sheet .tt-wins { color: #a8740a; letter-spacing: .05em; }
    /* phone */
    .tt-final { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: .6rem; }
    .tt-fb { display: flex; flex-direction: column; align-items: center; gap: 2px; font: 700 .72rem var(--body); }
    .tt-fb canvas { height: var(--fh, 120px); width: calc(var(--fh, 120px) / 2); border-radius: 5px; }
    .tt-fb.win canvas { box-shadow: 0 0 0 3px var(--gold), 0 0 16px rgba(242,194,48,.6); }
    .tt-fb.lost canvas { filter: grayscale(1) brightness(.6); }
    .tt-fb.lost { opacity: .8; }
    .tt-fb-wins { color: var(--gold); letter-spacing: .12em; font-size: .85rem; line-height: 1; }
    .tt-fb-top { display: flex; align-items: center; gap: 2px; white-space: nowrap; }
    .tt-fb.win .tt-fb-top { color: var(--gold); }
    .tt-opps { display: flex; justify-content: center; gap: .35rem; margin-bottom: .25rem; }
    .tt-opp { display: flex; flex-direction: column; align-items: center; font: 700 .62rem var(--body); position: relative; }
    .tt-opp canvas { width: 30px; height: 60px; border-radius: 3px; }
    .tt-opp .sprite { position: absolute; top: -4px; left: -10px; z-index: 1; }
    .tt-opp.dead canvas { opacity: .3; }
    .tt-opp span { max-width: 52px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tt-phone { user-select: none; -webkit-user-select: none; touch-action: manipulation; }
    .tt-phone .tt-top { display: flex; justify-content: space-between; align-items: center; font: 700 .95rem var(--body); margin-bottom: .3rem; position: relative; }
    /* The junk warning floats over the top of the board, so nothing below it moves when it appears. */
    .tt-phone .tt-junk { position: absolute; top: calc(100% + .4rem); left: 50%; transform: translateX(-50%); z-index: 3; pointer-events: none;
      width: max-content; max-width: min(92vw, 22rem); min-height: 0; text-align: center; font-size: .85rem; line-height: 1.25;
      padding: .3rem .7rem; border-radius: 999px; background: rgba(20,10,0,.78); }
    .tt-phone .tt-junk:empty { display: none; }
    .tt-phone .tt-play { display: flex; justify-content: center; gap: .6rem; align-items: flex-start; }
    .tt-phone #tt-me { height: min(56vh, 30rem); width: auto; aspect-ratio: 1 / 2; border-radius: 8px; }
    .tt-phone .tt-side { display: flex; flex-direction: column; gap: .4rem; align-items: center; font: 700 .8rem var(--body); }
    .tt-phone #tt-next { width: 3.6rem; height: 3.6rem; border-radius: 8px; }
    .tt-mute { background: none; border: 0; font-size: 1.3rem; padding: 0 .2rem; cursor: pointer; }
    .tt-pad { display: grid; grid-template-columns: repeat(4, 1fr); gap: .45rem; margin-top: .6rem; }
    .tt-pad button { font: 800 1.6rem/1 var(--display); padding: .9rem 0; border-radius: 14px; border: 0; background: var(--card); color: var(--ink);
      box-shadow: 0 4px 0 var(--card-edge, #cdbf98); touch-action: none; }
    .tt-pad button:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--card-edge, #cdbf98); }
    .tt-pad .wide { grid-column: span 2; background: var(--gold); }
    .tt-junk { color: #ffb37a; font-weight: 800; min-height: 1.2rem; }
    .tt-phone #tt-hold { width: 3.6rem; height: 3.6rem; border-radius: 8px; }
    .tt-phone #tt-hold.used { opacity: .45; }
    .tt-pad .hold { grid-column: span 2; }
    /* Hold/Drop sit above the arrows with a gap, so reaching for ▶ never lands on Drop */
    .tt-pad .hold, .tt-pad .wide { margin-bottom: 1.4rem; }
    /* line-clear effects */
    .tt-wrap { position: relative; display: inline-block; line-height: 0; }
    .tt-pop { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); pointer-events: none; white-space: nowrap; line-height: 1;
      font: 900 1.6rem var(--display); color: #fff; text-shadow: 0 3px 0 rgba(0,0,0,.45); animation: tt-pop 900ms ease-out forwards; z-index: 2; }
    .tt-pop.n2 { color: #9be7ff; } .tt-pop.n3 { color: #ffd34d; font-size: 2rem; }
    .tt-pop.n4 { font-size: 2.6rem; background: linear-gradient(90deg,#ff5b5b,#ffb43a,#ffe14d,#5be37a,#4ac8ff,#b46bff); -webkit-background-clip: text; background-clip: text;
      color: transparent; text-shadow: none; filter: drop-shadow(0 3px 0 rgba(0,0,0,.5)); animation: tt-pop4 1400ms ease-out forwards; }
    @keyframes tt-pop { 0% { transform: translate(-50%,-30%) scale(.4); opacity: 0 } 18% { transform: translate(-50%,-50%) scale(1.15); opacity: 1 }
      70% { opacity: 1 } 100% { transform: translate(-50%,-110%) scale(1); opacity: 0 } }
    @keyframes tt-pop4 { 0% { transform: translate(-50%,-50%) scale(.2) rotate(-12deg); opacity: 0 } 15% { transform: translate(-50%,-50%) scale(1.35) rotate(4deg); opacity: 1 }
      30% { transform: translate(-50%,-50%) scale(1) rotate(-2deg) } 80% { opacity: 1 } 100% { transform: translate(-50%,-90%) scale(1.1); opacity: 0 } }
    .tt-shake { animation: tt-shake 420ms ease-out; }
    @keyframes tt-shake { 0%,100% { transform: none } 15% { transform: translate(-6px, 3px) rotate(-1deg) } 30% { transform: translate(6px,-3px) rotate(1deg) }
      45% { transform: translate(-4px, 2px) } 60% { transform: translate(4px,-1px) } 80% { transform: translate(-2px, 1px) } }
    .tt-glow { animation: tt-glow 1200ms ease-out; }
    @keyframes tt-glow { 0% { box-shadow: 0 0 0 6px #fff, 0 0 40px 12px #ffe14d } 100% { box-shadow: 0 0 0 3px rgba(255,255,255,.1) } }
    .tt-banner { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 1000; pointer-events: none; display: grid; place-items: center; overflow: hidden;
      animation: tt-fade 2.2s ease forwards; background: radial-gradient(circle, rgba(255,255,255,.18), rgba(0,0,0,.35) 70%); }
    .tt-banner div { display: grid; place-items: center; animation: tt-slam .5s cubic-bezier(.2,1.6,.4,1); }
    .tt-banner b { font: 900 min(26vh, 17vw)/1 var(--display); letter-spacing: .02em;
      background: linear-gradient(90deg,#ff5b5b,#ffb43a,#ffe14d,#5be37a,#4ac8ff,#b46bff,#ff5b5b); background-size: 200% 100%;
      -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 .05em 0 rgba(0,0,0,.55)); animation: tt-rainbow 1s linear infinite; }
    .tt-banner span { font: 800 min(7vh, 5vw) var(--display); color: #fff; text-shadow: 0 3px 0 rgba(0,0,0,.4); }
    .tt-banner i { position: absolute; top: -6vh; width: 3.2vh; height: 3.2vh; border-radius: 4px; box-shadow: inset 0 3px 0 rgba(255,255,255,.4), inset 0 -3px 0 rgba(0,0,0,.3);
      animation: tt-fall 1.6s ease-in forwards; }
    @keyframes tt-slam { 0% { transform: scale(3) rotate(-8deg); opacity: 0 } 100% { transform: none; opacity: 1 } }
    @keyframes tt-rainbow { to { background-position: -200% 0 } }
    @keyframes tt-fall { to { transform: translateY(115vh) rotate(var(--r)) } }
    @keyframes tt-fade { 0%, 75% { opacity: 1 } 100% { opacity: 0 } }
    @media (prefers-reduced-motion: reduce) { .tt-shake, .tt-glow, .tt-banner, .tt-banner * { animation: none } }
  `);
}

// ---------------- Line-clear celebration (TV and phone) ----------------
const CLEAR_WORDS = ['', 'Single', 'Double!', 'Triple!', 'TETRIS!'];
/**
 * Blocks from the cleared rows blast apart and tumble off the board.
 * rows: which rows were cleared; colors: each row's cell colors (TV doesn't know them, so it uses random ones).
 */
function burst(wrap, canvas, rows, colors, n, tv = false) {
  if (!wrap || !canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fx = document.createElement('canvas');
  const r = canvas.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
  const scale = tv ? 0.6 : Math.min(2, devicePixelRatio || 1);   // TVs are slow: fewer pixels, fewer pieces
  fx.width = r.width * scale; fx.height = r.height * scale;
  Object.assign(fx.style, { position: 'absolute', left: `${r.left - wr.left}px`, top: `${r.top - wr.top}px`, width: `${r.width}px`, height: `${r.height}px`, pointerEvents: 'none', zIndex: 1, overflow: 'visible' });
  wrap.appendChild(fx);
  const ctx = fx.getContext('2d');
  const cw = fx.width / W, ch = fx.height / H;
  const kinds = Object.keys(COLORS);
  const parts = [];
  rows.forEach((row, k) => {
    for (let x = 0; x < W; x++) {
      const col = COLORS[colors?.[k]?.[x]] || COLORS[kinds[(x + row) % kinds.length]];
      const pieces = tv ? 1 : n === 4 ? 3 : 2;
      for (let p = 0; p < pieces; p++) {
        const dir = (x - W / 2 + Math.random() - 0.5) / (W / 2);
        parts.push({ x: (x + 0.5) * cw, y: (row + 0.5) * ch, vx: dir * (2 + Math.random() * 5) * scale * (n === 4 ? 1.6 : 1),
          vy: (-3 - Math.random() * 6) * scale * (n === 4 ? 1.4 : 1), s: cw * (0.35 + Math.random() * 0.35), a: Math.random() * 6, va: (Math.random() - 0.5) * 0.5, col });
      }
    }
  });
  const start = performance.now(), life = n === 4 ? 1500 : 950;
  const tick = (now) => {
    const t = now - start;
    ctx.clearRect(0, 0, fx.width, fx.height);
    // a bright beam sweeps across the cleared rows first
    if (t < 220) {
      const k = Math.min(1, Math.max(0, t / 220));
      rows.forEach((row) => {
        const g = ctx.createLinearGradient(0, 0, fx.width, 0);
        g.addColorStop(Math.max(0, k - 0.25), 'rgba(255,255,255,0)');
        g.addColorStop(k, 'rgba(255,255,255,.95)');
        g.addColorStop(Math.min(1, k + 0.02), 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, row * ch, fx.width, ch);
      });
    }
    for (const p of parts) {
      p.vy += 0.35 * scale; p.x += p.vx; p.y += p.vy; p.a += p.va;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t / life);
      ctx.translate(p.x, p.y); ctx.rotate(p.a);
      bevel(ctx, -p.s / 2, -p.s / 2, p.s, p.s, p.col);
      ctx.restore();
    }
    if (t < life) requestAnimationFrame(tick); else fx.remove();
  };
  requestAnimationFrame(tick);
}

/** Huge "TETRIS!" across the whole TV with the player's name and a shower of blocks. */
function tvBanner(name) {
  document.querySelector('.tt-banner')?.remove();
  const b = document.createElement('div');
  b.className = 'tt-banner';
  const kinds = Object.keys(COLORS);
  const confetti = Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${COLORS[kinds[i % kinds.length]]};
    animation-delay:${(Math.random() * 0.4).toFixed(2)}s;animation-duration:${(1.2 + Math.random() * 0.8).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg"></i>`).join('');
  b.innerHTML = `${confetti}<div><b>TETRIS!</b><span>${esc(name)}</span></div>`;
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 2200);
}

function celebrate(wrap, canvas, n, rows = [], colors = null, tv = false) {
  if (!wrap || !n) return;
  burst(wrap, canvas, rows.length ? rows : Array.from({ length: n }, (_, k) => H - 1 - k), colors, n, tv);
  if (n === 4 && navigator.vibrate) navigator.vibrate([40, 30, 90]);
  const pop = document.createElement('div');
  pop.className = `tt-pop n${n}`;
  pop.textContent = CLEAR_WORDS[n];
  wrap.appendChild(pop);
  setTimeout(() => pop.remove(), n === 4 ? 1500 : 1000);
  if (n >= 3) { canvas.classList.remove('tt-shake'); void canvas.offsetWidth; canvas.classList.add('tt-shake'); }
  if (n === 4) { canvas.classList.remove('tt-glow'); void canvas.offsetWidth; canvas.classList.add('tt-glow'); }
}

/** Change some text only if it's different (a text change makes the page re-check its layout and animations). */
function setText(el, v) {
  // Look at what's really there: a new screen (js/morph.js) reuses this element but empties it.
  if (!el || el.textContent === v) return;
  // Editing the text in place, not replacing it, keeps the TV from re-measuring the whole screen.
  if (el.firstChild?.nodeType === 3 && !el.firstChild.nextSibling) el.firstChild.data = v; else el.textContent = v;
}

// ---------------- TV ----------------
let tvKey = '', tvFx = -1, tvState = null, liveBoards = {};
const paintBox = (box, b) => {
  if (!box || !b?.cells) return;
  paint(box.querySelector('canvas'), b.cells);
  setText(box.querySelector('.tt-stat'), `${(b.score || 0).toLocaleString()} pts · ${b.lines || 0} lines`);
};
/**
 * Boards arriving on the quick lane. Every phone sends about 8 a second, so they're gathered up and
 * drawn together at most 20 times a second, and only the boards that changed.
 */
let paintTimer = 0;
function paintLive(all) {
  liveBoards = all;
  paintTimer ||= setTimeout(() => { paintTimer = 0; requestAnimationFrame(drawLive); }, 50);
}
function drawLive() {
  const s = tvState, all = liveBoards;
  if (!s || s.phase !== 'play') return;
  for (const [id, b] of Object.entries(all)) {
    if (b?.r !== s.round || s.dead.includes(id)) continue;
    paintBox(document.querySelector(`.tt-p[data-id="${id}"]`), b);
  }
}
const OPTS = [[1, 'Single battle', 'One game decides it'], [3, 'Best of 3', 'First to 2 wins'], [5, 'Best of 5', 'First to 3 wins']];
const matchLine = (s) => (s.bestOf > 1 && !s.solo ? `Best of ${s.bestOf} · Battle ${s.battle}` : '');
const dots = (s, id) => (s.bestOf > 1 ? '●'.repeat(s.wins?.[id] || 0) + '○'.repeat(Math.max(0, Math.floor(s.bestOf / 2) + 1 - (s.wins?.[id] || 0))) : '');
function chooseHtml(canPick, phone = false) {
  return `<div class="tt-choose"><div class="display-l">How long a battle?</div>
    ${canPick
      ? `<div class="opts">${OPTS.map(([n, t, sub]) => `<button class="btn ${n === 1 || phone ? 'btn-primary' : ''} btn-big" data-best="${n}">${t}<small>${sub}</small></button>`).join('')}</div>`
      : '<p class="muted">The TV or the VIP is picking…</p>'}
  </div>`;
}
const wireChoose = (el, sendAction) => el.querySelectorAll('[data-best]').forEach((b) => b.addEventListener('click', () => sendAction('game:best-of', { n: Number(b.dataset.best) })));
const againLabel = (s) => (s.solo ? 'Play again' : s.matchOver ? 'New battle' : 'Next battle');

export function renderBoard(el, { state: s, players, sendAction, onLive }) {
  styles();
  if (!s.boards || s.phase === 'lobby') { el.innerHTML = '<p class="center muted">Stacking blocks…</p>'; return; }
  if (s.phase === 'choose') {
    countdownOverlay(s);
    if (tvKey !== 'choose') { tvKey = 'choose'; el.innerHTML = `<div class="tt">${chooseHtml(true)}</div>`; wireChoose(el, sendAction); }
    return;
  }
  const ids = Object.keys(s.boards);
  const key = `${s.round}:${ids.join(',')}:${s.phase === 'over'}:${s.matchOver}:${innerWidth}x${innerHeight}`;
  // Fit all boards in one row: as tall as the screen allows, but narrow enough that n of them fit across.
  // One row or two, whichever makes the boards bigger on this screen (two rows win on tall screens and big groups).
  const n = ids.length;
  const gap = n >= 7 ? 0.7 : n >= 5 ? 1 : 1.6;
  const W0 = el.clientWidth || innerWidth, H0 = innerHeight;
  // Space that isn't board: the top bar, match line, log and button (TOP), plus each row's
  // place label, character, name, wins and stats (ROW).
  // Small games sit in one row (never wrapped), so they need less room for labels and get bigger boards.
  const TOP = n <= 3 ? 130 : 175, ROW = n <= 3 ? 90 : n >= 7 ? 120 : 140;
  const fit = (rows) => { const per = Math.ceil(n / rows); return Math.min((H0 - TOP - rows * ROW) / rows, ((W0 - (per - 1) * gap * 16) / per) * 2 - 6); };
  const rows = n >= 4 && fit(2) > fit(1) ? 2 : 1;
  const per = Math.ceil(n / rows);
  const bh = `min(calc((100vh - ${TOP + rows * ROW}px) / ${rows}), calc((100cqw - ${(per - 1) * gap}rem) / ${per} * 2 - 6px))`;
  const sprite = n >= 7 ? 40 : 52;
  if (tvKey !== key || !el.querySelector('.tt')) {
    tvKey = key;
    el.innerHTML = `<div class="tt" style="--bh:${bh};--gap:${gap}rem;--per:${per}">
      ${s.phase === 'over' && s.matchOver && s.bestOf > 1 ? `<div class="tt-champ">🏆 ${esc(nameOf(s.champ, players))} wins the best of ${s.bestOf}!</div>` : matchLine(s) ? `<div class="tt-match">${matchLine(s)}</div>` : ''}
      <div class="tt-log" id="tt-log"></div>
      <div class="tt-boards${n <= 3 ? ' one-row' : ''}">${ids.map((id) => `<div class="tt-p" data-id="${id}">
        <div class="tt-place"></div><div class="tt-wrap"><canvas width="${W * 12}" height="${H * 12}"></canvas></div>
        <div class="tt-who">${spriteHtml(players.find((p) => p.id === id)?.person, s.dead.includes(id) ? 'eliminated' : 'idle', sprite)}<div class="tt-name">${esc(nameOf(id, players))}</div><div class="tt-wins"></div></div>
        <div class="tt-stat"></div></div>`).join('')}</div>
      <div class="tt-actions">${s.phase === 'over' ? `<button class="btn btn-primary btn-big" id="tt-again">${againLabel(s)}</button>` : ''}</div></div>`;
    el.querySelector('#tt-again')?.addEventListener('click', () => sendAction('game:again'));
    // The estimate above can be off when names or scores wrap: if the page still runs past the
    // bottom of the screen, shrink the boards by exactly what's left over.
    const tt = el.querySelector('.tt');
    const shrink = (tries = 0) => {
      const over = document.documentElement.scrollHeight - innerHeight;
      const wrap = tt?.querySelector('.tt-wrap');
      if (over <= 0 || !wrap || tries > 4 || !tt.isConnected) return;
      const now = wrap.getBoundingClientRect().height;
      tt.style.setProperty('--bh', `${Math.max(120, now - Math.ceil(over / rows) - 4)}px`);
      requestAnimationFrame(() => shrink(tries + 1));
    };
    requestAnimationFrame(() => requestAnimationFrame(() => shrink()));
  }
  tvState = s;
  onLive?.(paintLive);
  for (const id of ids) {
    const box = el.querySelector(`.tt-p[data-id="${id}"]`);
    const b = liveBoards[id]?.r === s.round && s.phase === 'play' ? liveBoards[id] : s.boards[id];
    const dead = s.dead.includes(id);
    box.classList.toggle('dead', dead);
    box.classList.toggle('win', s.phase === 'over' && s.winner === id && !s.solo);
    paintBox(box, b);
    setText(box.querySelector('.tt-wins'), dots(s, id));
    setText(box.querySelector('.tt-place'), s.solo ? (dead ? 'Game over' : '') : s.places[id] === 1 ? '🏆 Winner' : dead ? `Out · #${s.places[id]}` : '');
  }
  if (tvFx === -1) tvFx = s.fx?.k || 0; // don't replay an old clear after a page reload
  if (s.fx && s.fx.k !== tvFx) {
    tvFx = s.fx.k;
    const box = el.querySelector(`.tt-p[data-id="${s.fx.id}"]`);
    if (box) celebrate(box.querySelector('.tt-wrap'), box.querySelector('canvas'), s.fx.n, [], null, true);
    if (s.fx.n === 4) tvBanner(nameOf(s.fx.id, players));
  }
  setText(el.querySelector('#tt-log'), s.log?.[0] || (s.phase === 'play' ? (s.solo ? 'Go for a high score!' : 'Clear 2+ lines at once to send junk rows!') : ''));
  countdownOverlay(s);
}

function countdownOverlay(s) {
  let o = document.querySelector('.tt-count');
  if (s.phase !== 'countdown') { o?.remove(); return; }
  if (!o) { o = document.createElement('div'); o.className = 'tt-count'; document.body.appendChild(o); }
  const tick = () => {
    const left = Math.ceil((s.startAt - Date.now()) / 1000);
    if (left <= 0 || !document.body.contains(o)) { o.remove(); return; }
    o.textContent = left > 3 ? 3 : left;
    setTimeout(tick, 200);
  };
  tick();
}

// ---------------- Phone ----------------
/** 3, 2, 1 ticks on the phone, then GO. */
let countdownRound = -1;
function countdownTicks(s) {
  if (countdownRound === s.round) return;
  countdownRound = s.round;
  loadSounds();
  let last = 0;
  const tick = () => {
    if (countdownRound !== s.round) return;
    const left = Math.ceil((s.startAt - Date.now()) / 1000);
    if (left <= 0) { sfx('go'); return; }
    const n = Math.min(3, left);
    if (n !== last) { last = n; sfx('tick'); }
    setTimeout(tick, 100);
  };
  tick();
}

let flashes = [];
window.__ttGame = () => game; // handy for testing
let justDropped = false, lastWarn = 0, lastBlocked = 0, soundKey = '', clearedNow = 0, game = null, gameRound = 0, applied = 0, raf = 0, lastDrop = 0, lastSnap = 0, lastLive = 0, dirty = false, send = null, live = null;
let phoneKey = '';

// Held-button repeat timers. Cleared whenever a game stops, so a button held at game over can't
// keep pushing pieces sideways in the next game.
const holds = new Set();
function releaseAll() { holds.forEach((t) => clearTimeout(t)); holds.clear(); }
function stopGame() { cancelAnimationFrame(raf); raf = 0; game = null; releaseAll(); }

let peekFn = null, oppIds = [];
export function renderPlayer(el, { state: s, me, players, sendAction, setLive, peek, noTv }) {
  styles();
  send = sendAction;
  live = setLive ? (d) => setLive({ ...d, r: s.round, t: Date.now() }) : null;   // t: the TV keeps whichever copy is newer
  peekFn = peek || null;   // solo: the robots' boards, drawn small above yours
  if (!s.boards || s.phase === 'lobby') { el.innerHTML = '<p class="center muted">Stacking blocks…</p>'; return; }
  const mine = s.boards[me];
  // With no TV (a phone hosting nearby play), anyone can start the next game: there's no other screen to do it.
  const isVip = players[0]?.id === me || !!noTv;

  if (s.phase === 'choose') {
    stopGame();
    const k = `choose:${isVip}`;
    if (phoneKey !== k) { phoneKey = k; el.innerHTML = `<div class="tt tt-phone sheet center">${chooseHtml(isVip, true)}</div>`; wireChoose(el, sendAction); }
    return;
  }
  if (!mine) { el.innerHTML = '<div class="sheet center"><h2>This game already started</h2><p class="muted">Watch the TV. You can jump in next round.</p></div>'; return; }

  if (s.phase === 'over' || s.dead.includes(me)) {
    if (game && !game.over) game.over = true;
    stopGame();
    const key = `over:${s.round}:${s.phase}:${s.places[me] || ''}:${s.matchOver}`;
    if (phoneKey === key) return;
    phoneKey = key;
    const place = s.places[me];
    el.innerHTML = `<div class="tt tt-phone sheet center">
      ${s.phase === 'over' && s.matchOver && s.bestOf > 1 ? `<div class="tt-champ">${s.champ === me ? 'You won the match! 🏆' : `${esc(nameOf(s.champ, players))} won the match`}</div>` : matchLine(s) ? `<div class="tt-match">${matchLine(s)}</div>` : ''}
      ${s.matchOver && s.bestOf > 1 && s.champ === me ? '' : `<h2>${s.solo ? 'Game over!' : s.winner === me ? 'You win! 🏆' : `You placed #${place || '?'}`}</h2>`}
      <p>${mine.score.toLocaleString()} points · ${mine.lines} lines</p>
      ${s.bestOf > 1 && !s.solo ? `<p class="tt-wins" style="font-size:1.3rem">Your wins <span style="letter-spacing:.15em">${dots(s, me)}</span></p>` : ''}
      ${s.phase !== 'over' ? `<p class="muted">${noTv ? 'Waiting for the others to finish.' : 'Watch the TV to see who wins.'}</p>` : isVip ? `<div class="tt-actions"><button class="btn btn-primary btn-big" id="tt-again">${againLabel(s)}</button></div>` : `<p class="muted">The VIP or the TV can start the ${s.matchOver || s.solo ? 'next game' : 'next battle'}.</p>`}</div>`;
    el.querySelector('#tt-again')?.addEventListener('click', () => sendAction('game:again', noTv ? { noTv: true } : {}));
    if (peekFn && s.phase === 'over' && !s.solo) finalBoards(el, s, me, players);
    // Winning sounds: you won this game, or the whole match.
    if (s.phase === 'over' && !s.solo && (s.winner === me || s.champ === me) && soundKey !== key) { soundKey = key; sfx('win'); }
    return;
  }

  // Build the controller once per round.
  const key = `play:${s.round}`;
  if (phoneKey !== key || !el.querySelector('#tt-me')) {
    phoneKey = key;
    stopGame();
    oppIds = peekFn ? Object.keys(s.boards).filter((id) => id !== me) : [];
    el.innerHTML = `<div class="tt tt-phone">
      ${oppIds.length ? `<div class="tt-opps">${oppIds.map((id) => `<div class="tt-opp" data-id="${id}">${spriteHtml(players.find((p) => p.id === id)?.person, 'idle', 26)}<canvas width="${W * 4}" height="${H * 4}"></canvas><span>${esc(nameOf(id, players))}</span></div>`).join('')}</div>` : ''}
      <div class="tt-top"><span id="tt-score">0</span><span class="tt-junk" id="tt-junk"></span><span id="tt-lines">Lines 0</span><button class="tt-mute" id="tt-mute" aria-label="Sound on or off">${isMuted() ? '🔇' : '🔊'}</button></div>
      <div class="tt-play"><div class="tt-wrap" id="tt-wrap"><canvas id="tt-me" width="${W * 24}" height="${H * 24}"></canvas></div>
        <div class="tt-side">Hold<canvas id="tt-hold" width="96" height="96"></canvas>Next<canvas id="tt-next" width="96" height="96"></canvas><span id="tt-level">Level 1</span></div></div>
      <div class="tt-pad">
        <button class="hold" data-k="hold">Hold</button><button class="wide" data-k="drop">Drop ⤓</button>
        <button data-k="left" aria-label="Left">◀</button><button data-k="rotate" aria-label="Rotate">⟳</button>
        <button data-k="down" aria-label="Down">▼</button><button data-k="right" aria-label="Right">▶</button>
      </div></div>`;
    wirePad(el);
    fitPhone(el);
    loadSounds();
    const mute = el.querySelector('#tt-mute');
    mute.onclick = () => { setMuted(!isMuted()); mute.textContent = isMuted() ? '🔇' : '🔊'; };
  }

  curState = s;
  // No TV (solo, or hosted from a phone): show the big 3, 2, 1 here too.
  if (peekFn) countdownOverlay(s);
  if (s.phase === 'countdown') { countdownTicks(s); return; }

  if (!game || gameRound !== s.round) {
    gameRound = s.round;
    applied = s.junk?.[me] || 0;
    game = new Tetris({
      // Every landed piece is reported, cleared lines or not: that's when waiting junk is decided.
      onLock: () => { if (!justDropped && !clearedNow) sfx('lock'); justDropped = false; dirty = true; snap(true); send?.('game:placed', { lines: clearedNow }); clearedNow = 0; },
      onClear: (n, rows, colors) => {
        clearedNow = n;
        if (n >= 4) sfx('tetris'); else sfx('clear', { rate: [1, 1, 1.15, 1.3][n] });   // the chime climbs with more lines
        flashes.push({ rows, n, t: performance.now() }); celebrate(el.querySelector('#tt-wrap'), el.querySelector('#tt-me'), n, rows, colors);
      },
      onTopOut: () => { sfx('out'); snap(true); send?.('game:topout', { score: game?.score || 0 }); },
    });
    lastDrop = performance.now();
    loop(el);
  }
  // Junk on its way: a warning, so you can clear lines to block it.
  const warn = (s.incoming?.[me] || []).reduce((t, j) => t + j.rows, 0);
  if (warn > lastWarn) sfx('warn');
  lastWarn = warn;
  const jEl = el.querySelector('#tt-junk');
  if (jEl && !jEl.dataset.flash) {
    const placed = s.placedN?.[me] || 0;
    const soon = (s.incoming?.[me] || []).some((j) => placed >= (j.at ?? 0) + 1);
    jEl.textContent = warn ? `⚠ ${warn} junk coming ${soon ? 'after this piece' : 'after your next piece'}! Clear 2+ lines to block it` : '';
  }
  // You blocked some.
  if (s.blocked?.id === me && s.blocked.k !== lastBlocked) {
    lastBlocked = s.blocked.k;
    const j = el.querySelector('#tt-junk');
    if (j) { j.textContent = `🛡 Blocked ${s.blocked.rows} junk!`; j.dataset.flash = '1'; setTimeout(() => { j.textContent = ''; delete j.dataset.flash; }, 1500); }
  }
  // Junk rows that landed.
  const owed = (s.junk?.[me] || 0) - applied;
  if (owed > 0 && game) {
    applied += owed;
    game.addJunk(owed);
    sfx('junk');
    const j = el.querySelector('#tt-junk');
    if (j) { j.textContent = `+${owed} junk!`; j.dataset.flash = '1'; setTimeout(() => { j.textContent = ''; delete j.dataset.flash; }, 1500); }
    dirty = true;
  }
}

/**
 * Your board goes to the TV two ways: a quick lane straight to the TV ~8 times a second (live),
 * and a slower copy to the game itself every 2 seconds for scores and the final standings.
 */
function snap(force) {
  if (!game || !send) return;
  const now = performance.now();
  const data = () => ({ cells: game.snapshot(), score: game.score, lines: game.lines, level: game.level });
  if (live && (force || (dirty && now - lastLive >= 120))) { lastLive = now; dirty = false; live(data()); }
  if (!live && !force && (!dirty || now - lastSnap < 400)) return;
  if (live && now - lastSnap < 2000) return;
  lastSnap = now;
  if (!live) dirty = false;
  send('game:snap', data());
}

function loop(el) {
  const frame = (t) => {
    if (!game) return;
    if (!game.over && t - lastDrop > game.interval) { game.step(); lastDrop = t; dirty = true; }
    draw(el);
    snap(false);
    if (!game.over) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

function draw(el) {
  const c = el.querySelector('#tt-me');
  if (!c || !game) return;
  // Nothing moved since the last frame: nothing to draw (this runs 60+ times a second).
  const cells = game.snapshot();
  const sig = `${cells}${game.piece.kind}${game.piece.x},${game.piece.y}|${game.score}|${game.next}${game.held}${game.canHold}`;
  if (flashes.length || c._sig !== sig) {
    c._sig = flashes.length ? '' : sig;   // one more clean draw once a flash ends
    const gy = game.ghostY();
    paint(c, cells, { ghost: game.piece.blocks.map(([x, y]) => [game.piece.x + x, gy + y]) });
    setText(el.querySelector('#tt-score'), game.score.toLocaleString());
    setText(el.querySelector('#tt-lines'), `Lines ${game.lines}`);
    setText(el.querySelector('#tt-level'), `Level ${game.level}`);
    drawFlashes(c);
    preview(el.querySelector('#tt-next'), game.next);
    const h = el.querySelector('#tt-hold');
    preview(h, game.held);
    h.classList.toggle('used', !game.canHold);
  }
  if (peekFn && oppIds.length && performance.now() - lastOpp > 150) {
    lastOpp = performance.now();
    const all = peekFn() || {};
    for (const id of oppIds) {
      const box = el.querySelector(`.tt-opp[data-id="${id}"]`), b = all[id];
      if (!box) continue;
      if (b?.cells) paint(box.querySelector('canvas'), b.cells);
      box.classList.toggle('dead', !!curState?.dead?.includes(id));
    }
  }
}
let lastOpp = 0, curState = null;

/** Solo, after a battle: everyone's last board. The winner's in full color, the rest grayed out. */
function finalBoards(el, s, me, players) {
  const all = peekFn() || {};
  const ids = Object.keys(s.boards).sort((a, b) => (s.places[a] || 99) - (s.places[b] || 99));
  const wrap = document.createElement('div');
  wrap.className = 'tt-final';
  wrap.innerHTML = ids.map((id) => {
    const win = s.places[id] === 1 || (s.solo && id === s.winner);
    const who = id === me ? 'You' : esc(nameOf(id, players));
    return `<div class="tt-fb ${win ? 'win' : 'lost'}" data-id="${id}">
      <div class="tt-fb-top">${spriteHtml(players.find((p) => p.id === id)?.person, win ? 'cheering' : 'eliminated', 34)}<span>${win ? '🏆 ' : `#${s.places[id] || '?'} `}${who}</span></div>
      <canvas width="${W * 8}" height="${H * 8}"></canvas><small>${(s.boards[id]?.score || 0).toLocaleString()} pts</small>
      ${s.bestOf > 1 && !s.solo ? `<span class="tt-fb-wins" title="Battles won">${dots(s, id)}</span>` : ''}</div>`;
  }).join('');
  el.querySelector('.tt-phone').after(wrap);
  for (const id of ids) {
    const b = all[id]?.r === s.round ? all[id] : s.boards[id];
    if (b?.cells) paint(wrap.querySelector(`[data-id="${id}"] canvas`), b.cells);
  }
  // As big as the space left allows, in one or two rows.
  const fit = () => {
    if (!wrap.isConnected) return;
    const n = ids.length, rows = n > 3 ? 2 : 1, per = Math.ceil(n / rows);
    const room = innerHeight - wrap.getBoundingClientRect().top - 8;
    const h = Math.max(70, Math.min(room / rows - 44, ((wrap.clientWidth - (per - 1) * 8) / per - 8) * 2));
    wrap.style.setProperty('--fh', `${Math.floor(h)}px`);
    // Names and scores can wrap: trim whatever still spills past the bottom.
    const over = document.scrollingElement.scrollHeight - innerHeight;
    if (over > 0) wrap.style.setProperty('--fh', `${Math.max(60, Math.floor(h - over / rows - 2))}px`);
  };
  requestAnimationFrame(fit);
}

/** Size your board so the whole controller fits the screen without scrolling. */
function fitPhone(el) {
  const c = el.querySelector('#tt-me'), box = el.querySelector('.tt-phone');
  if (!c || !box) return;
  const doFit = () => {
    if (!c.isConnected) { removeEventListener('resize', onR); return; }
    c.style.height = '';
    const cur = c.getBoundingClientRect().height;
    const bottom = box.getBoundingClientRect().bottom;
    const below = Math.max(0, document.scrollingElement.scrollHeight - (bottom + scrollY));   // page padding, links under us
    const room = innerHeight - 4 - bottom - below;
    c.style.height = `${Math.max(180, Math.min(cur + room, (innerWidth - 110) * 2))}px`;
  };
  const onR = () => doFit();
  addEventListener('resize', onR);
  requestAnimationFrame(doFit);
}

/** Cleared rows burst white and shrink away; a Tetris flashes the whole board in rainbow colors. */
function drawFlashes(c) {
  const now = performance.now();
  flashes = flashes.filter((f) => now - f.t < (f.n === 4 ? 650 : 380));
  if (!flashes.length) return;
  const ctx = c.getContext('2d');
  const cw = c.width / W, ch = c.height / H;
  for (const f of flashes) {
    const k = (now - f.t) / (f.n === 4 ? 650 : 380);
    if (f.n === 4) {
      const hue = (k * 720) % 360;
      ctx.fillStyle = `hsla(${hue}, 90%, 65%, ${0.35 * (1 - k)})`;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    for (const r of f.rows) {
      const shrink = k * c.width / 2;
      ctx.fillStyle = `rgba(255,255,255,${1 - k})`;
      ctx.fillRect(shrink, r * ch - k * ch * 0.4, c.width - shrink * 2, ch * (1 + k * 0.8));
    }
  }
}

function preview(n, kind) {
  if (n._kind === (kind || '')) return;
  n._kind = kind || '';
  const ctx = n.getContext('2d');
  ctx.clearRect(0, 0, n.width, n.height);
  ctx.fillStyle = '#0f2f24'; ctx.fillRect(0, 0, n.width, n.height);
  if (!kind) return;
  const sz = 20, ox = (n.width - 4 * sz) / 2 + (kind === 'O' || kind === 'I' ? 0 : sz / 2), oy = (n.height - 2 * sz) / 2;
  PREVIEW[kind].forEach(([x, y]) => bevel(ctx, ox + x * sz, oy + y * sz, sz, sz, COLORS[kind]));
}

function act(k) {
  if (!game || game.over) return;
  if (k === 'left') game.move(-1);
  else if (k === 'right') game.move(1);   // no sound for sliding: it gets old fast
  else if (k === 'rotate') { if (game.rotate()) sfx('rotate'); }
  else if (k === 'hold') { if (game.hold()) { lastDrop = performance.now(); sfx('hold'); } }
  else if (k === 'down') { if (game.step()) game.score += 1; lastDrop = performance.now(); }
  else if (k === 'drop') { justDropped = true; sfx('drop'); game.hardDrop(); lastDrop = performance.now(); }
  dirty = true;
}

function wirePad(el) {
  el.querySelectorAll('[data-k]').forEach((b) => {
    const k = b.dataset.k;
    let hold = null;
    const end = () => { clearTimeout(hold); holds.delete(hold); hold = null; };
    const start = (e) => {
      e.preventDefault();
      end();
      try { b.setPointerCapture(e.pointerId); } catch { /* fine */ }
      act(k);
      if (k === 'left' || k === 'right' || k === 'down') {
        const rep = () => { if (!b.isConnected) return end(); act(k); holds.delete(hold); hold = setTimeout(rep, k === 'down' ? 45 : 80); holds.add(hold); };
        hold = setTimeout(rep, 220); holds.add(hold);
      }
    };
    b.addEventListener('pointerdown', start);
    b.addEventListener('pointerup', end);
    b.addEventListener('pointerleave', end);
    b.addEventListener('pointercancel', end);
  });
  if (!window.__ttKeys) {
    window.__ttKeys = true;
    // Any finger lifted anywhere, or the app going to the background, stops all held buttons.
    addEventListener('pointerup', releaseAll, true);
    addEventListener('pointercancel', releaseAll, true);
    document.addEventListener('visibilitychange', releaseAll);
    window.addEventListener('keydown', (e) => {
      const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rotate', ArrowDown: 'down', ' ': 'drop', c: 'hold', C: 'hold', Shift: 'hold' }[e.key];
      if (k && game) { e.preventDefault(); act(k); }
    });
  }
}
