// Shared look for Clue: card faces from the ChatGPT art, pawns, dice.
import { injectStyles, esc } from '../../js/ui.js';
import { SUSPECTS, KIND, NAME } from './cards.js';

const art = (id) => new URL(`./art/${id}.webp`, import.meta.url).href;
export const artSrc = art;
export const SUS = Object.fromEntries(SUSPECTS.map((x) => [x.id, x]));
const KIND_LABEL = { suspect: 'Suspect', weapon: 'Weapon', room: 'Room' };

/** A Clue card: picture plus its name. */
export function cardHtml(id, { cls = '', attrs = '', small = false } = {}) {
  const k = KIND[id];
  const ring = k === 'suspect' ? `style="--ring:${SUS[id].color}"` : '';
  return `<div class="cl-card cl-k-${k} ${small ? 'sm' : ''} ${cls}" ${ring} ${attrs}>
    <div class="pic"><img src="${art(id)}" alt="" draggable="false" onerror="this.style.visibility='hidden'"></div>
    <div class="lbl"><small>${KIND_LABEL[k]}</small>${esc(NAME[id])}</div></div>`;
}

export const backHtml = (cls = '') => `<div class="cl-card back ${cls}"><img src="${art('back')}" alt="" draggable="false" onerror="this.style.visibility='hidden'"></div>`;

