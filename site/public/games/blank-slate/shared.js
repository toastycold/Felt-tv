// Blank Slate drawing.
import { injectStyles, esc } from '../../js/ui.js';

export function cueHtml(card, word = '') {
  if (!card) return '';
  const parts = card.p.split('_');
  const blank = word ? `<span class="bs-fill">${esc(word)}</span>` : '<span class="bs-blank"></span>';
  return `<div class="bs-cue">${parts.map((x) => esc(x.trim())).join(blank).replace(/(<span class="bs-(?:fill|blank)">)/, ' $1').replace(/(<\/span>)/, '$1 ')}</div>`;
}
export { esc };
export function bsStyles() {
  injectStyles('blank-slate', `
    .bs-cue { display: inline-flex; gap: .4em; align-items: center; justify-content: center; padding: .5em 1em; border-radius: 14px; background: linear-gradient(#26343d, #1a252c); border: 6px solid #b98a52; color: #fff; font: 900 2rem var(--display); letter-spacing: .04em; text-transform: uppercase; box-shadow: 0 6px 14px rgba(0,0,0,.35); }
    .bs-blank { display: inline-block; width: 3.2em; border-bottom: .12em solid #ffe27a; height: .9em; }
    .bs-fill { color: #ffe27a; border-bottom: .08em solid #ffe27a; }
    .bs-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .bs-note { opacity: .85; margin: 0; }
    .bs-groups { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; }
    .bs-group { min-width: 9rem; padding: .5rem .8rem; border-radius: 12px; background: rgba(0,0,0,.25); display: grid; gap: .25rem; text-align: center; }
    .bs-group b { font: 900 1.3rem var(--display); text-transform: uppercase; }
    .bs-group.p3 { background: rgba(123,224,123,.3); box-shadow: inset 0 0 0 3px #7be07b; } .bs-group.p1 { background: rgba(121,184,255,.25); }
    .bs-group small { opacity: .9; }
    .bs-pts { font-weight: 900; color: var(--gold); }
    .bs-seat { display: grid; grid-template-columns: 1fr auto; gap: .5rem; padding: .3rem .6rem; border-radius: 10px; background: rgba(0,0,0,.25); font-weight: 700; text-align: left; }
    .bs-seat.done { box-shadow: inset 0 0 0 2px #7be07b; } .bs-seat.won { background: rgba(242,194,48,.3); }
    .bs-tv { display: flex; gap: 1.2rem; height: calc(100vh - 120px); }
    .bs-tv .bs-main { flex: 1; display: flex; flex-direction: column; gap: 1rem; justify-content: center; align-items: center; text-align: center; }
    .bs-tv .bs-cue { font-size: clamp(2.4rem, 8vh, 4.6rem); }
    .bs-tv .bs-side { width: 300px; display: flex; flex-direction: column; gap: .4rem; justify-content: center; }
    .bs-phone { display: flex; flex-direction: column; gap: .7rem; text-align: center; align-items: center; }
    .bs-phone .bs-cue { font-size: clamp(1.4rem, 7vw, 2.2rem); }
    .bs-phone input { font: 800 1.4rem var(--display); text-align: center; padding: .6rem; border-radius: 12px; border: 0; width: min(18rem, 90%); text-transform: uppercase; }
    .bs-pick { display: flex; gap: .3rem; justify-content: center; align-items: center; flex-wrap: wrap; }
    .bs-pick .on { box-shadow: inset 0 0 0 3px var(--gold); }
  `);
}
