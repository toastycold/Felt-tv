// Shared look for Onitama: move cards with their arrow grids, pieces, the board.
import { injectStyles, esc } from '../../js/ui.js';
import { CARDS } from './rules.js';

const art = (f) => new URL(`./art/${f}.webp`, import.meta.url).href;
export const artSrc = art;
export const COLOR = { red: '#c8382e', blue: '#2f5fa8' };

/** A move card: the animal, its name, and a 5x5 grid of where it lets a piece go (from its owner's view). */
export function cardHtml(id, { cls = '', attrs = '', tint = '' } = {}) {
  const moves = CARDS[id].moves;
  const cells = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const on = moves.some(([dx, dy]) => 2 - dy === r && 2 + dx === c);
    cells.push(`<i class="${r === 2 && c === 2 ? 'me' : on ? 'go' : ''}"></i>`);
  }
  return `<div class="on-card ${cls}" ${tint ? `style="--tint:${tint}"` : ''} ${attrs}>
    <div class="pic"><img src="${art(id)}" alt="" draggable="false" onerror="this.style.visibility='hidden'"></div>
    <div class="nm">${esc(CARDS[id].name)}</div>
    <div class="grid">${cells.join('')}</div></div>`;
}

/** A piece: 'rM', 'rS', 'bM', 'bS'. */
export function pieceHtml(p, cls = '') {
  if (!p) return '';
  const color = p[0] === 'r' ? 'red' : 'blue';
  return `<span class="on-piece ${p[1] === 'M' ? 'master' : 'student'} ${color} ${cls}"><img src="${art(p)}" alt="" draggable="false" onerror="this.remove()"></span>`;
}

