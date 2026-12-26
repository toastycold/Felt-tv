// Rook drawing: cards, the trick on the table, styles.
import { injectStyles, esc, nameOf } from '../../js/ui.js';
import { DECK, COLORS, COLOR_NAMES } from './rules.js';

export function rcard(id, { attr = '', cls = '' } = {}) {
  if (id == null) return `<button class="rk-card back ${cls}" ${attr}><b>ROOK</b></button>`;
  const c = DECK[id];
  if (c.rook) return `<button class="rk-card bird ${cls}" ${attr}><b>🐦‍⬛</b><i>ROOK</i></button>`;
  return `<button class="rk-card ${cls}" style="--k:${COLORS[c.c]}" ${attr}><i>${c.r}</i><b>${c.r}</b><u>${c.r}</u></button>`;
}
export function sortHand(hand, trump = -1) {
  const grp = (i) => { const c = DECK[i]; const col = c.rook ? (trump >= 0 ? trump : 4) : c.c; return col === trump ? 9 : col; };
  const pw = (i) => (DECK[i].rook ? 99 : DECK[i].r === 1 ? 15 : DECK[i].r);
  return [...hand].sort((a, b) => grp(a) - grp(b) || pw(b) - pw(a));
}
export const nameFor = (s, players, id, me) => (id === me ? 'You' : esc(s.bots?.[id] || nameOf(id, players)));
export const trumpTag = (t) => (t >= 0 ? `<span class="rk-trump" style="--k:${COLORS[t]}">${COLOR_NAMES[t]} is trump</span>` : '');
export { esc, COLORS, COLOR_NAMES };
export function rkStyles() {
  injectStyles('rook', `
    .rk-card { position: relative; width: var(--cw, 2.9rem); aspect-ratio: .68; border-radius: .4rem; border: 0; padding: 0; background: #fffdf5; color: var(--k, #333); box-shadow: 0 2px 0 rgba(0,0,0,.25), 0 3px 5px rgba(0,0,0,.3); display: grid; place-items: center; flex: none; overflow: hidden; }
    .rk-card::before { content: ''; position: absolute; inset: 22% 14%; border-radius: 50%; background: var(--k, #333); opacity: .14; }
    .rk-card b { position: relative; font: 900 calc(var(--cw, 2.9rem) * .48) var(--display); line-height: 1; }
    .rk-card i, .rk-card u { position: absolute; font: 900 calc(var(--cw, 2.9rem) * .22) var(--display); font-style: normal; text-decoration: none; line-height: 1; }
    .rk-card i { top: 5%; left: 8%; } .rk-card u { bottom: 5%; right: 8%; transform: rotate(180deg); }
    .rk-card.bird { background: linear-gradient(160deg, #3fa7d6, #1d5f86); color: #fff; } .rk-card.bird::before { display: none; }
    .rk-card.bird b { font-size: calc(var(--cw, 2.9rem) * .5); } .rk-card.bird i { left: 50%; transform: translateX(-50%); top: auto; bottom: 5%; font-size: calc(var(--cw, 2.9rem) * .16); }
    .rk-card.back { background: linear-gradient(135deg, #1d5f86, #0d2f45); color: #ffe27a; } .rk-card.back::before { display: none; } .rk-card.back b { font-size: calc(var(--cw, 2.9rem) * .2); }
    .rk-card[data-c] { cursor: pointer; }
    .rk-card.dim { filter: grayscale(.6) brightness(.6); }
    .rk-card.sel { transform: translateY(-14%); box-shadow: 0 0 0 3px #ffe27a, 0 6px 10px rgba(0,0,0,.4); }
    .rk-card.bury { transform: translateY(10%); box-shadow: 0 0 0 3px #ff8a80; opacity: .75; }
    .rk-trump { display: inline-block; background: var(--k); color: #fff; border-radius: 99px; padding: .1rem .7rem; font-weight: 800; text-shadow: 0 1px 0 rgba(0,0,0,.4); }
    .rk-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .rk-note { opacity: .85; margin: 0; }
    .rk-hand { display: flex; flex-wrap: wrap; gap: .25rem; justify-content: center; padding-top: .4rem; }
    .rk-btns { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; align-items: center; }
    .rk-amt { font: 900 1.6rem var(--display); min-width: 3.5rem; }
    .rk-team { display: grid; grid-template-columns: 1fr auto; gap: .4rem; align-items: center; padding: .35rem .6rem; border-radius: 10px; background: rgba(0,0,0,.25); font-weight: 700; text-align: left; }
    .rk-team.won { background: rgba(242,194,48,.3); } .rk-team small { opacity: .8; font-weight: 600; }
    .rk-table { position: relative; flex: 1; border-radius: 50%; background: radial-gradient(ellipse at center, rgba(255,255,255,.08), rgba(0,0,0,.2)); }
    .rk-seat { position: absolute; transform: translate(-50%, -50%); text-align: center; font-weight: 800; padding: .25rem .7rem; border-radius: 10px; background: rgba(0,0,0,.3); white-space: nowrap; }
    .rk-seat small { display: block; font-weight: 600; opacity: .8; font-size: .75em; }
    .rk-seat.now { box-shadow: 0 0 0 3px #ffe27a; } .rk-seat.t0 { border-bottom: 3px solid #79b8ff; } .rk-seat.t1 { border-bottom: 3px solid #ff9f80; }
    .rk-play { position: absolute; transform: translate(-50%, -50%); transition: none; }
    .rk-play.win { filter: drop-shadow(0 0 10px #ffe27a); }
    .rk-tv { display: flex; gap: 1.2rem; height: calc(100vh - 120px); --cw: clamp(3rem, 13vh, 6rem); }
    .rk-tv .rk-side { width: 340px; display: flex; flex-direction: column; gap: .5rem; justify-content: center; text-align: center; }
    .rk-phone { display: flex; flex-direction: column; gap: .45rem; text-align: center; --cw: clamp(2.3rem, 11vw, 3.1rem); }
    .rk-mini { display: flex; gap: .3rem; justify-content: center; --cw: 2.2rem; min-height: 3.4rem; align-items: center; }
    .rk-mini span { display: grid; justify-items: center; font-size: .65rem; gap: .1rem; }
    .rk-pick { display: flex; gap: .3rem; justify-content: center; flex-wrap: wrap; }
    .rk-pick .on { box-shadow: inset 0 0 0 3px var(--gold); }
    .rk-col { border: 0; border-radius: 99px; padding: .45rem .9rem; color: #fff; font-weight: 800; background: var(--k); cursor: pointer; }
    .rk-col.on { box-shadow: 0 0 0 3px #ffe27a; }
  `);
}
