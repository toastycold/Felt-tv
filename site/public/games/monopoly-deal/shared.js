// Monopoly Deal cards drawn in HTML, shared by the TV and the phones.
import { injectStyles, esc } from '../../js/ui.js';
import { COLORS, ACTIONS, setSize } from './cards.js';
import { rentOf, isComplete, bankTotal } from './engine.js';

const fill = (c) => COLORS[c]?.fill || '#999';
const RAINBOW = 'linear-gradient(90deg,#8a5a3b,#9fd4f0,#d9529c,#f08a24,#d8342c,#f3d23a,#2f9a4e,#22489c,#2b2b2b)';
const split = (a, b) => `linear-gradient(90deg, ${fill(a)} 0 50%, ${fill(b)} 50% 100%)`;

/** One card. size: '' (normal) | 'sm' (on the table) | 'xs' (tiny). */
export function cardHtml(c, { attrs = '', cls = '' } = {}) {
  const v = c.value ? `<span class="md-v">$${c.value}M</span>` : '';
  if (c.type === 'money') return `<div class="md-card money ${cls}" ${attrs}><span class="md-big">$${c.value}M</span>${v}</div>`;
  if (c.type === 'property' || c.type === 'wild') {
    const band = c.type === 'property' ? fill(c.color) : c.colors === 'any' ? RAINBOW : split(...c.colors);
    const color = c.color || (Array.isArray(c.colors) ? c.colors[0] : '');
    const ladder = color ? COLORS[color].rent.map((r, i) => `<li>${i + 1}${i === COLORS[color].rent.length - 1 ? ' (full)' : ''}<b>$${r}M</b></li>`).join('') : '';
    const title = c.type === 'property' ? esc(c.name) : c.colors === 'any' ? 'Wild: any color' : `Wild: ${COLORS[c.colors[0]].name} / ${COLORS[c.colors[1]].name}`;
    return `<div class="md-card prop ${cls}" ${attrs}><div class="md-band" style="background:${band}"><span>${title}</span></div>
      ${c.type === 'wild' && c.color ? `<div class="md-now" style="background:${fill(c.color)}">now ${COLORS[c.color].name}</div>` : ''}
      <ul class="md-ladder">${ladder}</ul>${v}</div>`;
  }
  if (c.type === 'rent') {
    const disc = c.colors === 'any' ? RAINBOW.replace('90deg', 'conic-gradient(') : split(...c.colors);
    return `<div class="md-card rent ${cls}" ${attrs}><div class="md-disc" style="background:${c.colors === 'any' ? 'conic-gradient(#8a5a3b,#9fd4f0,#d9529c,#f08a24,#d8342c,#f3d23a,#2f9a4e,#22489c,#2b2b2b,#8a5a3b)' : disc}"><span>RENT</span></div>
      <small>${c.colors === 'any' ? 'Any color, one player' : `${COLORS[c.colors[0]].name} or ${COLORS[c.colors[1]].name}, everyone`}</small>${v}</div>`;
  }
  const a = ACTIONS[c.action];
  return `<div class="md-card action ${c.action} ${cls}" ${attrs}><span class="md-act">${esc(a.name)}</span><small>${esc(a.text)}</small>${v}</div>`;
}

/** A player's table: bank total and property sets. `tap(card, set)` returns extra attributes for tappable cards. */
export function tableHtml(pl, { tap = () => '', setTap = () => '', compact = false } = {}) {
  const sets = pl.sets.map((set) => {
    const full = isComplete(set);
    return `<div class="md-set ${full ? 'full' : ''}" style="--c:${fill(set.color)}" ${setTap(set)}>
      <div class="md-set-head"><span>${COLORS[set.color].name}</span><span>${set.cards.length}/${setSize(set.color)}${full ? ' ✓' : ''}</span></div>
      <div class="md-set-cards">${set.cards.map((c) => cardHtml(c, { cls: 'sm', attrs: tap(c, set) })).join('')}
        ${set.house ? cardHtml(set.house, { cls: 'sm', attrs: tap(set.house, set) }) : ''}${set.hotel ? cardHtml(set.hotel, { cls: 'sm', attrs: tap(set.hotel, set) }) : ''}</div>
      <div class="md-set-rent">Rent $${rentOf(set)}M</div></div>`;
  }).join('');
  return `<div class="md-table ${compact ? 'compact' : ''}">${sets || '<span class="muted small">No properties yet</span>'}</div>`;
}

