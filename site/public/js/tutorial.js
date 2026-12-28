// Little animated tutorials for How to play. A game opts in with "tutorial": true in its
// game.config.json and a tutorial.js next to it:
//
//   export const slides = () => [
//     { text: 'Draw a card from the deck.', scene: () => stage(...) },
//     ...
//   ];
//
// A scene is a small stage (16:9) with the game's own cards placed on it in percent, using the helpers
// below. Every animation in a scene plays on a loop (4 s by default) so it keeps showing the move.
import { injectStyles } from './ui.js';

export function tutStyles() {
  injectStyles('felt-tutorial', `
    .tut-stage { position: relative; width: 100%; aspect-ratio: 16 / 10; border-radius: 16px; background: radial-gradient(ellipse at center, #2f7a52, #1d5136); box-shadow: inset 0 0 0 2px rgba(255,255,255,.12), inset 0 0 40px rgba(0,0,0,.35); overflow: hidden; --T: 4s; }
    .tut-at { position: absolute; transform: translate(-50%, -50%); display: flex; gap: 3px; align-items: center; justify-content: center; }
    .tut-label { position: absolute; transform: translate(-50%, -50%); font: 800 1em var(--display, sans-serif); color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.6); white-space: nowrap; }
    .tut-label.small { font-size: .82em; opacity: .85; font-weight: 700; }
    .tut-move { animation: tut-move var(--T) ease-in-out var(--d, 0s) infinite both; }
    @keyframes tut-move { 0%, 18% { left: var(--x1); top: var(--y1); } 48%, 100% { left: var(--x2); top: var(--y2); } }
    .tut-pop { animation: tut-pop var(--T) ease-out var(--d, 0s) infinite both; }
    @keyframes tut-pop { 0%, 30% { opacity: 0; transform: translate(-50%, -50%) scale(.4); } 42% { opacity: 1; transform: translate(-50%, -50%) scale(1.12); } 50%, 92% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 100% { opacity: 0; } }
    .tut-fade { animation: tut-fade var(--T) ease var(--d, 0s) infinite both; }
    @keyframes tut-fade { 0%, 40% { opacity: 1; } 55%, 100% { opacity: 0; } }
    .tut-glow > * { animation: tut-glow var(--T) ease-in-out var(--d, 0s) infinite; }
    @keyframes tut-glow { 0%, 45% { box-shadow: none; } 55%, 90% { box-shadow: 0 0 0 3px #ffe27a, 0 0 18px #ffe27a; } 100% { box-shadow: none; } }
    .tut-hand { position: absolute; font-size: 1.9em; transform: translate(-30%, -10%); animation: tut-tap var(--T) ease-in-out var(--d, 0s) infinite both; filter: drop-shadow(0 3px 3px rgba(0,0,0,.5)); pointer-events: none; z-index: 5; }
    @keyframes tut-tap { 0%, 15% { opacity: 0; left: var(--x1); top: var(--y1); } 25% { opacity: 1; } 45% { left: var(--x2); top: var(--y2); transform: translate(-30%, -10%) scale(1); } 52% { transform: translate(-30%, -10%) scale(.82); } 60%, 85% { left: var(--x2); top: var(--y2); transform: translate(-30%, -10%) scale(1); opacity: 1; } 100% { opacity: 0; left: var(--x2); top: var(--y2); } }
    .tut-x { color: #ff6b6b; font-size: 2.4em; font-weight: 900; text-shadow: 0 2px 4px rgba(0,0,0,.6); }
    .tut-check { color: #7be07b; font-size: 2.4em; font-weight: 900; text-shadow: 0 2px 4px rgba(0,0,0,.6); }
    @media (prefers-reduced-motion: reduce) { .tut-move, .tut-pop, .tut-fade, .tut-hand, .tut-glow > * { animation-duration: 0s; animation-iteration-count: 1; animation-fill-mode: forwards; } }

    .tut { display: flex; flex-direction: column; gap: .7em; }
    .tut-text { font-size: 1.05em; line-height: 1.35; min-height: 2.8em; margin: 0; }
    .tut-nav { display: flex; gap: .5em; align-items: center; justify-content: center; flex-wrap: wrap; }
    .tut-dots { display: flex; gap: .35em; }
    .tut-dots i { width: .6em; height: .6em; border-radius: 50%; background: currentColor; opacity: .25; }
    .tut-dots i.on { opacity: 1; }
    .tut-dots i.on { background: var(--gold, #f2c230); }
    .howto .tut-nav .btn-ghost { color: inherit; border-color: currentColor; opacity: .75; }
    .howto .tut-nav .btn-ghost:disabled { opacity: .25; }
    .howto.tv .tut-stage { width: min(100%, 84vh); margin: 0 auto; }
    .howto.tv .tut-text { font-size: 1.35em; text-align: center; }
  `);
}

const pct = (v) => `${v}%`;
/** A stage with things on it. size is the card width as a share of the stage's width (sizeStages()
 *  turns it into --cw / --tw / --az, which the games' cards use). */
export const stage = (inner, { size = 0.13, style = '' } = {}) => `<div class="tut-stage" data-size="${size}" style="${style}">${inner}</div>`;
export function sizeStages(root) {
  root.querySelectorAll('.tut-stage').forEach((st) => {
    const w = st.clientWidth * Number(st.dataset.size || 0.13);
    for (const v of ['--cw', '--tw', '--az', '--ps', '--ds']) st.style.setProperty(v, `${w}px`);
    st.style.setProperty('--fs', `${w * 0.36}px`);
    st.style.fontSize = `${Math.max(12, st.clientWidth / 26)}px`;
    st.style.setProperty('--k', String(st.clientWidth / 400));
  });
}
/** Something sitting at (x%, y%). */
export const at = (x, y, html, cls = '', d = 0) => `<div class="tut-at ${cls}" style="left:${pct(x)};top:${pct(y)};--d:${d}s">${html}</div>`;
/** Something sliding from one spot to another (looping). */
export const move = (html, [x1, y1], [x2, y2], d = 0, cls = '') => `<div class="tut-at tut-move ${cls}" style="--x1:${pct(x1)};--y1:${pct(y1)};--x2:${pct(x2)};--y2:${pct(y2)};--d:${d}s">${html}</div>`;
/** Something that appears with a pop partway through. */
export const pop = (x, y, html, d = 0) => at(x, y, html, 'tut-pop', d);
/** Something that's there, then disappears. */
export const fade = (x, y, html, d = 0) => at(x, y, html, 'tut-fade', d);
/** Something that lights up partway through. */
export const glow = (x, y, html, d = 0) => at(x, y, html, 'tut-glow', d);
/** A finger that moves to a spot and taps it. */
export const tap = ([x1, y1], [x2, y2], d = 0) => `<div class="tut-hand" style="--x1:${pct(x1)};--y1:${pct(y1)};--x2:${pct(x2)};--y2:${pct(y2)};--d:${d}s">👆</div>`;
/** Words on the stage. */
export const label = (x, y, text, small = false) => `<div class="tut-label ${small ? 'small' : ''}" style="left:${pct(x)};top:${pct(y)}">${text}</div>`;
export const row = (items, gap = 3) => `<span style="display:inline-flex;gap:${gap}px;align-items:center">${items.join('')}</span>`;
export const X = '<span class="tut-x">✕</span>', CHECK = '<span class="tut-check">✓</span>';

/** Pieces with fixed (rem) sizes, scaled with the stage. f = size at a 400px-wide stage. */
export const sz = (html, f = 1) => `<div style="transform:scale(calc(var(--k, 1) * ${f}))">${html}</div>`;
