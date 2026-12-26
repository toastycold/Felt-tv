// Shared look for Hearts: Kenney's playing cards (CC0) on green felt.
import { injectStyles } from '../../js/ui.js';
import { suitOf, rankOf } from './engine.js';

const SUIT = { C: 'Clubs', D: 'Diamonds', H: 'Hearts', S: 'Spades' };
const FACE = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const base = new URL('./cards/', import.meta.url).href;
export const cardSrc = (c) => `${base}card${SUIT[suitOf(c)]}${FACE[rankOf(c)] || rankOf(c)}.png`;
export const backSrc = `${base}cardBack_red2.png`;
export const SYM = { C: '♣', D: '♦', H: '♥', S: '♠' };
export const cardName = (c) => `${FACE[rankOf(c)] || rankOf(c)}${SYM[suitOf(c)]}`;

export const cardImg = (c, attrs = '') => `<img class="ht-card" src="${cardSrc(c)}" alt="${cardName(c)}" draggable="false" ${attrs}>`;
export const backImg = (attrs = '') => `<img class="ht-card back" src="${backSrc}" alt="" draggable="false" ${attrs}>`;

export function heartsStyles() {
  injectStyles('hearts', `
    .ht { --felt: #1f5a3c; }
    .ht-card { display: block; width: var(--cw, 70px); aspect-ratio: 140 / 190; user-select: none; -webkit-user-select: none; }
    .ht-banner { text-align: center; font: 800 clamp(1.1rem, 2.6vh, 1.6rem) var(--display); margin: .2rem 0 .5rem; }
    .ht-err { color: #ffb37a; font-weight: 800; text-align: center; min-height: 1.2rem; }

    /* ----- TV ----- */
    .ht-tv { display: grid; grid-template-columns: 1fr minmax(15rem, 22%); gap: 1.2rem; height: calc(100vh - 8.3rem); }
    .ht-table { position: relative; border-radius: 50% / 42%; background: radial-gradient(ellipse at 50% 40%, #2c7a52, #17472f 70%);
      box-shadow: inset 0 0 0 10px #6b4423, inset 0 0 0 14px #3d2612, 0 18px 40px rgba(0,0,0,.35); --cw: clamp(60px, 9vh, 110px); }
    .ht-seat { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: .15rem; text-align: center;
      font: 800 1rem var(--body); color: #fff; text-shadow: 0 2px 4px rgba(0,0,0,.5); }
    .ht-seat .nm { padding: .15rem .6rem; border-radius: 999px; background: rgba(0,0,0,.35); white-space: nowrap; }
    .ht-seat.now .nm { background: var(--gold); color: #2a2111; text-shadow: none; box-shadow: 0 0 0 3px rgba(255,255,255,.4), 0 0 18px var(--gold); }
    .ht-seat.won .nm { background: #fff; color: #2a2111; text-shadow: none; }
    .ht-seat .meta { font: 700 .85rem var(--body); opacity: .9; }
    .ht-backs { display: flex; height: calc(var(--cw) * .55); }
    .ht-backs .ht-card { width: calc(var(--cw) * .4); margin-left: calc(var(--cw) * -.28); }
    .ht-backs .ht-card:first-child { margin-left: 0; }
    .ht-pass { font-size: .8rem; background: rgba(255,255,255,.18); border-radius: 8px; padding: .1rem .4rem; }
    .ht-mid { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
    .ht-play { position: absolute; transform: translate(-50%, -50%) translate(var(--x), var(--y)) rotate(var(--r)); filter: drop-shadow(0 6px 10px rgba(0,0,0,.35)); }
    .ht-play.new { animation: ht-in .35s cubic-bezier(.2,.9,.3,1.2) both; }
    @keyframes ht-in { from { transform: translate(-50%, -50%) translate(var(--fx), var(--fy)) rotate(0deg) scale(.6); opacity: .2; } }
    .ht-play.sweep { animation: ht-sweep .6s ease-in forwards; }
    @keyframes ht-sweep { to { transform: translate(-50%, -50%) translate(var(--fx), var(--fy)) rotate(var(--r)) scale(.4); opacity: 0; } }
    .ht-center-msg { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); text-align: center; color: #fff;
      font: 800 clamp(1.2rem, 3vh, 2rem) var(--display); text-shadow: 0 2px 6px rgba(0,0,0,.5); max-width: 50%; }
    .ht-side { display: flex; flex-direction: column; gap: .7rem; min-height: 0; }
    .ht-scores { width: 100%; border-collapse: collapse; background: var(--card); color: var(--ink); border-radius: 14px; overflow: hidden; font: 700 1rem var(--body); }
    .ht-scores th, .ht-scores td { padding: .4rem .6rem; text-align: right; }
    .ht-scores th:first-child, .ht-scores td:first-child { text-align: left; }
    .ht-scores thead th { font-size: .8rem; opacity: .7; }
    .ht-scores tr.lead td { color: #1f7a45; }
    .ht-log { list-style: none; margin: 0; padding: 0; font: 600 .95rem var(--body); display: flex; flex-direction: column; gap: .3rem; }
    .ht-log li { background: rgba(0,0,0,.2); padding: .35rem .6rem; border-radius: 8px; }
    .ht-target { display: flex; gap: .4rem; align-items: center; justify-content: center; font: 700 .9rem var(--body); }
    .ht-target button { border: 0; border-radius: 999px; padding: .3rem .8rem; font: 800 .9rem var(--body); background: rgba(255,255,255,.15); color: inherit; }
    .ht-target button.on { background: var(--gold); color: #2a2111; }
    .ht-broken { text-align: center; font: 700 .9rem var(--body); opacity: .85; }

    /* ----- phone ----- */
    .ht-phone { --cw: min(19vw, 84px); padding-bottom: 1rem; }
    .ht-phone.hs { display: flex; flex-direction: column; gap: .2rem; padding-bottom: 0; overflow: hidden; --cw: min(17vw, 76px); }
    .hs-scores { all: unset; display: flex; flex-wrap: wrap; gap: .25rem .7rem; align-items: center; justify-content: center; background: rgba(0,0,0,.25); border-radius: 10px; padding: .3rem .6rem; font: 700 .8rem var(--body); cursor: pointer; }
    .hs-scores b { color: var(--gold); font-size: .95rem; }
    .hs-scores .me { text-decoration: underline; text-underline-offset: 3px; }
    .hs-scores small { opacity: .7; }
    .hs-table { flex: 1; min-height: 150px; position: relative; border-radius: 50% / 40%; background: radial-gradient(ellipse at center, #2f7a55, #1c5139); box-shadow: inset 0 0 0 5px #6b4a2b, inset 0 0 20px rgba(0,0,0,.4); margin: .2rem .2rem .4rem; }
    .hs-seat { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; font: 700 .72rem var(--body); text-align: center; z-index: 2; }
    .hs-seat b { background: rgba(0,0,0,.45); padding: 0 .4rem; border-radius: 999px; }
    .hs-seat.now b { background: var(--gold); color: #1d2a24; }
    .hs-seat small { font-size: .65rem; opacity: .9; }
    .hs-backs { position: relative; --cw: 24px; display: inline-block; }
    .hs-backs i { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; font: 800 .8rem var(--display); color: #fff; text-shadow: 0 1px 3px #000; font-style: normal; }
    .hs-play { position: absolute; transform: translate(-50%, -50%); --cw: min(13vw, 56px); z-index: 1; animation: hs-in .3s ease-out; }
    .hs-play.win .ht-card { box-shadow: 0 0 0 3px var(--gold); border-radius: 5px; }
    @keyframes hs-in { from { opacity: 0; transform: translate(-50%, -50%) scale(.6); } }
    .hs-msg { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); text-align: center; font: 700 .85rem var(--body); background: rgba(0,0,0,.35); padding: .3rem .6rem; border-radius: 10px; }
    .ht-phone.hs .ht-hint { margin: .1rem 0; }
    .ht-phone.hs .ht-acts { margin: .2rem 0; }
    .ht-phone.hs .ht-err:empty { display: none; }
    .hs-board { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 70; background: rgba(0,0,0,.55); display: grid; place-items: center; padding: 1rem; }
    .hs-board-card { background: var(--card); color: var(--ink); border-radius: 16px; padding: 1rem; width: min(100%, 420px); max-height: 90vh; overflow: auto; text-align: center; }
    .hs-board-card h3 { margin: 0 0 .5rem; }
    .hs-board-card table { width: 100%; border-collapse: collapse; font-size: .95rem; }
    .hs-board-card th, .hs-board-card td { padding: .3rem .35rem; text-align: center; border-bottom: 1px solid rgba(0,0,0,.1); }
    .hs-board-card td:first-child { text-align: left; font-weight: 700; }
    .hs-board-card tr.tot td { font-weight: 800; font-size: 1.1rem; border-bottom: 0; }
    .hs-board-card tr.now td { opacity: .7; }
    .ht-phone .ht-banner { margin-bottom: .2rem; }
    .ht-trick { display: flex; justify-content: center; gap: .35rem; min-height: calc(var(--cw) * 1.1); align-items: flex-end; margin: .3rem 0 .5rem; }
    .ht-trick figure { margin: 0; display: flex; flex-direction: column; align-items: center; font: 700 .7rem var(--body); --cw: min(14vw, 62px); }
    .ht-trick figure.win .ht-card { box-shadow: 0 0 0 3px var(--gold); border-radius: 6px; }
    .ht-hand { display: flex; flex-wrap: wrap; justify-content: center; padding: 0 .3rem 0 calc(var(--cw) * .38 + .3rem); row-gap: .4rem; }
    .ht-hand button { all: unset; margin-left: calc(var(--cw) * -.38); transition: transform .15s; touch-action: manipulation; cursor: pointer; }
    .ht-hand button.dim .ht-card { filter: brightness(.55); }
    .ht-hand button.sel { transform: translateY(-14px); }
    .ht-hand button.sel .ht-card { box-shadow: 0 0 0 3px var(--gold), 0 8px 14px rgba(0,0,0,.35); border-radius: 6px; }
    .ht-hand button.got .ht-card { box-shadow: 0 0 0 3px #8fd3ff; border-radius: 6px; }
    .ht-hint { text-align: center; font: 600 .9rem var(--body); opacity: .85; margin: .3rem 0; }
    .ht-acts { display: flex; justify-content: center; gap: .5rem; margin-top: .7rem; flex-wrap: wrap; }
    .ht-mine { display: flex; justify-content: center; gap: 1rem; font: 700 .9rem var(--body); opacity: .9; }
  `);
}
