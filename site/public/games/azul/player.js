// Phone view for Azul: tap a color in a factory or the middle, then tap a pattern line (or the floor).
import { nameOf } from '../../js/ui.js';
import { azStyles, atile, boardHtml, esc } from './shared.js';
import { lineOk, FIRST } from './rules.js';

let ui = { k: '', pick: null };
export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  azStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="az-phone"><div class="az-big">Azul</div><p class="az-note">Take tiles, fill your pattern lines, tile your wall.</p>${vip ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="az-note">Waiting for the host to start…</p>'}</div>`;
    el.querySelector('[data-begin]')?.addEventListener('click', () => sendAction('game:begin'));
    return;
  }
  const b = s.boards[me], mine = s.phase === 'play' && s.current === me;
  const k = `${s.moveN}`;
  if (ui.k !== k) ui = { k, pick: null };
  const others = s.seats.map((id) => `<span>${name(id)} <b>${s.scores[id]}</b></span>`).join(' · ');
  if (s.phase !== 'play') {
    const t = s.tally?.[me];
    el.innerHTML = `<div class="az-phone"><div class="az-big">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : `Round ${s.round} scored`}</div>
      ${t ? `<p class="az-note">+${t.pts} from your wall${t.floor ? `, ${t.floor} from the floor` : ''}${t.bonus ? `, +${t.bonus.pts} bonus` : ''}</p>` : ''}
      ${boardHtml(b, { fresh: t?.placed || [] })}<div class="az-others">${others}</div>${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }
  const pk = ui.pick;
  const isSel = (from, c) => pk && pk.from === from && pk.color === c;
  const pickAttr = (from, c) => (mine && c !== FIRST && c >= 0 ? `data-pick="${from}:${c}"` : '');
  const facs = s.factories.map((f, i) => `<div class="az-fac ${f.length ? "" : "az-done"}">${[0, 1, 2, 3].map((j) => atile(f[j] ?? -1, { attr: pickAttr(i, f[j] ?? -1), cls: isSel(i, f[j]) ? 'sel' : '' })).join('')}</div>`).join('');
  const center = `<div class="az-center">${s.center.length ? [...s.center].sort((a, b) => (a === FIRST ? -1 : b === FIRST ? 1 : a - b)).map((t) => atile(t, { attr: pickAttr('center', t), cls: isSel('center', t) ? 'sel' : '' })).join('') : '<small class="az-note">Middle is empty</small>'}</div>`;
  let say;
  if (!mine) say = `${name(s.current)}'s turn`;
  else if (!pk) say = 'Tap a color to take';
  else { const pool = pk.from === 'center' ? s.center : s.factories[pk.from]; const n = pool.filter((t) => t === pk.color).length; say = `Taking ${n}. Tap a line, or the floor`; }
  el.innerHTML = `<div class="az-phone"><div class="az-big">${say}</div><div class="az-facs">${facs}</div>${center}
    ${boardHtml(b, { lineAttr: (r) => (pk && lineOk(b, r, pk.color) ? `data-line="${r}"` : ''), floorAttr: pk ? 'data-line="-1"' : '' })}
    <div class="az-others">${others} · round ${s.round}</div></div>`;
  el.querySelectorAll('[data-pick]').forEach((t) => (t.onclick = () => { const [from, c] = t.dataset.pick.split(':'); ui.pick = isSel(from === 'center' ? 'center' : Number(from), Number(c)) ? null : { from: from === 'center' ? 'center' : Number(from), color: Number(c) }; renderPlayer(el, ctx); }));
  el.querySelectorAll('[data-line]').forEach((l) => (l.onclick = () => sendAction('game:take', { from: pk.from, color: pk.color, line: Number(l.dataset.line) })));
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
