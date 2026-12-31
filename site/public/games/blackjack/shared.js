// Shared look for blackjack: the same cards, chips and seat plates as poker, on a half-moon table.
import { injectStyles } from '../../js/ui.js';
import { pokerStyles, cardImg, backImg, chips, money, avatar } from '../poker/shared.js';
import { handValue, isBlackjack, cardValue } from './rules.js';
export { cardImg, backImg, chips, money, avatar };

export const RES = { win: 'Win', lose: 'Lose', push: 'Push', bust: 'Bust', blackjack: 'Blackjack!' };
export const CHIP_COLORS = { 5: '#c8352e', 25: '#1f8a4c', 100: '#1d1d1d', 500: '#7a3fbf', 1000: '#d9a21b' };

/** The round total bubble: "17", "7/17" for a soft hand, "BJ", or "Bust". */
export function totalBubble(cards, cls = '', final = false) {
  if (!cards.length || cards.includes(null)) return '';
  const v = handValue(cards);
  const t = isBlackjack(cards) ? 'BJ' : v.total > 21 ? v.total : v.soft && v.total < 21 && !final ? `${v.total - 10}/${v.total}` : v.total;
  return `<span class="bj-total ${v.total > 21 ? 'bust' : isBlackjack(cards) ? 'bj' : ''} ${cls}">${t}</span>`;
}

/** One hand: fanned cards, its total, the bet under it, and (after the round) how it went. */
export function handHtml(h, { result, active, key = '', bet = true } = {}) {
  return `<div class="bj-hand ${active ? 'now' : ''} ${result ? `r-${result.res}` : ''}" data-key="h${key}">
    <div class="bj-cards">${h.cards.map((c) => cardImg(c)).join('')}${totalBubble(h.cards, '', h.done || !!result)}</div>
    ${result ? `<div class="bj-res">${RES[result.res]}${result.net ? ` ${result.net > 0 ? '+' : '−'}${money(Math.abs(result.net))}` : ''}</div>` : bet ? `<div class="bj-chip">${chips(h.bet)}${h.doubled ? ' <b>×2</b>' : ''}</div>` : ''}</div>`;
}
export const dealerHtml = (cards) => `<div class="bj-cards bj-dcards">${cards.map((c) => (c ? cardImg(c) : backImg())).join('')}${
  cards.includes(null) && cards[0] ? `<span class="bj-total">${cardValue(cards[0]) === 11 ? 'A' : cardValue(cards[0])}</span>` : totalBubble(cards, '', true)}</div>`;

