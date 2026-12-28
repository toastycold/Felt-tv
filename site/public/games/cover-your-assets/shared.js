// Drawing bits for Cover Your Assets: cards, stacks, and styles.
import { injectStyles, esc } from '../../js/ui.js';
import { TYPES, money, setValue, stackValue } from './rules.js';

export function cardHtml(c, { cls = '', attrs = '' } = {}) {
  const t = TYPES[c];
  if (!t) return `<div class="cy-card back ${cls}" ${attrs}></div>`;
  return `<div class="cy-card ${t.wild ? 'wild' : ''} ${cls}" style="--cc:${t.color}" ${attrs}>
    <span class="cy-val">${money(t.value)}</span><img class="cy-ico" src="games/cover-your-assets/art/${c}.webp" alt="" draggable="false"><span class="cy-name">${esc(t.name)}</span></div>`;
}

/** A player's stack, face down except the top pair, and that pair shows only its top card: a Gold or Silver
 *  hidden under a Home looks just like two Homes. */
export const faceOf = (set) => set.cards.find((c) => !TYPES[c].wild) || set.cards[0];
export function stackHtml(stack = [], { small = false, val = '' } = {}) {
  if (!stack.length) return `<div class="cy-stack empty ${small ? 'sm' : ''}"><div class="cy-pile"><i class="slot"></i></div></div>`;
  const under = Math.min(stack.length - 1, 4);
  return `<div class="cy-stack ${small ? 'sm' : ''}"><div class="cy-pile">${Array.from({ length: under }, (_, i) => `<i style="--k:${under - i}"></i>`).join('')}${cardHtml(faceOf(stack[stack.length - 1]), { cls: 'cy-face' })}</div>
    <span class="cy-count">${stack.length} set${stack.length > 1 ? 's' : ''}${val ? `<br><b>${val}</b>` : ''}</span></div>`;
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
    case 'stole': return `${name(l.by)} stole ${name(l.target)}'s ${t}!`;
    case 'defended': return `${name(l.target)} held on to their ${t}!`;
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
    .cy-stack { --w: 4rem; display: flex; align-items: center; gap: .5rem; }
    .cy-pile { position: relative; width: calc(var(--w) + 10px); height: calc(var(--w) / .7 + 10px); flex: none; }
    .cy-pile > i { position: absolute; left: 0; top: 0; width: var(--w); aspect-ratio: .7; border-radius: calc(var(--w) * .12);
      background: repeating-linear-gradient(45deg, #2b5f3a 0 6px, #24502f 6px 12px); box-shadow: inset 0 0 0 2px #e9c46a, 0 2px 0 rgba(0,0,0,.35);
      transform: translate(calc(var(--k) * 2.5px), calc(var(--k) * 2.5px)); }
    .cy-pile > i.slot { background: none; box-shadow: none; border: 2px dashed rgba(255,255,255,.3); transform: none; }
    .cy-pile .cy-face { position: absolute; left: 0; top: 0; --w: inherit; }
    .cy-count { font-size: .8rem; opacity: .85; text-align: left; line-height: 1.2; }
    .cy-count b { font-size: 1rem; color: var(--gold); opacity: 1; }
    .cy-stack.sm { --w: 2.5rem; gap: .3rem; }
    .cy-stack.sm .cy-count { font-size: .7rem; }
    .cy-stack.sm .cy-face .cy-name { display: none; }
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
    .cy-mine { display: flex; align-items: center; justify-content: center; gap: .8rem; background: rgba(0,0,0,.2); border-radius: 14px; padding: .4rem .6rem; }
    .cy-mine b { font: 800 1.3rem var(--display); color: var(--gold); }
    .cy-hand { display: flex; gap: .35rem; justify-content: center; }
    .cy-hand .cy-card { --w: min(21vw, 6rem); cursor: pointer; transition: transform .12s; }
    .cy-hand .cy-card.on { transform: translateY(-10px); box-shadow: inset 0 0 0 calc(var(--w) * .05) var(--cc), 0 0 0 3px var(--gold), 0 6px 10px rgba(0,0,0,.4); }
    .cy-hand .cy-card.dim { opacity: .4; }
    .cy-acts { display: flex; flex-direction: column; gap: .35rem; align-items: center; }
    .cy-acts .btn { width: min(92vw, 22rem); }
    .cy-others { display: flex; gap: .4rem; overflow-x: auto; padding-bottom: .2rem; justify-content: center; flex-wrap: wrap; }
    .cy-o { background: rgba(0,0,0,.2); border-radius: 12px; padding: .3rem .5rem .4rem; font-size: .75rem; display: flex; flex-direction: column; align-items: center; gap: .2rem; }
    .cy-o > b { max-width: 7rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cy-mine .cy-pile.fd-ok, .cy-o.fd-ok { outline: 3px dashed var(--gold); outline-offset: 2px; border-radius: 10px; }
    .cy-o.now { box-shadow: inset 0 0 0 2px var(--gold); }
    .cy-hint { font-size: .85rem; opacity: .85; }
    .cy-disc { display: flex; align-items: center; justify-content: center; gap: .6rem; font-size: .85rem; }
    .cy-disc .cy-card { --w: 3rem; }
  `);
}
