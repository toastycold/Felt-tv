// Phone view for Hand and Foot: your hand, your team's piles, and what you can do.
import { esc, nameOf } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
// With no TV (solo, or one phone hosting), the phone's spare space shows the table: who's playing, whose turn, what they threw.
const NO_TV = /solo\.html$/.test(location.pathname);
import { handFootStyles, backHtml, cardHtml, pileHtml, booksHtml, teamName, TEAM_COLORS } from './shared.js';
import { isWild, isThree, rankOf, rankFor, validPile, pileDone, cardsPoints, canGoOut, rankLabel } from './rules.js';
import { TEAM_COLORS as TC } from './shared.js';

/** End-of-round scores, small enough for a phone: one row per team, the breakdown underneath. */
function phoneResults(s, players) {
  const last = s.roundScores[s.roundScores.length - 1] || [];
  return `<div class="hf-pres">${last.map((r, t) => `<div class="hf-pres-row"><i class="hf-dot" style="background:${TC[t]}"></i>
    <span class="nm">${teamName(s, t, players)}</span><span class="rd">${r.total > 0 ? '+' : ''}${r.total}</span><span class="tot">${s.scores[t]}</span>
    <small>Piles ${r.books} · Cards ${r.cards} · Left in hand ${r.minus}${r.out ? ` · Out ${r.out}` : ''}</small></div>`).join('')}</div>`;
}

let sel = new Set(), selKey = '';
let seenView = null;   // what my hand looked like last time, to fly in the cards I just drew

/** The cards in `now` that weren't in `before` (by index into `now`). */
function newCards(before, now) {
  const left = [...before];
  return now.map((c, i) => { const j = left.indexOf(c); if (j >= 0) { left.splice(j, 1); return -1; } return i; }).filter((i) => i >= 0);
}

/** Everyone at the table, in turn order: character, cards left, what they last did, and whose turn it is. */
function tableHtml(s, me, players, who) {
  const seat = (id) => {
    const now = id === s.current;
    const p = players.find((x) => x.id === id);
    const act = s.lastAct?.[id];
    const did = act ? (act.t === 'pick' ? `Picked up ${act.n} ${cardHtml(act.c)}` : `Threw ${cardHtml(act.c)}`) : '';
    return `<div class="hf-seat ${now ? 'now' : ''}" style="--team:${TEAM_COLORS[s.teamOf[id]]}">
      ${spriteHtml(p?.person, now ? 'thinking' : 'idle', 46) || '<span class="hf-nosprite"></span>'}
      <div class="hf-seat-info"><b>${id === me ? 'You' : who(id)}</b>
        <span>${s.inFoot[id] ? `🦶 in foot · ${s.handCounts[id]} left` : `✋ ${s.handCounts[id]} · 🦶 ${s.footCounts[id]}`}</span>
        <span class="hf-did">${now ? (s.step === 'draw' ? 'Drawing…' : 'Playing…') : did}</span></div></div>`;
  };
  return `<div class="hf-table ${s.seats.length > 4 ? 'six' : ''}">${s.seats.map(seat).join('')}</div>`;
}

