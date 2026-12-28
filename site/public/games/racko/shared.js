// Racko drawing: the rack (ten slots, front at the bottom like the real one), cards, setup.
import { injectStyles, esc } from '../../js/ui.js';

const hue = (v, max) => 210 - Math.round((v / max) * 200);   // blue (low) to red (high)
export const rcard = (v, max, { attr = '', cls = '' } = {}) => v == null ? `<button class="rk-card back ${cls}" ${attr}>RACK-O</button>`
  : `<button class="rk-card ${cls}" style="--h:${hue(v, max)}" ${attr}><b>${v}</b></button>`;

/** Your rack: slot 10 at the top (the back), slot 1 at the bottom (the front), like the real tray. */
export function rackHtml(rack, max, { tap = false, good = 0, pop = -1 } = {}) {
  return `<div class="rk-rack">${rack.map((v, i) => ({ v, i })).reverse().map(({ v, i }) => `<button class="rk-slot ${i < good ? 'good' : ''} ${pop === i ? 'pop' : ''}" data-si="${i}" ${tap ? `data-slot="${i}"` : ''}>
    <span class="rk-label">${(i + 1) * 5}</span><span class="rk-bar" style="--w:${(v / max) * 100}%;--h:${hue(v, max)}"><b>${v}</b></span></button>`).join('')}</div>`;
}
export function setupHtml(s, boss) {
  const b = (n, sub) => `<button class="rk-opt ${s.target === n ? 'on' : ''}" data-target="${n}" ${boss ? '' : 'disabled'}><b>First to ${n}</b><small>${sub}</small></button>`;
  return `<div class="rk-setup"><h2>RACK-O</h2><p class="rk-note">Get your ten cards in order, lowest at the front. 2 to 4 players.</p>
    <div class="rk-row">${b(250, 'Quick')}${b(500, 'The real game')}</div>
    ${boss ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="rk-note">The host is picking…</p>'}</div>`;
}
export function wireSetup(root, send) {
  root.querySelectorAll('[data-target]').forEach((x) => (x.onclick = () => send('game:set', { target: Number(x.dataset.target) })));
  root.querySelector('[data-begin]')?.addEventListener('click', () => send('game:begin'));
}
export function lastLine(s, name) {
  const l = s.last; if (!l) return '';
  if (l.kind === 'draw') return `${name(l.by)} drew from the deck.`;
  if (l.kind === 'take') return `${name(l.by)} took the ${l.v}.`;
  if (l.kind === 'swap') return `${name(l.by)} swapped out a ${l.out} (slot ${(l.slot + 1) * 5}).`;
  if (l.kind === 'toss') return `${name(l.by)} threw away the ${l.v}.`;
  return '';
}
export { esc };
export function rkStyles() {
  injectStyles('racko', `
    .rk-card { width: var(--cw, 4.2rem); aspect-ratio: .68; border-radius: .5rem; border: 0; padding: 0; display: grid; place-items: center; background: linear-gradient(hsl(var(--h) 70% 55%), hsl(var(--h) 70% 42%)); box-shadow: 0 3px 0 rgba(0,0,0,.3), 0 4px 8px rgba(0,0,0,.3); color: #fff; font: 900 calc(var(--cw, 4.2rem) * .42) var(--display); text-shadow: 0 2px 0 rgba(0,0,0,.25); cursor: default; }
    .rk-card.back { background: repeating-linear-gradient(45deg, #1d3557, #1d3557 8px, #243f68 8px, #243f68 16px); font-size: calc(var(--cw, 4.2rem) * .18); letter-spacing: .05em; }
    .rk-card[data-act] { cursor: pointer; } .rk-card.sel { box-shadow: 0 0 0 3px #ffe27a, 0 6px 10px rgba(0,0,0,.4); transform: translateY(-6%); }
    .rk-rack { display: grid; gap: 3px; background: linear-gradient(#8a5a2b, #6b431d); padding: .4rem; border-radius: 12px; box-shadow: inset 0 0 0 3px #4a2c10; }
    .rk-slot { display: grid; grid-template-columns: 2.2rem 1fr; align-items: center; gap: .35rem; border: 0; padding: 0; background: none; color: inherit; font: inherit; cursor: default; }
    .rk-slot[data-slot] { cursor: pointer; }
    .rk-label { font: 800 .75rem system-ui; color: #f2dcb8; text-align: right; }
    .rk-bar { position: relative; height: var(--rh, 1.9rem); border-radius: 6px; background: rgba(0,0,0,.25); overflow: hidden; }
    .rk-bar::before { content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: var(--w); background: linear-gradient(90deg, hsl(var(--h) 70% 42%), hsl(var(--h) 70% 56%)); border-radius: 6px; }
    .rk-bar b { position: relative; display: block; text-align: left; padding-left: .5rem; line-height: var(--rh, 1.9rem); font: 900 1.1rem var(--display); color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.4); }
    .rk-slot.good .rk-label { color: #8ff08f; }
    .rk-slot.good .rk-bar { box-shadow: inset 0 0 0 2px #8ff08f; }
    .rk-slot[data-slot]:hover .rk-bar, .rk-slot[data-slot]:focus .rk-bar { box-shadow: inset 0 0 0 3px #ffe27a; }
    .rk-slot.pop .rk-bar { animation: rk-pop .5s ease-out; } @keyframes rk-pop { from { transform: scaleX(1.06); filter: brightness(1.5); } }
    .rk-setup { display: flex; flex-direction: column; gap: .7rem; align-items: center; text-align: center; padding: .5rem; }
    .rk-setup h2 { margin: 0; font: 900 clamp(1.8rem, 6vh, 3rem) var(--display); color: #ffd23f; letter-spacing: .06em; }
    .rk-row { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; }
    .rk-opt { display: grid; gap: .1rem; padding: .45rem .9rem; border-radius: 14px; border: 2px solid rgba(255,255,255,.3); background: rgba(0,0,0,.25); color: inherit; font: inherit; cursor: pointer; }
    .rk-opt small { opacity: .8; font-size: .75rem; } .rk-opt.on { border-color: var(--gold); background: rgba(242,194,48,.25); } .rk-opt:focus { outline: 3px solid var(--gold); outline-offset: 2px; }
    .rk-note { opacity: .85; margin: 0; }
    .rk-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .rk-piles { display: flex; gap: 1rem; justify-content: center; align-items: center; }
    .rk-piles > div { display: grid; gap: .2rem; justify-items: center; font-size: .75rem; }
    .rk-scores { display: grid; gap: .3rem; }
    .rk-score { display: flex; justify-content: space-between; gap: .6rem; padding: .3rem .7rem; border-radius: 10px; background: rgba(0,0,0,.25); font-weight: 700; }
    .rk-score.now { box-shadow: inset 0 0 0 3px #ffe27a; } .rk-score.won { background: rgba(242,194,48,.3); } .rk-score b { color: var(--gold); }
    .rk-tv { display: flex; gap: 1.4rem; height: calc(100vh - 120px); --cw: clamp(3rem, 12vh, 6.5rem); }
    .rk-tv .rk-main { flex: 1; display: flex; flex-direction: column; gap: 1rem; justify-content: center; align-items: center; text-align: center; }
    .rk-tv .rk-side { width: 320px; display: flex; flex-direction: column; justify-content: center; gap: .6rem; }
    .rk-racks { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: .6rem; width: 100%; --rh: clamp(.9rem, 2.6vh, 1.6rem); }
    .rk-racks h3 { margin: 0 0 .2rem; font-size: .95rem; }
    .rk-phone { display: flex; flex-direction: column; gap: .5rem; text-align: center; --cw: 3.6rem; }
    .rk-btns { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
  `);
}
