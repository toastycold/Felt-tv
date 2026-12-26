// TV view for Rummikub: the whole table, whose turn, racks and scores.
import { nameOf } from '../../js/ui.js';
import { rmStyles, groupHtml, tile, esc } from './shared.js';

export function renderBoard(el, { state: s, players, sendAction }) {
  rmStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  if (s.phase === 'setup') {
    el.innerHTML = `<div style="text-align:center;display:grid;gap:.8rem;justify-items:center"><h2 style="margin:0;font:900 3rem var(--display)">Rummikub</h2>
      <p class="rm-note" style="font-size:1.2rem;max-width:44rem">Everyone gets 14 tiles. Make runs and sets, and rearrange the table to fit your tiles in. Your first play needs 30 points. First to empty their rack wins.</p>
      <div class="rm-pick">Rounds ${[1, 3, 5].map((n) => `<button class="btn btn-ghost ${s.rounds === n ? 'on' : ''}" data-r="${n}">${n}</button>`).join('')}</div>
      <button class="btn btn-primary btn-big" data-begin data-tv-primary>Start</button></div>`;
    el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => sendAction('game:set', { rounds: Number(b.dataset.r) })));
    el.querySelector('[data-begin]').onclick = () => sendAction('game:begin');
    return;
  }
  const fresh = new Set(s.last?.kind === 'play' ? s.last.tiles : []);
  const seats = s.seats.map((id) => `<div class="rm-seat ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)}<br><small>${s.phase === 'play' ? `${s.rackCounts[id]} tiles${s.melded[id] ? '' : ' · needs 30 to start'}` : `${s.roundPts[id] >= 0 ? '+' : ''}${s.roundPts[id]}`}</small></span><b>${s.scores[id]}</b></div>`).join('');
  let head;
  if (s.phase === 'play') {
    const l = s.last;
    head = `<div class="rm-big" style="font-size:1.7rem">${name(s.current)}'s turn <small style="font-size:.6em;opacity:.8">${l ? `· ${name(l.by)} ${l.kind === 'play' ? `played ${l.tiles.length} tile${l.tiles.length > 1 ? 's' : ''}` : l.kind === 'draw' ? 'drew a tile' : 'passed'}` : ''}</small></div>`;
  } else {
    head = `<div class="rm-big" style="font-size:1.8rem">${s.phase === 'over' ? `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}! 🎉` : s.outBy ? `${name(s.outBy)} went out!` : 'Out of tiles: lowest rack wins'}
      <button class="btn btn-primary" data-next data-tv-primary style="margin-left:1rem">${s.phase === 'over' ? 'Play again' : 'Next round'}</button></div>
      <div style="display:flex;gap:1rem;flex-wrap:wrap;--tw:1.4rem">${s.seats.filter((id) => s.revealRacks?.[id]?.length).map((id) => `<div style="display:flex;gap:2px;align-items:center"><b>${name(id)}:&nbsp;</b>${s.revealRacks[id].map((t) => tile(t)).join('')}</div>`).join('')}</div>`;
  }
  const n = s.table.flat().length + s.table.length * 0.6;
  const tw = n > 95 ? '1.25rem' : n > 70 ? '1.5rem' : n > 45 ? '1.8rem' : '2.2rem';
  el.innerHTML = `<div class="rm-tv" style="--tw:${tw}"><div class="rm-main">${head}<div class="rm-table">${s.table.map((g) => groupHtml(g, { tileCls: (id) => (fresh.has(id) ? 'new' : '') })).join('') || '<p class="rm-note">The table is empty.</p>'}</div></div>
    <div class="rm-side">${seats}<p class="rm-note">Tile pool: ${s.poolLeft}</p><p class="rm-note" style="font-size:.85rem">Leftover tiles count against you (joker 30). The winner gets them all.</p></div></div>`;
  el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
}
