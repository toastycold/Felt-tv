// Mastermind drawing: pegs, the little black/white feedback pegs, setup screen.
import { injectStyles, esc } from '../../js/ui.js';
import { PEGS } from './rules.js';

export const peg = (c, cls = '') => `<span class="mm-peg ${cls}" style="--p:${c == null || c < 0 ? 'transparent' : PEGS[c]}"></span>`;
export function fbHtml(fb, len) {
  const marks = [...Array(fb[0]).fill('b'), ...Array(fb[1]).fill('w')];
  while (marks.length < len) marks.push('');
  return `<span class="mm-fb" style="--k:${Math.ceil(len / 2)}">${marks.map((m) => `<i class="${m}"></i>`).join('')}</span>`;
}
export function setupHtml(s, boss) {
  const b = (attr, on, label, sub = '') => `<button class="mm-opt ${on ? 'on' : ''}" ${attr} ${boss ? '' : 'disabled'}><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  return `<div class="mm-setup"><h2>🔴🟡🟢 Mastermind</h2><p class="mm-note">Everyone cracks the same secret code at once. Fewest guesses wins.</p>
    <div class="mm-row">${b('data-len="4"', s.len === 4, '4 pegs')}${b('data-len="5"', s.len === 5, '5 pegs', 'Harder')}</div>
    <div class="mm-row">${b('data-colors="6"', s.colors === 6, '6 colors')}${b('data-colors="8"', s.colors === 8, '8 colors', 'Harder')}</div>
    <div class="mm-row">${b('data-dupes="1"', s.dupes, 'Repeats allowed', 'A color can show up twice')}${b('data-dupes="0"', !s.dupes, 'No repeats', 'Easier')}</div>
    <div class="mm-row">${[1, 3, 5].map((n) => b(`data-rounds="${n}"`, s.rounds === n, `${n} round${n > 1 ? 's' : ''}`)).join('')}</div>
    ${boss ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="mm-note">The host is picking…</p>'}</div>`;
}
export function wireSetup(root, send) {
  root.querySelectorAll('[data-len]').forEach((x) => (x.onclick = () => send('game:set', { len: Number(x.dataset.len) })));
  root.querySelectorAll('[data-colors]').forEach((x) => (x.onclick = () => send('game:set', { colors: Number(x.dataset.colors) })));
  root.querySelectorAll('[data-dupes]').forEach((x) => (x.onclick = () => send('game:set', { dupes: x.dataset.dupes === '1' })));
  root.querySelectorAll('[data-rounds]').forEach((x) => (x.onclick = () => send('game:set', { rounds: Number(x.dataset.rounds) })));
  root.querySelector('[data-begin]')?.addEventListener('click', () => send('game:begin'));
}
export function scoresHtml(s, name) {
  const ids = [...s.seats].sort((a, b) => s.totals[a] - s.totals[b]);
  return `<div class="mm-scores">${ids.map((id) => `<div class="mm-score ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)} <small>${s.done?.[id]?.solved ? `cracked it in ${s.done[id].n}` : 'didn\'t crack it'} (+${s.roundPts[id]})</small></span><b>${s.totals[id]}</b></div>`).join('')}</div>`;
}
export { esc };
export function mmStyles() {
  injectStyles('mastermind', `
    .mm-peg { display: inline-block; width: var(--ps, 1.6rem); height: var(--ps, 1.6rem); border-radius: 50%; background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.55), transparent 45%), var(--p); box-shadow: inset 0 -2px 3px rgba(0,0,0,.35), 0 2px 3px rgba(0,0,0,.35); flex: none; }
    .mm-peg.hole { background: rgba(0,0,0,.35); box-shadow: inset 0 2px 4px rgba(0,0,0,.6); }
    .mm-fb { display: inline-grid; grid-template-columns: repeat(var(--k), auto); gap: 2px; vertical-align: middle; }
    .mm-fb i { width: var(--fs, .55rem); height: var(--fs, .55rem); border-radius: 50%; background: rgba(0,0,0,.35); }
    .mm-fb i.b { background: #111; box-shadow: 0 0 0 1px rgba(255,255,255,.4); } .mm-fb i.w { background: #fff; }
    .mm-setup { display: flex; flex-direction: column; gap: .6rem; align-items: center; text-align: center; padding: .5rem; }
    .mm-setup h2 { margin: 0; font: 800 clamp(1.4rem, 4vh, 2.3rem) var(--display); }
    .mm-row { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
    .mm-opt { display: grid; gap: .1rem; padding: .45rem .9rem; border-radius: 14px; border: 2px solid rgba(255,255,255,.3); background: rgba(0,0,0,.25); color: inherit; font: inherit; cursor: pointer; min-width: 7rem; }
    .mm-opt small { opacity: .8; font-size: .75rem; } .mm-opt.on { border-color: var(--gold); background: rgba(242,194,48,.25); }
    .mm-opt:focus { outline: 3px solid var(--gold); outline-offset: 2px; }
    .mm-note { opacity: .85; margin: 0; }
    .mm-scores { display: grid; gap: .3rem; }
    .mm-score { display: flex; justify-content: space-between; gap: .6rem; padding: .3rem .7rem; border-radius: 10px; background: rgba(0,0,0,.25); font-weight: 700; text-align: left; }
    .mm-score small { opacity: .8; font-weight: 600; } .mm-score.won { background: rgba(242,194,48,.3); } .mm-score b { color: var(--gold); }
    /* TV */
    .mm-tv { display: flex; gap: 1.2rem; height: calc(100vh - 120px); }
    .mm-boards { flex: 1; display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: .6rem; align-content: start; }
    .mm-board { background: linear-gradient(#7a4b25, #5a3518); border-radius: 14px; padding: .5rem; display: grid; gap: 3px; box-shadow: inset 0 0 0 3px #3e2410; }
    .mm-board.done { box-shadow: inset 0 0 0 3px var(--gold); }
    .mm-board h3 { margin: 0 0 .2rem; font-size: 1rem; display: flex; justify-content: space-between; }
    .mm-line { display: flex; align-items: center; gap: .35rem; justify-content: space-between; background: rgba(0,0,0,.18); border-radius: 8px; padding: 2px 6px; min-height: 1.3rem; }
    .mm-line .pegs { display: flex; gap: 3px; }
    .mm-side { width: 320px; display: flex; flex-direction: column; gap: .7rem; justify-content: center; text-align: center; }
    .mm-turn { font: 800 1.6rem/1.1 var(--display); }
    .mm-secret { display: flex; gap: .4rem; justify-content: center; padding: .6rem; border-radius: 14px; background: #3e2410; }
    /* Phone */
    .mm-phone { display: flex; flex-direction: column; gap: .45rem; text-align: center; }
    .mm-hist { display: grid; gap: 4px; background: linear-gradient(#7a4b25, #5a3518); border-radius: 14px; padding: .45rem; box-shadow: inset 0 0 0 3px #3e2410; }
    .mm-hist .mm-line { --ps: 1.35rem; --fs: .6rem; }
    .mm-build { display: flex; gap: .5rem; justify-content: center; align-items: center; padding: .4rem; border-radius: 14px; background: rgba(0,0,0,.25); }
    .mm-build button { border: 0; padding: 0; background: none; cursor: pointer; --ps: 2.6rem; }
    .mm-build button.next .mm-peg { box-shadow: 0 0 0 3px #ffe27a, inset 0 2px 4px rgba(0,0,0,.6); }
    .mm-pal { display: flex; gap: .45rem; justify-content: center; flex-wrap: wrap; }
    .mm-pal button { border: 0; padding: 0; background: none; cursor: pointer; --ps: 2.5rem; }
    .mm-pal button[disabled] { opacity: .3; }
    .mm-pal button.full { opacity: .75; }
    .mm-pal.fd-ok { outline: 2px dashed rgba(255,255,255,.4); outline-offset: 4px; border-radius: 12px; }
    .mm-build button.fd-ok .mm-peg { box-shadow: 0 0 0 2px rgba(255,226,122,.6), inset 0 2px 4px rgba(0,0,0,.6); }
    .mm-build button.fd-over .mm-peg { box-shadow: 0 0 0 4px #ffe27a; }
    .mm-key { display: flex; gap: 1rem; justify-content: center; font-size: .8rem; opacity: .9; }
    .mm-key span { display: inline-flex; align-items: center; gap: .3rem; }
    .mm-key i { width: .7rem; height: .7rem; border-radius: 50%; } .mm-key i.b { background: #111; box-shadow: 0 0 0 1px rgba(255,255,255,.5); } .mm-key i.w { background: #fff; }
    .mm-pal button, .mm-build button { touch-action: none; }
    .mm-btns { display: flex; gap: .5rem; justify-content: center; }
    .mm-big { font: 800 1.15rem var(--display); }
  `);
}