/** Cards fly from the deck (flipping face up) or from the discard pile into their spots in the hand. */
function flyIn(el, ids, from, flip) {
  if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const f = from.getBoundingClientRect();
  ids.forEach((i, k) => {
    const c = el.querySelector(`.hf-hand [data-i="${i}"]`);
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dx = f.left + f.width / 2 - (r.left + r.width / 2), dy = f.top + f.height / 2 - (r.top + r.height / 2);
    const sc = Math.min(1.2, f.width / r.width || 1);
    const time = { duration: flip ? 620 : 520, delay: k * 140, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'backwards' };
    c.style.zIndex = 5;
    const a = c.animate(flip ? [
      { transform: `translate(${dx}px,${dy}px) scale(${sc})` },
      { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 30}px) scale(0, ${(1 + sc) / 2})`, offset: 0.5 },
      { transform: 'none' },
    ] : [
      { transform: `translate(${dx}px,${dy}px) scale(${sc})` },
      { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 24}px) scale(1.08)`, offset: 0.55 },
      { transform: 'none' },
    ], time);
    a.onfinish = () => { c.style.zIndex = ''; };
    if (flip) {
      const back = document.createElement('span');
      back.className = 'hf-flipback';
      c.appendChild(back);
      back.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.501 }, { opacity: 0 }], { ...time, fill: 'both' }).onfinish = () => back.remove();
    }
  });
}

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  handFootStyles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const isVip = players[0]?.id === me;
  const who = (id) => esc(nameOf(id, players));

  if (s.phase === 'roundover' || s.phase === 'over') {
    const end = s.phase === 'over';
    el.innerHTML = `<div class="hf-phone" style="text-align:center">
      <div class="hf-status mine">${end ? (s.winner.includes(me) ? 'You win!' : `${teamName(s, s.teamOf[s.winner[0]], players)} win`) : `Round ${s.round} done`}</div>
      <p class="hf-hint">${s.outBy ? `${who(s.outBy)} went out.` : 'The deck ran out.'}</p>
      ${phoneResults(s, players)}
      ${isVip ? `<button class="btn btn-primary btn-big" id="hf-next">${end ? 'Play again' : `Start round ${s.round + 1}`}</button>` : ''}</div>`;
    el.querySelector('#hf-next')?.addEventListener('click', () => sendAction(end ? 'game:play-again' : 'game:next-round'));
    return;
  }

  const hand = priv.hand || [];
  const stage = priv.stage || [];
  const team = s.teamOf[me];
  const piles = s.piles[team] || [];
  const down = s.down[team];
  const mine = s.current === me;
  const key = `${s.moveN}|${s.step}|${hand.join(',')}|${stage.length}`;
  if (key !== selKey) { selKey = key; sel = new Set(); }
  if (!mine) sel = new Set();
  const picked = [...sel].sort((a, b) => a - b).map((i) => hand[i]).filter(Boolean);
  const top = s.discard[s.discard.length - 1];
  const canPick = mine && s.step === 'draw' && top && !isWild(top) && !isThree(top) && hand.filter((c) => rankOf(c) === rankOf(top)).length >= 2;
  const newRank = picked.length ? rankFor(picked) : null;
  const canNew = mine && s.step === 'play' && newRank && validPile(newRank, picked);
  const staged = stage.reduce((a, p) => a + cardsPoints(p.cards), 0);
  const inFoot = s.inFoot[me];
  const lastCard = hand.length === 1 && inFoot && !canGoOut(piles);

  let status, hint = '';
  if (!mine) status = `<div class="hf-status">${who(s.current)}'s turn</div>`;
  else if (s.step === 'draw') { status = '<div class="hf-status mine">Your turn: draw</div>'; hint = canPick ? `You have two ${rankLabel(rankOf(top))}s, so you can pick up the top ${Math.min(5, s.discard.length)} from the discard pile.` : 'Draw 2 from the deck.'; }
  else {
    status = '<div class="hf-status mine">Your turn: play, then discard</div>';
    if (lastCard) hint = `You can't go out until your team has 3 clean and 2 dirty piles, so this last card has to stay.${s.undo ? ' Tap Undo to take back your last play.' : ''}`;
    else if (!picked.length) hint = down ? 'Tap cards to make a pile or add to one. Tap one card to discard it.' : `Make piles worth ${s.minimum}+ points to lay down, or just discard.`;
    else if (picked.length === 1 && !canNew) hint = down ? 'Tap one of your piles to add it, or discard it.' : 'Discard it, or pick more cards to make a pile.';
    else if (canNew) hint = down ? 'Make a new pile, or tap one of your piles to add these.' : 'Add this pile to your lay-down.';
    else hint = 'A pile needs 3+ of the same rank, more real cards than wilds, and at most 3 wilds.';
  }

  const others = Array.from({ length: s.teams }, (_, t) => t).filter((t) => t !== team);
  // Where everyone is: still in their hand (and how big their foot is) or already in their foot.
  const where = (id) => s.inFoot[id]
    ? `<span class="hf-where foot">${who(id)}: 🦶 in foot · ${s.handCounts[id]} left</span>`
    : `<span class="hf-where">${who(id)}: ✋ ${s.handCounts[id]} · 🦶 ${s.footCounts[id]} waiting</span>`;
  const mates = s.seats.filter((id) => s.teamOf[id] === team && id !== me);
  const oldHand = el.querySelector('.hf-hand');
  const handSig = hand.join(',');
  el.innerHTML = `<div class="hf-phone ${mine && s.step === 'play' && picked.length && down ? 'picking' : ''}">
    ${status}
    <div class="hf-bar"><span>Round ${s.round + 1} · need ${s.minimum}</span>
      <span class="hf-discard"><span class="hf-deck" title="Deck">${backHtml(s.deckLeft ?? '')}</span><span id="hf-top">${top ? cardHtml(top) : '—'}</span> ${s.discard.length}</span>
      <span>${inFoot ? '🦶 In your foot' : `🦶 ${s.footCounts[me]} waiting`}</span></div>
    <div class="hf-box"><h4><i class="hf-dot" style="background:${TEAM_COLORS[team]}"></i>${s.teamMode ? `You & ${s.seats.filter((id) => s.teamOf[id] === team && id !== me).map(who).join(' & ')}` : 'Your piles'} ${booksHtml(piles)}<span style="margin-left:auto">${s.scores[team]}</span></h4>
      ${mates.length ? `<div class="hf-wheres">${mates.map(where).join('')}</div>` : ''}
      ${piles.length ? `<div class="hf-piles">${piles.map((p, i) => pileHtml(p, i, { pick: true })).join('')}</div>` : `<div class="hf-hint" style="text-align:left">${down ? '' : `Not laid down yet. You need ${s.minimum} points.`}</div>`}</div>
    ${stage.length ? `<div class="hf-box"><h4>Ready to lay down: ${staged} / ${s.minimum}</h4>
      <div class="hf-piles">${stage.map((p, i) => pileHtml(p, i)).join('')}</div>
      <div class="hf-actions" style="margin-top:.4rem"><button class="btn btn-primary" id="hf-lay" ${staged >= s.minimum ? '' : 'disabled'}>Lay down</button><button class="btn btn-ghost" id="hf-unstage">Take back</button></div></div>` : ''}
    <div class="hf-hand">${hand.map((c, i) => cardHtml(c, `${sel.has(i) ? 'on' : ''} ${isThree(c) ? 'three' : ''}`, `data-i="${i}"`)).join('')}</div>
    <div class="hf-dyn" style="display:contents">
    ${hint ? `<p class="hf-hint">${hint}</p>` : ''}
    ${mine && s.step === 'draw' ? `<div class="hf-actions"><button class="btn btn-primary" id="hf-draw">Draw 2</button>${canPick ? `<button class="btn btn-primary" id="hf-pick">Pick up ${Math.min(5, s.discard.length)}</button>` : ''}</div>` : ''}
    ${mine && s.step === 'play' ? `<div class="hf-actions">
      ${canNew ? `<button class="btn btn-primary" id="hf-new">${down ? 'New pile' : 'Add to lay-down'}</button>` : ''}
      ${s.undo ? `<button class="btn ${lastCard ? 'btn-primary' : 'btn-ghost'}" id="hf-undo">↩ Undo</button>` : ''}
      <button class="btn ${picked.length === 1 ? 'btn-primary' : 'btn-ghost'}" id="hf-discard" ${picked.length === 1 && !lastCard ? '' : 'disabled'}>Discard${picked.length === 1 ? ` ${rankLabel(rankOf(picked[0]))}` : ''}</button></div>` : ''}
    </div>
    <div class="hf-bar" style="justify-content:center;flex-wrap:wrap;gap:.6rem">${others.map((t) => `<span><i class="hf-dot" style="background:${TEAM_COLORS[t]}"></i> ${teamName(s, t, players)} ${booksHtml(s.piles[t])} ${s.scores[t]}</span>`).join('')}</div>
    ${NO_TV || ctx.peek ? tableHtml(s, me, players, who) : `<div class="hf-wheres" style="justify-content:center">${s.seats.filter((id) => s.teamOf[id] !== team).map(where).join('')}</div>`}
  </div>`;

  // Same cards as before: put the old card elements back so nothing flashes.
  if (oldHand && oldHand.dataset.sig === handSig && oldHand !== el.querySelector('.hf-hand')) {
    oldHand.querySelectorAll('[data-i]').forEach((c) => c.classList.toggle('on', sel.has(Number(c.dataset.i))));
    el.querySelector('.hf-hand').replaceWith(oldHand);
  }
  el.querySelector('.hf-hand').dataset.sig = handSig;

  // Just drew? Fly the new cards in. (Only on the real screen, once per draw.)
  if (el.isConnected) {
    const was = seenView;
    seenView = { me, round: s.round, moveN: s.moveN, step: s.step, hand: [...hand], pile: s.discard.length };
    if (was && was.me === me && was.round === s.round && mine && was.step === 'draw' && s.step === 'play' && s.moveN > was.moveN) {
      const fresh = newCards(was.hand, hand);
      const picked = s.discard.length < was.pile;
      if (fresh.length) flyIn(el, fresh, el.querySelector(picked ? '#hf-top' : '.hf-deck'), !picked);
    }
  }

  // Picking a card only lifts that card and updates the buttons; nothing else is redrawn.
  const refresh = () => {
    const tmp = document.createElement('div');
    renderPlayer(tmp, ctx);
    el.querySelector('.hf-dyn')?.replaceWith(tmp.querySelector('.hf-dyn'));
    el.querySelector('.hf-phone')?.classList.toggle('picking', tmp.querySelector('.hf-phone')?.classList.contains('picking'));
  };
  el.querySelectorAll('.hf-hand [data-i]').forEach((c) => (c.onclick = () => {
    if (!mine || s.step !== 'play') return;
    const i = Number(c.dataset.i);
    if (sel.has(i)) sel.delete(i); else sel.add(i);
    c.classList.toggle('on', sel.has(i));
    refresh();
  }));
  el.querySelectorAll('[data-pile]').forEach((p) => (p.onclick = () => {
    if (!mine || s.step !== 'play' || !sel.size || !down) return;
    sendAction('game:meld', { cards: [...sel], pile: Number(p.dataset.pile) }); sel = new Set();
  }));
  el.querySelector('#hf-draw')?.addEventListener('click', () => sendAction('game:draw'));
  el.querySelector('#hf-pick')?.addEventListener('click', () => sendAction('game:pickup'));
  el.querySelector('#hf-new')?.addEventListener('click', () => { sendAction('game:meld', { cards: [...sel], pile: -1 }); sel = new Set(); });
  el.querySelector('#hf-discard')?.addEventListener('click', () => { sendAction('game:discard', { i: [...sel][0] }); sel = new Set(); });
  el.querySelector('#hf-lay')?.addEventListener('click', () => sendAction('game:laydown'));
  el.querySelector('#hf-undo')?.addEventListener('click', () => { sendAction('game:undo'); sel = new Set(); });
  el.querySelector('#hf-unstage')?.addEventListener('click', () => sendAction('game:unstage'));
}

export { soloMove } from './solo.js';
import { soloMove as think } from './solo.js';

/** Test robots on a real phone play like a medium solo robot. */
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase !== 'play') return s.phase === 'roundover';
  if (s.current !== me) return true;
  const k = `${s.moveN}|${s.step}|${(priv.hand || []).length}|${(priv.stage || []).length}`;
  if (botSent === k) return true;
  const mv = think({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  botSent = k;
  setTimeout(() => sendAction(mv[0], mv[1]), 300);
  return true;
}
