// Phone view for Hearts: your hand. Tap a card to pick it, tap it again to play it.
import { esc, nameOf } from '../../js/ui.js';
import { cardImg, heartsStyles, cardName } from './shared.js';
import { legalPlays, passWord, TARGETS, sortHand } from './engine.js';

let ui = { key: '', sel: [] };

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

  el.innerHTML = `<div class="ht ht-phone">
    <div class="ht-banner">${banner}</div>
    ${mine}
    <div class="ht-trick">${trickHtml}</div>
    <div class="ht-err">${esc(err)}</div>
    <p class="ht-hint">${hint}</p>
    <div class="ht-hand">${handHtml}</div>
    <div class="ht-acts">${acts}</div></div>`;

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
