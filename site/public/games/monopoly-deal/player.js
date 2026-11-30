// Phone view for Monopoly Deal, laid out like the card game apps:
//   opponents across the top · the deck and the card you're looking at in the middle ·
//   your bank and properties · your hand fanned along the bottom. The only button is Pass.
//
// How you play cards:
//   tap a card            → it slides to the middle
//   tap it in the middle  → play it (some cards then ask you to tap a set or a player)
//   tap your bank         → bank the selected card        (or drag it onto the bank)
//   double-tap money      → bank it straight away
//   drag onto a set       → play it there (a wild takes that set's color)
//   hold a wild on your table, then drag → move it to another set
// Cards animate from wherever they were: drawn from the deck, stolen, swapped, paid.
import { esc, nameOf } from '../../js/ui.js';
import { COLORS, COLOR_KEYS, NO_BUILDINGS } from './cards.js';
import { cardHtml, tableHtml, dealStyles, phoneStyles, PLAYER_COLORS } from './shared.js';
import { PLAYS, HAND_MAX, SETS_TO_WIN, isComplete, payable, worth, fullColors, rentOf, bankTotal } from './engine.js';

const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let ui = fresh('');
let lastTap = { id: '', t: 0 };
function fresh(key) { return { key, sel: null, mode: null, take: null, target: null, doubles: 0, pay: [], give: [], wild: null, rentColor: null }; }

