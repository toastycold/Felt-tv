// Shared look for blackjack: the same cards and chips as poker, on a half-moon table.
import { injectStyles } from '../../js/ui.js';
import { pokerStyles, cardImg, backImg, chips, money } from '../poker/shared.js';
import { totalText, cardValue } from './rules.js';
export { cardImg, backImg, chips, money };

export const RES = { win: 'Win', lose: 'Lose', push: 'Push', bust: 'Bust', blackjack: 'Blackjack!' };

/** One hand: overlapping cards with its total and (after the round) how it went. */
export function handHtml(h, { result, active, key = '' } = {}) {
  return `<div class="bj-hand ${active ? 'now' : ''} ${result ? `r-${result.res}` : ''}" data-key="h${key}">
    <div class="bj-cards">${h.cards.map((c) => cardImg(c)).join('')}</div>
    <div class="bj-tot">${totalText(h.cards)}${h.doubled ? ' · doubled' : ''}</div>
    ${result ? `<div class="bj-res">${RES[result.res]}${result.net ? ` ${result.net > 0 ? '+' : '−'}${money(Math.abs(result.net))}` : ''}</div>` : ''}</div>`;
}
export const dealerHtml = (cards) => `<div class="bj-cards bj-dcards">${cards.map((c) => (c ? cardImg(c) : backImg())).join('')}</div>
  <div class="bj-tot">${cards.length && !cards.includes(null) ? totalText(cards) : cards[0] ? `Showing ${cardValue(cards[0]) === 11 ? 'an ace' : cardValue(cards[0])}` : ''}</div>`;

export function bjStyles() {
  pokerStyles();
  injectStyles('blackjack', `
    .bj-cards { display: flex; padding-left: calc(var(--cw) * .55); }
    .bj-cards .pk-card { margin-left: calc(var(--cw) * -.55); filter: drop-shadow(0 3px 5px rgba(0,0,0,.3)); }
    .bj-dcards { padding-left: calc(var(--cw) * .3); } .bj-dcards .pk-card { margin-left: calc(var(--cw) * -.3); }
    .bj-hand { display: flex; flex-direction: column; align-items: center; gap: .15rem; padding: .25rem .35rem; border-radius: 12px; }
    .bj-hand.now { background: rgba(242,201,76,.25); box-shadow: 0 0 0 3px var(--gold); }
    .bj-tot { font: 800 .9em var(--body); background: rgba(0,0,0,.45); color: #fff; border-radius: 999px; padding: 0 .55rem; white-space: nowrap; }
    .bj-res { font: 900 .85em var(--body); border-radius: 8px; padding: .05rem .5rem; background: #fff; color: #2a2111; }
    .r-win .bj-res, .r-blackjack .bj-res { background: var(--gold); }
    .r-lose .bj-res, .r-bust .bj-res { background: #c8352e; color: #fff; }
    .r-lose .pk-card, .r-bust .pk-card { filter: brightness(.6); }

    /* ----- TV ----- */
    .bj-tv { display: grid; grid-template-columns: 1fr minmax(14rem, 20%); gap: 1.1rem; height: calc(100vh - 8.3rem); }
    .bj-table { position: relative; border-radius: 0 0 50% 50% / 0 0 60% 60%; background: radial-gradient(ellipse at 50% 0%, #2e7f55, #17462f 80%);
      box-shadow: inset 0 -12px 0 #5a361b, inset 0 -16px 0 #331d0d, 0 18px 40px rgba(0,0,0,.35); --cw: clamp(44px, 7.4vh, 90px); overflow: hidden; }
    .bj-dealer { position: absolute; left: 50%; top: 4%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: .3rem; color: #fff; font: 800 1rem var(--body); }
    .bj-rule { position: absolute; left: 50%; top: 40%; transform: translateX(-50%); color: rgba(255,255,255,.4); font: 800 clamp(.8rem, 1.8vh, 1.1rem) var(--display); letter-spacing: .08em; white-space: nowrap; text-transform: uppercase; }
    .bj-seat { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: .15rem; color: #fff; text-shadow: 0 2px 4px rgba(0,0,0,.5);
      font: 800 clamp(.8rem, 1.7vh, 1.05rem) var(--body); --cw: clamp(34px, 5.8vh, 66px); }
    .bj-seat .nm { padding: .1rem .6rem; border-radius: 999px; background: rgba(0,0,0,.4); white-space: nowrap; }
    .bj-seat.now .nm { background: var(--gold); color: #2a2111; text-shadow: none; }
    .bj-seat .stk { color: var(--gold); font-size: .9em; }
    .bj-seat .st { font: 700 .8em var(--body); background: rgba(255,255,255,.16); border-radius: 8px; padding: 0 .4rem; }
    .bj-hands { display: flex; gap: .3rem; align-items: flex-end; }
    .bj-msg { position: absolute; left: 50%; top: 52%; transform: translate(-50%, -50%); color: #fff; font: 800 clamp(1rem, 2.4vh, 1.5rem) var(--display); text-shadow: 0 2px 6px rgba(0,0,0,.6); text-align: center; }

    /* ----- phone ----- */
    .bj-phone { display: flex; flex-direction: column; gap: .5rem; padding-bottom: .5rem; }
    .bj-felt { background: radial-gradient(ellipse at top, #2f7a55, #1c5139); border-radius: 18px; box-shadow: inset 0 0 0 4px #5a361b; padding: .6rem; display: flex; flex-direction: column; align-items: center; gap: .3rem; --cw: min(13vw, 54px); }
    .bj-felt .lbl { font: 700 .8rem var(--body); opacity: .85; }
    .bj-mine { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; --cw: min(19vw, 78px); }
    .bj-others { display: flex; flex-wrap: wrap; gap: .3rem; justify-content: center; --cw: 24px; }
    .bj-o { background: rgba(0,0,0,.25); border-radius: 10px; padding: .25rem .4rem; font: 700 .72rem var(--body); display: flex; flex-direction: column; align-items: center; gap: .1rem; }
    .bj-o.now { box-shadow: 0 0 0 2px var(--gold); }
    .bj-o .bj-tot { font-size: .65rem; }
    .bj-betbox { display: flex; flex-direction: column; align-items: center; gap: .5rem; background: rgba(0,0,0,.25); border-radius: 16px; padding: .7rem; }
    .bj-betamt { font: 800 2rem var(--display); display: flex; align-items: center; gap: .6rem; }
    .bj-chipbtns { display: flex; gap: .5rem; flex-wrap: wrap; justify-content: center; }
    .bj-chipbtns button { all: unset; width: 3.3rem; height: 3.3rem; border-radius: 50%; display: grid; place-items: center; font: 900 .95rem var(--body); color: #fff; cursor: pointer;
      background: var(--c); box-shadow: inset 0 0 0 .3rem rgba(255,255,255,.8), inset 0 0 0 .45rem var(--c), 0 3px 0 rgba(0,0,0,.4); text-shadow: 0 1px 2px #000; }
    .bj-chipbtns button:disabled { opacity: .35; }
    .bj-row { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; }
    .bj-acts { display: grid; grid-template-columns: 1fr 1fr; gap: .45rem; }
  `);
}
