// Phase 10 drawing: cards, laid-down groups, the phase list.
import { injectStyles, esc } from '../../js/ui.js';
import { DECK, COLORS, PHASES, phaseName, groupName, orderGroup } from './rules.js';

export function pcard(id, { attr = '', cls = '' } = {}) {
  if (id == null) return `<button class="p10-card back ${cls}" ${attr}><b>PHASE<br>10</b></button>`;
  const c = DECK[id];
  if (c.k === 'w') return `<button class="p10-card wild ${cls}" ${attr}><b>W</b><i>WILD</i></button>`;
  if (c.k === 's') return `<button class="p10-card skip ${cls}" ${attr}><b>⦸</b><i>SKIP</i></button>`;
  return `<button class="p10-card ${cls}" style="--k:${COLORS[c.c]}" ${attr}><b>${c.v}</b><i>${c.v}</i></button>`;
}
/** Sort a hand: by number then color, wilds and skips at the end. */
export function sortHand(hand) {
  const key = (i) => { const c = DECK[i]; return c.k === 'n' ? c.v * 10 + c.c : c.k === 'w' ? 200 : 300; };
  return [...hand].sort((a, b) => key(a) - key(b));
}
export function groupsHtml(s, name, { tap = false, hot = -1 } = {}) {
  if (!s.groups.length) return '<p class="p10-note">Nobody has laid down a phase yet.</p>';
  return `<div class="p10-groups">${s.groups.map((g, k) => `<div class="p10-group ${tap ? 'target' : ''} ${hot === k ? 'hot' : ''}" ${tap ? `data-group="${k}"` : ''}><small>${name(g.owner)} · ${groupName([g.t, g.n])}</small><div class="p10-row">${orderGroup(g.cards, g.t).map((id) => pcard(id)).join('')}</div></div>`).join('')}</div>`;
}
export const PHASE_LIST = PHASES.map((_, i) => `${i + 1}. ${phaseName(i)}`);
export { esc, phaseName };
export function p10Styles() {
  injectStyles('phase-10', `
    .p10-card { position: relative; width: var(--cw, 2.9rem); aspect-ratio: .68; border-radius: .4rem; border: 0; padding: 0; background: #fff; box-shadow: 0 2px 0 rgba(0,0,0,.25), 0 3px 5px rgba(0,0,0,.3); display: grid; place-items: center; cursor: default; flex: none; overflow: hidden; }
    .p10-card::before { content: ''; position: absolute; inset: 9%; border-radius: .3rem; background: var(--k, #333); }
    .p10-card b { position: relative; color: #fff; font: 900 calc(var(--cw, 2.9rem) * .5) var(--display); text-shadow: 0 2px 0 rgba(0,0,0,.25); line-height: 1; text-align: center; }
    .p10-card i { position: absolute; top: 2%; left: 6%; font: 800 calc(var(--cw, 2.9rem) * .18) system-ui; font-style: normal; color: var(--k, #333); }
    .p10-card.wild::before { background: conic-gradient(#e53935 0 25%, #1e88e5 0 50%, #43a047 0 75%, #fdd835 0); }
    .p10-card.wild i, .p10-card.skip i { left: 50%; transform: translateX(-50%); top: auto; bottom: 1%; color: #222; font-size: calc(var(--cw, 2.9rem) * .14); }
    .p10-card.skip::before { background: #263238; }
    .p10-card.back { background: #111; } .p10-card.back::before { background: linear-gradient(135deg, #e53935, #1e88e5); } .p10-card.back b { font-size: calc(var(--cw, 2.9rem) * .2); }
    .p10-card[data-c], .p10-card[data-from] { cursor: pointer; }
    .p10-card.sel { transform: translateY(-14%); box-shadow: 0 0 0 3px #ffe27a, 0 6px 10px rgba(0,0,0,.4); }
    .p10-card.g1 { box-shadow: 0 0 0 3px #7be07b; transform: translateY(-8%); } .p10-card.g2 { box-shadow: 0 0 0 3px #79b8ff; transform: translateY(-8%); }
    .p10-row { display: flex; gap: 2px; flex-wrap: wrap; justify-content: center; }
    .p10-groups { display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: .4rem; }
    .p10-group { background: rgba(0,0,0,.22); border-radius: 10px; padding: .3rem; display: grid; gap: .2rem; --cw: 1.7rem; text-align: center; }
    .p10-group small { font-size: .7rem; opacity: .85; }
    .p10-group.target { box-shadow: inset 0 0 0 2px rgba(255,226,122,.8); cursor: pointer; }
    .p10-group.hot { animation: p10-pop .5s ease-out; } @keyframes p10-pop { from { background: rgba(255,226,122,.35); } }
    .p10-note { opacity: .85; margin: 0; }
    .p10-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .p10-hand { display: flex; flex-wrap: wrap; gap: .3rem; justify-content: center; padding-top: .4rem; }
    .p10-btns { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; }
    .p10-btns .btn { padding: .45rem .8rem; }
    .p10-seat { display: grid; grid-template-columns: 1fr auto auto; gap: .5rem; align-items: center; padding: .3rem .6rem; border-radius: 10px; background: rgba(0,0,0,.25); font-weight: 700; text-align: left; }
    .p10-seat.now { box-shadow: inset 0 0 0 3px #ffe27a; } .p10-seat.won { background: rgba(242,194,48,.3); }
    .p10-seat .ph { background: #1e88e5; color: #fff; border-radius: 99px; padding: .05rem .5rem; font-size: .8rem; } .p10-seat .ph.made { background: #43a047; }
    .p10-seat small { opacity: .8; font-weight: 600; }
    .p10-piles { display: flex; gap: .8rem; justify-content: center; align-items: center; }
    .p10-piles > div { display: grid; justify-items: center; gap: .15rem; font-size: .72rem; }
    .p10-tv { display: flex; gap: 1.2rem; height: calc(100vh - 120px); --cw: clamp(2.6rem, 9vh, 4.6rem); }
    .p10-tv .p10-main { flex: 1; display: flex; flex-direction: column; gap: .7rem; min-width: 0; }
    .p10-tv .p10-groups { grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); }
    .p10-tv .p10-group { --cw: clamp(1.6rem, 4.4vh, 2.4rem); }
    .p10-tv .p10-side { width: 340px; display: flex; flex-direction: column; gap: .45rem; justify-content: center; }
    .p10-phone { display: flex; flex-direction: column; gap: .45rem; text-align: center; --cw: clamp(2.4rem, 12vw, 3.2rem); }
    .p10-goal { background: rgba(0,0,0,.25); border-radius: 10px; padding: .3rem .6rem; font-weight: 800; }
    .p10-list { display: grid; grid-template-rows: repeat(5, auto); grid-auto-flow: column; gap: .15rem 2.2rem; font-size: .85rem; text-align: left; margin: .3rem auto; padding-left: 1.6rem; }
    .p10-pick { display: flex; gap: .3rem; justify-content: center; flex-wrap: wrap; align-items: center; font-size: .85rem; }
    .p10-pick .on { box-shadow: inset 0 0 0 3px var(--gold); }
  `);
}