export const bankLine = (pl) => `<span class="md-bank">🏦 $${bankTotal(pl)}M</span>`;

export function dealStyles() {
  injectStyles('monopoly-deal', `
    .md-card { position: relative; width: 6.2rem; aspect-ratio: 5 / 7; border-radius: 9px; background: #fbf8ef; color: #1d1d1d; border: 3px solid #fff;
      box-shadow: 0 3px 0 rgba(0,0,0,.3); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; overflow: hidden; flex: none; }
    .md-card .md-v { position: absolute; top: .2rem; left: .25rem; font: 800 .68rem var(--display); background: #fff; border: 1.5px solid #333; border-radius: 99px; padding: 0 .25rem; }
    .md-card.money { background: radial-gradient(circle, #f3f8e9, #d6e8c4); }
    .md-card.money .md-big { font: 800 1.7rem var(--display); color: #2c5a22; }
    .md-card.prop { justify-content: flex-start; }
    .md-band { width: 100%; min-height: 32%; display: grid; place-items: center; padding: .2rem; color: #fff; font: 800 .66rem/1.1 var(--display); text-shadow: 0 1px 2px rgba(0,0,0,.7); }
    .md-now { font: 700 .55rem var(--body); color: #fff; border-radius: 99px; padding: 0 .35rem; margin-top: .15rem; text-shadow: 0 1px 2px rgba(0,0,0,.6); }
    .md-ladder { list-style: none; margin: .2rem 0 0; padding: 0 .3rem; width: 100%; font: 600 .55rem var(--body); }
    .md-ladder li { display: flex; justify-content: space-between; border-bottom: 1px dotted #bbb; }
    .md-card.rent .md-disc { width: 62%; aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center; border: 3px solid #fff; box-shadow: 0 0 0 2px #333; }
    .md-card.rent .md-disc span { background: #fff; border-radius: 6px; padding: 0 .25rem; font: 800 .7rem var(--display); }
    .md-card small { font: 600 .55rem/1.2 var(--body); padding: .2rem .3rem 0; }
    .md-card.action { background: linear-gradient(#fff8e6, #f0dfb4); }
    .md-card.action .md-act { font: 800 .82rem/1.05 var(--display); color: #8b1e1e; padding: 0 .2rem; }
    .md-card.justsayno { background: linear-gradient(#ffe7e3, #f3b3a8); }
    .md-card.dealbreaker { background: linear-gradient(#efe4ff, #cdb7f0); }
    .md-card.house, .md-card.hotel { background: linear-gradient(#e7f6ec, #b9e0c6); }
    .md-card.sm { width: 3.6rem; border-width: 2px; border-radius: 6px; }
    .md-card.sm .md-ladder, .md-card.sm small { display: none; }
    .md-card.sm .md-band { min-height: 45%; font-size: .45rem; }
    .md-card.sm .md-big { font-size: 1rem; }
    .md-card.sm .md-act { font-size: .55rem; }
    .md-card.sm .md-v { font-size: .5rem; }
    .md-card.sel { outline: 3px solid var(--gold); transform: translateY(-4px); }
    .md-card.tap { cursor: pointer; box-shadow: 0 3px 0 rgba(0,0,0,.3), 0 0 0 3px #8be38b; }
    .md-card.off { opacity: .4; }

    .md-table { display: flex; flex-wrap: wrap; gap: .4rem; align-items: flex-start; }
    .md-set { background: rgba(0,0,0,.22); border-radius: 10px; padding: .3rem; border-top: 5px solid var(--c); }
    .md-set.full { box-shadow: 0 0 0 2px var(--gold); }
    .md-set.tap { cursor: pointer; box-shadow: 0 0 0 3px #8be38b; }
    .md-set-head { display: flex; justify-content: space-between; gap: .5rem; font: 700 .68rem var(--body); margin-bottom: .2rem; }
    .md-set-cards { display: flex; gap: .2rem; }
    .md-set-cards .md-card.sm + .md-card.sm { margin-left: -1.6rem; }
    .md-set-rent { font: 700 .65rem var(--body); opacity: .8; margin-top: .2rem; }
    .md-table.compact .md-card.sm { width: 2.6rem; }
    .md-table.compact .md-set-cards .md-card.sm + .md-card.sm { margin-left: -1.3rem; }
    .md-bank { font: 800 1rem var(--display); }
    .md-tv .md-table:not(.compact) .md-card.sm { width: 4.4rem; }
    .md-tv .md-table:not(.compact) .md-set-cards .md-card.sm + .md-card.sm { margin-left: -2rem; }
    .md-tv .md-table:not(.compact) .md-card.sm .md-band { font-size: .55rem; }

    /* TV */
    .md-tv { display: grid; grid-template-columns: 1fr 230px; gap: 1rem; }
    .md-players { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: .6rem; align-content: start; }
    .md-pl { background: var(--felt-deep); border-radius: 12px; padding: .5rem .7rem; border: 3px solid transparent; }
    .md-pl.now { border-color: var(--gold); }
    .md-pl h4 { margin: 0 0 .35rem; display: flex; justify-content: space-between; gap: .5rem; font: 800 1.05rem var(--display); align-items: center; }
    .md-side { display: grid; gap: .6rem; align-content: start; }
    .md-piles { display: flex; gap: .6rem; justify-content: center; }
    .md-deck { width: 6.2rem; aspect-ratio: 5/7; border-radius: 9px; background: repeating-linear-gradient(45deg, #b8302a 0 10px, #c9443c 10px 20px); border: 3px solid #fff;
      display: grid; place-items: center; color: #fff; font: 800 1rem var(--display); text-shadow: 0 1px 3px #000; box-shadow: 0 3px 0 rgba(0,0,0,.3); }
    .md-log { list-style: none; padding: 0; margin: 0; font-size: .85rem; }
    .md-log li:not(:first-child) { opacity: .7; font-size: .78rem; }
    .md-banner { background: var(--gold); color: var(--ink); border-radius: 12px; padding: .45rem 1rem; font-weight: 700; margin-bottom: .6rem; text-align: center; }
    .md-wait { background: rgba(0,0,0,.25); border-radius: 10px; padding: .5rem .7rem; font-weight: 700; }

    /* Phone */
    .md-phone .md-hand { display: flex; flex-wrap: wrap; gap: .35rem; justify-content: center; margin: .4rem 0; }
    .md-phone .md-hand .md-card { width: calc((100% - 3 * .35rem) / 4); }
    .md-sheet { background: var(--card); color: var(--ink); border-radius: 14px; padding: .7rem; margin: .5rem 0; display: grid; grid-template-columns: 6.2rem 1fr; gap: .7rem; align-items: start; }
    .md-sheet .btns { display: flex; flex-direction: column; gap: .35rem; }
    .md-sheet .btn-ghost { color: var(--ink); border-color: var(--ink-soft); }
    .md-sheet .link { color: var(--ink); }
    .md-row { display: flex; flex-wrap: wrap; gap: .3rem; }
    .md-colorbtn { border: 0; border-radius: 8px; padding: .45rem .6rem; font: 700 .85rem var(--body); color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.6); }
    .md-prompt { background: var(--gold); color: var(--ink); border-radius: 12px; padding: .6rem .8rem; margin: .5rem 0; font-weight: 700; text-align: center; }
    .md-prompt .md-row { justify-content: center; margin-top: .4rem; }
    .md-prompt .btn-ghost { color: var(--ink); border-color: var(--ink); }
    .md-card.prop .md-v { top: auto; bottom: .2rem; left: auto; right: .25rem; }
    .md-err { background: var(--red); color: #fff; border-radius: 10px; padding: .45rem .8rem; font-weight: 700; margin: .4rem 0; text-align: center; }
    .md-sec { font: 700 .82rem var(--body); opacity: .75; margin: .6rem 0 .25rem; display: flex; justify-content: space-between; }
    .md-opp { background: rgba(0,0,0,.18); border-radius: 10px; padding: .4rem .5rem; margin-bottom: .4rem; }
    .md-opp h5 { margin: 0 0 .3rem; display: flex; justify-content: space-between; font: 800 .95rem var(--display); }
    .md-top { display: flex; justify-content: space-between; align-items: center; gap: .5rem; }
  `);
}
