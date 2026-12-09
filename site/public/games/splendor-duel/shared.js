// Tokens, cards and the 5×5 board, shared by the TV and the phones.
// Art comes from Splendor (games/splendor/art) for now.
import { injectStyles } from '../../js/ui.js';
import { COLORS, PEARL, GOLD, TOKENS, ABILITY_TEXT } from './cards.js';
import { colorOf } from './engine.js';

const art = (name) => new URL(`../splendor/art/${name}.webp`, import.meta.url).href;    // gems and card backs (shared with Splendor)
const own = (name) => new URL(`./art/${name}.webp`, import.meta.url).href;              // Splendor Duel's own card paintings
// Paintings made so far. Anything not here falls back to the card back for its level.
const PAINTED = new Set(['t1-white', 't1-blue', 't1-green', 't1-red', 't1-black', 't2-white', 't2-blue', 't2-green', 't2-red', 't2-black',
  't3-white', 't3-blue', 't3-green', 't3-red', 't3-black', 'joker-1', 'joker-2', 'joker-3', 'points-1', 'points-2', 'points-3']);
const cardArt = (card) => {
  const name = COLORS.includes(card.color) ? `t${card.tier}-${card.color}` : `${card.color === 'joker' ? 'joker' : 'points'}-${card.tier}`;
  return PAINTED.has(name) ? own(name) : art(`back-${card.tier}`);
};

export const GEM = {
  white: { fill: '#f5f5f0', text: '#22201b', label: 'Diamond' },
  blue: { fill: '#2f6fb5', text: '#fff', label: 'Sapphire' },
  green: { fill: '#2e8b57', text: '#fff', label: 'Emerald' },
  red: { fill: '#d6453d', text: '#fff', label: 'Ruby' },
  black: { fill: '#2a2724', text: '#fff', label: 'Onyx' },
  pearl: { fill: '#f2bfd0', text: '#22201b', label: 'Pearl' },
  gold: { fill: '#f2c230', text: '#22201b', label: 'Gold' },
};

/** The privilege scroll (painted). */
export const scrollIcon = (cls = '') => `<img class="sd-scroll-ic ${cls}" src="${own('scroll')}" alt="privilege" draggable="false">`;
export const crownIcon = (cls = '') => `<img class="sd-crown-ic ${cls}" src="${own('crown')}" alt="crown" draggable="false">`;
const stealIcon = `<img class="sd-scroll-ic" src="${own('steal')}" alt="steal" draggable="false">`;
const ICON = { again: `<img class="sd-scroll-ic" src="${own('again')}" alt="another turn" draggable="false">`, same: '+1', scroll: scrollIcon(), steal: stealIcon };
// "Take a matching token" shows a gem of the card's own color.
const abilityIcon = (ability, color) => (ability === 'same' && GEM[color] ? token(color, '', 'ab-gem') : ICON[ability]);

/** A token. Big ones get Splendor's painted gems (pearls are drawn). */
export function token(color, count = '', extra = '') {
  const painted = !/\b(sm|pip)\b/.test(extra);
  const bg = painted ? `;background-image:url(${color === PEARL ? own('gem-pearl') : art(`gem-${color}`)})` : '';
  return `<span class="sd-tok ${color} ${extra} ${painted ? 'painted' : ''}" style="--g:${GEM[color].fill};--gt:${GEM[color].text}${bg}" title="${GEM[color].label}">${count}</span>`;
}

const crowns = (n) => (n ? `<span class="sd-crowns">${crownIcon().repeat(n)}</span>` : '');

/** A jewel card. `hidden` shows the back (a deck card reserved by your opponent). */
export function cardHtml(card, { attrs = '', cls = '', hidden = false } = {}) {
  if (!card) return `<div class="sd-card empty"></div>`;
  if (hidden) return `<div class="sd-card back" style="background-image:url(${art(`back-${card.tier}`)})" ${attrs}><span>${'I'.repeat(card.tier)}</span></div>`;
  const color = colorOf(card);
  const tint = COLORS.includes(color) ? GEM[color].fill : card.color === 'joker' ? '#7a5bb5' : '#b08a2e';
  const pic = cardArt(card);
  const bonus = card.color === 'none' ? ''
    : card.color === 'joker' && !card.as ? `<span class="sd-bonus joker" title="Joker: copies one of your colors">${card.bonus > 1 ? '×2' : ''}</span>`
      : `<span class="sd-bonus" style="--g:${GEM[color].fill}">${card.bonus > 1 ? '×2' : ''}</span>`;
  const cost = [...COLORS, PEARL].filter((c) => card.cost[c]).map((c) => token(c, card.cost[c], 'pip')).join('');
  return `<div class="sd-card ${cls} ${card.gold ? 'has-gold' : ''}" style="--g:${tint};background-image:url(${pic})" ${attrs}>
    <div class="sd-top"><span class="sd-pts">${card.points || ''}</span>${crowns(card.crowns)}${bonus}</div>
    ${card.ability ? `<span class="sd-ab" title="${ABILITY_TEXT[card.ability]}">${abilityIcon(card.ability, color)}</span>` : ''}
    <div class="sd-cost">${cost}</div>
    ${card.gold ? `<span class="sd-gold-tag" title="Your gold can only be spent on this card">${token(GOLD, '', 'pip')}</span>` : ''}
  </div>`;
}

