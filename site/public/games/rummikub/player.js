// Phone view for Rummikub. You work on a draft of the table: tap tiles (from your rack or the table)
// to pick them up, then tap a group to drop them there, or New group. Red groups aren't valid yet.
// Play it when everything's valid, or Draw a tile.
import { nameOf } from '../../js/ui.js';
import { flyNew } from '../../js/fly.js';
import { dragCards } from '../../js/drag.js';
import { rmStyles, groupHtml, tile, esc } from './shared.js';
import { TILES, groupInfo, isJ } from './rules.js';

let ui = { k: '', table: [], rack: [], sel: [], sort: 'color' };
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  rmStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="rm-phone" style="height:auto"><div class="rm-big">Rummikub</div><p class="rm-note">Make runs (same color, in a row) and sets (same number, different colors). Your first play needs 30 points from your own tiles.</p>
      ${vip ? `<div class="rm-pick">Rounds ${[1, 3, 5].map((n) => `<button class="btn btn-ghost ${s.rounds === n ? 'on' : ''}" data-r="${n}">${n}</button>`).join('')}</div><button class="btn btn-primary btn-big" data-begin>Start</button>` : '<p class="rm-note">Waiting for the host to start…</p>'}</div>`;
    el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => sendAction('game:set', { rounds: Number(b.dataset.r) })));
    el.querySelector('[data-begin]')?.addEventListener('click', () => sendAction('game:begin'));
    return;
  }
  const seats = s.seats.map((id) => `<span>${name(id)} <b>${s.phase === 'play' ? s.rackCounts[id] : s.scores[id]}</b></span>`).join(' · ');
  if (s.phase !== 'play') {
    el.innerHTML = `<div class="rm-phone" style="height:auto"><div class="rm-big">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : s.outBy === me ? 'You went out! 🎉' : s.outBy ? `${name(s.outBy)} went out` : 'Out of tiles'}</div>
      <p class="rm-note">This round: ${s.roundPts[me] >= 0 ? '+' : ''}${s.roundPts[me]}</p>${s.seats.map((id) => `<div class="rm-seat ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)}</span><b>${s.scores[id]}</b></div>`).join('')}
      ${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }
  const rack = priv.rack || [], mine = s.current === me;
  const k = `${s.moveN}|${rack.join(',')}`;
  if (ui.k !== k) ui = { ...ui, k, table: s.table.map((g) => [...g]), rack: [...rack], sel: [] };
  const fromRack = new Set(rack), onTable = new Set(s.table.flat());
  const draftTiles = ui.table.flat();
  const added = draftTiles.filter((t) => fromRack.has(t));
  const changed = added.length > 0 || JSON.stringify(ui.table) !== JSON.stringify(s.table);
  const allOk = ui.table.every((g) => groupInfo(g).ok);
  let meldMsg = '';
  if (!s.melded[me] && added.length) {
    const fresh = ui.table.filter((g) => g.some((t) => fromRack.has(t)));
    const pure = fresh.every((g) => g.every((t) => fromRack.has(t)));
    const v = fresh.reduce((a, g) => a + (groupInfo(g).ok ? groupInfo(g).value : 0), 0);
    meldMsg = !pure ? 'Your first play can only use your own tiles' : `First play: ${v}/30 points`;
  }
  const firstOk = s.melded[me] || (meldMsg.startsWith('First play') && Number(meldMsg.match(/(\d+)\//)[1]) >= 30 && s.table.every((g) => ui.table.some((h) => h.length === g.length && g.every((t) => h.includes(t)))));
  const canPlay = mine && added.length && allOk && firstOk;
  const sortKey = ui.sort === 'color' ? (i) => (isJ(i) ? 999 : TILES[i].c * 20 + TILES[i].n) : (i) => (isJ(i) ? 999 : TILES[i].n * 10 + TILES[i].c);
  const rackShown = [...ui.rack].sort((a, b) => sortKey(a) - sortKey(b));
  const sel = new Set(ui.sel);
  const tAttr = (id) => (mine && (s.melded[me] || fromRack.has(id)) ? `data-t="${id}"` : '');
  const tCls = (id) => `${sel.has(id) ? 'sel' : ''} ${fromRack.has(id) ? 'new' : ''}`;
  let say = mine ? (ui.sel.length ? `Holding ${ui.sel.length} tile${ui.sel.length > 1 ? 's' : ''}: tap a group or New group` : changed ? (allOk ? (firstOk ? 'Looks good! Play it' : meldMsg) : 'Fix the red groups') : s.melded[me] ? 'Your turn: tap tiles to move them' : 'Your turn: make 30+ points from your tiles') : `${name(s.current)}'s turn`;
  if (mine && meldMsg && !ui.sel.length) say += ` · ${meldMsg}`;
  el.innerHTML = `<div class="rm-phone"><div class="rm-big" style="font-size:1rem">${say}</div>
    <div class="rm-table">${ui.table.map((g, i) => groupHtml(g, { attr: mine && ui.sel.length ? `data-g="${i}"` : '', cls: mine && ui.sel.length ? 'target' : '', tileAttr: tAttr, tileCls: tCls })).join('') || '<p class="rm-note">The table is empty.</p>'}</div>
    ${mine ? `<div class="rm-btns">${ui.sel.length ? `<button class="btn btn-ghost" data-newg>New group</button>${ui.sel.every((t) => fromRack.has(t)) ? '<button class="btn btn-ghost" data-back>Back to rack</button>' : ''}` : ''}
      ${changed ? `<button class="btn btn-primary" data-play ${canPlay ? '' : 'disabled'}>Play it</button><button class="btn btn-ghost" data-reset>Undo all</button>` : `<button class="btn btn-primary" data-draw>${s.poolLeft ? 'Draw a tile' : 'Pass'}</button>`}</div>` : ''}
    <div class="rm-rack">${rackShown.map((id) => tile(id, { attr: `data-tid="${id}" ${mine ? `data-t="${id}"` : ''}`, cls: sel.has(id) ? 'sel' : '' })).join('') || '<span class="rm-note">Rack empty!</span>'}</div>
    <div class="rm-pick" style="font-size:.8rem"><button class="btn btn-ghost" data-sort style="padding:.2rem .6rem">Sort by ${ui.sort === 'color' ? 'number' : 'color'}</button> ${seats} · pool ${s.poolLeft}</div></div>`;
  { const real = [...rack].sort((a, b) => sortKey(a) - sortKey(b)); flyNew(el, 'rm-rack', real, real.map((id) => el.querySelector(`.rm-rack [data-tid="${id}"]`)), null); }
  const redraw = () => renderPlayer(el, ctx);
  const take = () => { const t = new Set(ui.sel); ui.table = ui.table.map((g) => g.filter((x) => !t.has(x))).filter((g) => g.length); ui.rack = ui.rack.filter((x) => !t.has(x)); const got = ui.sel; ui.sel = []; return got; };
  el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const id = Number(b.dataset.t); ui.sel = sel.has(id) ? ui.sel.filter((x) => x !== id) : [...ui.sel, id]; redraw(); }));
  el.querySelectorAll('[data-g]').forEach((g) => (g.onclick = () => {
    const target = ui.table[Number(g.dataset.g)]; const got = take();
    const idx = ui.table.indexOf(target);
    if (idx >= 0) ui.table[idx] = [...target, ...got]; else ui.table.push(got);
    ui.table = ui.table.map((x) => (groupInfo(x).ok ? groupInfo(x).order : x)); redraw();
  }));
  el.querySelector('[data-newg]')?.addEventListener('click', () => { const got = take(); ui.table.push(got); redraw(); });
  el.querySelector('[data-back]')?.addEventListener('click', () => { const got = take(); ui.rack.push(...got); redraw(); });
  // Drag a tile (or the tiles you picked up, if it's one of them) onto a group, onto open table to start
  // a new group, or back to your rack.
  dragCards(el, {
    from: '[data-t]',
    what: (b) => (mine ? Number(b.dataset.t) : null),
    targets: (t) => [...el.querySelectorAll('.rm-table .rm-group'), el.querySelector('.rm-table'), fromRack.has(t) ? el.querySelector('.rm-rack') : null],
    drop: (t, target) => {
      ui.sel = ui.sel.includes(t) ? ui.sel : [t];
      if (target.classList.contains('rm-rack')) { if (!ui.sel.every((x) => fromRack.has(x))) ui.sel = [t]; const got = take(); ui.rack.push(...got); return redraw(); }
      const k = [...el.querySelectorAll('.rm-table .rm-group')].indexOf(target);
      const into = k >= 0 ? ui.table[k] : null;
      const got = take();
      const idx = into ? ui.table.indexOf(into) : -1;
      if (idx >= 0) ui.table[idx] = [...into, ...got]; else ui.table.push(got);
      ui.table = ui.table.map((x) => (groupInfo(x).ok ? groupInfo(x).order : x));
      redraw();
    },
  });
  el.querySelector('[data-reset]')?.addEventListener('click', () => { ui.k = ''; redraw(); });
  el.querySelector('[data-sort]')?.addEventListener('click', () => { ui.sort = ui.sort === 'color' ? 'number' : 'color'; redraw(); });
  el.querySelector('[data-draw]')?.addEventListener('click', () => sendAction('game:draw', {}));
  el.querySelector('[data-play]')?.addEventListener('click', () => sendAction('game:play', { table: ui.table }));
  void onTable;
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  if (s.phase !== 'play' || s.current !== me || botSent === `${s.moveN}`) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = `${s.moveN}`; setTimeout(() => sendAction(mv[0], mv[1]), 900); return true;
}
