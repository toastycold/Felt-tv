// Spoons: the TV table and the phone hand.
import { injectStyles, esc, nameOf } from '../../js/ui.js';
import { WORD, fourKind, rankOf } from './engine.js';

const SUIT = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const cardHtml = (c, cls = '', attrs = '') => `<span class="sp-card ${'HD'.includes(c.slice(-1)) ? 'red' : ''} ${cls}" ${attrs}><span class="r">${c.slice(0, -1)}</span><span class="s">${SUIT[c.slice(-1)]}</span></span>`;
const lettersHtml = (n) => `<span class="sp-letters">${[...WORD].map((L, i) => `<i class="${i < n ? 'on' : ''}">${L}</i>`).join('')}</span>`;
const spoon = (cls = '') => `<span class="sp-spoon ${cls}">🥄</span>`;

function styles() {
  injectStyles('spoons', `
    .sp-card { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; width: 4.2rem; height: 5.9rem; border-radius: 10px;
      background: #f7f0dc; color: #22201b; box-shadow: 0 4px 0 #cfc3a3; font: 800 1.6rem/1 var(--display); user-select: none; flex: none; }
    .sp-card .s { font-size: 1.3em; }
    .sp-card.red { color: #c2382f; }
    .sp-card.back { background: repeating-linear-gradient(45deg, #2f7bd6 0 7px, #2560a8 7px 14px); color: #fff; box-shadow: 0 4px 0 #1a4478; }
    .sp-letters { display: inline-flex; gap: .15rem; }
    .sp-letters i { font: 800 .95rem var(--display); font-style: normal; width: 1.25rem; height: 1.4rem; display: grid; place-items: center; border-radius: 4px; background: rgba(255,255,255,.12); opacity: .5; }
    .sp-letters i.on { background: #c2382f; color: #fff; opacity: 1; }
    .sp-spoon { display: inline-block; font-size: 2.4rem; filter: drop-shadow(0 3px 2px rgba(0,0,0,.4)); }
    .sp-spoon.gone { opacity: .15; filter: grayscale(1); }
    /* TV */
    .sp-tv { display: flex; flex-direction: column; align-items: center; gap: .8rem; text-align: center; }
    .sp-center { display: flex; flex-direction: column; align-items: center; gap: .3rem; }
    .sp-spoons { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; min-height: 3.4rem; }
    .sp-spoons .sp-spoon { font-size: 3rem; transform: rotate(-30deg); }
    .sp-seats { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: .6rem; width: 100%; max-width: 1150px; }
    .sp-seat { background: rgba(0,0,0,.25); border-radius: 14px; padding: .55rem .7rem; display: flex; flex-direction: column; gap: .3rem; align-items: center; position: relative; }
    .sp-seat.dealer::before { content: 'Dealer'; position: absolute; top: -.6rem; left: .6rem; background: var(--gold); color: var(--ink); font: 800 .7rem var(--body); padding: .05rem .45rem; border-radius: 99px; }
    .sp-seat.got { box-shadow: 0 0 0 3px #6dd46d; }
    .sp-seat.lost { box-shadow: 0 0 0 3px #c2382f; }
    .sp-seat.frozen { opacity: .55; }
    .sp-seat.out { opacity: .35; }
    .sp-seat b { font: 800 1.15rem var(--display); }
    .sp-seat small { font-weight: 700; opacity: .85; }
    .sp-seat .sp-got { position: absolute; top: .2rem; right: .4rem; font-size: 1.8rem; transform: rotate(-30deg); }
    .sp-flash { font: 800 clamp(1.4rem, 3.4vw, 2.4rem) var(--display); color: var(--gold); min-height: 1.3em; }
    .sp-flash.bad { color: #ff8a7d; }
    .sp-tv { gap: 1.4rem; padding-top: 1rem; }
    .sp-tv .sp-spoons .sp-spoon { font-size: 5.5rem; }
    .sp-tv .sp-seat { padding: 1rem; gap: .5rem; }
    .sp-tv .sp-seat b { font-size: 1.7rem; }
    .sp-tv .sp-seat small { font-size: 1.05rem; }
    .sp-tv .sp-letters i { width: 1.9rem; height: 2.1rem; font-size: 1.3rem; }
    .sp-tv .sp-seat .sp-got { font-size: 2.6rem; }
    /* Phone */
    .sp-phone { display: flex; flex-direction: column; gap: .6rem; align-items: center; text-align: center; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
    .sp-top { display: flex; justify-content: space-between; align-items: center; width: 100%; font-weight: 700; }
    .sp-phone .sp-spoons .sp-spoon { font-size: 2rem; }
    .sp-pile { display: flex; align-items: center; gap: .8rem; }
    .sp-pile button { border: 0; background: none; padding: 0; position: relative; }
    .sp-pile .n { position: absolute; right: -.4rem; top: -.4rem; background: var(--gold); color: var(--ink); font: 800 .9rem var(--display); border-radius: 99px; min-width: 1.6rem; padding: .1rem .3rem; }
    .sp-pile button:disabled .sp-card { opacity: .35; }
    .sp-hand { display: flex; gap: .35rem; justify-content: center; flex-wrap: nowrap; }
    .sp-hand .sp-card { width: min(17vw, 4.4rem); height: min(24vw, 6.2rem); font-size: min(6.4vw, 1.7rem); cursor: pointer; }
    .sp-hand .sp-card.new { transform: translateY(-8px); box-shadow: 0 4px 0 #cfc3a3, 0 0 0 3px var(--gold); }
    .sp-grab { width: min(90vw, 360px); padding: 1.1rem; border: 0; border-radius: 18px; background: #c2382f; color: #fff; font: 800 1.6rem var(--display);
      box-shadow: 0 6px 0 #8d241c; touch-action: manipulation; }
    .sp-grab.go { background: #2f9e5b; box-shadow: 0 6px 0 #1f6e3e; animation: sp-pulse .5s ease-in-out infinite alternate; }
    .sp-grab:disabled { opacity: .45; animation: none; }
    @keyframes sp-pulse { to { transform: scale(1.04); } }
    .sp-msg { font-weight: 700; min-height: 1.3em; }
  `);
}

