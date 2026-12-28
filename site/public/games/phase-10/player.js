// Phone view for Phase 10. Draw (deck or discard), then: tap cards for your phase (group 1, then group 2)
// and lay it down; once it's down, tap cards and then a group on the table to hit; tap one card to discard.
import { nameOf } from '../../js/ui.js';
import { flyNew } from '../../js/fly.js';
import { dragCards } from '../../js/drag.js';
import { p10Styles, pcard, groupsHtml, sortHand, PHASE_LIST, esc, phaseName } from './shared.js';
import { PHASES, isSkip, validGroup, groupName } from './rules.js';

let ui = { k: '', sel: [], g1: null, target: null };
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  p10Styles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const vip = players[0]?.id === me;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  if (s.phase === 'setup') {
    el.innerHTML = `<div class="p10-phone"><div class="p10-big">Phase 10</div><ol class="p10-list" style="grid-template-rows:none;grid-auto-flow:row">${PHASE_LIST.map((x) => `<li>${x.replace(/^\d+\. /, '')}</li>`).join('')}</ol>${vip ? '<button class="btn btn-primary btn-big" data-begin>Start</button>' : '<p class="p10-note">Waiting for the host to start…</p>'}</div>`;
    el.querySelector('[data-begin]')?.addEventListener('click', () => sendAction('game:begin'));
    return;
  }
  const seats = s.seats.map((id) => `<div class="p10-seat ${id === s.current ? 'now' : ''} ${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)} <small>${s.phase === 'play' ? `${s.handCounts[id]} cards` : `+${s.roundPts[id]}`}</small></span><span class="ph ${s.made?.[id] ? 'made' : ''}">Phase ${Math.min(10, s.phases[id] + 1)}</span><b>${s.scores[id]}</b></div>`).join('');
  if (s.phase !== 'play') {
    el.innerHTML = `<div class="p10-phone"><div class="p10-big">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win! 🎉' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : s.wentOut === me ? 'You went out! 🎉' : `${name(s.wentOut)} went out`}</div>
      <p class="p10-note">${s.made?.[me] ? 'You made your phase. On to the next one!' : 'You didn\'t make your phase this hand. Try it again next hand.'}</p>${seats}${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next hand'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }
  const hand = sortHand(priv.hand || []), mine = s.current === me, ph = s.phases[me], spec = PHASES[ph];
  const k = `${s.moveN}|${hand.join(',')}`;
  if (ui.k !== k) ui = { k, sel: [], g1: null, target: null };
  const top = s.discard[s.discard.length - 1];
  const step = !mine ? 'wait' : !s.drew ? 'draw' : 'act';
  const laying = !s.made[me] && spec.length > 1 && ui.g1;   // picking group 2
  const sel = ui.sel;
  const curSpec = laying ? spec[1] : spec[0];
  const selOk = sel.length > 0 && validGroup(sel, curSpec[0], curSpec[1]);
  let say = '', btns = '', extra = '';
  if (step === 'wait') say = `${name(s.current)}'s turn`;
  else if (step === 'draw') { say = 'Draw a card'; btns = `<button class="btn btn-primary" data-draw="deck">Draw from the deck</button>${top != null && !isSkip(top) ? '<button class="btn btn-ghost" data-draw="discard">Take the discard</button>' : ''}`; }
  else {
    if (!s.made[me]) {
      say = laying ? `Now tap the cards for your ${groupName(spec[1])}` : sel.length ? (selOk ? `That's a ${groupName(curSpec)}!` : `Your ${groupName(curSpec)}: keep tapping cards`) : `Lay down your phase, or tap one card to discard`;
      if (spec.length === 1) btns += `<button class="btn btn-primary" data-lay ${selOk ? '' : 'disabled'}>Lay down phase</button>`;
      else if (!laying) btns += `<button class="btn btn-primary" data-g1 ${selOk ? '' : 'disabled'}>That's my ${groupName(spec[0])} →</button>`;
      else btns += `<button class="btn btn-primary" data-lay ${selOk ? '' : 'disabled'}>Lay down phase</button><button class="btn btn-ghost" data-back>Back</button>`;
    } else {
      const newKind = sel.length >= 3 && [['set', 3], ['run', 4]].find(([t, n]) => validGroup(sel, t, n));
      say = newKind ? `That's a new ${newKind[0]}! Lay it down, or tap a group to add these` : sel.length ? 'Tap a group on the table to add these, or Discard' : 'Tap cards to add to groups, lay down a new set or run, or discard one';
      if (newKind) btns += `<button class="btn btn-primary" data-meld>Lay down this ${newKind[0]}</button>`;
    }
    if (sel.length === 1 && !laying) {
      btns += `<button class="btn btn-ghost" data-discard>Discard</button>`;
      if (isSkip(sel[0])) extra = `<div class="p10-pick">Skip who? ${s.seats.filter((x) => x !== me && !s.skipped?.[x]).map((x) => `<button class="btn btn-ghost ${ui.target === x ? 'on' : ''}" data-target="${x}">${name(x)}</button>`).join('')}</div>`;
    }
  }
  const handHtml = hand.map((id) => pcard(id, { attr: step === 'act' && !(laying && ui.g1.includes(id)) ? `data-c="${id}"` : '', cls: ui.g1?.includes(id) ? 'g1' : sel.includes(id) ? 'sel' : '' })).join('');
  el.innerHTML = `<div class="p10-phone"><div class="p10-goal">Your phase ${ph + 1}: ${phaseName(ph)}${s.made[me] ? ' ✓' : ''}</div><div class="p10-big">${say}</div>
    <div class="p10-btns">${btns}</div>${extra}<div class="p10-hand">${handHtml}</div>
    ${groupsHtml(s, name, { tap: step === 'act' && s.made[me] && sel.length > 0 })}
    <div class="p10-piles"><div>${top != null ? pcard(top) : ''}<span>Discard</span></div><div class="p10-note">Deck · ${s.deckLeft}</div></div>${seats}</div>`;
  flyNew(el, 'p10-hand', hand, [...el.querySelectorAll('.p10-hand .p10-card')], el.querySelector(s.last?.kind === 'take' && s.last.by === me ? '.p10-piles > div:first-child' : '.p10-piles .p10-note'));
  const redraw = () => renderPlayer(el, ctx);
  el.querySelectorAll('[data-draw]').forEach((b) => (b.onclick = () => sendAction('game:draw', { from: b.dataset.draw })));
  el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { const id = Number(b.dataset.c); ui.sel = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]; redraw(); }));
  el.querySelector('[data-g1]')?.addEventListener('click', () => { ui.g1 = [...sel]; ui.sel = []; redraw(); });
  el.querySelector('[data-back]')?.addEventListener('click', () => { ui.sel = ui.g1; ui.g1 = null; redraw(); });
  el.querySelector('[data-lay]')?.addEventListener('click', () => sendAction('game:laydown', { groups: spec.length === 1 ? [sel] : [ui.g1, sel] }));
  el.querySelector('[data-meld]')?.addEventListener('click', () => sendAction('game:meld', { cards: sel }));
  el.querySelectorAll('[data-group]').forEach((b) => (b.onclick = () => sendAction('game:hit', { group: Number(b.dataset.group), cards: sel })));
  el.querySelectorAll('[data-target]').forEach((b) => (b.onclick = () => { ui.target = b.dataset.target; redraw(); }));
  el.querySelector('[data-discard]')?.addEventListener('click', () => sendAction('game:discard', { card: sel[0], target: ui.target }));
  // Drag: the discard into your hand to take it; a card onto the discard pile to end your turn, or onto
  // a phase on the table to add it (once your phase is down).
  const cardsFor = (c) => (sel.includes(c) && sel.length > 1 ? sel : [c]);
  dragCards(el, {
    from: '.p10-piles > div:first-child .p10-card, [data-c]',
    what: (b) => {
      if (b.dataset.c == null) return step === 'draw' && top != null && !isSkip(top) ? 'pile' : null;
      return step === 'act' && !laying ? Number(b.dataset.c) : null;
    },
    targets: (p) => {
      if (p === 'pile') return [el.querySelector('.p10-hand')];
      const groups = [...el.querySelectorAll('.p10-groups .p10-group')];
      const t = [cardsFor(p).length === 1 ? el.querySelector('.p10-piles > div:first-child') : null];
      if (s.made[me]) s.groups.forEach((g, k) => { if (validGroup([...g.cards, ...cardsFor(p)], g.t, g.n)) t.push(groups[k]); });
      return t;
    },
    drop: (p, t) => {
      if (p === 'pile') return sendAction('game:draw', { from: 'discard' });
      const k = [...el.querySelectorAll('.p10-groups .p10-group')].indexOf(t);
      if (k >= 0) return sendAction('game:hit', { group: k, cards: cardsFor(p) });
      const others = s.seats.filter((x) => x !== me && !s.skipped?.[x]);
      sendAction('game:discard', { card: p, target: isSkip(p) ? (ui.target || others[0]) : null });
    },
  });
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
