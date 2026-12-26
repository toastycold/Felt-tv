// Drawing bits for Cover Your Assets: cards, stacks, and styles.
import { injectStyles, esc } from '../../js/ui.js';
import { TYPES, money, setValue, stackValue } from './rules.js';

export function cardHtml(c, { cls = '', attrs = '' } = {}) {
  const t = TYPES[c];
  if (!t) return `<div class="cy-card back ${cls}" ${attrs}></div>`;
  return `<div class="cy-card ${t.wild ? 'wild' : ''} ${cls}" style="--cc:${t.color}" ${attrs}>
    <span class="cy-val">${money(t.value)}</span><img class="cy-ico" src="games/cover-your-assets/art/${c}.webp" alt="" draggable="false"><span class="cy-name">${esc(t.name)}</span></div>`;
}

/** A player's stack: the top set fanned out, the sets under it as a pile. */
export function stackHtml(stack = [], { small = false } = {}) {
  if (!stack.length) return `<div class="cy-stack empty ${small ? 'sm' : ''}"><span>No assets yet</span></div>`;
  const top = stack[stack.length - 1];
  const under = stack.length - 1;
  return `<div class="cy-stack ${small ? 'sm' : ''}">
    ${under ? `<div class="cy-under">${Array.from({ length: Math.min(under, 5) }, (_, i) => `<i style="--k:${i}"></i>`).join('')}<b>+${under}</b></div>` : ''}
    <div class="cy-top">${top.cards.map((c, i) => cardHtml(c, { attrs: `style="--cc:${TYPES[c].color};--i:${i}"` })).join('')}</div>
    <div class="cy-setval">${money(setValue(top))} on top</div></div>`;
}

export function lastLine(s, name) {
  const l = s.last;
  if (!l) return '';
  const t = TYPES[l.type]?.name || '';
  switch (l.kind) {
    case 'pair': return `${name(l.by)} laid down a pair of ${t}.`;
    case 'match': return `${name(l.by)} paired the discard: ${t}.`;
    case 'discard': return `${name(l.by)} threw away ${TYPES[l.card]?.name}.`;
    case 'steal': return `${name(l.by)} is trying to steal ${name(l.target)}'s ${t}!`;
    case 'stole': return `${name(l.by)} stole ${name(l.target)}'s ${t} (${money(l.value)})!`;
    case 'defended': return `${name(l.target)} held on to their ${t} (${money(l.value)})!`;
    default: return '';
  }
}