// ===================================================================================
// The TV
// ===================================================================================
export function renderBoard(el, { state: s, players, sendAction }) {
  styles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const who = (id) => esc(nameOf(id, players));
  const all = [...s.active, ...s.out];
  let flash = '';
  if (s.phase === 'roundend') flash = s.loser ? `${who(s.loser)} didn't get a spoon! ${s.letters[s.loser] >= WORD.length ? 'They spelled SPOON and they\'re out!' : `That's ${WORD.slice(0, s.letters[s.loser])}.`}` : '';
  else if (s.phase === 'over') flash = `🏆 ${s.winner.map(who).join(' & ')} wins!`;
  else if (s.flash) flash = s.flash.first ? `${who(s.flash.id)} grabbed a spoon! GRAB ONE!` : `${who(s.flash.id)} got a spoon`;
  else if (s.falseGrab && (s.frozen[s.falseGrab.id] || 0) > Date.now()) flash = `${who(s.falseGrab.id)} grabbed too early! Frozen.`;
  const seats = all.map((id) => {
    const out = s.out.includes(id);
    const cls = [s.dealer === id && !out ? 'dealer' : '', s.grabbed.includes(id) ? 'got' : '', s.loser === id && s.phase !== 'play' ? 'lost' : '', (s.frozen[id] || 0) > Date.now() ? 'frozen' : '', out ? 'out' : ''].join(' ');
    return `<div class="sp-seat ${cls}" data-key="seat-${id}">${s.grabbed.includes(id) ? '<span class="sp-got">🥄</span>' : ''}
      <b>${who(id)}</b>${lettersHtml(s.letters[id] || 0)}
      <small>${out ? 'Out' : s.phase === 'play' ? (s.dealer === id ? `Deck: ${s.deckLeft}` : `${s.queues[id] || 0} waiting`) : ''}</small></div>`;
  }).join('');
  el.innerHTML = `<div class="sp-tv">
    <div class="sp-center"><div class="sp-spoons">${Array.from({ length: s.spoonsTotal }, (_, i) => spoon(i < s.spoons ? '' : 'gone')).join('')}</div>
      <div>Round ${s.round} · ${s.spoonsTotal} spoon${s.spoonsTotal === 1 ? '' : 's'} for ${s.active.length} players</div></div>
    <div class="sp-flash ${s.phase === 'play' && !s.flash ? 'bad' : ''}" data-key="flash-${s.flash?.n || 0}-${s.falseGrab?.n || 0}-${s.phase}">${flash}</div>
    <div class="sp-seats">${seats}</div>
    ${s.phase === 'roundend' ? '<button class="btn btn-primary btn-big" id="sp-next">Next round</button>' : ''}
    ${s.phase === 'over' ? '<button class="btn btn-primary btn-big" id="sp-again">Play again</button>' : ''}
  </div>`;
  el.querySelector('#sp-next')?.addEventListener('click', () => sendAction('game:next'));
  el.querySelector('#sp-again')?.addEventListener('click', () => sendAction('game:play-again'));
  // Re-draw when someone's freeze runs out.
  clearTimeout(renderBoard.t);
  const thaw = Math.min(...Object.values(s.frozen || {}).filter((t) => t > Date.now()));
  if (Number.isFinite(thaw)) renderBoard.t = setTimeout(() => renderBoard(el, { state: s, players, sendAction }), thaw - Date.now() + 50);
}