export function deckHtml(tier, count, attrs = '') {
  return `<div class="sd-card back" style="background-image:url(${art(`back-${tier}`)})" ${attrs}><span>${'I'.repeat(tier)}</span><small>${count} left</small></div>`;
}

export function royalHtml(r, attrs = '', cls = '') {
  return `<div class="sd-royal ${cls}" style="background-image:url(${own(`royal-${r.id}`)})" ${attrs}><span class="sd-pts">${r.points}</span><span class="sd-rc">${crownIcon()}</span>
    ${r.ability ? `<span class="sd-ab" title="${ABILITY_TEXT[r.ability]}">${ICON[r.ability]}</span>` : ''}</div>`;
}

/** The 5×5 board. `cell(pos, color)` adds attributes / classes per spot. */
export function boardHtml(board, cell = () => '') {
  return `<div class="sd-board">${board.map((t, pos) => `<div data-pos="${pos}" ${cell(pos, t) || 'class="sd-cell"'}>${t ? token(t) : ''}</div>`).join('')}</div>`;
}

export const RPS = { rock: '✊', paper: '✋', scissors: '✌️' };

export function abilityText(a) { return ABILITY_TEXT[a] || ''; }

export function duelStyles() {
  injectStyles('splendor-duel', `
    .sd-tok { display: inline-grid; place-items: center; width: 2.1rem; height: 2.1rem; border-radius: 50%; flex: none;
      background: var(--g); color: var(--gt); font: 800 1rem var(--display); box-shadow: inset 0 -3px 0 rgba(0,0,0,.25), 0 0 0 2px rgba(255,255,255,.35); }
    .sd-tok.painted { background-size: 160%; background-position: center; color: #fff; text-shadow: 0 1px 3px #000, 0 0 6px #000; }
    .sd-tok.pearl:not(.painted) { background: radial-gradient(circle at 35% 30%, #fff 0 12%, #f6d3df 35%, #d98fab 100%); }
    .sd-tok.pearl.painted { background-size: 125%; }
    .sd-tok.white.pip { box-shadow: inset 0 0 0 1.5px #a99f86; }
    .sd-tok.pip { width: 1.3rem; height: 1.3rem; font-size: .72rem; box-shadow: none; }
    .sd-tok.sm { width: 1.5rem; height: 1.5rem; font-size: .8rem; }

    .sd-card { position: relative; aspect-ratio: 5 / 7; border-radius: 9px; overflow: hidden; color: #fff; background: #1d3a2e center / cover;
      box-shadow: 0 3px 0 rgba(0,0,0,.35); border: 3px solid transparent; display: flex; flex-direction: column; justify-content: space-between; }
    .sd-card.empty { background: rgba(0,0,0,.18); box-shadow: none; border: 2px dashed rgba(255,255,255,.15); }
    .sd-card.back { justify-content: center; align-items: center; border: 2px solid #d9b85c; text-shadow: 0 1px 4px #000, 0 0 10px #000; }
    .sd-card.back span { font: 800 1.6rem var(--display); letter-spacing: .1em; }
    .sd-card.back small { font-size: .7rem; font-weight: 700; }
    .sd-top { display: flex; align-items: center; gap: .2rem; padding: .25rem .35rem;
      background: linear-gradient(to bottom, color-mix(in srgb, var(--g) 92%, transparent), color-mix(in srgb, var(--g) 65%, transparent)); }
    .sd-pts { font: 800 1.35rem/1 var(--display); text-shadow: 0 1px 2px rgba(0,0,0,.6); min-width: .7rem; }
    .sd-crowns { display: inline-flex; gap: 1px; }
    .sd-tok.ab-gem { width: 1.15rem; height: 1.15rem; font-size: 0; box-shadow: 0 0 0 1.5px rgba(255,255,255,.8); vertical-align: -.3em; }
    .sd-phone .sd-tok.ab-gem { width: .75rem; height: .75rem; }
    .sd-crown-ic { height: 1.05em; width: auto; vertical-align: -.2em; filter: drop-shadow(0 1px 2px rgba(0,0,0,.6)); }
    .sd-crowns .sd-crown-ic { height: .95rem; }
    .sd-phone .sd-crowns .sd-crown-ic { height: .6rem; }
    .sd-royal .sd-rc .sd-crown-ic { height: 1.4rem; }
    .sd-phone .sd-royal .sd-rc .sd-crown-ic { height: .85rem; }
    .sd-bonus { margin-left: auto; width: 1.35rem; height: 1.35rem; border-radius: 5px; transform: rotate(45deg) scale(.85); background: var(--g);
      box-shadow: 0 0 0 2px rgba(255,255,255,.7); display: grid; place-items: center; font: 800 .65rem var(--display); }
    .sd-bonus.joker { background: conic-gradient(#f5f5f0, #2f6fb5, #2e8b57, #d6453d, #2a2724, #f5f5f0); }
    .sd-ab { position: absolute; top: 2.1rem; right: .3rem; background: rgba(0,0,0,.6); border-radius: 99px; padding: .05rem .4rem; font: 800 .8rem var(--display); }
    .sd-cost { display: flex; flex-wrap: wrap; gap: .15rem; padding: .25rem; align-content: flex-end;
      background: linear-gradient(to top, rgba(247,240,220,.92), rgba(247,240,220,0)); padding-top: 1rem; }
    .sd-gold-tag { position: absolute; right: 3px; bottom: 3px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.5)); }
    .sd-card.selected { border-color: var(--gold); transform: translateY(-3px); }
    .sd-card.can-buy { box-shadow: 0 3px 0 rgba(0,0,0,.35), 0 0 0 2px #8be38b; }

    .sd-royal { position: relative; aspect-ratio: 5 / 7; border-radius: 9px; background: #3b2266 center / cover; border: 3px solid #d9b85c;
      display: grid; place-items: start end; color: #fff; box-shadow: 0 3px 0 rgba(0,0,0,.35); overflow: hidden; }
    .sd-scroll-ic { height: 1.2em; width: auto; vertical-align: -.25em; filter: drop-shadow(0 1px 2px rgba(0,0,0,.5)); }
    .sd-ab .sd-scroll-ic { height: 1em; vertical-align: -.15em; }
    .sd-royal .sd-pts { position: absolute; top: .3rem; left: .4rem; }
    .sd-royal .sd-rc { position: absolute; top: .25rem; right: .35rem; font-size: 1.3rem; color: #ffd84d; text-shadow: 0 2px 4px #000; }
    .sd-royal .sd-pts { text-shadow: 0 1px 4px #000, 0 0 8px #000; }
    .sd-royal .sd-ab { top: auto; bottom: .35rem; right: auto; }
    .sd-royal.selected { border-color: #fff; transform: translateY(-3px); }

    .sd-board { display: grid; grid-template-columns: repeat(5, 1fr); gap: .3rem; background: #3a2a1a; padding: .45rem; border-radius: 14px;
      box-shadow: inset 0 0 0 3px #d9b85c, 0 6px 0 rgba(0,0,0,.3); }
    .sd-cell { aspect-ratio: 1; border-radius: 50%; background: rgba(0,0,0,.35); display: grid; place-items: center; }
    .sd-cell .sd-tok { width: 88%; height: 88%; font-size: 0; }
    .sd-cell.sel { box-shadow: 0 0 0 3px var(--gold); background: rgba(242,194,48,.35); }
    .sd-cell.dim { opacity: .35; }
    .sd-cell.tap { cursor: pointer; }

    .sd-panel { background: var(--felt-deep); border-radius: 12px; padding: .55rem .7rem; border: 3px solid transparent; }
    .sd-panel.now { border-color: var(--gold); }
    .sd-panel h4 { margin: 0 0 .3rem; display: flex; justify-content: space-between; gap: .5rem; font: 800 1.05rem var(--display); }
    .sd-stats { display: flex; gap: .7rem; font-weight: 700; font-size: .9rem; flex-wrap: wrap; }
    .sd-line { display: flex; gap: .2rem; flex-wrap: wrap; margin-top: .3rem; align-items: center; min-height: 1.5rem; }
    .sd-line .label { font-size: .72rem; opacity: .7; width: 3rem; }
    .sd-sq { display: inline-grid; place-items: center; min-width: 1.5rem; height: 1.5rem; border-radius: 5px; background: var(--g); color: var(--gt); font: 800 .78rem var(--display); padding: 0 .2rem; }
    .sd-log { font-size: .88rem; opacity: .85; list-style: none; padding: 0; margin: .5rem 0 0; }
    .sd-log li:not(:first-child) { opacity: .7; font-size: .8rem; }
    .sd-banner { background: var(--gold); color: var(--ink); border-radius: 12px; padding: .45rem 1rem; font-weight: 700; margin-bottom: .6rem; display: flex; align-items: center; gap: 1rem; justify-content: center; }
    .sd-scrolls { font-weight: 700; }
    .sd-rps { text-align: center; padding-top: 4vh; }
    .sd-rps-duel { display: flex; justify-content: center; align-items: center; gap: 3rem; margin: 1.5rem 0; }
    .sd-rps-duel .who { display: grid; gap: .4rem; justify-items: center; font: 800 1.4rem var(--display); }
    .sd-rps-duel .hand { font-size: clamp(4rem, 14vh, 8rem); line-height: 1; min-height: 1.1em; }
    .sd-rps-duel .hand.wait { opacity: .35; }
    .sd-rps-duel .hand.won { filter: drop-shadow(0 0 18px var(--gold)); }
    .sd-rps-duel .vs { font: 800 2rem var(--display); opacity: .7; }
    .sd-rps-btns { display: grid; grid-template-columns: repeat(3, 1fr); gap: .6rem; margin: 1rem 0; }
    .sd-rps-btns button { font-size: 3rem; padding: .8rem 0; border-radius: 16px; border: 3px solid rgba(255,255,255,.25); background: var(--felt-deep); color: inherit; }
    @media (max-width: 520px) { .sd-rps-duel { gap: 1.2rem; } .sd-rps-duel .hand { font-size: 4.2rem; } .sd-rps-duel .who { font-size: 1.1rem; } }
    .sd-rps-btns button small { display: block; font: 700 .85rem var(--body); margin-top: .2rem; }

    /* TV */
    .sd-table { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr) 250px; gap: 1.2rem; align-items: start; }
    .sd-pyr { display: grid; gap: .45rem; }
    .sd-pyr-row { display: flex; justify-content: center; gap: .45rem; }
    .sd-pyr-row > * { flex: 0 0 calc((100% - 5 * .45rem) / 6); }
    .sd-table .sd-pyr-row > * { flex-basis: min(calc((100% - 5 * .45rem) / 6), 19vh); }
    .sd-royals { display: grid; grid-template-columns: repeat(4, 1fr); gap: .4rem; margin-top: .6rem; }
    .sd-win { font-size: .8rem; opacity: .8; margin-top: .5rem; }

    /* Phone */
    .sd-phone .sd-board { max-width: 320px; margin: .4rem auto; }
    .sd-phone .sd-pyr-row { gap: .25rem; }
    .sd-phone .sd-pyr-row > * { flex-basis: calc((100% - 5 * .25rem) / 6); }
    .sd-phone .sd-card { border-radius: 6px; border-width: 2px; }
    .sd-phone .sd-pts { font-size: .95rem; }
    .sd-phone .sd-top { padding: .12rem .2rem; }
    .sd-phone .sd-bonus { width: .95rem; height: .95rem; font-size: .5rem; }
    .sd-phone .sd-crowns { font-size: .65rem; }
    .sd-phone .sd-ab { top: 1.4rem; right: .15rem; font-size: .6rem; padding: 0 .25rem; }
    .sd-phone .sd-tok.pip { width: .95rem; height: .95rem; font-size: .55rem; }
    .sd-phone .sd-cost { padding: .15rem; gap: .1rem; padding-top: .6rem; }
    .sd-phone .sd-card.back span { font-size: .9rem; }
    .sd-phone .sd-card.back small { font-size: .5rem; }
    .sd-phone .sd-royals { gap: .3rem; }
    .sd-phone .sd-royal .sd-rc { font-size: .8rem; }
    .sd-phone .sd-royal .sd-pts { font-size: .95rem; }
    .sd-acts { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; margin: .4rem 0; }
    .sd-prompt { text-align: center; font-weight: 700; margin: .3rem 0; }
    .sd-sheet { background: var(--card); color: var(--ink); border-radius: 14px; padding: .7rem; margin: .5rem 0; display: grid; grid-template-columns: 90px 1fr; gap: .7rem; align-items: center; }
    .sd-sheet .btns { display: flex; flex-direction: column; gap: .35rem; }
    .sd-sheet .btn-ghost { color: var(--ink); border-color: var(--ink-soft); }
    .sd-sheet .link { color: var(--ink); }
    .sd-pick { display: flex; justify-content: center; gap: .35rem; flex-wrap: wrap; margin: .4rem 0; }
    .sd-pick button { position: relative; background: none; border: 0; padding: 0; cursor: pointer; }
    .sd-pick button:disabled { opacity: .35; }
    .sd-pick .sd-tok { width: 2.6rem; height: 2.6rem; font-size: 1.05rem; }
    .sd-pick .sel { position: absolute; top: -6px; right: -6px; background: var(--gold); color: var(--ink); border-radius: 99px; font: 800 .75rem var(--display); padding: 1px 6px; }
    .sd-err { background: var(--red); color: #fff; border-radius: 10px; padding: .45rem .8rem; font-weight: 700; margin: .4rem 0; text-align: center; }
    .sd-section { font: 700 .82rem var(--body); opacity: .75; margin: .5rem 0 .25rem; }
    /* Phone: everything on one screen, one part at a time (tabs). */
    .sd-mob { display: flex; flex-direction: column; gap: .3rem; overflow: hidden; }
    .sd-head { display: flex; align-items: center; justify-content: space-between; gap: .4rem; }
    .sd-head h2 { margin: 0; font: 800 1.15rem var(--display); white-space: nowrap; }
    .sd-chips { display: flex; gap: .3rem; flex-wrap: wrap; justify-content: flex-end; }
    .sd-chip { display: flex; align-items: center; gap: .3rem; padding: .15rem .45rem; border-radius: 999px; background: rgba(0,0,0,.25); border: 2px solid transparent; font: 700 .72rem var(--body); }
    .sd-chip.now { border-color: var(--gold); }
    .sd-chip .sd-crown-ic, .sd-chip svg { height: .8rem; width: auto; }
    .sd-minebar { display: flex; align-items: center; gap: .2rem; flex-wrap: wrap; background: rgba(0,0,0,.2); border-radius: 10px; padding: .25rem .4rem; min-height: 1.9rem; }
    .sd-minebar .sep { width: 1px; align-self: stretch; background: rgba(255,255,255,.25); margin: 0 .2rem; }
    .sd-mob .sd-prompt { margin: 0; }
    .sd-mob .sd-acts { margin: 0; }
    .sd-tabs { display: flex; gap: .3rem; }
    .sd-tabs button { flex: 1 1 0; padding: .4rem .2rem; border-radius: 10px; border: 2px solid rgba(255,255,255,.25); background: rgba(0,0,0,.2); color: #fff; font: 700 .85rem var(--body); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sd-tabs button[aria-pressed="true"] { background: var(--card); color: var(--ink); border-color: var(--card); }
    .sd-main { flex: 1; min-height: 0; display: flex; flex-direction: column; }
    .sd-main.sd-gems .sd-bwrap { flex: 1; min-height: 0; container-type: size; display: grid; place-items: center; }
    .sd-main.sd-gems .sd-board { width: min(100cqw, 100cqh); max-width: none; margin: 0; box-sizing: border-box; }
    .sd-main.sd-gems .sd-scrolls { margin: .2rem 0 0; }
    .sd-scrollp { overflow-y: auto; min-height: 0; }
    .sd-mob .sd-sheet { position: fixed; left: .5rem; right: .5rem; bottom: .5rem; z-index: 60; margin: 0; box-shadow: 0 -4px 30px rgba(0,0,0,.5); }
  `);
}

