// Shut the Box drawing: a wooden box with a row of tiles per player, and the dice.
import { injectStyles, esc } from '../../js/ui.js';
import { COLORS } from './rules.js';

export const colorOf = (s, id) => COLORS[Math.max(0, s.seats.indexOf(id)) % COLORS.length];

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export function diceHtml(dice, rolling, color = '') {
  if (!dice?.length) return '<div class="sb-dice empty"></div>';
  return `<div class="sb-dice ${color ? 'tinted' : ''}" ${color ? `style="--c:${color}"` : ''}>${dice.map((v, i) => `<div class="sb-die ${rolling ? 'roll' : ''}" style="--d:${i}">${Array.from({ length: 9 }, (_, k) => `<i class="${PIPS[v].includes(k) ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div>`;
}

/** One player's row of tiles. pick: selected tiles; anim: tiles that just got shut (animate only those). */
export function rowHtml(s, id, { pick = [], tap = false, anim = [], cols = 0 } = {}) {
  const open = s.open?.[id] || [];
  return `<div class="sb-row" style="--c:${colorOf(s, id)};--n:${cols || s.top};--all:${s.top}">${Array.from({ length: s.top }, (_, i) => {
    const t = i + 1, up = open.includes(t);
    return `<button class="sb-tile ${up ? '' : 'down'} ${pick.includes(t) ? 'pick' : ''} ${anim.includes(t) ? 'flip' : ''}" ${tap && up ? `data-t="${t}"` : 'tabindex="-1"'}><span>${t}</span></button>`;
  }).join('')}</div>`;
}

/** The start screen: rounds and tiles. */
export function setupHtml(s, boss) {
  const b = (attr, on, label, sub) => `<button class="sb-opt ${on ? 'on' : ''}" ${attr} ${boss ? '' : 'disabled'}><b>${label}</b><small>${sub}</small></button>`;
  return `<div class="sb-setup"><h2>🎲 Shut the Box</h2>
    <div class="sb-tally"><button class="sb-opt sb-step" data-round="-1" ${boss && s.rounds > 1 ? '' : 'disabled'} aria-label="One less round">−</button><div class="sb-opt on sb-count"><b>${s.rounds}</b><small>round${s.rounds > 1 ? 's' : ''}</small></div><button class="sb-opt sb-step" data-round="1" ${boss && s.rounds < 20 ? '' : 'disabled'} aria-label="One more round">+</button></div>
    <div class="sb-optrow">${[[9, 'The classic, quickest'], [10, '2 dice'], [12, 'Like the big box'], [15, 'Rolls 3 dice!']].map(([n, sub]) => b(`data-top="${n}"`, s.top === n, `Tiles 1–${n}`, sub)).join('')}</div>
    ${boss ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="sb-note">The host is picking…</p>'}</div>`;
}
export function wireSetup(root, send) {
  root.querySelectorAll('[data-round]').forEach((x) => (x.onclick = () => send('game:set', { rounds: Number(x.dataset.round) > 0 ? 'add' : 'less' })));
  root.querySelectorAll('[data-top]').forEach((x) => (x.onclick = () => send('game:set', { top: Number(x.dataset.top) })));
  root.querySelector('[data-begin]')?.addEventListener('click', () => send('game:begin'));
}

export function lastLine(s, name) {
  const l = s.last; if (!l) return '';
  if (l.kind === 'roll') return `${name(l.by)} rolled ${l.dice.join(' + ')}${l.dice.length > 1 ? ` = ${l.dice.reduce((a, b) => a + b, 0)}` : ''}.${s.stuck ? ' No way to make it!' : ''}`;
  if (l.kind === 'shut-tiles') return `${name(l.by)} shut ${l.tiles.join(' + ')}.${l.again ? ' Doubles: roll again!' : ''}`;
  if (l.kind === 'shut') return `${name(l.by)} SHUT THE BOX! 🎉 Zero points.`;
  if (l.kind === 'stuck') return `${name(l.by)} is stuck with ${l.pts} point${l.pts === 1 ? '' : 's'}.`;
  return '';
}
export { esc };

export function sbStyles() {
  injectStyles('shut-the-box', `
    .sb-box { background: linear-gradient(#b9853f, #94632a); border-radius: 18px; padding: clamp(.4rem, 1.6vh, 1rem); box-shadow: inset 0 0 0 4px #6e4519, 0 10px 30px rgba(0,0,0,.35); }
    .sb-felt { background: radial-gradient(#1f6b3d, #134a2a); border-radius: 12px; box-shadow: inset 0 0 18px rgba(0,0,0,.5); display: grid; place-items: center; }
    .sb-row { display: grid; grid-template-columns: repeat(var(--n, 12), minmax(0, 1fr)); gap: clamp(2px, .4vw, 5px); background: #6e4519; padding: clamp(3px, .6vh, 6px); border-radius: 8px; }
    .sb-tile { position: relative; aspect-ratio: .62; border: 0; border-radius: 4px; padding: 0; cursor: default; background: linear-gradient(rgba(255,255,255,.14), rgba(0,0,0,.2)), var(--c); box-shadow: 0 3px 0 rgba(0,0,0,.4); color: #fff; font: 800 clamp(.8rem, 2.6vh, 1.6rem) var(--display, system-ui); transform-origin: 50% 100%; transition: transform .25s; }
    .sb-tile span { text-shadow: 0 1px 2px rgba(0,0,0,.4); }
    .sb-tile[data-t] { cursor: pointer; }
    .sb-tile.down { transform: perspective(300px) rotateX(78deg); filter: brightness(.55); box-shadow: none; }
    .sb-tile.down span { opacity: 0; }
    .sb-tile.flip { animation: sb-flip .45s ease-in both; }
    @keyframes sb-flip { from { transform: none; filter: none; } }
    .sb-tile.pick { transform: perspective(300px) rotateX(78deg); filter: brightness(.7); box-shadow: none; }
    .sb-tile.pick span { opacity: .25; }
    .sb-tile.nope { animation: sb-nope .3s; } @keyframes sb-nope { 25% { translate: -4px 0; } 75% { translate: 4px 0; } }
    .sb-tally { display: flex; gap: .5rem; justify-content: center; align-items: stretch; }
    .sb-tally .sb-count { min-width: 6rem; text-align: center; cursor: default; } .sb-tally .sb-count b { font-size: 1.8rem; line-height: 1; }
    .sb-tally .sb-step { min-width: 3.4rem; font: 800 2rem/1 var(--display, system-ui); display: grid; place-items: center; }
    .sb-tally .sb-step:disabled { opacity: .35; cursor: default; }
    .sb-tile:focus-visible { outline: 3px solid #ffe27a; }
    .sb-dice { display: flex; gap: .6em; justify-content: center; min-height: 3.2em; font-size: clamp(14px, 2.4vh, 26px); }
    .sb-die { width: 3em; height: 3em; background: #fffdf6; border-radius: .55em; display: grid; grid-template-columns: repeat(3, 1fr); padding: .38em; gap: .12em; box-shadow: 0 .25em 0 #c9c2ad, 0 .5em 1em rgba(0,0,0,.35); }
    .sb-die i { border-radius: 50%; } .sb-die i.on { background: #222; }
    /* Dice in the roller's tile color, with white pips. */
    .sb-dice.tinted .sb-die { background: linear-gradient(rgba(255,255,255,.18), rgba(0,0,0,.15)), var(--c); box-shadow: 0 .25em 0 rgba(0,0,0,.35), 0 .5em 1em rgba(0,0,0,.35); }
    .sb-dice.tinted .sb-die i.on { background: #fff; box-shadow: inset 0 1px 1px rgba(0,0,0,.3); }
    .sb-die.roll { animation: sb-roll .6s cubic-bezier(.2,.9,.3,1.2) both; animation-delay: calc(var(--d) * .08s); }
    @keyframes sb-roll { 0% { transform: translateY(-60%) rotate(-200deg) scale(.6); opacity: 0; } 70% { transform: rotate(15deg); opacity: 1; } }
    .sb-name { font-weight: 800; display: flex; justify-content: space-between; gap: .5rem; align-items: baseline; }
    .sb-name small { opacity: .8; font-weight: 700; }
    .sb-seat { display: grid; gap: .2rem; padding: .25rem .4rem; border-radius: 12px; }
    .sb-seat.now { background: rgba(255,226,122,.18); box-shadow: inset 0 0 0 3px #ffe27a; }
    .sb-seat.out { opacity: .75; }
    .sb-note { opacity: .85; }
    .sb-setup { display: flex; flex-direction: column; gap: .7rem; align-items: center; text-align: center; padding: .5rem; }
    .sb-setup h2 { margin: 0; font: 800 clamp(1.4rem, 4vh, 2.3rem) var(--display); }
    .sb-optrow { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
    .sb-opt { display: grid; gap: .1rem; padding: .5rem .9rem; border-radius: 14px; border: 2px solid rgba(255,255,255,.3); background: rgba(0,0,0,.25); color: inherit; font: inherit; cursor: pointer; min-width: 8rem; }
    .sb-opt small { opacity: .8; font-size: .78rem; } .sb-opt.on { border-color: var(--gold); background: rgba(242,194,48,.25); }
    .sb-opt:focus-visible, .sb-opt:focus { outline: 3px solid var(--gold); outline-offset: 2px; }
    .sb-scores { display: grid; gap: .3rem; }
    .sb-score { display: flex; justify-content: space-between; gap: .6rem; padding: .3rem .7rem; border-radius: 10px; background: rgba(0,0,0,.25); font-weight: 700; }
    .sb-score.won { background: rgba(242,194,48,.3); }
    .sb-score b { color: var(--gold); }
  `);
}
injectStyles('shut-the-box-tv', `
  .sb-tv { display: flex; gap: 1.2rem; height: calc(100vh - 120px); align-items: stretch; }
  .sb-tv .sb-box { flex: 1; min-width: 0; display: flex; }
  .sb-rows { flex: 1; display: grid; grid-template-rows: repeat(var(--rows), minmax(0, 1fr)); gap: .3rem; background: radial-gradient(#1f6b3d, #134a2a); border-radius: 12px; padding: .5rem 1rem; box-shadow: inset 0 0 18px rgba(0,0,0,.5); }
  .sb-tv .sb-seat { min-height: 0; grid-template-rows: auto minmax(0, 1fr); }
  .sb-tv .sb-row { height: 100%; min-height: 0; max-width: calc((100vh - 220px) / var(--rows) * 7); }
  .sb-tv .sb-tile { aspect-ratio: auto; height: 100%; font-size: clamp(.8rem, calc((100vh - 200px) / var(--rows) / 3), 2.2rem); }
  .sb-side { width: 320px; display: flex; flex-direction: column; gap: .7rem; text-align: center; justify-content: center; }
  .sb-turn { font: 800 1.7rem/1.1 var(--display); }
  .sb-big { font: 800 1.3rem var(--display); color: var(--gold); }
`);
injectStyles('shut-the-box-phone', `
  .sb-phone { display: flex; flex-direction: column; gap: .5rem; text-align: center; padding-bottom: .5rem; }
  .sb-phone .sb-turn { font: 800 1.25rem var(--display); }
  .sb-phone .sb-turn.mine { color: var(--gold); }
  .sb-mine { background: linear-gradient(#b9853f, #94632a); border-radius: 14px; padding: .4rem; box-shadow: inset 0 0 0 3px #6e4519; }
  .sb-mine.now { box-shadow: inset 0 0 0 3px #6e4519, 0 0 0 3px #ffe27a; }
  .sb-mine .sb-name { color: #fff8e6; padding: 0 .3rem .25rem; }
  .sb-mine .sb-tile { font-size: clamp(1rem, 4.6vw, 1.7rem); }
  .sb-btns { display: flex; gap: .5rem; justify-content: center; align-items: center; flex-wrap: wrap; min-height: 3rem; }
  .sb-sum { font: 800 1.15rem var(--display); width: 100%; } .sb-sum.ok { color: #7be07b; } .sb-sum.bad { color: #ff8a7a; }
  .sb-others { display: grid; gap: .3rem; }
  .sb-seat.mini .sb-name { font-size: .8rem; } .sb-seat.mini .sb-tile { font-size: .7rem; }
  .sb-seat.mini .sb-row { padding: 2px; gap: 2px; }
  /* Sideways phone: your whole row in one line, everyone else beside it. */
  @media (orientation: landscape) and (max-height: 600px) {
    .sb-phone { display: grid; grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr); padding: 0 .4rem 0 3.2rem; width: 100vw; box-sizing: border-box; margin-left: calc(50% - 50vw); position: relative; grid-template-areas: "turn others" "dice others" "mine others" "btns others" "note others"; gap: .35rem .8rem; align-content: start; }
    .sb-phone > .sb-turn { grid-area: turn; font-size: 1.05rem; } .sb-phone > .sb-dice { grid-area: dice; font-size: 12px; min-height: 2.6em; }
    .sb-phone > .sb-mine { grid-area: mine; } .sb-phone > .sb-btns { grid-area: btns; min-height: 2.4rem; } .sb-phone > .sb-note { grid-area: note; margin: 0; font-size: .8rem; }
    .sb-phone > .sb-others { grid-area: others; align-content: start; }
    .sb-mine .sb-row { grid-template-columns: repeat(var(--all), minmax(0, 1fr)) !important; gap: 3px; }
    .sb-mine .sb-tile { font-size: clamp(.8rem, 2.4vw, 1.5rem); aspect-ratio: .62; }
    .sb-phone .btn-big { padding: .45rem 1rem; font-size: 1rem; }
    .sb-seat.mini .sb-tile { font-size: .6rem; }
  }
`);
