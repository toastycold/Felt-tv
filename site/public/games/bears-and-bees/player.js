// Phone view for The Bears and the Bees: tap a card, tap a glowing spot, turn it if you like, Play.
import { esc, nameOf } from '../../js/ui.js';
import { bbStyles, hiveSvg, cardSvg, lastLine, setupHtml, wireSetup } from './shared.js';
import { toMap, check, legalNow, rotations, kindOf, NAMES, spots as openSpots } from './rules.js';
import { OPTS } from './engine.js';

let ui = { k: '', sel: -1, at: null, rot: 0, target: null, give: -1 };

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  bbStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const vip = players[0]?.id === me;
  const hand = priv.hand || [];
  const k = `${s.moveN}|${s.phase}|${hand.join(',')}`;
  if (ui.k !== k) ui = { k, sel: -1, at: null, rot: 0, target: null, give: -1 };
  const redraw = () => renderPlayer(el, ctx);
  const ROUNDS = s.rounds || 3;
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="bb-phone" style="height:auto">${setupHtml(s, OPTS, vip)}</div>`;
    wireSetup(el, sendAction);
    return;
  }

  if (s.phase === 'roundover' || s.phase === 'over') {
    const ids = [...s.seats].sort((a, b) => s.totals[a] - s.totals[b]);
    el.innerHTML = `<div class="bb-phone" style="height:auto"><div class="bb-status ${s.winner?.includes(me) ? 'mine' : ''}">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win!' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : s.roundOut === me ? 'You went out!' : `Round ${s.round} of ${ROUNDS} over`}</div>
      ${ids.map((id) => `<div class="bb-row ${s.winner?.includes(id) ? 'won' : ''}"><div><b>${name(id)}</b><small>+${s.roundPts[id] || 0} this round</small></div><span class="bb-n">${s.totals[id]}</span></div>`).join('')}
      <div class="bb-hint">Lowest total wins.</div>${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }

  const mine = s.current === me;
  const canPlay = mine && (!s.played || s.bonusN > 0 || s.connAvail);
  const m = toMap(s.cells);
  const legal = canPlay ? legalNow(s, hand) : [];
  const playable = new Set(legal.map((p) => p.i));
  const id = hand[ui.sel];
  const forSel = ui.sel >= 0 ? legal.filter((p) => p.i === ui.sel) : [];
  const spotList = [...new Map(forSel.map((p) => [`${p.q},${p.r}`, [p.q, p.r]])).values()];
  let ghost = null;
  if (ui.at && id !== undefined) {
    const c = check(m, id, ui.at[0], ui.at[1], ui.rot);
    ghost = { id, q: ui.at[0], r: ui.at[1], rot: ui.rot, ok: c.ok, touch: c.touch };
  }
  const kind = id !== undefined ? kindOf(id) : '';
  const others = s.seats.filter((x) => x !== me);
  const needTarget = ghost?.ok && (kind === 'worker' || kind === 'bear');
  const needGive = ghost?.ok && kind === 'bear' && hand.length > 1;
  const ready = ghost?.ok && (!needTarget || ui.target) && (!needGive || ui.give >= 0);

  let status, hint = '', btns = '', pick = '';
  if (mine) {
    const extra = s.played ? [s.connAvail ? 'a connected play (touching your first card)' : '', s.bonusN ? (s.bonusN > 1 ? `${s.bonusN} bonus plays` : 'a bonus play') : ''].filter(Boolean).join(' and ') : '';
    status = `<div class="bb-status mine">${extra ? `You have ${extra}!` : 'Your turn'}</div>`;
    if (!canPlay) hint = '';
    else if (ui.sel < 0) hint = legal.length ? (s.played ? 'Play another card, or tap Done.' : 'Tap a card. Faded ones don\'t fit anywhere right now.') : (s.played ? 'Nothing else fits. Tap Done.' : 'Nothing fits. Draw a card, or throw one away for two.');
    else if (!ui.at) hint = spotList.length ? `Tap a glowing spot for your ${NAMES[kind]}.` : 'That card doesn\'t fit anywhere yet.';
    else if (!ghost.ok) hint = check(m, id, ui.at[0], ui.at[1], ui.rot).why || '';
    else hint = `${ghost.touch >= 3 && kind !== 'bear' ? `Touches ${ghost.touch}: ${s.opts?.addBonus && ghost.touch > 3 ? `${ghost.touch - 2} bonus plays!` : 'you\'ll play again!'} ` : ''}${needTarget && !ui.target ? (kind === 'worker' ? 'Who has to draw a card?' : 'Who gets a card from you?') : needGive && ui.give < 0 ? 'Tap the card from your hand to give away.' : 'Tap Play.'}`;
    if (needTarget) pick = `<div class="bb-pick">${others.map((o) => `<button class="btn btn-ghost ${ui.target === o ? 'on' : ''}" data-target="${o}">${name(o)}</button>`).join('')}</div>`;
    if (ui.at && ghost) btns += `${rotations(id).length > 1 ? '<button class="btn btn-ghost" data-act="rot">⟳ Turn</button>' : ''}<button class="btn btn-primary" data-act="play" ${ready ? '' : 'disabled'}>Play</button>`;
    else if (s.played) btns += '<button class="btn btn-primary" data-act="done">Done</button>';
    else if (!legal.length || ui.sel < 0) {
      if (s.deckLeft || s.discardN) btns += `<button class="btn btn-ghost" data-act="draw">Draw a card</button><button class="btn btn-ghost" data-act="swap" ${ui.sel >= 0 ? '' : 'disabled'}>Throw ${ui.sel >= 0 ? 'it' : 'one'} away, draw 2</button>`;
      else if (!legal.length) btns += '<button class="btn btn-primary" data-act="pass">Pass</button>';
    }
    if (ui.sel >= 0 && !ui.at && !s.played && (s.deckLeft || s.discardN)) btns = '<button class="btn btn-ghost" data-act="swap">Throw it away, draw 2</button>';
  } else {
    status = `<div class="bb-status">${name(s.current)}'s turn${s.played && s.bonus ? ' (playing again)' : ''}</div>`;
    hint = lastLine(s, (x) => (x === me ? 'You' : nameOf(x, players)));
  }
  const mini = s.seats.map((x) => `<span class="${x === s.current ? 'now' : ''}">${name(x)} · ${s.handCounts?.[x] ?? 0} cards · ${s.totals[x] || 0} pts</span>`).join('');
  const giving = needGive;
  const handHtml = `<div class="bb-hand" style="--hw:${hand.length > 10 ? 2.6 : hand.length > 8 ? 3 : 3.4}rem">${hand.map((c, i) => `<button data-card="${i}" class="${i === ui.sel ? 'on' : ''} ${canPlay && !playable.has(i) && !giving ? 'dead' : ''} ${giving && ui.give === i ? 'on' : ''}">${cardSvg(c, 0)}</button>`).join('')}</div>`;
  el.innerHTML = `<div class="bb-phone">${status}<div class="bb-mini">${mini}</div><div class="bb-felt">${hiveSvg(s.cells, { spots: ui.at ? [] : spotList, ghost, last: s.last, pick: true })}</div>
    <div class="bb-hint">${esc(hint)}</div>${pick}<div class="bb-btns">${btns}</div>${handHtml}</div>`;
  const root = el.querySelector('.bb-phone');
  root.style.setProperty('--bh', `${Math.max(420, innerHeight - root.getBoundingClientRect().top - scrollY - 10)}px`);

  el.querySelectorAll('[data-card]').forEach((b) => (b.onclick = () => {
    if (!mine) return;
    const i = Number(b.dataset.card);
    if (giving && i !== ui.sel) { ui.give = ui.give === i ? -1 : i; return redraw(); }
    if (ui.sel === i) { ui.sel = -1; ui.at = null; } else { ui.sel = i; ui.at = null; ui.target = null; ui.give = -1; }
    redraw();
  }));
  el.querySelectorAll('[data-q]').forEach((d) => (d.onclick = () => {
    if (ui.sel < 0) return;
    const q = Number(d.dataset.q), r = Number(d.dataset.r);
    if (ui.at && ui.at[0] === q && ui.at[1] === r) { ui.at = null; return redraw(); }
    ui.at = [q, r];
    const fit = forSel.find((p) => p.q === q && p.r === r);
    ui.rot = fit ? fit.rot : 0;
    redraw();
  }));
  el.querySelectorAll('[data-target]').forEach((b) => (b.onclick = () => { ui.target = b.dataset.target; redraw(); }));
  el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => {
    const a = b.dataset.act;
    if (a === 'rot') {
      // Step to the next turn that fits here (or just the next turn if none do).
      const rots = rotations(id);
      const fits = forSel.filter((p) => p.q === ui.at[0] && p.r === ui.at[1]).map((p) => p.rot);
      const list = fits.length > 1 ? fits : rots;
      ui.rot = list[(list.indexOf(ui.rot) + 1) % list.length] ?? list[0];
      return redraw();
    }
    if (a === 'play') return sendAction('game:play', { card: ui.sel, q: ui.at[0], r: ui.at[1], rot: ui.rot, target: ui.target, give: ui.give });
    if (a === 'done') return sendAction('game:done', {});
    if (a === 'draw') return sendAction('game:draw', {});
    if (a === 'swap') return sendAction('game:swap', { card: ui.sel });
    if (a === 'pass') return sendAction('game:pass', {});
  }));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';

let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  if (s.phase !== 'play' || s.current !== me) return true;
  const k = `${s.moveN}`;
  if (botSent === k) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = k;
  sendAction(mv[0], mv[1]);
  return true;
}
export { openSpots };
