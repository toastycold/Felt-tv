// Drawing bits shared by the TV and the phones.
import { injectStyles, esc } from '../../js/ui.js';
import { SUIT_ICON, rankLabel, isRed, isJoker, isWild, pileDone, pileClean, books, PILE, CLEAN_NEEDED, DIRTY_NEEDED } from './rules.js';

export const TEAM_COLORS = ['#2f9e5b', '#2f7bd6', '#d6453d', '#c98a1c', '#8a5cc9', '#2fa6a6', '#c94f8a', '#7a7a7a'];

export const cardHtml = (c, cls = '', attrs = '') => isJoker(c)
  ? `<span class="hf-card joker ${cls}" ${attrs}><span class="r">★</span><span class="s">Joker</span></span>`
  : `<span class="hf-card ${isRed(c) ? 'red' : ''} ${isWild(c) ? 'wild' : ''} ${cls}" ${attrs}><span class="r">${rankLabel(c[0])}</span><span class="s">${SUIT_ICON[c[1]]}</span></span>`;

export const backHtml = (n, cls = '') => `<span class="hf-card back ${cls}"><span class="n">${n}</span></span>`;

export function teamName(s, t, players) {
  const ids = s.seats.filter((id) => s.teamOf[id] === t);
  return ids.map((id) => esc(players.find((p) => p.id === id)?.name || '?')).join(' & ');
}

/** One pile: its top card, a count, and how many wilds are in it. */
export function pileHtml(p, i, { pick = false } = {}) {
  const done = pileDone(p);
  const wild = p.cards.filter(isWild).length;
  const kind = done ? (pileClean(p) ? 'clean' : 'dirty') : '';
  return `<span class="hf-pile ${kind}" ${pick ? `data-pile="${i}"` : ''}>
    <span class="hf-pilecard ${'HD'.includes(p.cards.find((c) => !isWild(c))?.[1]) ? 'red' : ''}">${rankLabel(p.rank)}</span>
    <span class="hf-count">${done ? `${pileClean(p) ? 'Clean' : 'Dirty'}${p.cards.length > PILE ? ` · ${p.cards.length}` : ''}` : `${p.cards.length}/${PILE}`}${!done && wild ? ` · ${wild}w` : ''}</span></span>`;
}

export function booksHtml(piles) {
  const b = books(piles);
  const dots = (n, need, cls) => Array.from({ length: need }, (_, k) => `<i class="${cls} ${k < n ? 'on' : ''}"></i>`).join('');
  const extraDirty = Math.max(0, b.clean - CLEAN_NEEDED);   // extra clean piles count as dirty ones
  return `<span class="hf-books" title="Clean and dirty piles">${dots(b.clean, CLEAN_NEEDED, 'c')}${dots(b.dirty + extraDirty, DIRTY_NEEDED, 'd')}</span>`;
}

