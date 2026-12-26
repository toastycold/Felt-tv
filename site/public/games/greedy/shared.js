// Greedy drawing: dice (in the roller's color), scores, setup.
import { injectStyles, esc } from '../../js/ui.js';
import { COLORS } from './rules.js';

export const colorOf = (s, id) => COLORS[Math.max(0, s.seats.indexOf(id)) % COLORS.length];
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const die = (v, { cls = '', attr = '', d = 0 } = {}) => `<button class="gr-die ${cls}" style="--d:${d}" ${attr}>${Array.from({ length: 9 }, (_, k) => `<i class="${PIPS[v].includes(k) ? 'on' : ''}"></i>`).join('')}</button>`;
export function setupHtml(s, boss) {
  const b = (attr, on, label, sub = '') => `<button class="gr-opt ${on ? 'on' : ''}" ${attr} ${boss ? '' : 'disabled'}><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  return `<div class="gr-setup"><h2>🎲 Greedy</h2><p class="gr-note">Push your luck with six dice. Bank your points before you Farkle!</p>
    <div class="gr-row">${[[2500, 'Quick'], [5000, 'Medium'], [10000, 'The real game']].map(([t, sub]) => b(`data-target="${t}"`, s.target === t, `To ${t.toLocaleString()}`, sub)).join('')}</div>
    <div class="gr-row">${b('data-entry="0"', !s.entry, 'Bank anything', 'No minimum to start')}${b('data-entry="500"', s.entry === 500, 'Need 500 to start', 'Your first bank must be 500+')}</div>
    ${boss ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="gr-note">The host is picking…</p>'}</div>`;
}
export function wireSetup(root, send) {
  root.querySelectorAll('[data-target]').forEach((x) => (x.onclick = () => send('game:set', { target: Number(x.dataset.target) })));
  root.querySelectorAll('[data-entry]').forEach((x) => (x.onclick = () => send('game:set', { entry: Number(x.dataset.entry) })));
  root.querySelector('[data-begin]')?.addEventListener('click', () => send('game:begin'));
}
export function lastLine(s, name) {
  const l = s.last; if (!l) return '';
  if (l.kind === 'farkle') return `${name(l.by)} FARKLED!${l.lost ? ` Lost ${l.lost} points.` : ''}`;
  if (l.kind === 'bank') return `${name(l.by)} banked ${l.pts}.${l.reached ? ' Everyone else gets one last turn!' : ''}`;
  if (l.kind === 'short') return `${name(l.by)} needed 500 to get on the board (had ${l.pts}).`;
  return '';
}
export const SCORING = '1 = 100 · 5 = 50 · three of a kind = 100× (three 1s = 1,000) · four = 1,000 · five = 2,000 · six = 3,000 · 1-6 straight or three pairs = 1,500 · two triples = 2,500';
export { esc };
export function grStyles() {
  injectStyles('greedy', `
    .gr-die { width: var(--ds, 3em); height: var(--ds, 3em); border: 0; padding: .36em; border-radius: .55em; display: inline-grid; grid-template-columns: repeat(3, 1fr); gap: .1em; background: linear-gradient(rgba(255,255,255,.2), rgba(0,0,0,.15)), var(--c, #fffdf6); box-shadow: 0 .22em 0 rgba(0,0,0,.35), 0 .45em .9em rgba(0,0,0,.35); cursor: default; transition: transform .15s; font-size: inherit; }
    .gr-die i { border-radius: 50%; } .gr-die i.on { background: #fff; box-shadow: inset 0 1px 1px rgba(0,0,0,.3); }
    .gr-die[data-i] { cursor: pointer; }
    .gr-die.pick { transform: translateY(-.5em) scale(1.06); box-shadow: 0 0 0 .2em #ffe27a, 0 .45em .9em rgba(0,0,0,.35); }
    .gr-die.dead { opacity: .45; }
    .gr-die.roll { animation: gr-roll .6s cubic-bezier(.2,.9,.3,1.2) both; animation-delay: calc(var(--d) * .06s); }
    @keyframes gr-roll { 0% { transform: translateY(-80%) rotate(-220deg) scale(.6); opacity: 0; } 70% { transform: rotate(12deg); opacity: 1; } }
    .gr-kept .gr-die { --ds: 1.9em; opacity: .9; }
    .gr-tray { display: flex; gap: .55em; justify-content: center; flex-wrap: wrap; min-height: 3.6em; align-items: center; padding: .5em; border-radius: 16px; background: radial-gradient(#1f6b3d, #134a2a); box-shadow: inset 0 0 18px rgba(0,0,0,.5); }
    .gr-kept { display: flex; gap: .3em; justify-content: center; flex-wrap: wrap; min-height: 2.2em; }
    .gr-setup { display: flex; flex-direction: column; gap: .7rem; align-items: center; text-align: center; padding: .5rem; }
    .gr-setup h2 { margin: 0; font: 800 clamp(1.4rem, 4vh, 2.3rem) var(--display); }
    .gr-row { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
    .gr-opt { display: grid; gap: .1rem; padding: .45rem .9rem; border-radius: 14px; border: 2px solid rgba(255,255,255,.3); background: rgba(0,0,0,.25); color: inherit; font: inherit; cursor: pointer; min-width: 7rem; }
    .gr-opt small { opacity: .8; font-size: .75rem; } .gr-opt.on { border-color: var(--gold); background: rgba(242,194,48,.25); } .gr-opt:focus { outline: 3px solid var(--gold); outline-offset: 2px; }
    .gr-note { opacity: .85; margin: 0; }
    .gr-big { font: 800 1.3rem var(--display); color: var(--gold); }
    .gr-turn { font: 800 1.7rem/1.1 var(--display); }
    .gr-seats { display: grid; gap: .35rem; }
    .gr-seat { display: grid; grid-template-columns: 1fr auto; gap: .2rem .6rem; align-items: center; padding: .35rem .7rem; border-radius: 12px; background: rgba(0,0,0,.25); font-weight: 700; text-align: left; }
    .gr-seat.now { box-shadow: inset 0 0 0 3px #ffe27a; } .gr-seat.won { background: rgba(242,194,48,.3); }
    .gr-seat b { color: var(--gold); font: 800 1.3rem var(--display); }
    .gr-bar { grid-column: 1 / -1; height: 6px; border-radius: 3px; background: rgba(0,0,0,.3); overflow: hidden; }
    .gr-bar i { display: block; height: 100%; background: var(--c); }
    .gr-tv { display: flex; gap: 1.4rem; height: calc(100vh - 120px); font-size: clamp(16px, 2.6vh, 28px); }
    .gr-tv .gr-main { flex: 1; display: flex; flex-direction: column; gap: .7em; justify-content: center; text-align: center; }
    .gr-tv .gr-side { width: 330px; display: flex; flex-direction: column; justify-content: center; gap: .6rem; font-size: 1rem; }
    .gr-phone { display: flex; flex-direction: column; gap: .5rem; text-align: center; font-size: 15px; }
    .gr-btns { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
    .gr-score-help { font-size: .72rem; opacity: .75; }
  `);
}