// ===================================================================================
// The phone
// ===================================================================================
/** Who passes to you (the seat before yours, counting from the dealer). */
function prevSeat(s, me) {
  const i = s.active.indexOf(s.dealer);
  const order = [...s.active.slice(i), ...s.active.slice(0, i)];
  return order[order.indexOf(me) - 1] || '';
}

let lastHand = [];
export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  styles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const who = (id) => esc(nameOf(id, players));
  const isVip = players[0]?.id === me;
  const hand = priv.hand || [];
  const active = s.active.includes(me);
  const dealer = s.dealer === me;
  const frozenFor = (s.frozen?.[me] || 0) - Date.now();
  const playing = s.phase === 'play' && active;
  const waiting = dealer ? s.deckLeft : s.queues[me] || 0;
  const full = hand.length >= 5;
  const got = s.grabbed.includes(me);
  const anyGrab = s.grabbed.length > 0;
  const four = fourKind(hand);
  // The card you just picked up gets a little lift so you can see it.
  const fresh = hand.length === 5 ? hand.findIndex((c, i) => i === 4 && !lastHand.includes(c)) : -1;
  lastHand = hand;

  let msg = '';
  if (s.phase === 'roundend') msg = s.loser === me ? `No spoon! You have ${WORD.slice(0, s.letters[me])}.` : got ? 'You got a spoon! 🥄' : '';
  else if (s.phase === 'over') msg = s.winner.includes(me) ? '🏆 You win!' : `${s.winner.map(who).join(' & ')} wins!`;
  else if (!active) msg = 'You spelled SPOON. Watch the others!';
  else if (got) msg = 'Got one! 🥄 Wait for the others…';
  else if (frozenFor > 0) msg = 'Too early! You don\'t have four of a kind. Frozen…';
  else if (anyGrab) msg = 'Someone grabbed a spoon! GRAB!';
  else if (four) msg = 'Four of a kind! Grab a spoon!';
  else if (full) msg = 'Tap a card to pass it on.';
  else msg = waiting ? (dealer ? 'Tap the deck to draw.' : 'Tap the pile to pick up.') : 'Waiting for a card…';

  el.innerHTML = `<div class="sp-phone">
    <div class="sp-top"><span>${lettersHtml(s.letters[me] || 0)}</span><span>Round ${s.round}${dealer ? ' · Dealer' : ''}</span></div>
    <div class="sp-spoons">${Array.from({ length: s.spoonsTotal }, (_, i) => spoon(i < s.spoons ? '' : 'gone')).join('')}</div>
    ${playing ? `<div class="sp-pile"><button id="sp-take" ${waiting && !full && !got ? '' : 'disabled'} aria-label="${dealer ? 'Draw' : 'Pick up'}">
      <span class="sp-card back"></span>${waiting ? `<span class="n">${waiting}</span>` : ''}</button>
      <span style="text-align:left;font-weight:700">${dealer ? 'Deck' : `From ${who(prevSeat(s, me))}`}<br><small style="opacity:.8">${full ? 'Pass one first' : ''}</small></span></div>
    <div class="sp-hand">${hand.map((c, i) => cardHtml(c, i === fresh ? 'new' : '', `data-i="${i}"`)).join('')}</div>` : ''}
    <div class="sp-msg">${msg}</div>
    ${playing && !got ? `<button class="sp-grab ${anyGrab || four ? 'go' : ''}" id="sp-grab" ${frozenFor > 0 ? 'disabled' : ''}>🥄 Grab a spoon</button>` : ''}
    ${s.phase === 'roundend' && isVip ? '<button class="btn btn-primary btn-big" id="sp-next">Next round</button>' : ''}
    ${s.phase === 'over' && isVip ? '<button class="btn btn-primary btn-big" id="sp-again">Play again</button>' : ''}
  </div>`;
  const on = (sel, fn) => el.querySelector(sel)?.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); });
  on('#sp-take', () => { if (!el.querySelector('#sp-take').disabled) { sendAction('game:take'); navigator.vibrate?.(10); } });
  el.querySelectorAll('.sp-hand [data-i]').forEach((c) => c.addEventListener('pointerdown', (e) => { e.preventDefault(); if (hand.length >= 5) { sendAction('game:pass', { i: Number(c.dataset.i) }); navigator.vibrate?.(10); } }));
  on('#sp-grab', () => { sendAction('game:grab'); navigator.vibrate?.(60); });
  el.querySelector('#sp-next')?.addEventListener('click', () => sendAction('game:next'));
  el.querySelector('#sp-again')?.addEventListener('click', () => sendAction('game:play-again'));
  clearTimeout(renderPlayer.t);
  if (frozenFor > 0) renderPlayer.t = setTimeout(() => renderPlayer(el, ctx), frozenFor + 50);
}

