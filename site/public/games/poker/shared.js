// Shared look for poker: Kenney's playing cards (the same set Hearts uses), clay chips on green felt.
import { injectStyles } from '../../js/ui.js';
import { suitOf, rankOf } from './rules.js';

const SUIT = { C: 'Clubs', D: 'Diamonds', H: 'Hearts', S: 'Spades' };
const FACE = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
const base = new URL('../hearts/cards/', import.meta.url).href;
export const SYM = { C: '♣', D: '♦', H: '♥', S: '♠' };
export const cardName = (c) => `${FACE[rankOf(c)] || rankOf(c)}${SYM[suitOf(c)]}`;
export const cardImg = (c, cls = '') => `<img class="pk-card ${cls}" data-key="c${c}" src="${base}card${SUIT[suitOf(c)]}${FACE[rankOf(c)] || rankOf(c)}.png" alt="${cardName(c)}" draggable="false">`;
export const backImg = (cls = '') => `<img class="pk-card back ${cls}" src="${base}cardBack_blue2.png" alt="" draggable="false">`;
export const slot = () => '<span class="pk-card pk-slot"></span>';
export const money = (n) => Number(n || 0).toLocaleString();

/** A little stack of chips for an amount, colored by size. */
export function chips(n, cls = '') {
  if (!n) return '';
  const col = n >= 1000 ? '#2c2c2c' : n >= 500 ? '#7a3fbf' : n >= 100 ? '#1d1d1d' : n >= 25 ? '#1f8a4c' : n >= 5 ? '#c8352e' : '#e9e4d8';
  const k = Math.min(5, 1 + Math.floor(Math.log10(Math.max(1, n))));
  return `<span class="pk-bet ${cls}" data-key="bet"><span class="pk-stack">${Array.from({ length: k }, (_, i) => `<i style="--c:${col};--i:${i}"></i>`).join('')}</span><b>${money(n)}</b></span>`;
}