/** A suspect's pawn: their portrait in a ring of their color. */
export const pawnHtml = (sid, extra = '') => `<span class="cl-pawn ${extra}" style="--ring:${SUS[sid].color}" title="${esc(NAME[sid])}"><img src="${art(sid)}" alt="" draggable="false" onerror="this.style.visibility='hidden'"></span>`;
export const weaponIcon = (wid) => `<img class="cl-weap" src="${art(wid)}" alt="${esc(NAME[wid])}" title="${esc(NAME[wid])}" draggable="false">`;

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
export const dieHtml = (n, cls = '') => `<div class="cl-die ${cls}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n]?.includes(i + 1) ? 'on' : ''}"></i>`).join('')}</div>`;

export function clueStyles() {
  injectStyles('clue', `
    .cl { --wood: #4a2c17; --paper: #f3ead3; --ink2: #2a1d12; }
    body:has(.cl-tv) { background: #1a120c url(${art('floor')}) center / cover; }
    .cl-card { position: relative; width: var(--cw, 120px); aspect-ratio: 5 / 7; border-radius: 10px; overflow: hidden; background: var(--paper);
      box-shadow: 0 0 0 3px var(--ring, #b8963e), 0 6px 14px rgba(0,0,0,.35); display: flex; flex-direction: column; color: var(--ink2); }
    .cl-card .pic { flex: 1; min-height: 0; background: #2b1d14; }
    .cl-card .pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .cl-k-weapon .pic { background: radial-gradient(circle at 50% 45%, #f7eed8, #d9c69a); }
    .cl-k-weapon .pic img { object-fit: contain; padding: 8%; box-sizing: border-box; }
    .cl-card .lbl { padding: .25rem .3rem .35rem; text-align: center; font: 800 calc(var(--cw, 120px) * .11) / 1.1 var(--display); }
    .cl-card .lbl small { display: block; font: 700 calc(var(--cw, 120px) * .075) var(--body); opacity: .6; }
    .cl-card.back { box-shadow: 0 0 0 2px #b8963e, 0 6px 14px rgba(0,0,0,.35); background: #5b1520; }
    .cl-card.back img { width: 100%; height: 100%; object-fit: cover; }
    .cl-pawn { display: inline-block; width: var(--pw, 40px); height: var(--pw, 40px); border-radius: 50%; overflow: hidden; box-shadow: 0 0 0 3px var(--ring), 0 3px 6px rgba(0,0,0,.5); background: var(--ring); flex: none; }
    .cl-pawn img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; display: block; }
    .cl-pawn.now { animation: cl-bob 1.2s ease-in-out infinite; box-shadow: 0 0 0 3px var(--ring), 0 0 0 6px #fff, 0 0 18px #fff; }
    @keyframes cl-bob { 50% { transform: translateY(-5px); } }
    .cl-weap { width: var(--ww, 36px); height: var(--ww, 36px); object-fit: contain; filter: drop-shadow(0 2px 3px rgba(0,0,0,.7)); }
    .cl-die { width: var(--dw, 56px); aspect-ratio: 1; background: #fffaf0; border-radius: 18%; display: grid; grid-template: repeat(3, 1fr) / repeat(3, 1fr); padding: calc(var(--dw, 56px) * .12); box-sizing: border-box; box-shadow: inset 0 -4px 0 #d8cdb5, 0 4px 10px rgba(0,0,0,.4); }
    .cl-die i { border-radius: 50%; margin: calc(var(--dw, 56px) * .045); } .cl-die i.on { background: #2a1d12; }
    .cl-die.roll { animation: cl-roll .6s cubic-bezier(.2,.8,.3,1.2); }
    @keyframes cl-roll { from { transform: rotate(-200deg) scale(.4); opacity: 0; } }
    .cl-err { color: #ffb37a; font-weight: 800; text-align: center; min-height: 1.2rem; }

    /* ----- TV ----- */
    .cl-tv { display: grid; grid-template-columns: auto minmax(18rem, 1fr); gap: 1.2rem; height: calc(100vh - 6.2rem); align-items: start; }
    .cl-map { display: grid; grid-template: repeat(4, 1fr) / repeat(3, 1fr); gap: .5rem; height: calc(100vh - 6.6rem); aspect-ratio: 1.05; padding: .5rem;
      background: #3a2414; border-radius: 16px; box-shadow: 0 0 0 4px #7a5531, 0 18px 40px rgba(0,0,0,.5); }
    .cl-room { position: relative; border-radius: 10px; overflow: hidden; background: #2b1d14 center / cover; box-shadow: inset 0 0 0 2px rgba(255,255,255,.15); }
    .cl-room::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,.05), rgba(0,0,0,.55)); }
    .cl-room.here { box-shadow: inset 0 0 0 4px var(--gold); }
    .cl-room .nm { position: absolute; left: .5rem; top: .35rem; z-index: 1; font: 800 clamp(.8rem, 2vh, 1.15rem) var(--display); color: #fff; text-shadow: 0 2px 4px #000; }
    .cl-room .tok { position: absolute; left: .4rem; right: .4rem; bottom: .4rem; z-index: 1; display: flex; flex-wrap: wrap; gap: .3rem; align-items: center; --pw: clamp(26px, 5vh, 44px); --ww: clamp(24px, 4.6vh, 40px); }
    .cl-room .pass { position: absolute; right: .4rem; top: .35rem; z-index: 1; font-size: .9rem; opacity: .8; }
    .cl-mid { grid-row: 2 / span 2; grid-column: 2; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .5rem; background: rgba(0,0,0,.25); border-radius: 10px; text-align: center; color: #f3ead3; padding: .4rem; }
    .cl-env { width: 70%; max-width: 9rem; aspect-ratio: 1.5; background: #e9dcb8; border-radius: 6px; position: relative; box-shadow: 0 6px 14px rgba(0,0,0,.4); display: grid; place-items: center; font: 800 .9rem var(--display); color: #5b1520; }
    .cl-env::before { content: ''; position: absolute; inset: 0 0 45% 0; background: linear-gradient(to bottom right, transparent 49.5%, #c9b78f 50%) left / 50% 100% no-repeat, linear-gradient(to bottom left, transparent 49.5%, #c9b78f 50%) right / 50% 100% no-repeat; }
    .cl-env span { position: relative; margin-top: 20%; }
    .cl-env3 { display: flex; --cw: clamp(44px, 8vh, 74px); }
    .cl-env3 .cl-card { margin-left: calc(var(--cw) * -.45); transform: rotate(var(--t)); } .cl-env3 .cl-card:first-child { margin-left: 0; --t: -10deg; }
    .cl-env3 .cl-card:nth-child(2) { --t: 0deg; z-index: 1; } .cl-env3 .cl-card:nth-child(3) { --t: 10deg; }
    .cl-envlbl { font: 800 .85rem var(--display); letter-spacing: .02em; }
    .cl-dice { display: flex; gap: .5rem; --dw: clamp(40px, 7vh, 64px); }
    .cl-hall { display: flex; flex-wrap: wrap; gap: .3rem; justify-content: center; --pw: clamp(24px, 4vh, 36px); font: 700 .8rem var(--body); }
    .cl-side { display: flex; flex-direction: column; gap: .6rem; min-height: 0; color: #f3ead3; }
    .cl-banner { font: 800 clamp(1.1rem, 3vh, 1.7rem) var(--display); text-shadow: 0 2px 6px #000; }
    .cl-sugg { background: rgba(0,0,0,.45); border-radius: 14px; padding: .6rem; --cw: clamp(70px, 13vh, 120px); }
    .cl-sugg .row { display: flex; gap: .7rem; justify-content: center; margin: .4rem 0; }
    .cl-sugg p { margin: .2rem 0; text-align: center; font: 700 1rem var(--body); }
    .cl-players { display: flex; flex-direction: column; gap: .3rem; --pw: 30px; }
    .cl-players div { display: flex; align-items: center; gap: .5rem; font: 700 1rem var(--body); background: rgba(0,0,0,.35); padding: .25rem .5rem; border-radius: 10px; }
    .cl-players div.now { background: var(--gold); color: #2a2111; }
    .cl-players div.out { opacity: .5; text-decoration: line-through; }
    .cl-players small { margin-left: auto; opacity: .75; }
    .cl-log { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: .25rem; font: 600 .9rem var(--body); }
    .cl-log li { background: rgba(0,0,0,.35); padding: .3rem .55rem; border-radius: 8px; }
    .cl-faceup { display: flex; gap: .4rem; flex-wrap: wrap; --cw: 56px; align-items: center; font: 700 .85rem var(--body); }
    .cl-reveal { position: fixed; inset: 0; display: grid; place-items: center; background: rgba(10,6,3,.82); z-index: 30; text-align: center; color: #f3ead3; --cw: clamp(120px, 24vh, 210px); }
    .cl-reveal .row { display: flex; gap: 1.2rem; justify-content: center; margin: 1rem 0; }
    .cl-reveal .cl-card { animation: cl-flip .7s both; } .cl-reveal .cl-card:nth-child(2) { animation-delay: .25s; } .cl-reveal .cl-card:nth-child(3) { animation-delay: .5s; }
    @keyframes cl-flip { from { transform: rotateY(90deg) scale(.7); opacity: 0; } }

    /* ----- phone ----- */
    .cl-phone { --cw: min(26vw, 110px); color: inherit; }
    .cl-phone h3 { margin: .8rem 0 .3rem; font: 800 1.1rem var(--display); }
    .cl-row { display: flex; gap: .45rem; flex-wrap: wrap; justify-content: center; }
    .cl-phone .cl-card.pick { cursor: pointer; }
    .cl-phone .cl-card.on { box-shadow: 0 0 0 4px var(--gold), 0 0 16px var(--gold); transform: translateY(-3px); }
    .cl-phone .cl-card.dim { opacity: .35; }
    .cl-hand { --cw: min(22vw, 90px); }
    .cl-roomsel { display: grid; grid-template-columns: repeat(3, 1fr); gap: .4rem; }
    .cl-roomsel button { all: unset; position: relative; border-radius: 10px; overflow: hidden; aspect-ratio: 1.2; background: #2b1d14 center / cover; color: #fff; font: 800 .85rem var(--display);
      display: flex; flex-direction: column; justify-content: flex-end; padding: .3rem; text-shadow: 0 2px 4px #000; box-shadow: inset 0 0 0 2px rgba(255,255,255,.2); cursor: pointer; }
    .cl-roomsel button::before { content: ''; position: absolute; inset: 0; background: linear-gradient(to bottom, transparent 30%, rgba(0,0,0,.7)); }
    .cl-roomsel button > * { position: relative; }
    .cl-roomsel button.in { box-shadow: inset 0 0 0 3px #8fe39f; }
    .cl-roomsel button small { font: 700 .72rem var(--body); }
    .cl-roomsel button.empty { visibility: hidden; }
    .cl-acts { display: flex; gap: .5rem; flex-wrap: wrap; justify-content: center; margin: .7rem 0; }
    .cl-note { width: 100%; border-collapse: collapse; background: var(--paper); color: var(--ink2); border-radius: 12px; overflow: hidden; font: 700 .95rem var(--body); }
    .cl-note th { text-align: left; background: #5b1520; color: #f3ead3; padding: .35rem .6rem; font: 800 .85rem var(--display); }
    .cl-note td { padding: .3rem .6rem; border-top: 1px solid rgba(0,0,0,.08); }
    .cl-note td.mk { width: 2.6rem; text-align: center; font-size: 1.1rem; cursor: pointer; user-select: none; }
    .cl-note tr.mine td:first-child, .cl-note tr.seen td:first-child { text-decoration: line-through; opacity: .55; }
    .cl-note td.who { font: 600 .75rem var(--body); opacity: .7; text-align: right; }
    .cl-tabs { display: flex; gap: .3rem; justify-content: center; margin: .5rem 0; }
    .cl-tabs button { border: 0; border-radius: 999px; padding: .4rem .9rem; font: 800 .9rem var(--body); background: rgba(255,255,255,.12); color: inherit; }
    .cl-tabs button.on { background: var(--gold); color: #2a2111; }
    .cl-hist { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: .35rem; font: 600 .88rem var(--body); }
    .cl-hist li { background: rgba(0,0,0,.25); padding: .4rem .6rem; border-radius: 8px; }
    .cl-shown { background: rgba(143,211,255,.15); border-radius: 12px; padding: .5rem; text-align: center; }
  `);
}
