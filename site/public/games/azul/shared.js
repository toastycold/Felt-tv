// Azul drawing: tiles, factories, a player board (pattern lines, wall, floor).
import { injectStyles, esc } from '../../js/ui.js';
import { COLORS, FLOOR, FIRST, wallColor } from './rules.js';

const GLYPH = ['✦', '☀', '❖', '●', '❄'];
export function atile(c, { attr = '', cls = '' } = {}) {
  if (c === FIRST) return `<span class="az-tile first ${cls}" ${attr}>1</span>`;
  if (c == null || c < 0) return `<span class="az-tile az-empty ${cls}" ${attr}></span>`;
  return `<span class="az-tile ${cls}" style="--k:${COLORS[c]}" ${attr}><i>${GLYPH[c]}</i></span>`;
}
/** A player's board. opts.lineAttr(r) adds attributes to pattern line r (for tapping). */
export function boardHtml(b, { lineAttr = () => '', floorAttr = '', fresh = [] } = {}) {
  const lines = b.lines.map((ln, r) => `<div class="az-line ${lineAttr(r) ? 'can' : ''}" ${lineAttr(r)}>${Array.from({ length: r + 1 }, (_, k) => atile(k < ln.n ? ln.c : -1)).reverse().join('')}</div>`).join('');
  const wall = b.wall.map((row, r) => `<div class="az-wrow">${row.map((on, c) => (on ? atile(wallColor(r, c), { cls: fresh.some((f) => f.r === r && f.c === c) ? 'pop' : '' }) : `<span class="az-tile ghost" style="--k:${COLORS[wallColor(r, c)]}"><i>${GLYPH[wallColor(r, c)]}</i></span>`)).join('')}</div>`).join('');
  const floor = FLOOR.map((v, k) => `<span class="az-fslot">${b.floor[k] != null ? atile(b.floor[k]) : '<span class="az-tile az-empty"></span>'}<small>${v}</small></span>`).join('');
  return `<div class="az-board"><div class="az-top"><div class="az-lines">${lines}</div><div class="az-wall">${wall}</div></div><div class="az-floor ${floorAttr ? 'can' : ''}" ${floorAttr}>${floor}</div></div>`;
}
export { esc, COLORS };
export function azStyles() {
  injectStyles('azul', `
    .az-tile { display: inline-grid; place-items: center; width: var(--az, 1.6rem); height: var(--az, 1.6rem); border-radius: 18%; background: var(--k); box-shadow: inset 0 -3px 0 rgba(0,0,0,.25), inset 0 2px 0 rgba(255,255,255,.35); flex: none; }
    .az-tile i { font-style: normal; font-size: calc(var(--az, 1.6rem) * .55); color: rgba(255,255,255,.55); line-height: 1; }
    .az-tile.az-empty { background: rgba(0,0,0,.25); box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
    .az-tile.ghost { opacity: .22; box-shadow: none; }
    .az-tile.first { background: #fff; color: #222; font: 900 calc(var(--az, 1.6rem) * .6) var(--display); }
    .az-tile.pop { animation: az-pop .6s ease-out; } @keyframes az-pop { from { transform: scale(1.5); box-shadow: 0 0 14px #ffe27a; } }
    .az-board { display: grid; gap: .3rem; background: linear-gradient(#e9dcc0, #d8c7a3); border-radius: 12px; padding: .4rem; color: #3a2b17; }
    .az-top { display: flex; gap: .5rem; align-items: start; }
    .az-lines, .az-wall { display: grid; gap: 2px; }
    .az-line, .az-wrow { display: flex; gap: 2px; justify-content: flex-end; }
    .az-line.can { background: rgba(123,224,123,.45); border-radius: 6px; cursor: pointer; box-shadow: 0 0 0 2px #2e8b3e; }
    .az-floor { display: flex; gap: 2px; padding-top: .2rem; border-top: 1px solid rgba(0,0,0,.15); }
    .az-floor.can { background: rgba(229,57,53,.3); border-radius: 6px; cursor: pointer; box-shadow: 0 0 0 2px #d9452b; }
    .az-fslot { display: grid; justify-items: center; font-size: .6rem; font-weight: 800; }
    .az-fac { display: inline-grid; grid-template-columns: 1fr 1fr; gap: 3px; padding: .5rem; border-radius: 50%; background: radial-gradient(#f4ecd9, #d9c9a6); box-shadow: 0 3px 6px rgba(0,0,0,.35); place-items: center; aspect-ratio: 1; }
    .az-fac.az-done { opacity: .35; }
    .az-center { display: flex; flex-wrap: wrap; gap: 3px; padding: .45rem; border-radius: 14px; background: rgba(0,0,0,.25); min-height: calc(var(--az, 1.6rem) + .9rem); align-items: center; justify-content: center; }
    .az-tile[data-pick] { cursor: pointer; }
    .az-tile.sel { outline: 3px solid #ffe27a; outline-offset: 1px; }
    .az-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .az-note { opacity: .85; margin: 0; }
    .az-pname { font-weight: 800; display: flex; justify-content: space-between; gap: .5rem; }
    .az-pcard { display: grid; gap: .25rem; padding: .3rem; border-radius: 12px; }
    .az-pcard.now { box-shadow: 0 0 0 3px #ffe27a; } .az-pcard.won { background: rgba(242,194,48,.25); }
    .az-tv { display: flex; gap: 1.2rem; height: calc(100vh - 120px); }
    .az-tv .az-mid { width: 38%; display: flex; flex-direction: column; gap: .7rem; justify-content: center; align-items: center; --az: clamp(1.4rem, 4.2vh, 2.3rem); }
    .az-facs { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; }
    .az-tv .az-players { flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; align-content: center; --az: clamp(1.1rem, 3.9vh, 2.1rem); }
    .az-phone { display: flex; flex-direction: column; gap: .4rem; text-align: center; align-items: center; --az: clamp(1.3rem, 7.4vw, 2.3rem); }
    .az-phone .az-facs { --az: clamp(1.15rem, 5.4vw, 1.6rem); gap: .35rem; }
    .az-others { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; font-size: .8rem; }
  `);
}
