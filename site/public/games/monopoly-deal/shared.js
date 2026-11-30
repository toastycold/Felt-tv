// Monopoly Deal cards drawn in HTML, shared by the TV and the phones.
import { injectStyles, esc } from '../../js/ui.js';
import { COLORS, ACTIONS, setSize } from './cards.js';
import { rentOf, isComplete, bankTotal } from './engine.js';

const art = (name) => new URL(`./art/${name}.webp`, import.meta.url).href;
const fill = (c) => COLORS[c]?.fill || '#999';
const RAINBOW = 'linear-gradient(90deg,#8a5a3b,#9fd4f0,#d9529c,#f08a24,#d8342c,#f3d23a,#2f9a4e,#22489c,#2b2b2b)';
const split = (a, b) => `linear-gradient(90deg, ${fill(a)} 0 50%, ${fill(b)} 50% 100%)`;

/** One card. size: '' (normal) | 'sm' (on the table) | 'xs' (tiny). */
export function cardHtml(c, { attrs = '', cls = '' } = {}) {
  attrs = `data-cid="${c.id}" ${attrs}`;   // lets the phone animate a card from where it was to where it is now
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
  return `<div class="md-card action ${c.action} ${cls}" ${attrs}><img class="md-ic" src="${art(c.action)}" alt="" draggable="false"><span class="md-act">${esc(a.name)}</span><small>${esc(a.text)}</small>${v}</div>`;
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

/** Each seat's color (headers on the TV and phones). */
export const PLAYER_COLORS = ['#1f8f4e', '#2563c9', '#c2410c', '#9333ea', '#be185d'];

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
    .md-card .md-ic { width: 62%; height: auto; max-height: 42%; object-fit: contain; filter: drop-shadow(0 2px 3px rgba(0,0,0,.25)); margin-bottom: .15rem; pointer-events: none; }
    .md-card.sm .md-ic { width: 78%; max-height: 55%; }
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

    /* The city skyline behind the TV and phones while Monopoly Deal is on */
    body:has(.md-tv) { background: #7a2fd6 url(${art('bg-tv')}) center / cover fixed; }
    body:has(.md-p2) { background: #7a2fd6 url(${art('bg-phone')}) center / cover fixed; }
    .md-pl, .md-opp2, .md-bankslot, .md-propzone { backdrop-filter: blur(2px); }
    .md-pl { background: rgba(40, 14, 80, .55); }
    /* TV */
    .md-tv { display: grid; grid-template-columns: 1fr 230px; gap: 1rem; }
    .md-players { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: .6rem; align-content: start; }
    .md-pl { background: rgba(40, 14, 80, .55); border-radius: 12px; padding: .5rem .7rem; border: 3px solid transparent; }
    .md-pl.now { border-color: var(--gold); }
    .md-pl h4 { margin: 0 0 .35rem; display: flex; justify-content: space-between; gap: .5rem; font: 800 1.05rem var(--display); align-items: center; }
    .md-side { display: grid; gap: .6rem; align-content: start; }
    .md-piles { display: flex; gap: .6rem; justify-content: center; }
    .md-deck { width: 6.2rem; aspect-ratio: 5/7; border-radius: 9px; background: #0d6b2c url(${art('back')}) center / cover; border: 3px solid #fff;
      display: grid; place-items: end center; padding-bottom: .35rem; color: #fff; font: 800 1rem var(--display); text-shadow: 0 1px 3px #000; box-shadow: 0 3px 0 rgba(0,0,0,.3); }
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

/** The phone layout (opponents on top, card + buttons in the middle, hand fanned at the bottom). */
export function phoneStyles() {
  injectStyles('monopoly-deal-phone', `
    .md-p2 { display: flex; flex-direction: column; gap: .4rem; min-height: calc(100dvh - 96px); }
    .md-opps { display: grid; gap: .35rem; }
    .md-opp2 { background: rgba(0,0,0,.25); border-radius: 10px; overflow: hidden; border: 2px solid transparent; min-height: 5rem; }
    .md-opp2.now { border-color: var(--gold); }
    .md-opp-head { display: flex; align-items: center; gap: .35rem; padding: .25rem .5rem; color: #fff; font: 800 .9rem var(--display); }
    .md-opp-head .nm { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .md-opp-sub { font: 700 .7rem var(--body); opacity: .8; padding: .15rem .45rem 0; }
    .md-opp-body { padding: .25rem; overflow-x: auto; }
    .md-opp-body .md-table { flex-wrap: nowrap; }
    .md-coin { display: inline-grid; place-items: center; width: 1.1rem; height: 1.1rem; border-radius: 50%; background: #f3d23a; color: #222; font: 800 .62rem var(--display); border: 2px solid #222; flex: none; }
    .md-mid { display: grid; grid-template-columns: 3.3rem minmax(0, 1fr) 4.9rem; align-items: center; gap: .35rem; flex: 1; min-height: 15.5rem; }
    .md-deckcol { display: grid; gap: .4rem; justify-items: center; }
    .md-deck { place-items: end center; padding-bottom: .3rem; font-size: .8rem; }
    .md-deck.sm { width: 3rem; font-size: .75rem; border-width: 2px; border-radius: 6px; }
    .md-deckcol .md-card.sm { width: 3rem; }
    .md-focus { display: flex; flex-direction: column; align-items: center; gap: .4rem; text-align: center; }
    .md-card.big { width: min(9.5rem, 100%); }
    .md-card.big .md-band { font-size: .85rem; } .md-card.big .md-ladder { font-size: .7rem; } .md-card.big small { font-size: .7rem; }
    .md-card.big .md-act { font-size: 1.15rem; } .md-card.big .md-big { font-size: 2.6rem; } .md-card.big .md-v { font-size: .8rem; }
    .md-card.mid { width: 6rem; }
    .md-asnow { border-radius: 99px; padding: .15rem .7rem; font: 800 .8rem var(--display); }
    .md-say { font: 800 1.05rem var(--display); }
    .md-say.big { font-size: 1.6rem; }
    .md-focus .btn { padding: .5rem .9rem; }
    .md-focus .btn-ghost { color: inherit; }
    .md-choose { display: grid; gap: .35rem; justify-items: center; }
    .md-paybank { justify-content: center; }
    .md-btncol { display: grid; gap: .45rem; }
    .md-round { display: flex; align-items: center; gap: .3rem; background: none; border: 0; color: inherit; padding: 0; cursor: pointer; }
    .md-round span { width: 2.5rem; height: 2.5rem; border-radius: 50%; display: grid; place-items: center; background: #5b3f8f; color: #fff; font: 800 1.15rem var(--display); box-shadow: 0 3px 0 rgba(0,0,0,.35); flex: none; }
    .md-round.bank span { background: #2a7de1; } .md-round.pass span { background: #f07a24; }
    .md-round b { font: 800 .85rem var(--display); }
    .md-round:disabled { opacity: .3; }
    .md-mename { display: flex; align-items: center; gap: .45rem; }
    .md-avatar { width: 1.9rem; height: 1.9rem; border-radius: 50%; display: grid; place-items: center; color: #fff; font: 800 1rem var(--display); border: 2px solid #fff; }
    .md-turnpip { margin-left: auto; background: var(--gold); color: var(--ink); border-radius: 99px; padding: .05rem .6rem; font: 800 .75rem var(--display); }
    .md-me2 { display: grid; grid-template-columns: 4.2rem minmax(0, 1fr); gap: .4rem; }
    .md-bankslot, .md-propzone { background: rgba(0,0,0,.28); border-radius: 10px; min-height: 5.8rem; display: flex; align-items: center; justify-content: center; position: relative; padding: .25rem; transition: box-shadow .15s; }
    .md-propzone { justify-content: flex-start; overflow-x: auto; }
    .md-propzone .md-table { flex-wrap: nowrap; }
    .md-bankslot > span, .md-propzone > span { opacity: .45; font-weight: 700; font-size: .8rem; margin: auto; }
    .md-bankslot i { position: absolute; bottom: 3px; right: 5px; font: 800 .75rem var(--display); text-shadow: 0 1px 2px #000; }
    .md-bankslot .md-card.sm { width: 3.4rem; }
    .fling-target.md-bankslot, .fling-target.md-propzone { box-shadow: 0 0 0 3px rgba(242,194,48,.6); }
    .fling-hot.md-bankslot, .fling-hot.md-propzone { box-shadow: 0 0 0 4px var(--gold); background: rgba(242,194,48,.18); }
    .md-meline { display: flex; gap: .9rem; align-items: center; font: 800 .9rem var(--display); }
    .md-meline > span { display: inline-flex; align-items: center; gap: .3rem; }
    .md-fan { display: flex; justify-content: center; padding: .4rem 0 .2rem; min-height: 7.8rem; }
    .md-fan .md-card.fan { width: 5.2rem; flex: none; margin-left: calc(-1 * clamp(0rem, (var(--n) * 5.4rem - 22.5rem) / max(var(--n) - 1, 1), 3.9rem)); touch-action: none; }
    .md-fan .md-card.fan:first-child { margin-left: 0; }
    .md-fan .md-card.fan.sel { transform: translateY(-14px); z-index: 2; }
    .md-bankslot.ready, .md-propzone.ready { box-shadow: 0 0 0 3px var(--gold); cursor: pointer; }
    .md-bankslot.ready::after { content: 'Tap to bank'; position: absolute; top: -1.1rem; left: 0; right: 0; text-align: center; font: 800 .65rem var(--display); color: var(--gold); }
    .md-set.tap { cursor: pointer; box-shadow: 0 0 0 3px #8be38b; }
    .md-set.hot, .fling-hot.md-set { box-shadow: 0 0 0 4px var(--gold); background: rgba(242,194,48,.25); }
    .fling-target.md-set { box-shadow: 0 0 0 2px rgba(242,194,48,.6); }
    .md-opp2.tap { cursor: pointer; box-shadow: 0 0 0 3px #8be38b; }
    [data-playsel] { cursor: pointer; box-shadow: 0 3px 0 rgba(0,0,0,.3), 0 0 0 3px var(--gold); animation: md-breathe 1.6s ease-in-out infinite; }
    @keyframes md-breathe { 50% { box-shadow: 0 3px 0 rgba(0,0,0,.3), 0 0 0 5px var(--gold), 0 0 18px rgba(242,194,48,.7); } }
    @media (prefers-reduced-motion: reduce) { [data-playsel] { animation: none; } }
    .md-hint { max-width: 14rem; }
    .md-log2 { list-style: none; padding: 0; margin: 0; text-align: center; font-size: .78rem; opacity: .8; }
  `);
}