// ===================================================================================
// Robots
// ===================================================================================
const SPEED = { easy: [900, 1600], medium: [500, 900], hard: [250, 500] };   // ms per move
const REACT = { easy: [1400, 2600], medium: [700, 1400], hard: [300, 700] };  // noticing a spoon go
const rnd = ([a, b]) => a + Math.random() * (b - a);

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || !s.active.includes(me) || s.grabbed.includes(me)) return null;
  if ((s.frozen?.[me] || 0) > Date.now()) return null;
  const hand = priv.hand || [];
  if (s.grabbed.length) return ['game:grab', {}, rnd(REACT[level] || REACT.medium)];
  if (fourKind(hand)) return ['game:grab', {}, rnd(SPEED[level] || SPEED.medium) * 0.8];
  const speed = rnd(SPEED[level] || SPEED.medium);
  if (hand.length >= 5) {
    // Pass the card whose rank we have the fewest of (the newest one if it's a tie).
    const n = {};
    hand.forEach((c) => { n[rankOf(c)] = (n[rankOf(c)] || 0) + 1; });
    let best = hand.length - 1;
    for (let i = hand.length - 1; i >= 0; i--) if (n[rankOf(hand[i])] < n[rankOf(hand[best])]) best = i;
    return ['game:pass', { i: best }, speed];
  }
  const waiting = s.dealer === me ? s.deckLeft : s.queues?.[me] || 0;
  if (waiting) return ['game:take', {}, speed * 0.6];
  return null;
}

/** Test robots on real phones play like a medium solo robot. */
let botSent = '';
export function botMove({ state: s, priv, me, sendAction }) {
  if (s.phase !== 'play') return s.phase === 'roundend' || s.phase === 'over';
  const mv = soloMove({ state: s, priv, me, level: 'medium' });
  if (!mv) return true;
  const k = `${mv[0]}|${(priv.hand || []).join(',')}|${s.grabbed.length}|${s.queues?.[me]}`;
  if (botSent === k) return true;
  botSent = k;
  setTimeout(() => sendAction(mv[0], mv[1]), mv[2]);
  return true;
}