/** Tokens, card colors (with points per color), crowns, privileges for one player. */
export function panelHtml(pl, { name = '', now = false, hideReserved = false } = {}) {
  const tok = TOKENS.filter((c) => pl.tokens[c]).map((c) => token(c, pl.tokens[c], 'sm')).join('') || '<span class="small muted">none</span>';
  const cards = COLORS.filter((c) => pl.bonus[c] || pl.colorPoints[c]).map((c) => `<span class="sd-sq" style="--g:${GEM[c].fill};--gt:${GEM[c].text}" title="${pl.bonus[c]} ${c} bonus, ${pl.colorPoints[c]} points">${pl.bonus[c]}${pl.colorPoints[c] ? `·${pl.colorPoints[c]}★` : ''}</span>`).join('') || '<span class="small muted">none</span>';
  return `<div class="sd-panel ${now ? 'now' : ''}">
    <h4><span>${name}</span><span>${pl.points} pts</span></h4>
    <div class="sd-stats"><span>${crownIcon()} ${pl.crowns}</span><span>${scrollIcon()} ${pl.privileges}</span>${pl.reserved.length ? `<span>${pl.reserved.length} reserved</span>` : ''}${pl.royals.length ? `<span>${pl.royals.length} royal</span>` : ''}</div>
    <div class="sd-line"><span class="label">Tokens</span>${tok}</div>
    <div class="sd-line"><span class="label">Cards</span>${cards}</div>
  </div>`;
}
