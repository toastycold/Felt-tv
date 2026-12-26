// The look of Felt Chess: a walnut-and-maple board under a warm lamp, brass lettering, a club scoresheet.
import { injectStyles } from '../../js/ui.js';
import { fromFen, sqName, typeOf, colorOf } from './rules.js';
import { pieceSvg, pieceDefs } from './pieces.js';
import { CLOCKS } from './engine.js';

export { CLOCKS };
export const COLOR_NAME = { w: 'White', b: 'Black' };
const VAL = { Q: 9, R: 5, B: 3, N: 3, P: 1, K: 0 };

/** The 8x8 board, seen from `view` ('w' = White at the bottom). */
export function boardHtml(fen, { view = 'w', last = null, check = false, sel = -1, targets = [], mine = '', hintFrom = -1, hintTo = -1 } = {}) {
  const pos = fromFen(fen);
  const cells = [];
  const kingInCheck = check ? pos.b.indexOf(pos.turn === 'w' ? 'K' : 'k') : -1;
  for (let vr = 0; vr < 8; vr++) for (let vc = 0; vc < 8; vc++) {
    const i = view === 'w' ? vr * 8 + vc : (7 - vr) * 8 + (7 - vc);
    const r = Math.floor(i / 8), c = i % 8;
    const p = pos.b[i];
    const cls = ['ch-sq', (r + c) % 2 ? 'dark' : 'light',
      last && (last.from === i || last.to === i) ? 'last' : '', i === kingInCheck ? 'check' : '', i === sel ? 'sel' : '',
      targets.includes(i) ? (p ? 'tgt cap' : 'tgt') : '', mine && p && colorOf(p) === mine ? 'mine' : '',
      i === hintFrom ? 'hint-from' : '', i === hintTo ? 'hint-to' : ''].join(' ');
    const fileLbl = vr === 7 ? `<i class="f">${sqName(i)[0]}</i>` : '';
    const rankLbl = vc === 0 ? `<i class="r">${sqName(i)[1]}</i>` : '';
    cells.push(`<div class="${cls}" data-sq="${i}">${rankLbl}${fileLbl}${p ? pieceSvg(p) : ''}</div>`);
  }
  return `<div class="ch-frame"><div class="ch-board">${cells.join('')}</div></div>`;
}

/** Pieces each side has taken, and who is ahead on material. */
export function captured(fen) {
  const start = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
  const have = { w: {}, b: {} };
  for (const p of fromFen(fen).b) if (p && typeOf(p) !== 'K') { const c = colorOf(p); have[c][typeOf(p)] = (have[c][typeOf(p)] || 0) + 1; }
  const took = { w: [], b: [] };  // took.w = black pieces White has captured
  let score = 0;
  for (const t of 'QRBNP') {
    const lostB = Math.max(0, start[t] - (have.b[t] || 0)), lostW = Math.max(0, start[t] - (have.w[t] || 0));
    for (let k = 0; k < lostB; k++) took.w.push(t.toLowerCase());
    for (let k = 0; k < lostW; k++) took.b.push(t);
    score += (lostB - lostW) * VAL[t];
  }
  return { took, lead: score };   // lead > 0: White is ahead
}

export const takenHtml = (list, lead) => `<span class="ch-taken">${list.map((p) => pieceSvg(p, 'mini')).join('')}${lead > 0 ? `<b>+${lead}</b>` : ''}</span>`;

