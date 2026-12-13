// Drawing bits shared by the TV and the phones.
import { injectStyles, esc } from '../../js/ui.js';
import { LAYOUT, SUIT_ICON, RANK_LABEL, isRed, isCorner, isTwoEyed, isOneEyed } from './rules.js';
import { TEAM_NAMES } from './engine.js';

export const TEAM_COLORS = ['#2f9e5b', '#2f7bd6', '#d6453d'];

// Kenney's playing cards (CC0), shared with Hearts.
const CARDS = new URL('../hearts/cards/', import.meta.url).href;
const SUIT_FILE = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
export const cardSrc = (c) => `${CARDS}card${SUIT_FILE[c[1]]}${c[0] === 'T' ? '10' : c[0]}.png`;
export const cardPic = (c) => `<img class="sq-pic" src="${cardSrc(c)}" alt="${RANK_LABEL(c[0])}${SUIT_ICON[c[1]]}" draggable="false">`;

export const cardFace = (c) => c[0] === 'J'
  ? `<span class="r">J</span><span class="s">${SUIT_ICON[c[1]]}</span>`
  : `<span class="r">${RANK_LABEL(c[0])}</span><span class="s">${SUIT_ICON[c[1]]}</span>`;

export function cardName(c) {
  if (isTwoEyed(c)) return 'Two-eyed Jack (wild)';
  if (isOneEyed(c)) return 'One-eyed Jack (remove)';
  const n = { A: 'Ace', K: 'King', Q: 'Queen', T: '10' }[c[0]] || c[0];
  return `${n} of ${{ S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' }[c[1]]}`;
}

/** The board. opts.targets: cells to light up (and make tappable). */
export function boardHtml(s, { targets = [], pick = false } = {}) {
  const tg = new Set(targets);
  const seqCells = new Set(s.sequences.flatMap((q) => q.cells));
  const cells = LAYOUT.map((c, i) => {
    const chip = s.chips[i];
    const last = s.last?.cell === i;
    const cls = ['sq-cell', isCorner(i) ? 'corner' : isRed(c || '') ? 'red' : '', tg.has(i) ? 'tgt' : '', last ? 'last' : '', seqCells.has(i) ? 'seq' : ''].join(' ');
    const face = isCorner(i) ? `<img class="sq-pic" src="${CARDS}cardBack_red2.png" alt="" draggable="false"><span class="free">★</span>` : cardPic(c);
    const chipHtml = chip >= 0 ? `<i class="sq-chip t${chip} ${s.locked[i] ? 'lock' : ''}" data-key="chip-${i}-${chip}"></i>` : '';
    const removed = last && s.last.kind === 'remove' ? '<i class="sq-x">✕</i>' : '';
    return `<div class="${cls}" ${pick && tg.has(i) ? `data-cell="${i}"` : ''}>${face}${chipHtml}${removed}</div>`;
  }).join('');
  return `<div class="sq-board">${cells}</div>`;
}

export function teamsHtml(s, players) {
  const name = (id) => esc(players.find((p) => p.id === id)?.name || '?');
  return Array.from({ length: s.teams }, (_, t) => {
    const have = s.sequences.filter((q) => q.team === t).length;
    const members = s.seats.filter((id) => s.teamOf[id] === t);
    return `<div class="sq-team ${s.winTeam === t ? 'won' : ''}"><i class="sq-dot t${t}"></i>
      <div><b>${TEAM_NAMES[t]}</b><small>${members.map((id) => `${id === s.current ? '▶ ' : ''}${name(id)}`).join(', ')}</small></div>
      <span class="sq-seqs">${Array.from({ length: s.need }, (_, k) => `<i class="${k < have ? 'on' : ''}"></i>`).join('')}</span></div>`;
  }).join('');
}