export function onitamaStyles() {
  injectStyles('onitama', `
    .on { --paper: #f4ead2; --ink: #2a2118; }
    body:has(.on-tv) { background: linear-gradient(rgba(24,16,10,.55), rgba(24,16,10,.55)), #2a2622 url(${art('bg')}) center / cover; }
    .on-card { position: relative; width: var(--cw, 150px); background: var(--paper); color: var(--ink); border-radius: 12px; padding: calc(var(--cw, 150px) * .05);
      box-shadow: 0 0 0 3px var(--tint, #b9975b), 0 8px 16px rgba(0,0,0,.35); display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--cw, 150px) * .04); align-items: center; text-shadow: none; }
    .on-card .pic { grid-column: 1; grid-row: 1 / span 2; aspect-ratio: 1; border-radius: 8px; overflow: hidden; background: #e6d8b6; }
    .on-card .pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .on-card .nm { grid-column: 2; font: 800 calc(var(--cw, 150px) * .11) var(--display); text-align: center; }
    .on-card .grid { grid-column: 2; display: grid; grid-template: repeat(5, 1fr) / repeat(5, 1fr); gap: 1px; aspect-ratio: 1; background: #cdbb92; border: 1px solid #b29d6c; }
    .on-card .grid i { background: #f8f0dc; } .on-card .grid i.go { background: var(--tint, #b9975b); } .on-card .grid i.me { background: var(--ink); }
    .on-card.flip { transform: rotate(180deg); }
    .on-card.pick { cursor: pointer; }
    .on-card.sel { box-shadow: 0 0 0 4px var(--tint), 0 0 18px var(--tint); transform: translateY(-4px); }
    .on-card.used { animation: on-slide .5s ease-out; }
    @keyframes on-slide { from { transform: translateX(-30px) rotate(-8deg); opacity: .3; } }

    /* The painted board: its 5x5 squares sit inside the frame (measured from the art). */
    .on-board { position: relative; display: grid; grid-template: repeat(5, minmax(0, 1fr)) / repeat(5, minmax(0, 1fr)); aspect-ratio: 1; border-radius: 10px;
      padding: 5.1% 8.3% 8.1% 8.1%; box-shadow: 0 20px 40px rgba(0,0,0,.45); }
    .on-board::before { content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0; background: #d9c9a3 url(${art('board')}) center / 100% 100%; border-radius: inherit; }
    .on-board.flipped { padding: 8.1% 8.1% 5.1% 8.3%; }
    .on-board.flipped::before { transform: rotate(180deg); }
    .on-sq { position: relative; display: grid; place-items: center; margin: 2px; border-radius: 4px; }
    .on-sq.arch-red, .on-sq.arch-blue { }
    .on-sq.from { background: rgba(240,190,60,.22); box-shadow: inset 0 0 0 2px rgba(200,140,30,.5); }
    .on-sq.to { background: rgba(240,190,60,.38); box-shadow: inset 0 0 0 3px rgba(200,140,30,.8); }
    .on-sq.hit::after { content: ''; position: absolute; width: 34%; aspect-ratio: 1; border-radius: 50%; background: var(--tint, #f2c230); box-shadow: 0 0 12px var(--tint, #f2c230); opacity: .9; }
    .on-sq.hit.cap::after { width: 86%; background: transparent; border: 4px solid var(--tint, #f2c230); }
    .on-sq.hit.both::after { background: conic-gradient(var(--ta) 0 50%, var(--tb) 0); }
    .on-sq.mine { cursor: pointer; } .on-sq.chosen { background: rgba(240,190,60,.5); box-shadow: inset 0 0 0 3px #c98a14; }
    .on-piece { position: absolute; top: 3%; right: 4%; bottom: 3%; left: 4%; display: grid; place-items: center; z-index: 1; pointer-events: none; }
    .on-piece.student { top: 12%; right: 8%; bottom: 3%; left: 8%; }
    .on-piece img { position: absolute; top: 0; right: 0; bottom: 0; left: 0; width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 5px 4px rgba(0,0,0,.5)); }
    .on-piece:not(:has(img)) { top: 12%; right: 12%; bottom: 12%; left: 12%; border-radius: 50%; background: var(--pc); box-shadow: inset 0 -4px 0 rgba(0,0,0,.25), 0 4px 8px rgba(0,0,0,.4); }
    .on-piece.student:not(:has(img)) { top: 24%; right: 24%; bottom: 24%; left: 24%; }
    .on-piece.red { --pc: ${COLOR.red}; } .on-piece.blue { --pc: ${COLOR.blue}; }
    .on-piece.land { animation: on-land .45s cubic-bezier(.2,.9,.3,1.3); }
    @keyframes on-land { from { transform: translateY(-18px) scale(1.15); } }

    /* ----- TV ----- */
    .on-tv { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 1.5rem; align-items: center; height: calc(100vh - 6.4rem); color: #f4ead2; }
    .on-tv .on-board { height: min(calc(100vh - 7.4rem), 40vw); }
    .on-side { display: flex; flex-direction: column; gap: 1rem; height: 100%; justify-content: space-between; --cw: clamp(96px, 9.4vw, 200px); }
    .on-pl { display: flex; flex-direction: column; gap: .5rem; align-items: center; }
    .on-pl .who { display: flex; align-items: center; gap: .5rem; font: 800 clamp(1.1rem, 2.8vh, 1.6rem) var(--display); text-shadow: 0 2px 6px #000; padding: .2rem .8rem; border-radius: 999px; }
    .on-pl.now .who { background: var(--tint); color: #fff; box-shadow: 0 0 18px var(--tint); }
    .on-pl .cards { display: flex; gap: .6rem; }
    .on-mid { display: flex; flex-direction: column; gap: .7rem; align-items: center; justify-content: center; height: 100%; --cw: clamp(120px, 13vw, 220px); text-align: center; min-width: 0; }
    .on-mid .btn { width: 100%; }
    .on-mid .lbl { font: 700 .9rem var(--body); opacity: .8; }
    .on-banner { font: 800 clamp(1.2rem, 3.2vh, 1.9rem) var(--display); text-shadow: 0 2px 6px #000; }
    .on-log { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: .3rem; font: 600 .95rem var(--body); max-width: 22rem; }
    .on-log li { background: rgba(0,0,0,.4); padding: .3rem .6rem; border-radius: 8px; }
    .on-score { font: 800 1.1rem var(--body); }

    /* ----- phone ----- */
    .on-phone { color: inherit; --cw: min(44vw, 180px); }
    .on-phone .on-board { width: min(94vw, 420px, calc(100dvh - 530px)); margin: .4rem auto; }   /* never pushes the cards off the screen */
    .on-phone .row { display: flex; gap: .5rem; justify-content: center; align-items: center; }
    .on-phone .opp { --cw: min(30vw, 120px); opacity: .9; }
    .on-phone .hint { text-align: center; font: 600 .95rem var(--body); margin: .3rem 0; min-height: 1.3rem; }
    .on-phone .err { color: #ffb37a; text-align: center; font-weight: 800; min-height: 1.2rem; }
    .on-phone .banner { text-align: center; font: 800 1.3rem var(--display); }
    .on-pickcard { position: fixed; top: 0; right: 0; bottom: 0; left: 0; background: rgba(0,0,0,.6); display: grid; place-items: center; z-index: 30; }
    .on-pickcard > div { background: var(--card, #fff); color: var(--ink); padding: 1rem; border-radius: 16px; text-align: center; }
  `);
}