/** Clock text, e.g. 4:59 or 0:07.3 when it's nearly out. */
export function clockText(ms) {
  ms = Math.max(0, ms);
  if (ms < 10000) return `0:0${(ms / 1000).toFixed(1)}`;
  const t = Math.ceil(ms / 1000);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

// Clocks tick on every screen from when this screen saw the turn start (phones' own clocks may be off).
let seenTurn = { key: '', at: 0 };
export function clockLeft(s, color) {
  if (!s.time) return 0;
  const key = `${s.moveN}|${s.phase}|${s.time.startedAt}`;
  if (seenTurn.key !== key) seenTurn = { key, at: Date.now() };
  return s.phase === 'play' && s.turn === color && s.time.startedAt ? s.time[color] - (Date.now() - seenTurn.at) : s.time[color];
}
let ticking = null;
/** Keep every clock on the page counting without redrawing anything else. */
export function tickClocks(getState) {
  clearInterval(ticking);
  ticking = setInterval(() => {
    const s = getState();
    document.querySelectorAll('.ch-clock[data-c]').forEach((el) => {
      const left = clockLeft(s, el.dataset.c);
      const txt = clockText(left);
      if (el.textContent !== txt) el.textContent = txt;
      el.classList.toggle('low', left < 20000);
    });
  }, 100);
}

/** Slide the piece that just moved (and the rook, when castling) from where it was. Nothing else moves. */
let animated = new WeakMap();
export function animateLast(root, last) {
  if (!last || animated.get(root) === last.k) return;
  const first = !animated.has(root);
  animated.set(root, last.k);
  if (first || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const slide = (from, to, delay = 0) => {
    const a = root.querySelector(`[data-sq="${from}"]`), b = root.querySelector(`[data-sq="${to}"]`);
    const piece = b?.querySelector('.ch-piece');
    if (!a || !piece) return;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    piece.animate([{ transform: `translate(${ra.left - rb.left}px, ${ra.top - rb.top}px)` }, { transform: 'none' }],
      { duration: 320, delay, easing: 'cubic-bezier(.3,.7,.25,1)', fill: 'backwards' });
  };
  slide(last.from, last.to);
  if (last.flag === 'castleK') slide(last.to + 1, last.to - 1, 90);
  if (last.flag === 'castleQ') slide(last.to - 2, last.to + 1, 90);
}

export function chessStyles() {
  pieceDefs();
  injectStyles('chess', `
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,800;1,600&family=Courier+Prime:wght@400;700&display=swap');
    .ch-root { --brass: #d6b26a; --brass-dk: #8f6a2c; --ink: #2b1a0e; --cream: #f3e6c8; --serif: 'Playfair Display', Georgia, serif; --type: 'Courier Prime', 'Courier New', monospace;
      color: var(--cream); font-family: var(--serif); }
    .ch-room { position: relative; border-radius: 18px; isolation: isolate;
      background: radial-gradient(ellipse 70% 60% at 12% 0%, rgba(255,184,96,.30), transparent 60%),
        radial-gradient(ellipse 60% 50% at 100% 100%, rgba(46,96,64,.35), transparent 65%), linear-gradient(#22160e, #140c07); }
    .ch-frame { padding: 2.6%; border-radius: 10px; background: linear-gradient(135deg, #5a361d, #2b170b 60%, #3d2412);
      box-shadow: 0 24px 50px rgba(0,0,0,.6), inset 0 0 0 1px rgba(255,220,160,.18), inset 0 2px 0 rgba(255,220,160,.15); }
    .ch-board { display: grid; grid-template-columns: repeat(8, 1fr); grid-template-rows: repeat(8, 1fr); aspect-ratio: 1; border-radius: 3px; overflow: hidden;
      box-shadow: 0 0 0 2px #1a0d05, 0 0 0 4px rgba(214,178,106,.55); }
    .ch-sq { position: relative; display: grid; place-items: center; min-width: 0; min-height: 0; overflow: hidden; }
    .ch-sq > .ch-piece { position: absolute; top: 4%; right: 4%; bottom: 4%; left: 4%; width: 92%; height: 92%; }
    .ch-sq.light { background: repeating-linear-gradient(98deg, rgba(160,110,50,.07) 0 2px, transparent 2px 9px), linear-gradient(160deg, #f0dcb2, #e0c48f); }
    .ch-sq.dark { background: repeating-linear-gradient(98deg, rgba(40,15,0,.13) 0 2px, transparent 2px 8px), linear-gradient(160deg, #94603a, #7a4a2a); }
    .ch-sq.last::before { content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0; background: rgba(240,186,70,.38); }
    .ch-sq.check::before { content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0; background: radial-gradient(circle, rgba(255,60,40,.85), rgba(200,20,10,.35) 55%, transparent 75%); }
    .ch-sq.sel::before { content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0; box-shadow: inset 0 0 0 .3em rgba(255,214,120,.95); background: rgba(255,214,120,.25); }
    .ch-sq.tgt::after { content: ''; position: absolute; width: 28%; height: 28%; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #f6dc98, #a87d2e);
      box-shadow: 0 1px 3px rgba(0,0,0,.5); z-index: 2; pointer-events: none; }
    .ch-sq.tgt.cap::after { width: 86%; height: 86%; background: none; border: .28em solid rgba(240,200,110,.9); box-shadow: none; }
    .ch-sq i { position: absolute; font: italic 600 clamp(.5rem, 1.6vmin, .9rem) var(--serif); color: rgba(60,30,10,.55); z-index: 1; pointer-events: none; }
    .ch-sq.dark i { color: rgba(250,225,180,.6); }
    .ch-sq i.r { top: 3%; left: 5%; } .ch-sq i.f { bottom: 2%; right: 6%; }
    .ch-piece { width: 92%; height: 92%; position: relative; z-index: 3; filter: drop-shadow(0 .25em .18em rgba(0,0,0,.45)); pointer-events: none; }
    .ch-piece.mini { width: 1.35em; height: 1.35em; margin-right: -.38em; filter: drop-shadow(0 1px 1px rgba(0,0,0,.5)); }
    .ch-taken { display: inline-flex; align-items: center; min-height: 1.4em; font-size: 1rem; }
    .ch-taken b { margin-left: .6em; font: 700 .8em var(--type); color: var(--brass); }

    .ch-plaque { display: flex; align-items: center; gap: .6rem; padding: .45rem .7rem; border-radius: 12px; background: rgba(0,0,0,.28);
      box-shadow: inset 0 0 0 1px rgba(214,178,106,.25); min-width: 0; }
    .ch-plaque.now { box-shadow: inset 0 0 0 2px var(--brass), 0 0 24px rgba(240,180,80,.25); background: rgba(80,50,20,.35); }
    .ch-plaque .who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .ch-plaque .nm { font: 800 1.15rem var(--serif); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ch-plaque .side { font: italic 600 .82rem var(--serif); color: var(--brass); }
    .ch-plaque .dot { width: .9rem; height: .9rem; border-radius: 50%; flex: none; box-shadow: 0 0 0 2px var(--brass-dk); }
    .ch-plaque .dot.w { background: radial-gradient(circle at 35% 30%, #fffaf0, #cdb488); } .ch-plaque .dot.b { background: radial-gradient(circle at 35% 30%, #6b5240, #0d0805); }
    .ch-clock { font: 700 1.35rem var(--type); padding: .2rem .55rem; border-radius: 8px; background: #0e0804; color: #8d7a5c; letter-spacing: .04em;
      box-shadow: inset 0 2px 6px rgba(0,0,0,.8), 0 0 0 2px #3a2515; min-width: 4.6ch; text-align: center; }
    .ch-plaque.now .ch-clock { color: #ffd88a; text-shadow: 0 0 10px rgba(255,190,90,.6); }
    .ch-clock.low { color: #ff7a63 !important; text-shadow: 0 0 10px rgba(255,80,60,.6) !important; }
    .ch-title { font: 800 2rem var(--serif); letter-spacing: .02em; }
    .ch-title em { font-style: italic; color: var(--brass); font-weight: 600; }
    .ch-banner { font: 800 1.25rem var(--serif); text-align: center; }
    .ch-banner small { display: block; font: italic 600 .9rem var(--serif); color: var(--brass); }

    /* Scoresheet: the move list as a club score card. */
    .ch-sheet { background: linear-gradient(#f5ecd6, #e9dcbc); color: #3a2a1a; border-radius: 6px; padding: .5rem .8rem; font: 400 1rem var(--type);
      box-shadow: 0 10px 24px rgba(0,0,0,.45); background-image: repeating-linear-gradient(transparent 0 1.55em, rgba(80,120,170,.25) 1.55em calc(1.55em + 1px)), linear-gradient(#f5ecd6, #e9dcbc);
      overflow: hidden; display: flex; flex-direction: column; }
    .ch-sheet h4 { margin: 0 0 .2rem; font: 700 .8rem var(--type); text-transform: uppercase; letter-spacing: .14em; color: #8a2b20; border-bottom: 2px solid #8a2b20; }
    .ch-sheet ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 2.6em minmax(0, 9em) minmax(0, 9em); line-height: 1.55em; }
    .ch-sheet .body { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; }
    .ch-tv .ch-sheet .body { justify-content: flex-start; }
    .ch-sheet li { display: contents; }
    .ch-sheet .n { color: #8a6a4a; } .ch-sheet .mv { font-weight: 700; }
    .ch-sheet .mv.latest { color: #8a2b20; }

    .ch-frame { position: relative; }
    .ch-flourish { position: absolute; left: 50%; top: 50%; z-index: 30; pointer-events: none; text-align: center; white-space: nowrap;
      padding: .5em 1.3em .55em; border-radius: 10px; background: linear-gradient(rgba(30,18,9,.92), rgba(18,10,5,.92));
      box-shadow: 0 0 0 1px rgba(214,178,106,.7), 0 0 0 5px rgba(30,18,9,.6), 0 18px 40px rgba(0,0,0,.6); max-width: 92%; }
    .ch-flourish span { display: block; font: italic 800 clamp(1.2rem, 4.4vmin, 2.8rem) var(--serif); color: var(--cream); white-space: normal; }
    .ch-flourish small { display: block; font: italic 600 clamp(.85rem, 2.4vmin, 1.5rem) var(--serif); color: var(--brass); margin-top: .1em; white-space: normal; }
    .ch-phone .ch-flourish { top: 22%; }
    .ch-sheet h4 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ch-sq.hint-from::before, .ch-sq.hint-to::before { content: ''; position: absolute; top: 6%; right: 6%; bottom: 6%; left: 6%; border-radius: 50%; z-index: 2; pointer-events: none;
      box-shadow: 0 0 0 .22em rgba(120,220,255,.9), 0 0 1em rgba(120,220,255,.8); animation: ch-glow 1.4s ease-in-out infinite; }
    .ch-sq.hint-to::before { top: 30%; right: 30%; bottom: 30%; left: 30%; background: rgba(120,220,255,.45); }
    @keyframes ch-glow { 50% { opacity: .45; } }
    @media (prefers-reduced-motion: reduce) { .ch-sq.hint-from::before, .ch-sq.hint-to::before { animation: none; } }
    .ch-lesson { background: linear-gradient(#f5ecd6, #e9dcbc); color: #3a2a1a; border-radius: 8px; padding: .45rem .7rem .5rem; box-shadow: 0 8px 20px rgba(0,0,0,.45); font: 400 .92rem/1.35 Georgia, var(--serif); }
    .ch-lesson h4 { margin: 0 0 .25rem; display: flex; justify-content: space-between; font: 800 .95rem var(--serif); color: #8a2b20; border-bottom: 2px solid #8a2b20; }
    .ch-lesson h4 span { font: 700 .8rem var(--type); color: #8a6a4a; }
    .ch-lesson p { margin: .15rem 0; }
    .ch-lesson .last { color: #5a4632; }
    .ch-lesson .next b { color: #1d5c7a; }
    .ch-lesson .wait { font-style: italic; color: #7a6650; }
    .ch-lesson .done b { color: #8a2b20; }
    .ch-tv .ch-lesson { font-size: 1.15rem; } .ch-tv .ch-lesson h4 { font-size: 1.2rem; }
    .ch-phone .hint .err { color: #ff9b84; font-style: normal; }
    .ch-modes button { font-family: var(--serif); font-weight: 800; }
    .ch-cats { display: flex; gap: .3rem; justify-content: center; }
    .ch-cats button { border: 0; background: none; color: var(--brass); font: italic 600 .95rem var(--serif); padding: .2rem .5rem; border-bottom: 2px solid transparent; cursor: pointer; }
    .ch-cats button.on { color: var(--cream); border-bottom-color: var(--brass); }
    .ch-tv-setup .ch-cats button { font-size: 1.4rem; }
    .ch-lessons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .4rem; width: 100%; max-width: 34rem; }
    .ch-tv-setup .ch-lessons { grid-template-columns: repeat(4, minmax(0, 1fr)); max-width: 70rem; }
    .ch-lessons button { display: flex; flex-direction: column; align-items: center; padding: .4rem .3rem; border-radius: 10px; border: 2px solid rgba(214,178,106,.35);
      background: rgba(0,0,0,.3); color: var(--cream); cursor: pointer; font: 800 .92rem var(--serif); }
    .ch-lessons button small { font: italic 600 .75rem var(--serif); color: var(--brass); }
    .ch-lessons button.on { border-color: var(--brass); background: linear-gradient(#d9b46a, #a77d34); color: var(--ink); }
    .ch-lessons button.on small { color: #4a3416; }
    .ch-tv-setup .ch-lessons button { font-size: 1.3rem; padding: .7rem .5rem; } .ch-tv-setup .ch-lessons button small { font-size: 1rem; }
    .ch-lesson-blurb { margin: 0; max-width: 34rem; font: italic 600 .95rem var(--serif); color: var(--brass); }
    .ch-tv-setup .ch-lesson-blurb { font-size: 1.3rem; max-width: 60rem; }
    .ch-phone-setup { gap: .7rem; padding-top: 1.4rem; }
    .ch-phone-setup .ch-title { font-size: 1.7rem; }
    .ch-phone-setup .ch-modes { flex-wrap: nowrap; gap: .4rem; }
    .ch-phone-setup .ch-modes button { font-size: .85rem; padding: .45rem .55rem; white-space: nowrap; }
    .ch-phone-setup .ch-lessons button { padding: .3rem .25rem; font-size: .85rem; }
    .ch-phone-setup .ch-lesson-blurb { font-size: .85rem; }
    .ch-phone .ch-lesson { font-size: .84rem; padding: .35rem .6rem .4rem; }
    .ch-clocks { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
    .ch-clocks button { font: 700 1rem var(--type); padding: .55rem .9rem; border-radius: 10px; border: 2px solid rgba(214,178,106,.4); background: rgba(0,0,0,.3); color: var(--cream); cursor: pointer; }
    .ch-clocks button.on { border-color: var(--brass); background: linear-gradient(#d9b46a, #a77d34); color: var(--ink); }
    .ch-promo { position: absolute; top: 0; right: 0; bottom: 0; left: 0; z-index: 20; display: grid; place-items: center; background: rgba(10,6,3,.65); border-radius: 12px; }
    .ch-promo > div { display: flex; gap: .4rem; padding: .6rem; border-radius: 12px; background: linear-gradient(#5a361d, #2b170b); box-shadow: 0 0 0 2px var(--brass); }
    .ch-promo button { width: 4.4rem; height: 4.4rem; border: 0; border-radius: 10px; background: #e8d1a4; cursor: pointer; display: grid; place-items: center; }
    .ch-promo button:nth-child(2n) { background: #8a5532; }

    /* TV: the whole screen becomes the room under the lamp. */
    body:has(.ch-tv), body:has(.ch-tv-setup) { background: radial-gradient(ellipse 60% 70% at 8% 0%, rgba(255,184,96,.26), transparent 60%),
        radial-gradient(ellipse 50% 60% at 100% 100%, rgba(46,96,64,.3), transparent 65%), linear-gradient(#22160e, #120a05) fixed; }
    body.in-game .page:has(.ch-tv), body.in-game .page:has(.ch-tv-setup) { max-width: none; }
    .ch-tv.ch-room, .ch-tv-setup.ch-room { background: none; }
    .ch-tv { display: grid; grid-template-columns: auto minmax(22rem, 34rem); gap: 3vw; align-items: center; justify-content: center; height: calc(100vh - 6.4rem); }
    .ch-tv .ch-frame { width: min(calc(100vh - 7.4rem), 58vw); }
    .ch-tv .ch-col { display: flex; flex-direction: column; gap: 1.4vh; min-width: 0; height: min(calc(100vh - 7.4rem), 58vw); }
    .ch-tv .ch-plaque .nm { font-size: 1.6rem; } .ch-tv .ch-clock { font-size: 2rem; } .ch-tv .ch-taken { font-size: 1.35rem; }
    .ch-tv .ch-sheet { flex: 1; min-height: 0; font-size: 1.15rem; }
    .ch-tv .ch-banner { font-size: 1.7rem; }
    .ch-tv .ch-banner small { font-size: 1.1rem; }
    .ch-tv .acts { display: flex; gap: .8rem; justify-content: center; }
    .ch-setup { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.2rem; padding: 3vh 2rem; text-align: center; min-height: 60vh; }
    .ch-setup .vs { display: flex; align-items: center; gap: 1rem; justify-content: center; }
    .ch-setup .vs .ch-plaque { min-width: 12rem; }
    .ch-phone-setup .vs { flex-direction: column; gap: .4rem; width: 100%; } .ch-phone-setup .vs .ch-plaque { width: 100%; box-sizing: border-box; }
    .ch-setup .vs > span { font: italic 600 1.2rem var(--serif); color: var(--brass); }
    .ch-tv-setup .ch-title { font-size: 4rem; } .ch-tv-setup .ch-plaque .nm { font-size: 1.7rem; } .ch-tv-setup .ch-clocks button { font-size: 1.4rem; padding: .8rem 1.3rem; }

    /* Phone: the whole screen becomes the room too, no green felt showing. */
    html:has(.ch-phone, .ch-phone-setup), body:has(.ch-phone, .ch-phone-setup) {
      background: radial-gradient(ellipse 90% 50% at 10% 0%, rgba(255,184,96,.24), transparent 60%),
        radial-gradient(ellipse 80% 50% at 100% 100%, rgba(46,96,64,.28), transparent 65%), linear-gradient(#22160e, #120a05) fixed; background-color: #160d07; }
    body:has(.ch-phone, .ch-phone-setup) :is(.solo-bar, .phone-bar) { background: rgba(18,10,5,.92); box-shadow: 0 1px 0 rgba(214,178,106,.25); }
    .ch-phone.ch-room, .ch-phone-setup.ch-room { background: none; }
    /* Phone */
    .ch-phone { display: flex; flex-direction: column; gap: .5rem; padding: .55rem; }
    .ch-phone .ch-frame { padding: 2%; }
    .ch-phone .ch-sq i { font-size: .62rem; }
    .ch-phone .ch-plaque { padding: .35rem .55rem; }
    .ch-phone .hint { margin: 0; text-align: center; font: italic 600 .95rem var(--serif); color: var(--brass); min-height: 1.3em; }
    .ch-phone .acts { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
    .ch-phone .acts .btn { font-size: .9rem; padding: .45rem .9rem; }
    .ch-phone .ch-sq.mine { cursor: pointer; }
    .ch-phone .ch-sheet { font-size: .85rem; max-height: 5.6em; padding: .3rem .6rem; }
    .ch-phone .ch-sheet ol { grid-template-columns: 2.2em 1fr 1fr; }
  `);
}