export function sequenceStyles() {
  injectStyles('sequence', `
    .sq { display: flex; gap: 1.2rem; align-items: flex-start; justify-content: center; }
    .sq-board { display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px; background: #6b4a2b; padding: 6px; border-radius: 12px; box-shadow: 0 6px 0 #4a321c;
      width: var(--sq-size, 600px); aspect-ratio: 140 / 190; flex: none; }
    .sq-cell { position: relative; background: #f7f0dc; color: #22201b; border-radius: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center;
      font: 800 calc(var(--sq-size, 600px) / 24)/1 var(--display); overflow: hidden; }
    .sq-pic { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
    .sq-cell .s { font-size: 1.15em; line-height: .95; }
    .sq-cell.red { color: #c2382f; }
    .sq-cell.corner { background: #2a2a2a; color: var(--gold); }
    .sq-cell .free { position: relative; font-size: 1.6em; text-shadow: 0 1px 3px rgba(0,0,0,.7); }
    .sq-chip { position: absolute; left: 14%; right: 14%; top: 50%; aspect-ratio: 1; transform: translateY(-38%); border-radius: 50%; box-shadow: inset 0 -3px 0 rgba(0,0,0,.25), 0 2px 3px rgba(0,0,0,.35); }
    .sq-chip.t0, .sq-dot.t0 { background: #2f9e5b; } .sq-chip.t1, .sq-dot.t1 { background: #2f7bd6; } .sq-chip.t2, .sq-dot.t2 { background: #d6453d; }
    .sq-chip.lock::after { content: ''; position: absolute; inset: 26%; border-radius: 50%; border: 3px solid rgba(255,255,255,.85); }
    .sq-cell.last { outline: 4px solid var(--gold); outline-offset: -2px; z-index: 1; }
    .sq-cell.tgt { box-shadow: inset 0 0 0 3px var(--gold); cursor: pointer; }
    .sq-cell.tgt::after { content: ''; position: absolute; inset: 0; background: rgba(255, 214, 60, .45); animation: sq-glow 1s ease-in-out infinite alternate; }
    @keyframes sq-glow { from { opacity: .55; } to { opacity: 1; } }
    .sq-cell.tgt .sq-chip { outline: 3px dashed #fff; }
    .sq-x { position: absolute; inset: 0; display: grid; place-items: center; color: #c2382f; font-style: normal; font-size: 1.6em; }
    .sq-side { display: flex; flex-direction: column; gap: .7rem; min-width: 300px; max-width: 380px; text-align: left; }
    .sq-turn { font: 800 1.8rem/1.1 var(--display); }
    .sq-team { display: flex; align-items: center; gap: .6rem; background: rgba(0,0,0,.25); border-radius: 12px; padding: .5rem .7rem; }
    .sq-team small { display: block; font-weight: 600; opacity: .85; }
    .sq-team.won { outline: 3px solid var(--gold); }
    .sq-dot { width: 1.4rem; height: 1.4rem; border-radius: 50%; flex: none; }
    .sq-seqs { margin-left: auto; display: flex; gap: .25rem; }
    .sq-seqs i { width: .9rem; height: .9rem; border-radius: 3px; border: 2px solid var(--gold); }
    .sq-seqs i.on { background: var(--gold); }
    .sq-card { position: relative; overflow: hidden; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; background: #f7f0dc; color: #22201b; border-radius: 8px;
      font: 800 1.3rem/1 var(--display); width: 3.2rem; height: 4.4rem; box-shadow: 0 3px 0 var(--card-edge); flex: none; }
    .sq-card.red { color: #c2382f; }
    .sq-card .s { font-size: 1.4em; }
    .sq-last { display: flex; align-items: center; gap: .7rem; }
    .sq-note { font-size: .9rem; opacity: .85; }
    /* Phone */
    .sq-phone { display: flex; flex-direction: column; align-items: center; gap: .5rem; text-align: center; }
    .sq-phone .sq-board { --sq-size: min(94vw, calc((100dvh - 330px) * .737), 520px); gap: 2px; padding: 4px; }
    .sq-phone .sq-cell { border-radius: 3px; }
    .sq-hand { display: flex; gap: .3rem; justify-content: center; flex-wrap: nowrap; width: 100%; }
    .sq-hand button { border: 3px solid transparent; padding: 0; background: none; cursor: pointer; flex: 0 1 3.4rem; min-width: 0; }
    .sq-hand .sq-card { width: 100%; height: auto; aspect-ratio: .74; font-size: 1.15rem; }
    .sq-hand button.on .sq-card { outline: 3px solid var(--gold); transform: translateY(-6px); }
    .sq-hand button.dead .sq-card { opacity: .5; }
    .sq-hand button.jack .sq-card { box-shadow: 0 0 0 3px #f2c230, 0 3px 0 var(--card-edge); }
    .sq-status { font: 800 1.2rem var(--display); }
    .sq-status.mine { color: var(--gold); }
    .sq-mini { display: flex; gap: .4rem; justify-content: center; flex-wrap: wrap; font-size: .85rem; font-weight: 700; }
    .sq-mini span { display: inline-flex; align-items: center; gap: .3rem; background: rgba(0,0,0,.25); padding: .15rem .5rem; border-radius: 99px; }
    .sq-mini .sq-dot { width: .8rem; height: .8rem; }
  `);
}
