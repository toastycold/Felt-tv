// Phone view for Hearts: your hand. Tap a card to pick it, tap it again to play it.
import { esc, nameOf } from '../../js/ui.js';
import { dragCards } from '../../js/drag.js';
import { cardImg, backImg, heartsStyles, cardName } from './shared.js';
import { spriteHtml } from '../../js/people.js';
import { legalPlays, passWord, TARGETS, sortHand } from './engine.js';

let ui = { key: '', sel: [] };
let bigScores = false;

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  heartsStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  const n = s.seats.length;
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const isVip = players[0]?.id === me;
  const seated = s.seats.includes(me);
  const hand = sortHand(priv.hand || []);
  const cur = s.turn >= 0 ? s.seats[s.turn] : null;
  const myTurn = s.phase === 'play' && cur === me;

  const key = `${s.phase}|${s.hand}|${s.leader}|${s.trick.length}|${hand.length}`;
  if (ui.key !== key) ui = { key, sel: [] };

  if (!seated) {
    el.innerHTML = `<div class="ht ht-phone"><div class="ht-banner">Watching</div><p class="ht-hint">Hearts is for up to 6 players. Follow along on the TV.</p></div>`;
    return;
  }

  const passing = s.phase === 'pass' && !s.passed.includes(me);
  const legal = myTurn ? legalPlays(hand, s) : [];
  const got = s.phase === 'play' && priv.passed && s.firstTrick ? priv.passed : [];

  let banner, hint = '', acts = '';
  if (s.phase === 'pass') {
    if (passing) {
      banner = `Pass 3 cards ${passWord(n, s.hand)}`;
      hint = `Tap 3 cards to give ${name(s.seats[(s.seats.indexOf(me) + ({ left: 1, right: -1, across: 2 }[passWord(n, s.hand)] || 1) + n * 2) % n])}.`;
      acts = `<button class="btn btn-primary btn-big" id="ht-pass" ${ui.sel.length === 3 ? '' : 'disabled'}>Pass ${ui.sel.length}/3</button>`;
    } else { banner = 'Cards passed'; hint = 'Waiting for everyone else to pass…'; }
  } else if (s.phase === 'play') {
    if (myTurn) {
      banner = 'Your turn';
      hint = ui.sel.length ? `Tap the ${cardName(ui.sel[0])} again to play it.` : s.firstTrick && !s.trick.length ? 'Lead your lowest club.' : 'Tap a card, then tap it again to play it.';
    } else {
      banner = cur ? `${name(cur)}'s turn` : 'Trick done';
      hint = got.length ? `You were passed: ${got.map(cardName).join(', ')}` : '';
    }
  } else if (s.phase === 'handover') {
    banner = s.moon === me ? '🌙 You shot the moon!' : s.moon ? `🌙 ${name(s.moon)} shot the moon` : `Hand ${s.hand + 1} done`;
    hint = `You have ${s.scores[me]} points. ${isVip ? '' : 'Waiting for the next hand…'}`;
    if (isVip) acts = '<button class="btn btn-primary btn-big" id="ht-next">Next hand</button>';
  } else {
    banner = s.winner.includes(me) ? 'You win! 🏆' : `${s.winner.map(name).join(' & ')} win${s.winner.length === 1 ? 's' : ''}`;
    hint = `Final score: ${s.scores[me]} points (lowest wins).`;
    if (isVip) acts = '<button class="btn btn-primary btn-big" id="ht-next">Play again</button>';
  }
  if (isVip && s.hand === 0 && s.phase === 'pass') {
    acts += `<div class="ht-target" style="width:100%">Play to ${TARGETS.map((t) => `<button data-target="${t}" class="${s.target === t ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  }

  const trick = s.trick.length ? s.trick : s.phase === 'play' && s.lastTrick ? s.lastTrick.cards : [];
  const winId = !s.trick.length && s.lastTrick ? s.lastTrick.winner : null;
  const trickHtml = trick.map((t) => `<figure class="${t.id === winId ? 'win' : ''}">${cardImg(t.card)}<figcaption>${name(t.id)}</figcaption></figure>`).join('');

  const handHtml = hand.map((c) => {
    const cls = [ui.sel.includes(c) ? 'sel' : '', myTurn && !legal.includes(c) ? 'dim' : '', got.includes(c) ? 'got' : ''].join(' ');
    return `<button class="${cls}" data-card="${c}" aria-label="${cardName(c)}">${cardImg(c)}</button>`;
  }).join('');

  const mine = s.phase === 'play' || s.phase === 'pass' ? `<div class="ht-mine"><span>This hand: ${s.handPts[me] || 0} pts</span><span>Total: ${s.scores[me]}</span></div>` : '';
  const err = s.error?.to === me ? s.error.text : '';

  // No TV (solo or hosted from a phone): a little table with everyone around you, and the scores.
  const noTv = !!ctx.peek;
  let table = '', scores = '';
  if (noTv) {
    const mi = s.seats.indexOf(me);
    const pos = (id) => { const rel = (s.seats.indexOf(id) - mi + n) % n, a = Math.PI / 2 + (rel * 2 * Math.PI) / n; return [Math.cos(a), Math.sin(a)]; };
    const seatsHtml = s.seats.filter((id) => id !== me).map((id) => {
      const [x, y] = pos(id), person = players.find((p) => p.id === id)?.person;
      const ready = s.phase === 'pass' ? (s.passed.includes(id) ? '✔ passed' : 'choosing…') : s.handPts[id] ? `${s.handPts[id]} pts` : '';
      return `<div class="hs-seat ${id === cur ? 'now' : ''}" style="left:${50 + 40 * x}%;top:${50 + 38 * y}%">
        ${spriteHtml(person, id === cur ? 'thinking' : 'idle', 40)}<b>${name(id)}</b>
        <span class="hs-backs">${backImg()}<i>${s.counts[id] ?? 0}</i></span><small>${ready}</small></div>`;
    }).join('');
    const tc = s.trick.length ? s.trick : s.phase === 'play' && s.lastTrick ? s.lastTrick.cards : [];
    const mid = tc.map((t) => { const [x, y] = pos(t.id); return `<div class="hs-play ${t.id === winId ? 'win' : ''}" style="left:${50 + 17 * x}%;top:${50 + 17 * y}%">${cardImg(t.card)}</div>`; }).join('');
    const center = s.phase === 'pass' ? `<div class="hs-msg">Pass 3 cards ${passWord(n, s.hand)}</div>`
      : s.phase === 'handover' || s.phase === 'over' ? `<div class="hs-msg">${s.seats.map((id) => `${name(id)} +${(s.history[s.history.length - 1] || {})[id] ?? 0}`).join('<br>')}</div>` : '';
    table = `<div class="hs-table">${seatsHtml}${mid}${center}</div>`;
    const order = [...s.seats].sort((a, b) => s.scores[a] - s.scores[b]);
    scores = `<button class="hs-scores" id="hs-scores" aria-label="Show the scoreboard">${order.map((id) => `<span class="${id === me ? 'me' : ''}">${name(id)} <b>${s.scores[id]}</b></span>`).join('')}<small>to ${s.target} ⤢</small></button>`;
    if (bigScores) {
      const hist = s.history || [];
      scores += `<div class="hs-board" id="hs-board"><div class="hs-board-card"><h3>Scoreboard</h3>
        <table><thead><tr><th></th>${s.seats.map((id) => `<th>${name(id)}</th>`).join('')}</tr></thead><tbody>
        ${hist.map((h, k) => `<tr><td>Hand ${k + 1}</td>${s.seats.map((id) => `<td>${h[id] ?? 0}</td>`).join('')}</tr>`).join('')}
        ${s.phase === 'play' || s.phase === 'pass' ? `<tr class="now"><td>This hand</td>${s.seats.map((id) => `<td>${s.handPts[id] || 0}</td>`).join('')}</tr>` : ''}
        <tr class="tot"><td>Total</td>${s.seats.map((id) => `<td>${s.scores[id]}</td>`).join('')}</tr></tbody></table>
        <p class="small">Lowest score wins. The game ends when someone reaches ${s.target}. ${s.broken ? '💔 Hearts are broken.' : '♥ Hearts not broken yet.'}</p>
        <button class="btn btn-primary" id="hs-close">Close</button></div></div>`;
    }
  }

  el.innerHTML = `<div class="ht ht-phone ${noTv ? 'hs' : ''}">
    ${scores}
    <div class="ht-banner">${banner}</div>
    ${noTv ? table : `${mine}<div class="ht-trick">${trickHtml}</div>`}
    <div class="ht-err">${esc(err)}</div>
    <p class="ht-hint">${hint}</p>
    <div class="ht-hand">${handHtml}</div>
    <div class="ht-acts">${acts}</div></div>`;

  if (noTv) {
    // Fit the screen: the table takes whatever room is left above your hand.
    const box = el.querySelector('.ht-phone');
    box.style.height = `${Math.max(420, innerHeight - box.getBoundingClientRect().top - 6)}px`;
    const extra = document.scrollingElement.scrollHeight - innerHeight;
    if (extra > 0) box.style.height = `${Math.max(420, box.offsetHeight - extra)}px`;
    el.querySelector('#hs-scores').onclick = () => { bigScores = true; rerender(); };
    el.querySelector('#hs-close')?.addEventListener('click', () => { bigScores = false; rerender(); });
    el.querySelector('#hs-board')?.addEventListener('click', (e) => { if (e.target.id === 'hs-board') { bigScores = false; rerender(); } });
  }
  el.querySelectorAll('[data-card]').forEach((b) => (b.onclick = () => {
    const c = b.dataset.card;
    if (passing) {
      ui.sel = ui.sel.includes(c) ? ui.sel.filter((x) => x !== c) : ui.sel.length < 3 ? [...ui.sel, c] : ui.sel;
      rerender(); return;
    }
    if (!myTurn) return;
    if (!legal.includes(c)) { ui.sel = []; rerender(); return; }
    if (ui.sel[0] === c) { ui.sel = []; sendAction('game:play', { card: c }); return; }
    ui.sel = [c]; rerender();
  }));
  el.querySelector('#ht-pass')?.addEventListener('click', () => { if (ui.sel.length === 3) sendAction('game:pass', { cards: ui.sel }); });
  // Drag a card onto the table to play it.
  dragCards(el, {
    from: '[data-card]',
    what: (b) => (myTurn && !passing && legal.includes(b.dataset.card) ? b.dataset.card : null),
    targets: () => [el.querySelector('.ht-trick, .hs-table')],
    drop: (c) => { ui.sel = []; sendAction('game:play', { card: c }); },
  });
  el.querySelector('#ht-next')?.addEventListener('click', () => sendAction('game:next'));
  el.querySelectorAll('[data-target]').forEach((b) => (b.onclick = () => sendAction('game:target', { target: Number(b.dataset.target) })));
}


// ---------- test bots ----------
// A bot phone plays real Hearts instead of tapping at random.
import { choosePass, choosePlay } from './ai.js';
let botSent = '';
export function botMove({ state: s, priv = {}, me, sendAction }) {
  if (!s.seats?.includes(me)) return true;
  const hand = priv.hand || [];
  if (s.phase === 'pass' && !s.passed.includes(me) && hand.length) {
    const key = `pass${s.hand}`;
    if (botSent !== key) { botSent = key; sendAction('game:pass', { cards: choosePass(hand) }); }
    return true;
  }
  if (s.phase === 'play' && s.turn >= 0 && s.seats[s.turn] === me && hand.length) {
    const key = `play${s.hand}|${hand.length}|${s.trick.length}`;
    if (botSent !== key) { botSent = key; sendAction('game:play', { card: choosePlay(hand, s, me) }); }
    return true;
  }
  return true;   // waiting, or between hands (the people press Next)
}
export { soloMove } from './solo.js';