export function bjStyles() {
  pokerStyles();
  injectStyles('blackjack', `
    .bj-cards { position: relative; display: flex; padding-left: calc(var(--cw) * .62); padding-right: 1.4em; }
    .bj-cards .pk-card { margin-left: calc(var(--cw) * -.62); box-shadow: 0 3px 8px rgba(0,0,0,.35); }
    .bj-dcards { padding-left: calc(var(--cw) * .35); } .bj-dcards .pk-card { margin-left: calc(var(--cw) * -.35); }
    .bj-total { position: absolute; right: 0; top: 50%; transform: translateY(-50%); min-width: 2.2em; height: 2.2em; padding: 0 .35em; box-sizing: border-box; border-radius: 999px;
      display: grid; place-items: center; background: #fff; color: #1d2534; font: 900 .9em var(--body); box-shadow: 0 3px 8px rgba(0,0,0,.4); white-space: nowrap; }
    .bj-total.bust { background: #c94a3c; color: #fff; } .bj-total.bj { background: var(--gold); color: #241b07; }
    .bj-hand { display: flex; flex-direction: column; align-items: center; gap: .3rem; padding: .3rem; border-radius: 14px; transition: background .2s; }
    .bj-hand.now { background: rgba(242,201,76,.18); box-shadow: 0 0 0 3px var(--gold); }
    .bj-chip b { color: var(--gold); font: 900 .85em var(--body); }
    .bj-res { font: 900 .9em var(--body); border-radius: 999px; padding: .1rem .7rem; background: #fff; color: #241b07; box-shadow: 0 3px 8px rgba(0,0,0,.35); animation: pk-pop .3s ease-out; }
    .r-win .bj-res, .r-blackjack .bj-res { background: var(--gold); }
    .r-lose .bj-res, .r-bust .bj-res { background: #c94a3c; color: #fff; }
    .r-lose .pk-card, .r-bust .pk-card { filter: brightness(.6); }
    .bj-circle { width: 4.2em; height: 4.2em; border-radius: 50%; border: 3px solid rgba(255,255,255,.55); display: grid; place-items: center; box-sizing: border-box; }
    .bj-circle .pk-bet { flex-direction: column; background: none; padding: 0; gap: 0; }
    .bj-circle.ready { border-color: var(--gold); box-shadow: 0 0 14px rgba(242,201,76,.6); }

    /* ----- TV ----- */
    .bj-wrap { position: relative; height: calc(100vh - 6.2rem); }
    .bj-table { position: absolute; inset: 0 6% 2%; border-radius: 0 0 50% 50% / 0 0 64% 64%; background: radial-gradient(ellipse at 50% 0%, #2f8458, #174a31 85%);
      box-shadow: inset 0 -14px 0 #5b371c, inset 0 -18px 0 #2e1a0b, 0 20px 50px rgba(0,0,0,.4); }
    .bj-dealer { position: absolute; left: 50%; top: 3%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: .3rem; color: #fff; --cw: clamp(52px, 9vh, 104px); font-size: clamp(.9rem, 2vh, 1.3rem); }
    .bj-dealer > span { font: 800 .85em var(--body); letter-spacing: .12em; text-transform: uppercase; opacity: .8; }
    .bj-rule { position: absolute; left: 50%; top: 37%; transform: translateX(-50%); color: rgba(255,255,255,.35); font: 800 clamp(.8rem, 1.8vh, 1.1rem) var(--display); letter-spacing: .1em; white-space: nowrap; text-transform: uppercase; text-align: center; line-height: 1.6; }
    .bj-seat { position: absolute; transform: translate(-50%, -100%); display: flex; flex-direction: column; align-items: center; gap: .25rem; --cw: clamp(38px, 6.4vh, 74px); font-size: clamp(.8rem, 1.75vh, 1.1rem); }
    .bj-seat .bj-hands { display: flex; gap: .25rem; align-items: flex-end; }
    .bj-seat .who { display: flex; flex-direction: column; align-items: center; margin-top: .2rem; }
    .bj-seat .pk-plate { margin-top: -.55em; }
    .bj-seat.now .pk-av { box-shadow: 0 0 0 4px var(--gold), 0 0 22px var(--gold); }
    .bj-seat.now .pk-plate { background: var(--gold); color: #241b07; } .bj-seat.now .pk-plate .stk { color: #241b07; }
    .bj-seat.idle { opacity: .55; }
    .bj-msg { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); color: #fff; font: 800 clamp(1.05rem, 2.6vh, 1.6rem) var(--display); text-shadow: 0 2px 6px rgba(0,0,0,.6); text-align: center; }

    /* ----- phone ----- */
    .bj-phone { display: flex; flex-direction: column; gap: .5rem; min-height: calc(100dvh - 4.5rem); }
    .bj-felt { position: relative; flex: 1; border-radius: 22px 22px 50% 50% / 22px 22px 18% 18%; background: radial-gradient(ellipse at 50% 0%, #2f8458, #174a31 85%); box-shadow: inset 0 0 0 5px #5b371c, inset 0 0 0 7px #2e1a0b;
      padding: .7rem .5rem 1.2rem; display: flex; flex-direction: column; align-items: center; gap: .5rem; min-height: 52vh; }
    .bj-felt .dl { display: flex; flex-direction: column; align-items: center; gap: .25rem; --cw: min(15vw, 62px); font-size: .95rem; }
    .bj-felt .dl > span { font: 800 .7rem var(--body); letter-spacing: .12em; text-transform: uppercase; opacity: .75; }
    .bj-others { display: flex; flex-wrap: wrap; justify-content: center; gap: .3rem; --cw: 20px; font-size: .62rem; }
    .bj-o { display: flex; flex-direction: column; align-items: center; gap: .1rem; background: rgba(0,0,0,.22); border-radius: 10px; padding: .25rem .35rem; }
    .bj-o.now { box-shadow: 0 0 0 2px var(--gold); }
    .bj-o b { font: 800 .7rem var(--body); }
    .bj-o .bj-hand { padding: 0; gap: .15rem; } .bj-o .bj-res { font-size: .6rem; padding: 0 .4rem; }
    .bj-spot { margin-top: auto; display: flex; flex-direction: column; align-items: center; gap: .4rem; --cw: min(20vw, 84px); font-size: 1rem; }
    .bj-spot .bj-hands { display: flex; gap: .3rem; flex-wrap: wrap; justify-content: center; }
    .bj-spot .bj-circle { width: 7.5rem; height: 7.5rem; font-size: 1.3rem; }
    .bj-spot .bj-circle .empty { font: 700 .8rem var(--body); opacity: .7; text-align: center; padding: 0 .6rem; }
    .bj-status { text-align: center; font: 800 1.05rem var(--display); min-height: 1.4em; }
    .bj-tray { display: flex; justify-content: center; gap: .55rem; }
    .bj-tray button { all: unset; width: 3.5rem; height: 3.5rem; border-radius: 50%; display: grid; place-items: center; font: 900 .95rem var(--body); color: #fff; cursor: pointer; touch-action: manipulation;
      background: var(--c); box-shadow: inset 0 0 0 .28rem rgba(255,255,255,.85), inset 0 0 0 .5rem var(--c), inset 0 0 0 .58rem rgba(255,255,255,.4), 0 4px 0 rgba(0,0,0,.35); text-shadow: 0 1px 2px #000; }
    .bj-tray button:active { transform: translateY(2px); }
    .bj-tray button:disabled { opacity: .3; }
    .bj-tools { display: grid; grid-template-columns: repeat(3, 1fr); gap: .45rem; }
    .bj-tools button { border: 0; border-radius: 12px; padding: .6rem 0; font: 800 .9rem var(--body); background: rgba(255,255,255,.14); color: #fff; }
    .bj-tools button:disabled { opacity: .35; }
    .bj-deal { border: 0; border-radius: 14px; min-height: 3.5rem; font: 900 1.15rem var(--body); background: var(--gold); color: #241b07; box-shadow: 0 4px 0 rgba(0,0,0,.3); width: 100%; }
    .bj-deal:disabled { background: rgba(255,255,255,.12); color: rgba(255,255,255,.5); box-shadow: none; }
    .bj-acts { display: grid; grid-template-columns: repeat(4, 1fr); gap: .45rem; }
    .bj-acts button { border: 0; border-radius: 16px; min-height: 4.4rem; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .15rem; color: #fff; cursor: pointer;
      font: 800 .85rem var(--body); box-shadow: 0 4px 0 rgba(0,0,0,.3); touch-action: manipulation; }
    .bj-acts button i { font: 900 1.5rem/1 var(--body); font-style: normal; }
    .bj-acts .hit { background: #2f9e5b; } .bj-acts .stand { background: #c94a3c; } .bj-acts .double { background: #2f6fb3; } .bj-acts .split { background: #7a4fc0; }
    .bj-acts button:disabled { background: rgba(255,255,255,.1); color: rgba(255,255,255,.35); box-shadow: none; }
    .bj-acts button:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 2px 0 rgba(0,0,0,.3); }
  `);
}
