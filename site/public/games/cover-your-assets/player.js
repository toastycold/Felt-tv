// Phone view for Cover Your Assets: your hand, your stack, and what you can do with the cards you tap.
import { esc, nameOf } from '../../js/ui.js';
import { dragCards } from '../../js/drag.js';
import { cyStyles, cardHtml, stackHtml, lastLine } from './shared.js';
import { TYPES, money, moneyLong, pairType, fits, canBeStolen } from './rules.js';

let ui = { k: '', sel: [] };

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  cyStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const vip = players[0]?.id === me;
  const hand = priv.hand || [];
  const k = `${s.moveN}|${s.phase}|${hand.join(',')}|${s.challenge?.n || 0}`;
  if (ui.k !== k) ui = { k, sel: [] };
  const redraw = () => renderPlayer(el, ctx);

  if (s.phase === 'setup') {
    el.innerHTML = `<div class="cy-phone"><div class="cy-status">Cover Your Assets</div>${vip ? `<p class="cy-hint">How long do you want to play?</p>
      <div class="cy-acts"><button class="btn ${s.goal === 'million' ? 'btn-primary' : 'btn-ghost'}" data-goal="million">First to $1,000,000</button>
      <button class="btn ${s.goal === 'round' ? 'btn-primary' : 'btn-ghost'}" data-goal="round">One round</button><button class="btn btn-primary btn-big" data-begin>Deal the cards</button></div>`
      : '<p class="cy-hint">The host is picking how long to play…</p>'}</div>`;
    el.querySelectorAll('[data-goal]').forEach((b) => (b.onclick = () => sendAction('game:goal', { goal: b.dataset.goal })));
    el.querySelector('[data-begin]')?.addEventListener('click', () => sendAction('game:begin'));
    return;
  }
  if (s.phase === 'roundover' || s.phase === 'over') {
    const ids = [...s.seats].sort((a, b) => s.totals[b] - s.totals[a]);
    el.innerHTML = `<div class="cy-phone"><div class="cy-status ${s.winner?.includes(me) ? 'mine' : ''}">${s.phase === 'over' ? (s.winner.includes(me) ? 'You win!' : `${s.winner.map(name).join(' & ')} win${s.winner.length > 1 ? '' : 's'}`) : `Round ${s.round} done`}</div>
      <div class="cy-tot">${ids.map((id) => `<div class="${s.winner?.includes(id) ? 'won' : ''}"><span>${name(id)} <small>+${money(s.roundScores[id] || 0)}</small></span><b>${moneyLong(s.totals[id])}</b></div>`).join('')}</div>
      ${vip ? `<button class="btn btn-primary btn-big" data-next>${s.phase === 'over' ? 'Play again' : 'Next round'}</button>` : ''}</div>`;
    el.querySelector('[data-next]')?.addEventListener('click', () => sendAction(s.phase === 'over' ? 'game:play-again' : 'game:next-round'));
    return;
  }

  const ch = s.challenge;
  const mine = s.phase === 'play' && s.current === me;
  const answering = ch && ch.to === me;
  const sel = ui.sel;
  const top = s.discard[s.discard.length - 1];
  let status, hint = '', acts = [];
  if (answering) {
    const them = ch.to === ch.attacker ? ch.defender : ch.attacker;
    status = `<div class="cy-status mine">${ch.attacker === me ? `${name(them)} fought back!` : `${name(ch.attacker)} is stealing your ${esc(TYPES[ch.type].name)}!`}</div>`;
    const ok = hand.map((c, i) => [c, i]).filter(([c]) => fits(c, ch.type));
    hint = ok.length ? `Play a ${TYPES[ch.type].name} or a Gold/Silver to ${ch.attacker === me ? 'keep fighting' : 'keep it'}.` : 'You have nothing that matches.';
    acts = ok.map(([c, i]) => `<button class="btn btn-primary" data-fight="${i}">Play ${esc(TYPES[c].name)}</button>`);
    acts.push(`<button class="btn btn-ghost" data-fold>${ch.attacker === me ? 'Give up' : `Let them have it`}</button>`);
  } else if (ch) {
    status = `<div class="cy-status">${name(ch.attacker)} vs ${name(ch.defender)}</div>`;
    hint = `They're fighting over ${TYPES[ch.type].name}. ${name(ch.to)} has to answer.`;
  } else if (mine) {
    status = '<div class="cy-status mine">Your turn</div>';
    if (!sel.length) hint = 'Tap two cards that match and drag them onto your stack. Drag one card onto the discard, or onto someone\'s stack to steal.';
    else if (sel.length === 2) {
      const t = pairType(hand[sel[0]], hand[sel[1]]);
      if (t) acts.push(`<button class="btn btn-primary" data-pair>Lay down a pair of ${esc(TYPES[t].name)}</button>`);
      else hint = 'Those two don\'t make a pair. Gold and Silver match anything, but not each other.';
    } else {
      const c = hand[sel[0]];
      const t = pairType(c, top);
      if (t) acts.push(`<button class="btn btn-primary" data-match>Pair it with the discard (${esc(TYPES[top].name)})</button>`);
      if (s.stacks[me]?.length) {
        for (const id of s.seats) {
          if (id === me || !canBeStolen(s.stacks, id)) continue;
          const set = s.stacks[id][s.stacks[id].length - 1];
          if (fits(c, set.type)) acts.push(`<button class="btn btn-primary" data-steal="${id}">Steal ${name(id)}'s ${esc(TYPES[set.type].name)}</button>`);
        }
      }
      acts.push(`<button class="btn btn-ghost" data-discard>Throw it away</button>`);
      if (!s.stacks[me]?.length) hint = 'You need a pair of your own before you can steal.';
    }
  } else {
    status = `<div class="cy-status">${name(s.current)}'s turn</div>`;
    hint = lastLine(s, (id) => (id === me ? 'You' : nameOf(id, players)));
  }
  const fitsNow = answering ? new Set(hand.map((c, i) => (fits(c, ch.type) ? i : -1))) : null;
  const handHtml = `<div class="cy-hand">${hand.map((c, i) => cardHtml(c, { cls: `${sel.includes(i) ? 'on' : ''} ${fitsNow && !fitsNow.has(i) ? 'dim' : ''}`, attrs: `data-card="${i}"` })).join('')}</div>`;
  const others = s.seats.filter((id) => id !== me).map((id) => `<div class="cy-o ${id === s.current ? 'now' : ''}" data-who="${esc(id)}"><b>${name(id)}</b>${stackHtml(s.stacks[id], { small: true })}</div>`).join('');
  el.innerHTML = `<div class="cy-phone">${status}
    <div class="cy-others">${others}</div>
    <div class="cy-mine" data-mine>${stackHtml(s.stacks[me], { val: money(s.values?.[me] || 0) })}
      <div class="cy-disc">${top ? cardHtml(top) : ''}<small>Discard<br>${s.deckLeft} left</small></div></div>
    <div class="cy-hint">${esc(hint)}</div>${handHtml}<div class="cy-acts">${acts.join('')}</div></div>`;

  el.querySelectorAll('[data-card]').forEach((b) => (b.onclick = () => {
    if (!mine) return;
    const i = Number(b.dataset.card);
    ui.sel = sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i].slice(-2);
    redraw();
  }));
  el.querySelector('[data-pair]')?.addEventListener('click', () => sendAction('game:pair', { a: sel[0], b: sel[1] }));
  el.querySelector('[data-match]')?.addEventListener('click', () => sendAction('game:match', { a: sel[0] }));
  el.querySelector('[data-discard]')?.addEventListener('click', () => sendAction('game:discard', { a: sel[0] }));
  el.querySelectorAll('[data-steal]').forEach((b) => (b.onclick = () => sendAction('game:steal', { a: sel[0], target: b.dataset.steal })));
  el.querySelectorAll('[data-fight]').forEach((b) => (b.onclick = () => sendAction('game:fight', { card: Number(b.dataset.fight) })));
  el.querySelector('[data-fold]')?.addEventListener('click', () => sendAction('game:fold', {}));
  // Dragging: a card onto another card in your hand makes a pair; onto the discard pile pairs it with the
  // discard (or throws it away if it doesn't match); onto someone's stack steals it. When someone is
  // stealing from you (or you're fighting), drag a matching card to the top to play it.
  const canSteal = (c, id) => s.stacks[me]?.length && id !== me && canBeStolen(s.stacks, id) && fits(c, s.stacks[id][s.stacks[id].length - 1].type);
  // A selected pair moves together: drag either card onto your stack to lay it down.
  const pairSel = () => (sel.length === 2 && pairType(hand[sel[0]], hand[sel[1]]) ? sel : null);
  dragCards(el, {
    from: '[data-card]',
    what: (b) => {
      const i = Number(b.dataset.card);
      if (answering) return fits(hand[i], ch.type) ? { i } : null;
      if (!mine || ch) return null;
      const pr = pairSel();
      return pr && pr.includes(i) ? { i, pair: pr } : { i };
    },
    ghost: (p) => (p.pair ? p.pair.map((j) => cardHtml(hand[j])).join('') : ''),
    targets: (p) => {
      if (answering) return [el.querySelector('.cy-status'), el.querySelector('.cy-mine')];
      const pile = el.querySelector('.cy-mine .cy-pile');
      if (p.pair) return [pile];
      const c = hand[p.i];
      const t = [el.querySelector('.cy-disc')];
      if (pairType(c, top)) t.push(pile);
      el.querySelectorAll('[data-card]').forEach((b) => { const j = Number(b.dataset.card); if (j !== p.i && pairType(c, hand[j])) t.push(b); });
      el.querySelectorAll('[data-who]').forEach((o) => { if (canSteal(c, o.dataset.who)) t.push(o); });
      return t;
    },
    drop: (p, t) => {
      if (answering) return sendAction('game:fight', { card: p.i });
      ui.sel = [];
      if (p.pair) return sendAction('game:pair', { a: p.pair[0], b: p.pair[1] });
      if (t.dataset.card != null) return sendAction('game:pair', { a: p.i, b: Number(t.dataset.card) });
      if (t.dataset.who) return sendAction('game:steal', { a: p.i, target: t.dataset.who });
      if (pairType(hand[p.i], top)) return sendAction('game:match', { a: p.i });
      sendAction('game:discard', { a: p.i });
    },
  });
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';

let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase === 'over') return false;
  const k = `${s.moveN}|${s.challenge?.n || 0}|${s.phase}`;
  if (botSent === k) return true;
  if (s.phase === 'setup' || s.phase === 'roundover') return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = k;
  sendAction(mv[0], mv[1]);
  return true;
}
