// Phone view for Mastermind: tap colors to fill the row, tap a peg to take it out, Guess.
import { nameOf } from '../../js/ui.js';
import { dragCards } from '../../js/drag.js';
import { mmStyles, peg, fbHtml, setupHtml, wireSetup, scoresHtml, esc } from './shared.js';
import { PEG_NAMES } from './rules.js';

let ui = { k: '', row: [] };

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  mmStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  if (s.phase === 'setup') { el.innerHTML = `<div class="mm-phone">${setupHtml(s, vip)}</div>`; wireSetup(el, sendAction); return; }
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const guesses = priv.guesses || [];
  if (s.phase !== 'play') {
    el.innerHTML = `<div class="mm-phone"><div class="mm-big">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : `Round ${s.round} of ${s.rounds} done`}</div>
      <div class="mm-build" style="--ps:2rem">${s.reveal.code.map((c) => peg(c)).join('')}</div>${scoresHtml(s, name)}
      ${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }
  const k = `${s.round}|${guesses.length}`;
  if (ui.k !== k) ui = { k, row: ui.k.split('|')[0] === String(s.round) ? ui.row.map(() => null) : [] };
  while (ui.row.length < s.len) ui.row.push(null);
  ui.row.length = s.len;
  const d = s.done[me];
  const left = s.max - guesses.length;
  const next = ui.row.indexOf(null);
  const full = next < 0;
  const others = s.seats.filter((x) => x !== me).map((x) => `${name(x)} ${s.done[x] ? (s.done[x].solved ? `✓${s.done[x].n}` : '✗') : `${(s.boards[x] || []).length}`}`).join(' · ');
  const hist = guesses.map((h, i) => `<div class="mm-line"><small>${i + 1}</small><span class="pegs">${h.g.map((c) => peg(c)).join('')}</span>${fbHtml(h.fb, s.len)}</div>`).join('');
  const redraw = () => renderPlayer(el, ctx);
  el.innerHTML = `<div class="mm-phone">
    <div class="mm-big">${d ? (d.solved ? `Cracked it in ${d.n}! 🎉` : 'Out of guesses') : `${left} guess${left === 1 ? '' : 'es'} left`}</div>
    ${d ? '<p class="mm-note">Waiting for everyone else…</p>' : `<div class="mm-build">${ui.row.map((c, i) => `<button data-slot="${i}" class="${i === next ? 'next' : ''}" aria-label="${c == null ? 'empty' : PEG_NAMES[c]}">${peg(c ?? -1, c == null ? 'hole' : '')}</button>`).join('')}</div>
      <div class="mm-pal">${Array.from({ length: s.colors }, (_, c) => `<button data-c="${c}" class="${full ? 'full' : ''}" ${s.dupes || !ui.row.includes(c) ? '' : 'disabled'} aria-label="${PEG_NAMES[c]}">${peg(c)}</button>`).join('')}</div>
      <div class="mm-btns"><button class="btn btn-ghost" data-clear ${ui.row.some((c) => c != null) ? '' : 'disabled'}>Clear</button><button class="btn btn-primary btn-big" data-guess ${full ? '' : 'disabled'}>Guess</button></div>`}
    <div class="mm-key"><span><i class="b"></i> right color, right spot</span><span><i class="w"></i> right color, wrong spot</span></div>
    ${hist ? `<div class="mm-hist">${hist}</div>` : ''}
    <p class="mm-note" style="font-size:.8rem">${others}</p></div>`;
  el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { const i = ui.row.indexOf(null); if (i >= 0) { ui.row[i] = Number(b.dataset.c); navigator.vibrate?.(8); redraw(); } }));
  el.querySelectorAll('[data-slot]').forEach((b) => (b.onclick = () => { ui.row[Number(b.dataset.slot)] = null; redraw(); }));
  el.querySelector('[data-clear]')?.addEventListener('click', () => { ui.row = ui.row.map(() => null); redraw(); });
  // Drag a color from the palette into any hole (replacing what's there), or drag a placed peg to
  // another hole to swap them, or off the row to take it out.
  if (!d) dragCards(el, {
    from: '[data-c]:not([disabled]), [data-slot]',
    what: (b) => (b.dataset.c != null ? { c: Number(b.dataset.c) } : ui.row[Number(b.dataset.slot)] != null ? { from: Number(b.dataset.slot) } : null),
    targets: (p) => [...el.querySelectorAll('[data-slot]')].filter((b) => Number(b.dataset.slot) !== p.from).concat(p.from != null ? [el.querySelector('.mm-pal')] : []),
    drop: (p, t) => {
      if (t.dataset.slot == null) { ui.row[p.from] = null; return redraw(); }
      const j = Number(t.dataset.slot);
      if (p.from != null) [ui.row[j], ui.row[p.from]] = [ui.row[p.from], ui.row[j]];
      else ui.row[j] = p.c;
      navigator.vibrate?.(8); redraw();
    },
  });
  el.querySelector('[data-guess]')?.addEventListener('click', () => sendAction('game:guess', { guess: ui.row }));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  const k = `${s.round}|${(s.boards?.[me] || []).length}`;
  if (botSent === k) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = k; setTimeout(() => sendAction(mv[0], mv[1]), 1500); return true;
}