export function handFootStyles() {
  injectStyles('hand-and-foot', `
    .hf-card { position: relative; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; flex: none;
      width: 3rem; height: 4.2rem; border-radius: 8px; background: #f7f0dc; color: #22201b; box-shadow: 0 3px 0 #cfc3a3;
      font: 800 1.15rem/1 var(--display); user-select: none; }
    .hf-card .s { font-size: 1.15em; }
    .hf-card.red { color: #c2382f; }
    .hf-card.wild { background: #fff1b8; }
    .hf-card.joker { background: #fff1b8; color: #8a5cc9; }
    .hf-card.joker .s { font: 800 .55rem var(--body); text-transform: uppercase; }
    .hf-card.back { background: repeating-linear-gradient(45deg, #b8382f 0 6px, #9d2d26 6px 12px); color: #fff; box-shadow: 0 3px 0 #6e1f1a; }
    .hf-card.back .n { font: 800 1rem var(--display); background: rgba(0,0,0,.35); padding: .1rem .35rem; border-radius: 6px; }
    .hf-pile { display: inline-flex; flex-direction: column; align-items: center; gap: .15rem; }
    .hf-pilecard { display: grid; place-items: center; width: 2.4rem; height: 3.2rem; border-radius: 7px; background: #f7f0dc; color: #22201b;
      font: 800 1.1rem var(--display); box-shadow: 2px 2px 0 #cfc3a3, 4px 4px 0 #b9ad8d; }
    .hf-pilecard.red { color: #c2382f; }
    .hf-pile.clean .hf-pilecard { background: #c2382f; color: #fff; box-shadow: 2px 2px 0 #8d241c, 4px 4px 0 #6e1f1a; }
    .hf-pile.dirty .hf-pilecard { background: #2b2b2b; color: #fff; box-shadow: 2px 2px 0 #111, 4px 4px 0 #000; }
    .hf-count { font: 700 .72rem var(--body); opacity: .9; white-space: nowrap; }
    .hf-piles { display: flex; flex-wrap: wrap; gap: .45rem .5rem; align-items: flex-start; }
    .hf-books { display: inline-flex; gap: .2rem; align-items: center; }
    .hf-books i { width: .8rem; height: .8rem; border-radius: 3px; border: 2px solid; }
    .hf-books i.c { border-color: #ff8a7d; } .hf-books i.c.on { background: #c2382f; border-color: #c2382f; }
    .hf-books i.d { border-color: #bbb; } .hf-books i.d.on { background: #111; border-color: #eee; }
    .hf-books i.d:first-of-type { margin-left: .3rem; }
    .hf-dot { display: inline-block; width: .8rem; height: .8rem; border-radius: 50%; }
    /* TV */
    .hf { display: flex; flex-direction: column; gap: .6rem; }
    .hf-top { display: flex; justify-content: space-between; align-items: center; font-weight: 700; }
    .hf-top .need { font: 800 1.2rem var(--display); color: var(--gold); }
    .hf-mid { display: grid; grid-template-columns: 1fr auto; gap: 1rem; align-items: start; }
    .hf-teams { display: grid; gap: .6rem; }
    .hf-team { background: rgba(0,0,0,.22); border-radius: 14px; padding: .55rem .75rem; border-left: 6px solid var(--tc); }
    .hf-team.turn { box-shadow: 0 0 0 3px var(--gold); }
    .hf-team h3 { margin: 0 0 .35rem; display: flex; gap: .6rem; align-items: center; font: 800 1.1rem var(--display); }
    .hf-team h3 .sc { margin-left: auto; color: var(--gold); }
    .hf-team .meta { font-size: .8rem; opacity: .85; font-weight: 700; }
    .hf-center { display: flex; flex-direction: column; align-items: center; gap: .5rem; min-width: 11rem; }
    .hf-stacks { display: flex; gap: .8rem; }
    .hf-stacks .hf-card { width: 4.2rem; height: 5.8rem; font-size: 1.6rem; }
    .hf-stacks small { display: block; text-align: center; font-weight: 700; font-size: .8rem; margin-top: .3rem; }
    .hf-who { display: flex; flex-direction: column; gap: .25rem; font-size: .85rem; font-weight: 700; width: 100%; }
    .hf-who div { display: flex; align-items: center; gap: .35rem; background: rgba(0,0,0,.2); padding: .2rem .5rem; border-radius: 8px; }
    .hf-who div.turn { outline: 2px solid var(--gold); }
    .hf-who span.f { margin-left: auto; opacity: .85; }
    .hf-log { font-size: .85rem; opacity: .85; margin: 0; padding: 0; list-style: none; }
    .hf-log li:first-child { font-weight: 700; opacity: 1; }
    .hf-res { border-collapse: separate; border-spacing: 0 .3rem; width: 100%; max-width: 900px; margin: 0 auto; }
    .hf-res td, .hf-res th { padding: .35rem .6rem; text-align: right; }
    .hf-res td:first-child, .hf-res th:first-child { text-align: left; }
    .hf-res td { background: rgba(0,0,0,.22); font-weight: 700; }
    .hf-res .tot { color: var(--gold); font: 800 1.15rem var(--display); }
    /* Phone */
    .hf-phone { display: flex; flex-direction: column; gap: .5rem; }
    .hf-status { font: 800 1.15rem var(--display); text-align: center; }
    .hf-status.mine { color: var(--gold); }
    .hf-flipback { position: absolute; top: 0; right: 0; bottom: 0; left: 0; border-radius: inherit; background: repeating-linear-gradient(45deg, #b8382f 0 6px, #9d2d26 6px 12px); }
    .hf-bar .hf-deck .hf-card, .hf-bar #hf-top .hf-card { width: 2.2rem; height: 3rem; font-size: .9rem; }
    .hf-bar .hf-deck .hf-card .n { font-size: .7rem; padding: .05rem .25rem; }
    .hf-bar .hf-discard { gap: .3rem; }
    .hf-table { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .4rem; margin-top: .2rem; }
    .hf-table.six { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .hf-seat { display: flex; align-items: center; gap: .35rem; background: rgba(0,0,0,.22); border-radius: 12px; padding: .3rem .45rem;
      border-left: 5px solid var(--team); border-top: 2px solid transparent; border-right: 2px solid transparent; border-bottom: 2px solid transparent; min-width: 0; }
    .hf-seat.now { border-top-color: var(--gold); border-right-color: var(--gold); border-bottom-color: var(--gold); background: rgba(255,200,60,.12); }
    .hf-seat .sprite, .hf-nosprite { flex: none; }
    .hf-nosprite { width: 8px; }
    .hf-seat-info { display: flex; flex-direction: column; min-width: 0; font-size: .78rem; font-weight: 700; line-height: 1.25; }
    .hf-seat-info b { font-size: .92rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hf-seat-info span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hf-did { display: flex; align-items: center; gap: .25rem; min-height: 1.75rem; opacity: .9; }
    .hf-seat.now .hf-did { color: var(--gold); }
    .hf-did .hf-card { width: 1.3rem; height: 1.75rem; font-size: .62rem; border-radius: 5px; box-shadow: 0 2px 0 rgba(0,0,0,.25); }
    .hf-table.six .hf-seat { flex-direction: column; text-align: center; }
    .hf-table.six .hf-seat-info { align-items: center; }
    .hf-bar { display: flex; justify-content: space-between; align-items: center; gap: .5rem; font-size: .85rem; font-weight: 700; }
    .hf-box { background: rgba(0,0,0,.22); border-radius: 12px; padding: .45rem .55rem; }
    .hf-box h4 { margin: 0 0 .3rem; font: 800 .9rem var(--body); display: flex; align-items: center; gap: .4rem; }
    .hf-phone .hf-pilecard { width: 2rem; height: 2.7rem; font-size: .95rem; }
    .hf-phone .hf-pile[data-pile] { cursor: pointer; }
    .hf-phone.picking .hf-pile[data-pile] .hf-pilecard { outline: 3px solid var(--gold); }
    .hf-hand { display: flex; flex-wrap: wrap; gap: .3rem; justify-content: center; }
    .hf-phone, .hf-phone * { -webkit-tap-highlight-color: transparent; }
    .hf-hand .hf-card { width: 2.55rem; height: 3.5rem; font-size: 1rem; cursor: pointer; transition: transform .12s; }
    .hf-hand .hf-card.on { transform: translateY(-7px); outline: 3px solid var(--gold); }
    .hf-hand .hf-card.three { opacity: .75; }
    .hf-actions { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; }
    .hf-actions .btn { flex: 1 1 8rem; }
    .hf-hint { text-align: center; font-size: .85rem; opacity: .85; margin: 0; }
    .hf-wheres { display: flex; flex-wrap: wrap; gap: .3rem .5rem; margin: 0 0 .35rem; }
    .hf-where { font: 700 .8rem var(--body); background: rgba(0,0,0,.25); padding: .15rem .5rem; border-radius: 99px; white-space: nowrap; }
    .hf-where.foot { background: var(--gold); color: var(--ink); }
    .hf-pres { display: flex; flex-direction: column; gap: .4rem; width: 100%; }
    .hf-pres-row { display: grid; grid-template-columns: auto 1fr auto auto; gap: .2rem .55rem; align-items: center; background: rgba(0,0,0,.22);
      border-radius: 12px; padding: .5rem .7rem; text-align: left; font-weight: 700; }
    .hf-pres-row .rd { color: var(--gold); }
    .hf-pres-row .tot { font: 800 1.2rem var(--display); color: var(--gold); min-width: 3.2rem; text-align: right; }
    .hf-pres-row small { grid-column: 1 / -1; font-weight: 600; opacity: .8; font-size: .78rem; }
    .hf-discard { display: flex; align-items: center; gap: .5rem; }
    .hf-discard .hf-card { width: 2.2rem; height: 3rem; font-size: .9rem; }
    /* Tablets (iPad): use the room. */
    @media (min-width: 700px) and (min-height: 600px) {
      body.phone .page:has(.hf-phone) { max-width: min(96vw, 1000px); }
      .hf-phone { gap: .9rem; font-size: 1.2rem; }
      .hf-status { font-size: 1.9rem; }
      .hf-bar { font-size: 1.15rem; }
      .hf-box { padding: .8rem 1rem; border-radius: 16px; }
      .hf-box h4 { font-size: 1.2rem; }
      .hf-phone .hf-pilecard { width: 3.2rem; height: 4.3rem; font-size: 1.4rem; }
      .hf-count { font-size: .95rem; }
      .hf-hand { gap: .5rem; }
      .hf-hand .hf-card { width: 4.6rem; height: 6.4rem; font-size: 1.9rem; border-radius: 11px; }
      .hf-hand .hf-card.on { transform: translateY(-12px); }
      .hf-discard .hf-card { width: 3rem; height: 4.1rem; font-size: 1.25rem; }
      .hf-hint { font-size: 1.1rem; }
      .hf-where { font-size: 1.05rem; padding: .25rem .7rem; }
      .hf-actions .btn { font-size: 1.3rem; padding: .9rem 1.2rem; }
      .hf-books i { width: 1.1rem; height: 1.1rem; }
      .hf-res td, .hf-res th { font-size: 1.15rem; }
    }
    @media (min-width: 700px) and (min-height: 900px) and (orientation: portrait) {
      .hf-phone { gap: 1.2rem; }
      .hf-hand .hf-card { width: 5.6rem; height: 7.8rem; font-size: 2.3rem; }
      .hf-phone .hf-pilecard { width: 3.8rem; height: 5.1rem; font-size: 1.7rem; }
    }
  `);
}