export function cyStyles() {
  injectStyles('cya', `
    .cy-card { --w: 4.6rem; width: var(--w); aspect-ratio: .7; border-radius: calc(var(--w) * .12); background: linear-gradient(160deg, #fffaf0, #f1e6cf); color: #2b2418;
      box-shadow: inset 0 0 0 calc(var(--w) * .05) var(--cc), 0 3px 0 rgba(0,0,0,.35); display: flex; flex-direction: column; align-items: center; justify-content: space-between;
      padding: calc(var(--w) * .08) calc(var(--w) * .05); flex: none; position: relative; overflow: hidden; }
    .cy-card.wild { background: radial-gradient(circle at 50% 40%, #fff7d6, var(--cc)); }
    .cy-card.back { background: repeating-linear-gradient(45deg, #2b5f3a 0 8px, #24502f 8px 16px); box-shadow: inset 0 0 0 3px #e9c46a, 0 3px 0 rgba(0,0,0,.35); }
    .cy-val { font: 800 calc(var(--w) * .2) var(--display); color: var(--cc); filter: brightness(.8); }
    .cy-card.wild .cy-val { color: #3b2a00; filter: none; }
    .cy-ico { flex: 1; min-height: 0; width: 100%; object-fit: contain; filter: drop-shadow(0 2px 2px rgba(0,0,0,.25)); pointer-events: none; }
    .cy-name { font: 700 calc(var(--w) * .13)/1.05 var(--body, system-ui); text-align: center; }
    .cy-stack { position: relative; display: flex; align-items: flex-end; gap: .5rem; min-height: 7rem; }
    .cy-stack.empty span { opacity: .6; font-size: .9rem; align-self: center; }
    .cy-top { display: flex; }
    .cy-top .cy-card { --w: 4rem; margin-left: -1.7rem; transform: rotate(calc((var(--i) - 1) * 6deg)); }
    .cy-top .cy-card:first-child { margin-left: 0; }
    .cy-under { position: relative; width: 3.2rem; height: 4.6rem; }
    .cy-under i { position: absolute; top: 0; right: 0; bottom: 0; left: 0; border-radius: 6px; background: #f1e6cf; box-shadow: inset 0 0 0 2px #b9a37a; transform: translate(calc(var(--k) * 2px), calc(var(--k) * -2px)) rotate(90deg) scale(.8); }
    .cy-under b { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; font: 800 1.1rem var(--display); color: #3b2a00; }
    .cy-setval { position: absolute; bottom: -1.2rem; right: 0; font-size: .75rem; opacity: .8; }
    .cy-stack.sm .cy-top .cy-card { --w: 2.8rem; margin-left: -1.6rem; }
    .cy-stack.sm .cy-under { width: 2.2rem; height: 3.2rem; }
    .cy-stack.sm { min-height: 4.4rem; }
    .cy-stack.sm .cy-setval { display: none; }
    /* TV */
    .cy { display: grid; grid-template-columns: 1fr 300px; gap: 1rem; height: calc(100vh - 120px); text-align: left; }
    .cy-players { display: grid; grid-template-columns: repeat(var(--cols, 3), 1fr); gap: .8rem; align-content: start; }
    .cy-p { background: rgba(0,0,0,.22); border-radius: 16px; padding: .6rem .8rem 1.4rem; display: flex; flex-direction: column; gap: .4rem; }
    .cy-p.now { box-shadow: inset 0 0 0 3px var(--gold); }
    .cy-p.fight { box-shadow: inset 0 0 0 3px #ff8a80; }
    .cy-p h3 { margin: 0; display: flex; justify-content: space-between; font: 800 1.15rem var(--display); }
    .cy-p h3 span { color: var(--gold); }
    .cy-p small { opacity: .8; }
    .cy-side { display: flex; flex-direction: column; gap: .7rem; }
    .cy-piles { display: flex; gap: 1rem; align-items: flex-end; }
    .cy-piles .cy-card { --w: 5.5rem; }
    .cy-turn { font: 800 1.6rem/1.1 var(--display); }
    .cy-note { opacity: .85; font-size: .95rem; }
    .cy-fight { background: rgba(0,0,0,.35); border-radius: 16px; padding: .7rem; display: flex; flex-direction: column; gap: .4rem; align-items: center; text-align: center; }
    .cy-fight .cy-row { display: flex; justify-content: center; }
    .cy-fight .cy-row .cy-card { --w: 3.4rem; margin-left: -1.6rem; animation: cy-slap .35s cubic-bezier(.2,1.5,.4,1) both; animation-play-state: var(--play, running); }
    .cy-fight .cy-row .cy-card:first-child { margin-left: 0; }
    .cy-fight .cy-row .cy-card.old { animation: none; }
    @keyframes cy-slap { from { transform: translateY(-40px) scale(1.4) rotate(-12deg); opacity: 0; } }
    .cy-tot { display: flex; flex-direction: column; gap: .3rem; }
    .cy-tot div { display: flex; justify-content: space-between; background: rgba(0,0,0,.2); padding: .3rem .6rem; border-radius: 8px; }
    .cy-tot div.won { background: rgba(242,194,48,.3); }
    .cy-bar { height: .4rem; border-radius: 99px; background: rgba(0,0,0,.3); overflow: hidden; }
    .cy-bar i { display: block; height: 100%; background: var(--gold); }
    /* Phone */
    .cy-phone { display: flex; flex-direction: column; gap: .45rem; text-align: center; user-select: none; -webkit-user-select: none; }
    .cy-status { font: 800 1.15rem var(--display); }
    .cy-status.mine { color: var(--gold); }
    .cy-mine { display: flex; align-items: center; justify-content: center; gap: .8rem; background: rgba(0,0,0,.2); border-radius: 14px; padding: .4rem .6rem 1.3rem; }
    .cy-mine b { font: 800 1.3rem var(--display); color: var(--gold); }
    .cy-hand { display: flex; gap: .35rem; justify-content: center; }
    .cy-hand .cy-card { --w: min(21vw, 6rem); cursor: pointer; transition: transform .12s; }
    .cy-hand .cy-card.on { transform: translateY(-10px); box-shadow: inset 0 0 0 calc(var(--w) * .05) var(--cc), 0 0 0 3px var(--gold), 0 6px 10px rgba(0,0,0,.4); }
    .cy-hand .cy-card.dim { opacity: .4; }
    .cy-acts { display: flex; flex-direction: column; gap: .35rem; align-items: center; }
    .cy-acts .btn { width: min(92vw, 22rem); }
    .cy-others { display: flex; gap: .4rem; overflow-x: auto; padding-bottom: .2rem; justify-content: center; flex-wrap: wrap; }
    .cy-o { background: rgba(0,0,0,.2); border-radius: 12px; padding: .3rem .5rem; font-size: .75rem; min-width: 6.5rem; }
    .cy-o.now { box-shadow: inset 0 0 0 2px var(--gold); }
    .cy-hint { font-size: .85rem; opacity: .85; }
    .cy-disc { display: flex; align-items: center; justify-content: center; gap: .6rem; font-size: .85rem; }
    .cy-disc .cy-card { --w: 3rem; }
  `);
}
