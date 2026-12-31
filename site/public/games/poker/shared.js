// Shared look for poker: Kenney's playing cards (the same set Hearts uses), clay chips on green felt.
import { injectStyles } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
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

/** A round avatar: the player's character if they have one, else their initial. */
export function avatar(person, name, pose = 'idle', size = 56) {
  const spr = spriteHtml(person, pose, size);
  return `<span class="pk-av" style="--av:${size}px">${spr || `<b>${(name || '?').trim().charAt(0).toUpperCase()}</b>`}</span>`;
}

export function pokerStyles() {
  injectStyles('poker', `
    .pk { --gold: #f2c94c; --fold: #c94a3c; --call: #2f9e5b; --raise: #e0a526; }
    .pk-card { display: inline-block; width: var(--cw, 64px); aspect-ratio: 140 / 190; user-select: none; -webkit-user-select: none; vertical-align: middle; border-radius: 6%; }
    .pk-card.new { animation: pk-flip .45s cubic-bezier(.2,.9,.3,1.2) both; }
    @keyframes pk-flip { from { transform: translateY(-30%) rotateY(90deg) scale(.8); opacity: 0; } }
    .pk-slot { border: 2px dashed rgba(255,255,255,.2); box-sizing: border-box; }
    .pk-card.win { box-shadow: 0 0 0 3px var(--gold), 0 0 16px var(--gold); }
    .pk-card.dim { filter: brightness(.5) saturate(.5); }
    .pk-bet { display: inline-flex; align-items: center; gap: .3rem; font: 800 .95em var(--body); color: #fff; background: rgba(0,0,0,.45); border-radius: 999px; padding: .1em .55em .1em .3em; }
    .pk-stack { position: relative; width: 1.15em; height: 1.35em; display: inline-block; }
    .pk-stack i { position: absolute; left: 0; bottom: calc(var(--i) * .2em); width: 1.15em; height: .45em; border-radius: 50%;
      background: var(--c); box-shadow: inset 0 0 0 .1em rgba(255,255,255,.75), 0 .08em 0 rgba(0,0,0,.45); }
    .pk-err { color: #ffb37a; font-weight: 800; text-align: center; min-height: 1.1rem; }
    .pk-err:empty { min-height: 0; }
    .pk-av { width: var(--av); height: var(--av); border-radius: 50%; background: radial-gradient(circle at 50% 35%, #3b4a63, #1d2534); display: grid; place-items: center; overflow: hidden;
      box-shadow: 0 0 0 3px rgba(255,255,255,.85), 0 4px 10px rgba(0,0,0,.4); flex: none; }
    .pk-av b { font: 900 calc(var(--av) * .45) var(--display); color: #fff; }
    .pk-av .sprite { transform: translateY(8%); }
    .pk-dealer { display: inline-grid; place-items: center; width: 1.6em; height: 1.6em; border-radius: 50%; background: #fff; color: #222; font: 900 .75em var(--body); box-shadow: 0 2px 0 #999, 0 3px 6px rgba(0,0,0,.4); }

    /* ----- TV: a full-width oval table, everything on it ----- */
    .pk-tvwrap { position: relative; height: calc(100vh - 6.2rem); }
    .pk-table { position: absolute; inset: 4% 9% 6%; border-radius: 50% / 46%; background: radial-gradient(ellipse at 50% 40%, #2f8458, #174a31 75%);
      box-shadow: inset 0 0 0 14px #5b371c, inset 0 0 0 18px #2e1a0b, inset 0 0 60px rgba(0,0,0,.35), 0 20px 50px rgba(0,0,0,.4); --cw: clamp(56px, 9.2vh, 112px); }
    .pk-seat { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; z-index: 2; --cw: clamp(38px, 6vh, 70px); }
    .pk-seat .pk-hole { display: flex; margin-bottom: -.9em; z-index: 1; min-height: calc(var(--cw) * 1.3); align-items: flex-end; }
    .pk-seat .pk-hole .pk-card { box-shadow: 0 4px 8px rgba(0,0,0,.35); }
    .pk-seat .pk-hole .pk-card + .pk-card { margin-left: calc(var(--cw) * -.35); }
    .pk-plate { margin-top: -.6em; z-index: 3; min-width: 8.5em; padding: .3em .8em .35em; border-radius: 12px; background: rgba(12,18,26,.88); color: #fff; text-align: center; line-height: 1.15;
      box-shadow: 0 4px 10px rgba(0,0,0,.35); font: 800 clamp(.8rem, 1.75vh, 1.1rem) var(--body); }
    .pk-plate .nm { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 9em; }
    .pk-plate .stk { display: block; color: var(--gold); font-size: 1.05em; }
    .pk-seat.now .pk-av { box-shadow: 0 0 0 4px var(--gold), 0 0 22px var(--gold); }
    .pk-seat.now .pk-plate { background: var(--gold); color: #241b07; }
    .pk-seat.now .pk-plate .stk { color: #241b07; }
    .pk-seat.won .pk-plate { background: #fff; color: #241b07; } .pk-seat.won .pk-plate .stk { color: #1f7a45; }
    .pk-seat.fold { opacity: .45; } .pk-seat.out { opacity: .25; }
    .pk-act { position: absolute; top: -1.9em; left: 50%; transform: translateX(-50%); z-index: 4; white-space: nowrap; padding: .15em .65em; border-radius: 999px; font: 800 clamp(.75rem, 1.6vh, 1rem) var(--body);
      background: #fff; color: #222; box-shadow: 0 3px 8px rgba(0,0,0,.35); animation: pk-pop .3s ease-out; }
    .pk-act.fold { background: #6b7280; color: #fff; } .pk-act.raise { background: var(--raise); color: #241b07; } .pk-act.call { background: var(--call); color: #fff; } .pk-act.allin { background: var(--fold); color: #fff; }
    .pk-act.hand { background: rgba(12,18,26,.9); color: var(--gold); }
    @keyframes pk-pop { from { transform: translateX(-50%) scale(.6); opacity: 0; } }
    .pk-chipspot { position: absolute; transform: translate(-50%, -50%); font-size: clamp(.85rem, 1.9vh, 1.15rem); z-index: 2; display: flex; gap: .4em; align-items: center; }
    .pk-center { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: .7rem; }
    .pk-boardrow { display: flex; gap: .5rem; }
    .pk-pot { font: 800 clamp(1rem, 2.4vh, 1.5rem) var(--display); color: #fff; }
    .pk-pot .pk-bet { font-size: 1em; padding-right: .8em; }
    .pk-msg { font: 800 clamp(1.05rem, 2.5vh, 1.6rem) var(--display); color: #fff; text-shadow: 0 2px 6px rgba(0,0,0,.6); text-align: center; max-width: 30em; }
    .pk-hud { position: absolute; top: 0; left: 0; display: flex; gap: .5rem; z-index: 5; }
    .pk-hud span { background: rgba(0,0,0,.35); border-radius: 999px; padding: .25rem .8rem; font: 800 clamp(.8rem, 1.7vh, 1.05rem) var(--body); }
    .pk-corner { position: absolute; right: 0; bottom: 0; display: flex; flex-direction: column; gap: .5rem; align-items: flex-end; z-index: 5; }
    .pk-setup { background: rgba(12,18,26,.82); border-radius: 18px; padding: 1.1rem 1.4rem; display: flex; flex-direction: column; gap: .7rem; align-items: center; color: #fff; font: 700 1rem var(--body); }
    .pk-setup h3 { margin: 0; font: 800 1.25rem var(--display); }
    .pk-opts { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; }
    .pk-opts button { border: 0; border-radius: 999px; padding: .45rem 1rem; font: 800 .95rem var(--body); background: rgba(255,255,255,.14); color: inherit; cursor: pointer; }
    .pk-opts button.on { background: var(--gold); color: #241b07; }

    /* ----- phone: fixed layout, table on top, your seat and the action bar at the bottom ----- */
    .pk-phone { display: flex; flex-direction: column; gap: .5rem; min-height: calc(100dvh - 4.5rem); }
    .pk-head { display: flex; justify-content: space-between; align-items: center; font: 700 .85rem var(--body); opacity: .95; }
    .pk-head.solo { padding-left: 5.4rem; }
    .pk-head b { color: var(--gold); font-size: 1.1rem; }
    .pk-felt { position: relative; border-radius: 22px; background: radial-gradient(ellipse at 50% 40%, #2f8458, #174a31 80%); box-shadow: inset 0 0 0 5px #5b371c, inset 0 0 0 7px #2e1a0b;
      padding: .7rem .5rem .8rem; display: flex; flex-direction: column; align-items: center; gap: .45rem; --cw: min(15.5vw, 62px); }
    .pk-ring { display: flex; flex-wrap: wrap; justify-content: center; gap: .35rem .5rem; width: 100%; }
    .pk-o { display: flex; flex-direction: column; align-items: center; width: 4.4rem; font: 700 .7rem var(--body); position: relative; --cw: 20px; }
    .pk-o .pk-plate { min-width: 0; width: 100%; padding: .15em .3em; margin-top: -.35em; font-size: .7rem; border-radius: 8px; }
    .pk-o .pk-plate .nm { max-width: 100%; }
    .pk-o.now .pk-av { box-shadow: 0 0 0 3px var(--gold), 0 0 12px var(--gold); }
    .pk-o.now .pk-plate { background: var(--gold); color: #241b07; } .pk-o.now .pk-plate .stk { color: #241b07; }
    .pk-o.fold, .pk-o.out { opacity: .45; }
    .pk-o .tag { font: 800 .62rem var(--body); background: rgba(0,0,0,.5); border-radius: 999px; padding: 0 .4rem; margin-top: .15rem; white-space: nowrap; }
    .pk-o .shown { display: flex; gap: 1px; margin-top: .15rem; }
    .pk-status { text-align: center; font: 800 1.05rem var(--display); min-height: 1.4em; }
    .pk-me { display: flex; align-items: flex-end; justify-content: center; gap: .6rem; --cw: min(27vw, 112px); margin-top: auto; }
    .pk-me .cards { display: flex; }
    .pk-me .cards .pk-card { filter: drop-shadow(0 6px 10px rgba(0,0,0,.35)); }
    .pk-me .cards .pk-card:first-child { transform: rotate(-6deg); margin-right: calc(var(--cw) * -.15); }
    .pk-me .cards .pk-card:last-child { transform: rotate(6deg); }
    .pk-handname { display: inline-block; margin: .1rem auto 0; padding: .15rem .8rem; border-radius: 999px; background: rgba(0,0,0,.35); color: var(--gold); font: 800 .9rem var(--body); }
    .pk-handname:empty { visibility: hidden; }
    .pk-bar { display: grid; grid-template-columns: repeat(3, 1fr); gap: .5rem; }
    .pk-bar button { border: 0; border-radius: 14px; min-height: 3.6rem; font: 900 1.05rem var(--body); color: #fff; cursor: pointer; line-height: 1.1; box-shadow: 0 4px 0 rgba(0,0,0,.3); touch-action: manipulation; }
    .pk-bar button small { display: block; font: 700 .75rem var(--body); opacity: .9; }
    .pk-bar .f { background: var(--fold); } .pk-bar .c { background: var(--call); } .pk-bar .r { background: var(--raise); color: #241b07; }
    .pk-bar button:disabled { background: rgba(255,255,255,.12); color: rgba(255,255,255,.45); box-shadow: none; }
    .pk-bar button:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 2px 0 rgba(0,0,0,.3); }
    .pk-sheet { background: rgba(12,18,26,.9); border-radius: 16px; padding: .7rem; display: flex; flex-direction: column; gap: .55rem; }
    .pk-sheet .amt { text-align: center; font: 900 1.6rem var(--display); color: var(--gold); }
    .pk-sheet .amt small { display: block; font: 700 .75rem var(--body); color: #fff; opacity: .7; }
    .pk-sheet input[type=range] { width: 100%; accent-color: var(--raise); height: 2rem; }
    .pk-pre { display: grid; grid-template-columns: repeat(5, 1fr); gap: .3rem; }
    .pk-pre button { border: 0; border-radius: 10px; padding: .5rem 0; font: 800 .8rem var(--body); background: rgba(255,255,255,.14); color: #fff; }
    .pk-pre button.on { background: var(--raise); color: #241b07; }
    .pk-sheet .go { border: 0; border-radius: 14px; min-height: 3.2rem; font: 900 1.1rem var(--body); background: var(--raise); color: #241b07; box-shadow: 0 4px 0 rgba(0,0,0,.3); }
    .pk-wait { text-align: center; font: 600 .95rem var(--body); opacity: .85; }
    .pk-next { border: 0; border-radius: 14px; min-height: 3.4rem; font: 900 1.1rem var(--body); background: var(--gold); color: #241b07; box-shadow: 0 4px 0 rgba(0,0,0,.3); width: 100%; }
  `);
}