const colorBtn = (color, attrs, label = COLORS[color].name) => `<button class="md-colorbtn" style="background:${COLORS[color].fill};color:${COLORS[color].text}" ${attrs}>${label}</button>`;
const colorsOf = (c) => (c.colors === 'any' ? COLOR_KEYS : Array.isArray(c.colors) ? c.colors : [c.color]);

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  dealStyles(); phoneStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  const pd = s.pending;
  const key = `${s.turn}|${s.plays}|${s.phase}|${s.log.length}|${s.log[0] || ''}|${pd ? JSON.stringify(pd.targets) : ''}`;
  if (ui.key !== key) ui = fresh(key);

  const pl = s.players[me];
  if (!pl) { el.innerHTML = '<div class="md md-phone"><p class="center muted">Monopoly Deal seats 5. You can watch on the TV.</p></div>'; return; }
  const hand = priv.hand || [];
  const cur = s.seats[s.turn];
  const myTurn = cur === me && s.phase === 'play' && !pd;
  const left = PLAYS - s.plays;
  const others = s.seats.filter((x) => x !== me);
  const name = (id) => esc(nameOf(id, players));
  const seatColor = (id) => PLAYER_COLORS[s.seats.indexOf(id) % PLAYER_COLORS.length];
  const selCard = hand.find((c) => c.id === ui.sel);
  const payMode = pd?.targets[me]?.stage === 'pay';
  const discarding = s.phase === 'discard' && cur === me;
  const oneOpp = others.length === 1 ? others[0] : null;   // with two players there's only one person to charge
  const canBank = (c) => myTurn && c && left > 0 && c.type !== 'property' && c.type !== 'wild';
  const buildable = (c, set) => isComplete(set) && !NO_BUILDINGS.has(set.color) && (c.action === 'house' ? !set.house : set.house && !set.hotel);

  // ---------- opponents ----------
  const cols = others.length <= 1 ? 1 : 2;
  const opps = others.map((id) => {
    const op = s.players[id];
    const pickMe = ui.mode === 'target';
    return `<div class="md-opp2 ${id === cur ? 'now' : ''} ${pickMe ? 'tap' : ''}" ${pickMe ? `data-target="${id}"` : ''}>
      <div class="md-opp-head" style="background:${seatColor(id)}"><span class="nm">${name(id)}</span><span class="md-coin">M</span><span>$${bankTotal(op)}M</span></div>
      <div class="md-opp-sub">🂠 ×${op.hand} · ${fullColors(op).size}/${SETS_TO_WIN} sets</div>
      <div class="md-opp-body">${tableHtml(op, {
        compact: true,
        tap: (c, set) => ((ui.mode === 'slydeal' || (ui.mode === 'forcedeal' && !ui.take)) && !isComplete(set) && (c.type === 'property' || c.type === 'wild') ? `data-take="${c.id}" data-owner="${id}"` : ''),
        setTap: (set) => (ui.mode === 'dealbreaker' && isComplete(set) ? `data-breaker="${set.id}" data-owner="${id}"` : ''),
      })}</div></div>`;
  }).join('');

  // ---------- which of my sets can be tapped right now ----------
  const setOk = (set) => {
    if (!myTurn || !selCard) return false;
    const c = selCard;
    if (ui.mode === 'rent' || (!ui.mode && c.type === 'rent')) return colorsOf(c).includes(set.color);
    if (ui.mode === 'build' || (!ui.mode && (c.action === 'house' || c.action === 'hotel'))) return buildable(c, set);
    if (c.type === 'wild' && (!ui.mode || ui.mode === 'wild')) return colorsOf(c).includes(set.color) && !isComplete(set);
    if (c.type === 'property' && !ui.mode) return set.color === c.color;
    return false;
  };

  // ---------- the middle ----------
  let focus = '';
  const hasNo = hand.some((c) => c.action === 'justsayno');
  const big = (c, attrs = '') => cardHtml(c, { cls: 'big', attrs });
  if (s.phase === 'over') {
    focus = `<div class="md-say big">${s.winner === me ? 'You win! 🏆' : `${name(s.winner)} wins!`}</div>${players[0]?.id === me ? '<button class="btn btn-primary" id="md-again">Play again</button>' : '<p class="small">The VIP or the TV can start a new game.</p>'}`;
  } else if (pd) {
    const mine = pd.targets[me];
    const what = pd.kind === 'pay' ? `wants $${pd.amount}M<br><small>${esc(pd.label)}</small>` : pd.kind === 'sly' ? 'played Sly Deal on you' : pd.kind === 'force' ? 'played Forced Deal on you' : 'played Deal Breaker on you!';
    if (mine?.stage === 'respond') {
      focus = `${cardHtml(pd.card, { cls: 'mid' })}<div class="md-say">${name(pd.actor)} ${what}</div>
        <div class="md-row">${hasNo ? '<button class="btn btn-primary" data-respond="no">Just Say No!</button>' : ''}<button class="btn btn-ghost" data-respond="ok">${pd.kind === 'pay' ? 'Pay' : 'Accept'}</button></div>`;
    } else if (payMode) {
      const pick = payable(pl).filter((c) => ui.pay.includes(c.id));
      const sum = pick.reduce((a, c) => a + c.value, 0);
      focus = `<div class="md-say">Pay ${name(pd.actor)} $${pd.amount}M</div>
        <p class="small">Tap your bank cards and properties. No change is given.</p>
        ${pl.bank.length ? `<div class="md-row md-paybank">${pl.bank.map((c) => cardHtml(c, { cls: 'sm', attrs: `data-pay="${c.id}"` })).join('')}</div>` : ''}
        <div class="md-row"><button class="btn btn-primary" id="md-pay" ${sum >= pd.amount || (pick.length && sum >= worth(pl)) ? '' : 'disabled'}>Pay $${sum}M</button>${ui.pay.length ? '<button class="btn btn-ghost" id="md-pay-clear">Clear</button>' : ''}</div>`;
    } else if (me === pd.actor) {
      const blocks = Object.entries(pd.targets).filter(([, t]) => t.stage === 'counter');
      focus = blocks.map(([id]) => `<div class="md-say">${name(id)} said Just Say No!</div>
        <div class="md-row">${hasNo ? `<button class="btn btn-primary" data-counter="${id}" data-jsn="1">No back!</button>` : ''}<button class="btn btn-ghost" data-counter="${id}">Okay</button></div>`).join('')
        || '<div class="md-say">Waiting for the others…</div>';
    } else focus = `<div class="md-say">${name(pd.actor)} ${pd.kind === 'pay' ? `is collecting $${pd.amount}M` : 'is making a deal'}…</div>`;
  } else if (discarding) {
    const extra = hand.length - HAND_MAX;
    focus = `<div class="md-say">Too many cards!</div><p class="small">Tap ${extra} card${extra === 1 ? '' : 's'} in your hand to discard.</p>
      <button class="btn btn-primary" id="md-discard" ${ui.give.length === extra ? '' : 'disabled'}>Discard ${ui.give.length}/${extra}</button>`;
  } else if (ui.wild && myTurn) {
    const f = pl.sets.flatMap((x) => x.cards).find((c) => c.id === ui.wild);
    focus = f ? `${cardHtml(f, { cls: 'mid' })}<div class="md-say">Move this wild to:</div><div class="md-row">${colorsOf(f).filter((k) => k !== f.color).map((k) => colorBtn(k, `data-moveto="${k}"`)).join('')}</div><button class="link" id="md-cancel">Cancel</button>` : '';
  } else if (selCard && ui.mode) {
    const c = selCard;
    let msg = '', extra = '';
    if (ui.mode === 'target') msg = c.type === 'rent' ? 'Who pays? Tap a player at the top.' : 'Who pays $5M? Tap a player at the top.';
    else if (ui.mode === 'rent') {
      const dbl = hand.filter((h) => h.action === 'double').length, maxD = Math.min(dbl, left - 1);
      const mult = 2 ** Math.min(ui.doubles, maxD);
      msg = `Tap one of your ${colorsOf(c).filter((k) => pl.sets.some((x) => x.color === k)).map((k) => COLORS[k].name).join(' or ')} sets to charge${ui.target ? ` ${name(ui.target)}` : ' everyone'}${mult > 1 ? ` ×${mult}` : ''}.`;
      if (maxD) extra = `<button class="btn btn-ghost small" id="md-dbl">${ui.doubles ? `Doubled ×${mult} (tap to change)` : 'Add Double the Rent'}</button>`;
    } else if (ui.mode === 'build') msg = 'Tap the full set to build on.';
    else if (ui.mode === 'wild') { msg = 'Tap one of your sets for it, or pick a color:'; extra = `<div class="md-row">${colorsOf(c).map((k) => colorBtn(k, `data-wild="${k}"`)).join('')}</div>`; }
    else if (ui.mode === 'dealbreaker') msg = 'Tap a full set at the top to steal.';
    else if (ui.mode === 'slydeal') msg = 'Tap a property at the top to steal (not from a full set).';
    else if (ui.mode === 'forcedeal') msg = !ui.take ? 'Tap the property you want at the top.' : 'Now tap one of yours below to give.';
    focus = `${cardHtml(c, { cls: 'mid' })}<div class="md-say">${msg}</div>${extra}<button class="link" id="md-cancel">Cancel</button>`;
  } else if (selCard) {
    const c = selCard;
    const hint = !myTurn ? 'It isn\'t your turn yet.' : left < 1 ? 'No plays left. Tap Pass.'
      : c.type === 'money' ? 'Tap your bank to bank it (or double-tap the card).'
        : c.type === 'property' || c.type === 'wild' ? 'Tap the card to play it, or drag it onto a set.'
          : c.action === 'justsayno' ? 'Keep it to block someone, or tap your bank to bank it.'
            : c.action === 'double' ? 'Play it with a rent card, or tap your bank to bank it.'
              : 'Tap the card to play it, or tap your bank to bank it.';
    focus = `${big(c, myTurn && left > 0 && c.type !== 'money' && c.action !== 'justsayno' && c.action !== 'double' ? 'data-playsel="1"' : '')}<p class="small md-hint">${hint}</p>`;
  } else {
    focus = `<div class="md-say">${myTurn ? `Your turn · ${left} play${left === 1 ? '' : 's'} left` : `${name(cur)}'s turn`}</div>
      <p class="small">${myTurn ? 'Tap a card to look at it, then tap it again to play it.' : 'Tap your cards to look at them.'}</p>`;
  }

  // ---------- me ----------
  const payIds = payMode ? new Set(payable(pl).map((c) => c.id)) : null;
  const myTable = tableHtml(pl, {
    tap: (c, set) => {
      if (payMode && payIds.has(c.id)) return `data-pay="${c.id}"`;
      if (ui.mode === 'forcedeal' && ui.take && !isComplete(set) && (c.type === 'property' || c.type === 'wild')) return `data-give="${c.id}"`;
      if (myTurn && !ui.mode && !selCard && c.type === 'wild') return `data-wildmove="${c.id}"`;
      return '';
    },
    setTap: (set) => `data-myset="${set.id}" data-color="${set.color}" ${setOk(set) ? 'data-settap="1"' : ''}`,
  });
  const topBank = pl.bank[pl.bank.length - 1];
  const bankLive = canBank(selCard) && !ui.mode;
  const propLive = myTurn && !!selCard && !ui.mode && (selCard.type === 'property' || selCard.type === 'wild');
  const fan = hand.map((c, i) => cardHtml(c, { attrs: `data-hand="${c.id}" style="--i:${i}"`, cls: `fan ${ui.sel === c.id || ui.give.includes(c.id) ? 'sel' : ''}` })).join('');

  const before = reduced ? null : snapshot(el);
  el.innerHTML = `<div class="md md-p2">
    <div class="md-opps" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${opps}</div>
    ${s.error?.to === me ? `<div class="md-err">${esc(s.error.text)}</div>` : ''}
    <div class="md-mid">
      <div class="md-deckcol"><div class="md-deck sm" id="md-deck">${s.deck}</div>${s.discardTop ? cardHtml(s.discardTop, { cls: 'sm' }) : ''}</div>
      <div class="md-focus">${focus}</div>
      <div class="md-btncol">${s.phase === 'play' && cur === me && !pd ? '<button class="md-round pass" id="md-end"><span>➜</span><b>Pass</b></button>' : ''}</div>
    </div>
    <div class="md-mename"><span class="md-avatar" style="background:${seatColor(me)}">${name(me).slice(0, 1)}</span><b>${name(me)}</b>${cur === me && s.phase !== 'over' ? `<span class="md-turnpip">${s.phase === 'discard' ? 'discard' : `${left} play${left === 1 ? '' : 's'} left`}</span>` : ''}</div>
    <div class="md-me2 ${myTurn ? 'live' : ''}">
      <div class="md-bankslot ${myTurn ? 'live' : ''} ${bankLive ? 'ready' : ''}" id="md-bankslot">${topBank ? cardHtml(topBank, { cls: 'sm' }) : '<span>Bank</span>'}${pl.bank.length > 1 ? `<i>×${pl.bank.length}</i>` : ''}</div>
      <div class="md-propzone ${myTurn ? 'live' : ''} ${propLive ? 'ready' : ''}" id="md-propzone">${pl.sets.length ? myTable : '<span>Your properties</span>'}</div>
    </div>
    <div class="md-meline"><span><span class="md-coin">M</span> $${bankTotal(pl)}M</span><span>🂠 ×${hand.length}</span><span>${fullColors(pl).size}/${SETS_TO_WIN} full sets</span></div>
    <div class="md-fan" style="--n:${Math.max(hand.length, 1)}">${fan || '<span class="muted small">No cards</span>'}</div>
    <ul class="md-log2">${s.log.slice(0, 2).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
  </div>`;
  if (before) animateFrom(el, before);

  el.querySelectorAll('[data-take],[data-give],[data-wildmove],[data-breaker],[data-settap]').forEach((d) => d.classList.add('tap'));
  el.querySelectorAll('[data-pay]').forEach((d) => { d.classList.add('tap'); d.classList.toggle('sel', ui.pay.includes(d.dataset.pay)); });

  // ---------- doing things ----------
  const send = (t, p) => sendAction(t, p);
  const bank = () => { if (canBank(selCard)) send('game:bank', { cardId: selCard.id }); };
  const rentGo = (color) => send('game:action', { cardId: selCard.id, color, target: ui.target || oneOpp, doubles: hand.filter((h) => h.action === 'double').slice(0, ui.doubles).map((h) => h.id) });

  /** Tap the card in the middle: play it, or say what it needs next. */
  function playSel() {
    const c = selCard;
    if (!c || !myTurn || left < 1) return;
    if (c.type === 'money') return bank();
    if (c.type === 'property') return send('game:property', { cardId: c.id });
    if (c.type === 'wild') {
      const ok = colorsOf(c);
      const sets = pl.sets.filter((x) => ok.includes(x.color) && !isComplete(x));
      if (ok.length === 1) return send('game:property', { cardId: c.id, color: ok[0] });
      if (sets.length === 1 && ok.length > 2) return send('game:property', { cardId: c.id, color: sets[0].color });
      ui.mode = 'wild'; return rerender();
    }
    if (c.type === 'rent') {
      if (!pl.sets.some((x) => colorsOf(c).includes(x.color))) { s.error = { to: me, text: "You don't have properties in this rent card's colors." }; return rerender(); }
      ui.mode = c.colors === 'any' && !oneOpp && !ui.target ? 'target' : 'rent'; return rerender();
    }
    const a = c.action;
    if (a === 'passgo' || a === 'birthday') return send('game:action', { cardId: c.id });
    if (a === 'debt') { if (oneOpp) return send('game:action', { cardId: c.id, target: oneOpp }); ui.mode = 'target'; return rerender(); }
    if (a === 'house' || a === 'hotel') {
      const ok = pl.sets.filter((x) => buildable(c, x));
      if (!ok.length) { s.error = { to: me, text: `You need a full set${a === 'hotel' ? ' with a house' : ''} (not railroads or utilities).` }; return rerender(); }
      if (ok.length === 1) return send('game:action', { cardId: c.id, setId: ok[0].id });
      ui.mode = 'build'; return rerender();
    }
    if (a === 'slydeal' || a === 'forcedeal' || a === 'dealbreaker') { ui.mode = a; return rerender(); }
  }

  /** Tap one of my sets: what that means depends on the card in hand. */
  function tapSet(set) {
    const c = selCard;
    if (!c || !setOk(set)) return;
    if (c.type === 'rent') {
      if (c.colors === 'any' && !oneOpp && !ui.target) { ui.rentColor = set.color; ui.mode = 'target'; return rerender(); }
      return rentGo(set.color);
    }
    if (c.action === 'house' || c.action === 'hotel') return send('game:action', { cardId: c.id, setId: set.id });
    if (c.type === 'wild' || c.type === 'property') return send('game:property', { cardId: c.id, color: c.type === 'wild' ? set.color : undefined });
  }

  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); fn(b, e); }));
  on('[data-hand]', (b) => {
    const id = b.dataset.hand;
    if (discarding) { ui.give = ui.give.includes(id) ? ui.give.filter((x) => x !== id) : [...ui.give, id]; return rerender(); }
    const card = hand.find((c) => c.id === id);
    const now = performance.now();
    const dbl = lastTap.id === id && now - lastTap.t < 380;
    lastTap = { id, t: now };
    if (dbl && card?.type === 'money' && canBank(card)) { ui.sel = id; return send('game:bank', { cardId: id }); }   // double-tap money: bank it
    const keep = b.dataset.keep === '1'; delete b.dataset.keep;
    ui = { ...fresh(ui.key), sel: ui.sel === id && !keep && !dbl ? null : id };
    rerender();
  });
  on('[data-playsel]', () => playSel());
  on('#md-bankslot', () => bank());
  on('#md-propzone', (b, e) => { if (!e.target.closest('[data-myset]') && myTurn && selCard && !ui.mode && (selCard.type === 'property' || selCard.type === 'wild')) playSel(); });
  on('[data-myset]', (b) => { const set = pl.sets.find((x) => x.id === b.dataset.myset); if (set && setOk(set)) tapSet(set); else if (myTurn && selCard && !ui.mode && (selCard.type === 'property' || selCard.type === 'wild')) playSel(); });
  on('[data-target]', (b) => {
    ui.target = b.dataset.target;
    if (selCard?.action === 'debt') return send('game:action', { cardId: selCard.id, target: ui.target });
    if (ui.rentColor) return rentGo(ui.rentColor);
    ui.mode = 'rent'; rerender();
  });
  on('#md-dbl', () => { const dbl = hand.filter((h) => h.action === 'double').length; ui.doubles = (ui.doubles + 1) % (Math.min(dbl, left - 1) + 1); rerender(); });
  on('[data-wild]', (b) => send('game:property', { cardId: ui.sel, color: b.dataset.wild }));
  on('#md-end', () => send('game:end-turn'));
  on('#md-cancel', () => { ui = { ...fresh(ui.key), sel: ui.wild ? null : ui.sel }; rerender(); });
  on('[data-take]', (b) => {
    if (ui.mode === 'slydeal') return send('game:action', { cardId: ui.sel, target: b.dataset.owner, takeId: b.dataset.take });
    ui.take = { id: b.dataset.take, owner: b.dataset.owner }; rerender();
  });
  on('[data-give]', (b) => send('game:action', { cardId: ui.sel, target: ui.take.owner, takeId: ui.take.id, giveId: b.dataset.give }));
  on('[data-breaker]', (b) => send('game:action', { cardId: ui.sel, target: b.dataset.owner, setId: b.dataset.breaker }));
  on('[data-wildmove]', (b) => { if (b.dataset.dragged) { delete b.dataset.dragged; return; } ui.wild = b.dataset.wildmove; ui.sel = null; rerender(); });
  on('[data-moveto]', (b) => send('game:move-wild', { cardId: ui.wild, color: b.dataset.moveto }));
  on('[data-respond]', (b) => send('game:respond', { jsn: b.dataset.respond === 'no' }));
  on('[data-counter]', (b) => send('game:respond', { jsn: !!b.dataset.jsn, for: b.dataset.counter }));
  on('[data-pay]', (b) => { const id = b.dataset.pay; ui.pay = ui.pay.includes(id) ? ui.pay.filter((x) => x !== id) : [...ui.pay, id]; rerender(); });
  on('#md-pay-clear', () => { ui.pay = []; rerender(); });
  on('#md-pay', () => send('game:pay', { cards: ui.pay }));
  on('#md-discard', () => send('game:discard', { cards: ui.give }));
  on('#md-again', () => send('game:play-again'));

  // Hold a wild on your table, then drag it onto another set to move it there.
  if (myTurn && !ui.mode && !selCard) el.querySelectorAll('[data-wildmove]').forEach((card) => holdToDrag(card, pl, (color) => send('game:move-wild', { cardId: card.dataset.wildmove, color })));
}

// ---------- hold-to-drag for wilds already on the table ----------
function holdToDrag(card, pl, onDrop) {
  const wild = pl.sets.flatMap((x) => x.cards).find((c) => c.id === card.dataset.wildmove);
  if (!wild) return;
  const ok = colorsOf(wild).filter((k) => k !== wild.color);
  card.style.touchAction = 'none';
  card.addEventListener('pointerdown', (e) => {
    const x0 = e.clientX, y0 = e.clientY;
    let ghost = null, timer = 0, hot = null;
    const zones = () => [...document.querySelectorAll('#md-propzone [data-myset]')].filter((z) => ok.includes(z.dataset.color));
    const start = () => {
      const r = card.getBoundingClientRect();
      ghost = card.cloneNode(true);
      Object.assign(ghost.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, zIndex: 9999, pointerEvents: 'none', transform: 'scale(1.15) rotate(-4deg)', transition: 'transform .12s', boxShadow: '0 12px 24px rgba(0,0,0,.45)' });
      ghost.removeAttribute('data-cid');
      document.body.appendChild(ghost);
      card.style.opacity = '.35';
      zones().forEach((z) => z.classList.add('tap'));
      navigator.vibrate?.(15);
    };
    const move = (ev) => {
      if (!ghost) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) cleanup(); return; }
      ev.preventDefault();
      const r = card.getBoundingClientRect();
      ghost.style.left = `${r.left + ev.clientX - x0}px`; ghost.style.top = `${r.top + ev.clientY - y0}px`;
      const under = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('#md-propzone [data-myset]');
      hot = under && ok.includes(under.dataset.color) ? under : null;
      zones().forEach((z) => z.classList.toggle('hot', z === hot));
    };
    const up = () => {
      const was = !!ghost;
      cleanup();
      if (was) { card.dataset.dragged = '1'; if (hot) onDrop(hot.dataset.color); }
    };
    const cleanup = () => {
      clearTimeout(timer);
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cleanup);
      ghost?.remove(); ghost = null; card.style.opacity = '';
      zones().forEach((z) => z.classList.remove('tap', 'hot'));
    };
    timer = setTimeout(start, 280);
    addEventListener('pointermove', move, { passive: false });
    addEventListener('pointerup', up);
    addEventListener('pointercancel', cleanup);
  });
}

// ---------- animation: every card glides from where it was ----------
function snapshot(el) {
  const m = new Map();
  el.querySelectorAll('[data-cid]').forEach((c) => { if (!m.has(c.dataset.cid)) m.set(c.dataset.cid, c.getBoundingClientRect()); });
  const deck = el.querySelector('#md-deck')?.getBoundingClientRect();
  return { m, deck };
}

function animateFrom(el, { m, deck }) {
  if (!m.size) return;   // first draw: nothing to animate from
  el.querySelectorAll('[data-cid]').forEach((c) => {
    const was = m.get(c.dataset.cid);
    const now = c.getBoundingClientRect();
    if (!now.width) return;
    let from = was;
    if (!from && deck && c.closest('.md-fan')) from = deck;   // a new card in your hand came from the deck
    if (!from) return;
    const dx = from.left - now.left, dy = from.top - now.top;
    if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    const s = from.width / now.width;
    c.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, zIndex: 50 }, { transform: 'none', zIndex: 50 }],
      { duration: was ? 320 : 420, easing: 'cubic-bezier(.2,.8,.25,1)', delay: was ? 0 : 60 * [...c.parentElement.children].indexOf(c) % 300 });
  });
}
