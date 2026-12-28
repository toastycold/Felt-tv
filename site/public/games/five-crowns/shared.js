// Five Crowns drawing: cards, laid-out hands, styles.
import { injectStyles, esc } from '../../js/ui.js';
import { DECK, SUITS, SUIT_COLORS, rankName, isWild } from './rules.js';

// A jester's hat for the Jokers (drawn, so it looks the same on every phone and TV).
const JESTER = `<svg class="fc-jester" viewBox="0 0 40 40" aria-hidden="true">
  <path d="M9 27 C9 18 6 13 3 10 C10 11 14 16 16 23 Z" fill="#d93a3a"/>
  <path d="M15 24 C15 15 17 9 20 4 C23 9 25 15 25 24 Z" fill="#2a63c9"/>
  <path d="M31 27 C31 18 34 13 37 10 C30 11 26 16 24 23 Z" fill="#2e8b3e"/>
  <rect x="8" y="24" width="24" height="7" rx="3" fill="#f2c230" stroke="#9a6b00" stroke-width="1"/>
  <circle cx="3" cy="10" r="2.6" fill="#f2c230"/><circle cx="20" cy="4" r="2.6" fill="#f2c230"/><circle cx="37" cy="10" r="2.6" fill="#f2c230"/>
  <circle cx="14" cy="27.5" r="1.2" fill="#9a6b00"/><circle cx="20" cy="27.5" r="1.2" fill="#9a6b00"/><circle cx="26" cy="27.5" r="1.2" fill="#9a6b00"/>
</svg>`;
export function fcard(id, { wr = 0, attr = '', cls = '' } = {}) {
  if (id == null) return `<button class="fc-card back ${cls}" ${attr}><b>♛</b></button>`;
  const c = DECK[id];
  if (c.j) return `<button class="fc-card joker wild ${cls}" ${attr}>${JESTER}<i>JOKER</i></button>`;
  return `<button class="fc-card ${isWild(id, wr) ? 'wild' : ''} ${cls}" style="--k:${SUIT_COLORS[c.s]}" ${attr}><i>${rankName(c.r)}</i><b>${SUITS[c.s]}</b><u>${rankName(c.r)}</u></button>`;
}
export function sortHand(hand, wr) {
  const key = (i) => (isWild(i, wr) ? 1000 + (DECK[i].j ? 1 : 0) : DECK[i].s * 20 + DECK[i].r);
  return [...hand].sort((a, b) => key(a) - key(b));
}
export function laidHtml(rev, wr) {
  if (!rev) return '';
  return `<div class="fc-laid">${rev.melds.map((m) => `<div class="fc-meld">${m.map((i) => fcard(i, { wr })).join('')}</div>`).join('')}${rev.dead.length ? `<div class="fc-meld dead">${rev.dead.map((i) => fcard(i, { wr })).join('')}</div>` : ''}</div>`;
}
export { esc, rankName };
export function fcStyles() {
  injectStyles('five-crowns', `
    .fc-card { position: relative; width: var(--cw, 2.9rem); aspect-ratio: .7; border-radius: .4rem; border: 0; padding: 0; background: #fffdf5; color: var(--k, #333); box-shadow: 0 2px 0 rgba(0,0,0,.25), 0 3px 5px rgba(0,0,0,.3); display: grid; place-items: center; flex: none; overflow: hidden; }
    .fc-card b { font-size: calc(var(--cw, 2.9rem) * .55); line-height: 1; }
    .fc-card i, .fc-card u { position: absolute; font: 900 calc(var(--cw, 2.9rem) * .3) var(--display); font-style: normal; text-decoration: none; line-height: 1; }
    .fc-card i { top: 5%; left: 8%; } .fc-card u { bottom: 5%; right: 8%; transform: rotate(180deg); }
    .fc-card.wild { box-shadow: 0 0 0 2px #f2c230, 0 3px 5px rgba(0,0,0,.3); background: #fff4c7; }
    .fc-card.joker { background: radial-gradient(circle at 50% 40%, #fff9e6, #f3e3b8); }
    .fc-card.joker .fc-jester { width: 96%; height: auto; margin-bottom: 16%; }
    .fc-card.joker i { left: 50%; transform: translateX(-50%); top: auto; bottom: 5%; font: 900 calc(var(--cw, 2.9rem) * .17) var(--display); letter-spacing: .04em; color: #6b2fa8; }
    .fc-card.back { background: linear-gradient(135deg, #5b2a86, #2a1450); color: #f2c230; } .fc-card.back b { font-size: calc(var(--cw, 2.9rem) * .5); }
    .fc-card[data-c] { cursor: pointer; }
    .fc-card.sel { transform: translateY(-14%); box-shadow: 0 0 0 3px #ffe27a, 0 6px 10px rgba(0,0,0,.4); }
    .fc-card.goes { outline: 2px dashed #7be07b; outline-offset: 1px; }
    .fc-laid { display: flex; flex-wrap: wrap; gap: .35rem; justify-content: center; }
    .fc-meld { display: flex; gap: 1px; padding: .2rem; border-radius: 8px; background: rgba(123,224,123,.2); }
    .fc-meld.dead { background: rgba(229,57,53,.25); }
    .fc-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .fc-note { opacity: .85; margin: 0; }
    .fc-hand { display: flex; flex-wrap: wrap; gap: .25rem; justify-content: center; padding-top: .4rem; }
    .fc-btns { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; }
    .fc-seat { display: grid; grid-template-columns: 1fr auto; gap: .5rem; align-items: center; padding: .3rem .6rem; border-radius: 10px; background: rgba(0,0,0,.25); font-weight: 700; text-align: left; }
    .fc-seat.now { box-shadow: inset 0 0 0 3px #ffe27a; } .fc-seat.won { background: rgba(242,194,48,.3); }
    .fc-seat small { opacity: .8; font-weight: 600; }
    .fc-piles { display: flex; gap: .8rem; justify-content: center; align-items: center; }
    .fc-piles > div { display: grid; justify-items: center; gap: .15rem; font-size: .72rem; }
    .fc-wild { display: inline-flex; gap: .4rem; align-items: center; background: rgba(242,194,48,.18); border-radius: 99px; padding: .2rem .8rem; font-weight: 800; }
    .fc-tv { display: flex; gap: 1.2rem; height: calc(100vh - 120px); --cw: clamp(3rem, 12vh, 6rem); }
    .fc-tv .fc-main { flex: 1; display: flex; flex-direction: column; gap: .8rem; justify-content: center; align-items: center; text-align: center; min-width: 0; }
    .fc-tv .fc-side { width: 360px; display: flex; flex-direction: column; gap: .45rem; justify-content: center; }
    .fc-tv .fc-rev { display: grid; grid-template-columns: 9rem 1fr auto; gap: .5rem; align-items: center; text-align: left; --cw: clamp(1.5rem, 4.5vh, 2.3rem); width: 100%; }
    .fc-phone { display: flex; flex-direction: column; gap: .45rem; text-align: center; --cw: clamp(2.4rem, 12vw, 3.2rem); }
    .fc-pick { display: flex; gap: .3rem; justify-content: center; flex-wrap: wrap; }
    .fc-pick .on { box-shadow: inset 0 0 0 3px var(--gold); }
  `);
}
