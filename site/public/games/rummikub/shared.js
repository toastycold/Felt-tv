// Rummikub drawing: tiles, groups, styles.
import { injectStyles, esc } from '../../js/ui.js';
import { TILES, COLORS, groupInfo } from './rules.js';

export function tile(id, { attr = '', cls = '' } = {}) {
  const t = TILES[id];
  if (t.j) return `<button class="rm-tile joker ${cls}" ${attr}><b>☺</b></button>`;
  return `<button class="rm-tile ${cls}" style="--k:${COLORS[t.c]}" ${attr}><b>${t.n}</b></button>`;
}
export function groupHtml(g, { attr = '', cls = '', tileAttr = () => '', tileCls = () => '' } = {}) {
  const info = groupInfo(g);
  return `<div class="rm-group ${info.ok ? '' : 'bad'} ${cls}" ${attr}>${(info.ok ? info.order : g).map((id) => tile(id, { attr: tileAttr(id), cls: tileCls(id) })).join('')}</div>`;
}
export { esc };
export function rmStyles() {
  injectStyles('rummikub', `
    .rm-tile { position: relative; width: var(--tw, 1.9rem); height: calc(var(--tw, 1.9rem) * 1.32); border-radius: .3rem; border: 0; padding: 0; background: linear-gradient(#fffaf0, #f0e6cf); color: var(--k); box-shadow: 0 2px 0 #b9a882, 0 3px 4px rgba(0,0,0,.35); display: grid; place-items: center; flex: none; }
    .rm-tile b { font: 900 calc(var(--tw, 1.9rem) * .62) var(--display); line-height: 1; }
    .rm-tile.joker b { font-size: calc(var(--tw, 1.9rem) * .8); background: linear-gradient(135deg, #d32f2f, #1565c0 60%, #ef8c00); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .rm-tile[data-t] { cursor: pointer; }
    .rm-tile.sel { transform: translateY(-16%); box-shadow: 0 0 0 3px #ffe27a, 0 6px 8px rgba(0,0,0,.4); }
    .rm-tile.new { box-shadow: 0 0 0 2px #7be07b, 0 3px 4px rgba(0,0,0,.35); }
    .rm-group { display: flex; gap: 2px; padding: .2rem; border-radius: 8px; background: rgba(0,0,0,.18); }
    .rm-group.target { box-shadow: inset 0 0 0 2px rgba(255,226,122,.8); cursor: pointer; }
    .rm-group.bad, .rm-group.bad.target { background: rgba(229,57,53,.65); box-shadow: inset 0 0 0 2px #ff6b6b, 0 0 0 2px rgba(255,107,107,.5); }
    .rm-table { display: flex; flex-wrap: wrap; gap: .35rem; align-content: flex-start; justify-content: center; }
    .rm-big { font: 800 1.2rem var(--display); color: var(--gold); }
    .rm-note { opacity: .85; margin: 0; }
    .rm-seat { display: grid; grid-template-columns: 1fr auto; gap: .5rem; align-items: center; padding: .3rem .6rem; border-radius: 10px; background: rgba(0,0,0,.25); font-weight: 700; text-align: left; }
    .rm-seat.now { box-shadow: inset 0 0 0 3px #ffe27a; } .rm-seat.won { background: rgba(242,194,48,.3); } .rm-seat small { opacity: .8; font-weight: 600; }
    .rm-tv { display: flex; gap: 1.2rem; height: calc(100vh - 120px); --tw: clamp(1.4rem, 3.6vh, 2.2rem); }
    .rm-tv .rm-main { flex: 1; display: flex; flex-direction: column; gap: .6rem; min-width: 0; }
    .rm-tv .rm-side { width: 320px; display: flex; flex-direction: column; gap: .45rem; justify-content: center; }
    .rm-phone { display: flex; flex-direction: column; gap: .4rem; text-align: center; height: calc(100dvh - 70px); --tw: clamp(1.45rem, 6.6vw, 2.1rem); }
    .rm-phone .rm-table { flex: 1; overflow-y: auto; min-height: 5rem; padding: .3rem; border-radius: 12px; background: rgba(0,0,0,.15); --tw: clamp(1.2rem, 5.6vw, 1.7rem); }
    .rm-rack { display: flex; flex-wrap: wrap; gap: 3px; justify-content: center; padding: .4rem; border-radius: 12px; background: linear-gradient(#7a5233, #5a3a22); }
    .rm-btns { display: flex; gap: .35rem; justify-content: center; flex-wrap: wrap; }
    .rm-btns .btn { padding: .4rem .7rem; }
    .rm-pick { display: flex; gap: .3rem; justify-content: center; flex-wrap: wrap; align-items: center; }
    .rm-pick .on { box-shadow: inset 0 0 0 3px var(--gold); }
    @media (orientation: landscape) and (max-height: 520px) { .rm-phone { --tw: clamp(1.3rem, 3.4vw, 1.9rem); } .rm-phone .rm-table { --tw: 1.25rem; } }
  `);
}