export function pokerStyles() {
  injectStyles('poker', `
    .pk { --gold: #f2c94c; }
    .pk-card { display: inline-block; width: var(--cw, 64px); aspect-ratio: 140 / 190; user-select: none; -webkit-user-select: none; vertical-align: middle; }
    .pk-card.new { animation: pk-flip .45s cubic-bezier(.2,.9,.3,1.2) both; }
    @keyframes pk-flip { from { transform: translateY(-30%) rotateY(90deg) scale(.8); opacity: 0; } }
    .pk-slot { border-radius: 8%; border: 2px dashed rgba(255,255,255,.22); box-sizing: border-box; }
    .pk-card.win { box-shadow: 0 0 0 3px var(--gold), 0 0 16px var(--gold); border-radius: 6%; }
    .pk-card.dim { filter: brightness(.55) saturate(.6); }
    .pk-bet { display: inline-flex; align-items: center; gap: .3rem; font: 800 .95em var(--body); color: #fff; text-shadow: 0 1px 3px #000; }
    .pk-stack { position: relative; width: 1.3em; height: 1.5em; display: inline-block; }
    .pk-stack i { position: absolute; left: 0; bottom: calc(var(--i) * .22em); width: 1.3em; height: .5em; border-radius: 50%;
      background: var(--c); box-shadow: inset 0 0 0 .12em rgba(255,255,255,.75), 0 .08em 0 rgba(0,0,0,.45); }
    .pk-banner { text-align: center; font: 800 clamp(1.05rem, 2.5vh, 1.6rem) var(--display); margin: .1rem 0 .4rem; }
    .pk-err { color: #ffb37a; font-weight: 800; text-align: center; min-height: 1.1rem; }
    .pk-badge { display: inline-grid; place-items: center; min-width: 1.5em; height: 1.5em; border-radius: 999px; font: 900 .7em var(--body); padding: 0 .3em; }
    .pk-badge.d { background: #fff; color: #222; box-shadow: 0 2px 0 #999; }
    .pk-badge.b { background: rgba(0,0,0,.45); color: #fff; }

    /* ----- TV ----- */
    .pk-tv { display: grid; grid-template-columns: 1fr minmax(14rem, 21%); gap: 1.1rem; height: calc(100vh - 8.3rem); }
    .pk-table { position: relative; border-radius: 50% / 44%; background: radial-gradient(ellipse at 50% 42%, #2e7f55, #17462f 72%);
      box-shadow: inset 0 0 0 12px #5a361b, inset 0 0 0 16px #331d0d, 0 18px 40px rgba(0,0,0,.35); --cw: clamp(48px, 8vh, 96px); }
    .pk-seat { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: .1rem; text-align: center;
      font: 800 clamp(.8rem, 1.7vh, 1.05rem) var(--body); color: #fff; text-shadow: 0 2px 4px rgba(0,0,0,.5); --cw: clamp(34px, 5.6vh, 64px); width: 9.5em; }
    .pk-seat .nm { padding: .1rem .6rem; border-radius: 999px; background: rgba(0,0,0,.4); white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; display: flex; gap: .3rem; align-items: center; }
    .pk-seat.now .nm { background: var(--gold); color: #2a2111; text-shadow: none; box-shadow: 0 0 0 3px rgba(255,255,255,.4), 0 0 18px var(--gold); }
    .pk-seat.won .nm { background: #fff; color: #2a2111; text-shadow: none; }
    .pk-seat.fold { opacity: .55; }
    .pk-seat.out { opacity: .3; }
    .pk-seat .stk { font: 800 .9em var(--body); color: var(--gold); }
    .pk-seat .mv { font: 700 .8em var(--body); background: rgba(255,255,255,.16); border-radius: 8px; padding: 0 .4rem; min-height: 1.2em; }
    .pk-seat .hn { font: 700 .75em var(--body); color: #fff; background: rgba(0,0,0,.45); border-radius: 6px; padding: 0 .35rem; }
    .pk-hole { display: flex; gap: 3px; min-height: calc(var(--cw) * 1.36); align-items: flex-end; }
    .pk-hole .pk-card:nth-child(1) { transform: rotate(-5deg); } .pk-hole .pk-card:nth-child(2) { transform: rotate(5deg); }
    .pk-chipspot { position: absolute; transform: translate(-50%, -50%); font-size: clamp(.85rem, 1.9vh, 1.15rem); z-index: 2; }
    .pk-center { position: absolute; left: 50%; top: 47%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: .6rem; }
    .pk-boardrow { display: flex; gap: .45rem; }
    .pk-pot { font: 800 clamp(1rem, 2.4vh, 1.5rem) var(--display); color: #fff; text-shadow: 0 2px 6px rgba(0,0,0,.5); display: flex; gap: .5rem; align-items: center; }
    .pk-pot small { font: 700 .65em var(--body); opacity: .85; }
    .pk-msg { font: 800 clamp(1rem, 2.3vh, 1.45rem) var(--display); color: #fff; text-shadow: 0 2px 6px rgba(0,0,0,.6); text-align: center; max-width: 28em; }
    .pk-side { display: flex; flex-direction: column; gap: .7rem; min-height: 0; }
    .pk-info { background: var(--card); color: var(--ink); border-radius: 14px; padding: .6rem .8rem; font: 700 .95rem var(--body); }
    .pk-info div { display: flex; justify-content: space-between; gap: .5rem; }
    .pk-log { list-style: none; margin: 0; padding: 0; font: 600 .92rem var(--body); display: flex; flex-direction: column; gap: .3rem; overflow: hidden; }
    .pk-log li { background: rgba(0,0,0,.2); padding: .35rem .6rem; border-radius: 8px; }
    .pk-setup { background: rgba(0,0,0,.35); border-radius: 18px; padding: 1rem 1.3rem; display: flex; flex-direction: column; gap: .7rem; align-items: center; color: #fff; }
    .pk-setup h3 { margin: 0; font: 800 1.2rem var(--display); }
    .pk-opts { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; }
    .pk-opts button { border: 0; border-radius: 999px; padding: .4rem .9rem; font: 800 .95rem var(--body); background: rgba(255,255,255,.15); color: inherit; cursor: pointer; }
    .pk-opts button.on { background: var(--gold); color: #2a2111; }

    /* ----- phone ----- */
    .pk-phone { display: flex; flex-direction: column; gap: .45rem; padding-bottom: .5rem; }
    .pk-top { display: flex; justify-content: space-between; align-items: center; font: 700 .9rem var(--body); }
    .pk-top b { color: var(--gold); font-size: 1.05rem; }
    .pk-top.solo { padding-left: 5.4rem; }
    .pk-others { display: flex; flex-wrap: wrap; gap: .3rem; justify-content: center; }
    .pk-o { background: rgba(0,0,0,.25); border-radius: 10px; padding: .2rem .45rem; font: 700 .72rem var(--body); display: flex; flex-direction: column; align-items: center; min-width: 4.6rem; --cw: 22px; }
    .pk-o.now { background: var(--gold); color: #2a2111; }
    .pk-o.fold, .pk-o.out { opacity: .5; }
    .pk-o .mv { font-size: .65rem; opacity: .9; }
    .pk-felt { background: radial-gradient(ellipse at center, #2f7a55, #1c5139); border-radius: 18px; box-shadow: inset 0 0 0 4px #5a361b; padding: .6rem; display: flex; flex-direction: column; align-items: center; gap: .4rem; --cw: min(15vw, 58px); }
    .pk-felt .pk-boardrow { gap: .25rem; }
    .pk-mine { display: flex; justify-content: center; gap: .4rem; --cw: min(30vw, 120px); }
    .pk-mine .pk-card { filter: drop-shadow(0 6px 10px rgba(0,0,0,.35)); }
    .pk-hand-name { text-align: center; font: 800 .95rem var(--body); color: var(--gold); min-height: 1.2em; }
    .pk-acts { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: .4rem; }
    .pk-acts .btn { padding-left: .3rem; padding-right: .3rem; }
    .pk-raise { background: rgba(0,0,0,.25); border-radius: 14px; padding: .5rem; display: flex; flex-direction: column; gap: .4rem; }
    .pk-amt { display: flex; align-items: center; justify-content: center; gap: .6rem; font: 800 1.4rem var(--display); }
    .pk-amt button { all: unset; width: 2.4rem; height: 2.4rem; border-radius: 50%; background: rgba(255,255,255,.18); display: grid; place-items: center; font: 900 1.4rem var(--body); cursor: pointer; }
    .pk-pre { display: grid; grid-template-columns: repeat(4, 1fr); gap: .3rem; }
    .pk-pre button { border: 0; border-radius: 10px; padding: .45rem 0; font: 800 .85rem var(--body); background: rgba(255,255,255,.15); color: inherit; }
    .pk-wait { text-align: center; font: 600 .95rem var(--body); opacity: .9; }
  `);
}
