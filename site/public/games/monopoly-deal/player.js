// Phone view for Monopoly Deal, laid out like the card game apps:
//   opponents across the top · deck, the card you're looking at, and Flip / Bank / Play / Pass
//   in the middle · your bank and properties · your hand fanned along the bottom.
// Drag a card from your hand onto your bank or your properties to play it (tapping works too).
import { esc, nameOf } from '../../js/ui.js';
import { COLORS, COLOR_KEYS, NO_BUILDINGS } from './cards.js';
import { cardHtml, tableHtml, dealStyles, phoneStyles, PLAYER_COLORS } from './shared.js';
import { PLAYS, HAND_MAX, SETS_TO_WIN, isComplete, payable, worth, fullColors, rentOf, bankTotal } from './engine.js';

let ui = { key: '', sel: null, flip: 0, mode: null, take: null, target: null, doubles: 0, pay: [], give: [], wild: null, choose: false };

const colorBtn = (color, attrs, label = COLORS[color].name) => `<button class="md-colorbtn" style="background:${COLORS[color].fill};color:${COLORS[color].text}" ${attrs}>${label}</button>`;
const round = (id, icon, label, on, cls = '') => `<button class="md-round ${cls}" id="${id}" ${on ? '' : 'disabled'}><span>${icon}</span><b>${label}</b></button>`;

/** Colors a card can be flipped to (wilds and rent cards). */
function flipColors(c, pl) {
  if (c.type === 'wild') return c.colors === 'any' ? COLOR_KEYS : c.colors;
  if (c.type === 'rent') { const opts = c.colors === 'any' ? COLOR_KEYS : c.colors; const mine = opts.filter((k) => pl.sets.some((x) => x.color === k)); return mine.length ? mine : opts; }
  return [];
}

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  dealStyles(); phoneStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  const pd = s.pending;
  const key = `${s.turn}|${s.plays}|${s.phase}|${s.log.length}|${s.log[0] || ''}|${pd ? JSON.stringify(pd.targets) : ''}`;
  if (ui.key !== key) ui = { key, sel: null, flip: 0, mode: null, take: null, target: null, doubles: 0, pay: [], give: [], wild: null, choose: false };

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
  const flips = selCard ? flipColors(selCard, pl) : [];
  const flipColor = flips.length ? flips[ui.flip % flips.length] : '';
  const payMode = pd?.targets[me]?.stage === 'pay';
  const discarding = s.phase === 'discard' && cur === me;

  // ---------- opponents ----------
  const cols = others.length <= 1 ? 1 : 2;
  const opps = others.map((id) => {
    const op = s.players[id];
    return `<div class="md-opp2 ${id === cur ? 'now' : ''}">
      <div class="md-opp-head" style="background:${seatColor(id)}"><span class="nm">${name(id)}</span><span class="md-coin">M</span><span>$${bankTotal(op)}M</span></div>
      <div class="md-opp-sub">🂠 ×${op.hand} · ${fullColors(op).size}/${SETS_TO_WIN} sets</div>
      <div class="md-opp-body">${tableHtml(op, {
        compact: true,
        tap: (c, set) => ((ui.mode === 'slydeal' || (ui.mode === 'forcedeal' && !ui.take)) && !isComplete(set) && (c.type === 'property' || c.type === 'wild') ? `data-take="${c.id}" data-owner="${id}"` : ''),
        setTap: (set) => (ui.mode === 'dealbreaker' && isComplete(set) ? `data-breaker="${set.id}" data-owner="${id}"` : ''),
      })}</div></div>`;
  }).join('');

  // ---------- the middle: a prompt, or the card you're looking at ----------
  let focus = '';
  const hasNo = hand.some((c) => c.action === 'justsayno');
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
  } else if (ui.mode && selCard) {
    const msg = ui.mode === 'dealbreaker' ? 'Tap a full set at the top.'
      : ui.mode === 'slydeal' ? 'Tap a property at the top to steal (not from a full set).'
        : !ui.take ? 'Tap the property you want at the top.' : 'Now tap one of yours below to give.';
    focus = `${cardHtml(selCard, { cls: 'mid' })}<div class="md-say">${msg}</div><button class="btn btn-ghost" id="md-cancel">Cancel</button>`;
  } else if (ui.choose && selCard) {
    focus = `${cardHtml(selCard, { cls: 'mid' })}${chooser(selCard)}<button class="link" id="md-unchoose">Back</button>`;
  } else if (ui.wild && myTurn) {
    const f = pl.sets.flatMap((x) => x.cards).find((c) => c.id === ui.wild);
    focus = f ? `${cardHtml(f, { cls: 'mid' })}<div class="md-say">Move this wild to:</div><div class="md-row">${(f.colors === 'any' ? COLOR_KEYS : f.colors).filter((k) => k !== f.color).map((k) => colorBtn(k, `data-moveto="${k}"`)).join('')}</div><button class="link" id="md-wild-close">Cancel</button>` : '';
  } else if (selCard) {
    const shown = flipColor && selCard.type === 'wild' ? { ...selCard, color: flipColor } : selCard;
    focus = `${cardHtml(shown, { cls: 'big' })}${flipColor ? `<div class="md-asnow" style="background:${COLORS[flipColor].fill};color:${COLORS[flipColor].text}">${selCard.type === 'rent' ? 'Charge' : 'Play as'} ${COLORS[flipColor].name}</div>` : ''}`;
  } else {
    focus = `<div class="md-say">${myTurn ? `Your turn · ${left} play${left === 1 ? '' : 's'} left` : `${name(cur)}'s turn`}</div>
      <p class="small">${myTurn ? 'Tap a card in your hand, or drag it onto your bank or your properties.' : 'Tap your cards to look at them.'}</p>`;
  }

  /** Extra choices some cards need before they're played (who pays, which set, doubling). */
  function chooser(c) {
    let o = '';
    if (c.type === 'rent') {
      const dbl = hand.filter((h) => h.action === 'double').length;
      const maxD = Math.min(dbl, left - 1);
      const sets = pl.sets.filter((x) => x.color === flipColor);
      const amt = sets.length ? Math.max(...sets.map(rentOf)) * 2 ** Math.min(ui.doubles, maxD) : 0;
      if (c.colors === 'any') o += `<div class="small">Who pays?</div><div class="md-row">${others.map((id) => `<button class="btn ${ui.target === id ? 'btn-primary' : 'btn-ghost'} small" data-target="${id}">${name(id)}</button>`).join('')}</div>`;
      if (maxD) o += `<button class="btn btn-ghost small" id="md-dbl">${ui.doubles ? `Doubled ×${2 ** ui.doubles} (tap to change)` : 'Add Double the Rent'}</button>`;
      o += `<button class="btn btn-primary" id="md-go-rent" ${c.colors === 'any' && !ui.target ? 'disabled' : ''}>Charge $${amt}M ${COLORS[flipColor].name} rent</button>`;
    } else if (c.action === 'debt') o = `<div class="small">Who pays $5M?</div><div class="md-row">${others.map((id) => `<button class="btn btn-primary small" data-debt="${id}">${name(id)}</button>`).join('')}</div>`;
    else if (c.action === 'house' || c.action === 'hotel') {
      const ok = pl.sets.filter((x) => isComplete(x) && !NO_BUILDINGS.has(x.color) && (c.action === 'house' ? !x.house : x.house && !x.hotel));
      o = `<div class="small">Build on:</div><div class="md-row">${ok.map((x) => colorBtn(x.color, `data-build="${x.id}"`)).join('')}</div>`;
    }
    return `<div class="md-choose">${o}</div>`;
  }

  // Whether Play can do anything with the selected card right now.
  const playable = (() => {
    if (!myTurn || !selCard || left < 1) return false;
    const c = selCard;
    if (c.type === 'money') return false;
    if (c.type === 'property' || c.type === 'wild') return true;
    if (c.type === 'rent') return pl.sets.some((x) => x.color === flipColor);
    if (c.action === 'justsayno' || c.action === 'double') return false;
    if (c.action === 'house' || c.action === 'hotel') return pl.sets.some((x) => isComplete(x) && !NO_BUILDINGS.has(x.color) && (c.action === 'house' ? !x.house : x.house && !x.hotel));
    if (c.action === 'slydeal') return others.some((id) => s.players[id].sets.some((x) => !isComplete(x)));
    if (c.action === 'forcedeal') return pl.sets.some((x) => !isComplete(x)) && others.some((id) => s.players[id].sets.some((x) => !isComplete(x)));
    if (c.action === 'dealbreaker') return others.some((id) => s.players[id].sets.some(isComplete));
    return true;
  })();
  const bankable = myTurn && selCard && left > 0 && selCard.type !== 'property' && selCard.type !== 'wild';
  const btns = s.phase === 'over' || pd || discarding ? '' : `
    ${round('md-flip', '⟲', 'Flip', myTurn && flips.length > 1 && !ui.mode && !ui.choose)}
    ${round('md-bank', 'M', 'Bank', bankable && !ui.mode, 'bank')}
    ${round('md-play', '✓', 'Play', playable && !ui.mode && !ui.choose)}
    ${round('md-end', '➜', 'Pass', myTurn, 'pass')}`;

  // ---------- me ----------
  const payIds = payMode ? new Set(payable(pl).map((c) => c.id)) : null;
  const myTable = tableHtml(pl, {
    tap: (c, set) => {
      if (payMode && payIds.has(c.id)) return `data-pay="${c.id}"`;
      if (ui.mode === 'forcedeal' && ui.take && !isComplete(set) && (c.type === 'property' || c.type === 'wild')) return `data-give="${c.id}"`;
      if (myTurn && !ui.mode && c.type === 'wild') return `data-wildmove="${c.id}"`;
      return '';
    },
  });
  const topBank = pl.bank[pl.bank.length - 1];
  const fan = hand.map((c, i) => cardHtml(c, { attrs: `data-hand="${c.id}" style="--i:${i}"`, cls: `fan ${ui.sel === c.id || ui.give.includes(c.id) ? 'sel' : ''}` })).join('');

  el.innerHTML = `<div class="md md-p2">
    <div class="md-opps" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${opps}</div>
    ${s.error?.to === me ? `<div class="md-err">${esc(s.error.text)}</div>` : ''}
    <div class="md-mid">
      <div class="md-deckcol"><div class="md-deck sm">${s.deck}</div>${s.discardTop ? cardHtml(s.discardTop, { cls: 'sm' }) : ''}</div>
      <div class="md-focus">${focus}</div>
      <div class="md-btncol">${btns}</div>
    </div>
    <div class="md-mename"><span class="md-avatar" style="background:${seatColor(me)}">${name(me).slice(0, 1)}</span><b>${name(me)}</b>${cur === me && s.phase !== 'over' ? `<span class="md-turnpip">${s.phase === 'discard' ? 'discard' : `${left} play${left === 1 ? '' : 's'} left`}</span>` : ''}</div>
    <div class="md-me2">
      <div class="md-bankslot ${myTurn ? 'live' : ''}" id="md-bankslot">${topBank ? cardHtml(topBank, { cls: 'sm' }) : '<span>Bank</span>'}${pl.bank.length > 1 ? `<i>×${pl.bank.length}</i>` : ''}</div>
      <div class="md-propzone ${myTurn ? 'live' : ''}" id="md-propzone">${pl.sets.length ? myTable : '<span>Your properties</span>'}</div>
    </div>
    <div class="md-meline"><span><span class="md-coin">M</span> $${bankTotal(pl)}M</span><span>🂠 ×${hand.length}</span><span>${fullColors(pl).size}/${SETS_TO_WIN} full sets</span></div>
    <div class="md-fan" style="--n:${Math.max(hand.length, 1)}">${fan || '<span class="muted small">No cards</span>'}</div>
    <ul class="md-log2">${s.log.slice(0, 2).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
  </div>`;

  el.querySelectorAll('[data-take],[data-give],[data-wildmove],[data-breaker]').forEach((d) => d.classList.add('tap'));
  el.querySelectorAll('[data-pay]').forEach((d) => { d.classList.add('tap'); d.classList.toggle('sel', ui.pay.includes(d.dataset.pay)); });

  // ---------- wiring ----------
  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); fn(b); }));
  const send = (t, p) => sendAction(t, p);
  on('[data-hand]', (b) => {
    const id = b.dataset.hand;
    if (discarding) { ui.give = ui.give.includes(id) ? ui.give.filter((x) => x !== id) : [...ui.give, id]; return rerender(); }
    // A drag that lands on the bank or properties picks the card without un-picking it.
    const keep = b.dataset.keep === '1'; delete b.dataset.keep;
    ui = { ...ui, sel: ui.sel === id && !keep ? null : id, flip: ui.sel === id ? ui.flip : 0, mode: null, take: null, target: null, doubles: 0, wild: null, choose: false };
    rerender();
  });
  on('#md-flip', () => { ui.flip += 1; rerender(); });
  on('#md-bank', () => send('game:bank', { cardId: ui.sel }));
  on('#md-play', () => {
    const c = selCard;
    if (c.type === 'property') return send('game:property', { cardId: c.id });
    if (c.type === 'wild') return send('game:property', { cardId: c.id, color: flipColor });
    if (c.action === 'passgo' || c.action === 'birthday') return send('game:action', { cardId: c.id });
    if (c.action === 'slydeal' || c.action === 'forcedeal' || c.action === 'dealbreaker') { ui.mode = c.action; return rerender(); }
    if (c.type === 'rent' && c.colors !== 'any' && !(hand.some((h) => h.action === 'double') && left > 1)) return send('game:action', { cardId: c.id, color: flipColor });
    ui.choose = true; rerender();
  });
  on('#md-end', () => send('game:end-turn'));
  on('#md-unchoose', () => { ui.choose = false; rerender(); });
  on('[data-target]', (b) => { ui.target = b.dataset.target; rerender(); });
  on('#md-dbl', () => { const dbl = hand.filter((h) => h.action === 'double').length; ui.doubles = (ui.doubles + 1) % (Math.min(dbl, left - 1) + 1); rerender(); });
  on('#md-go-rent', () => send('game:action', { cardId: ui.sel, color: flipColor, target: ui.target, doubles: hand.filter((h) => h.action === 'double').slice(0, ui.doubles).map((h) => h.id) }));
  on('[data-debt]', (b) => send('game:action', { cardId: ui.sel, target: b.dataset.debt }));
  on('[data-build]', (b) => send('game:action', { cardId: ui.sel, setId: b.dataset.build }));
  on('#md-cancel', () => { ui.mode = null; ui.take = null; rerender(); });
  on('[data-take]', (b) => {
    if (ui.mode === 'slydeal') return send('game:action', { cardId: ui.sel, target: b.dataset.owner, takeId: b.dataset.take });
    ui.take = { id: b.dataset.take, owner: b.dataset.owner }; rerender();
  });
  on('[data-give]', (b) => send('game:action', { cardId: ui.sel, target: ui.take.owner, takeId: ui.take.id, giveId: b.dataset.give }));
  on('[data-breaker]', (b) => send('game:action', { cardId: ui.sel, target: b.dataset.owner, setId: b.dataset.breaker }));
  on('[data-wildmove]', (b) => { ui.wild = b.dataset.wildmove; ui.sel = null; rerender(); });
  on('[data-moveto]', (b) => send('game:move-wild', { cardId: ui.wild, color: b.dataset.moveto }));
  on('#md-wild-close', () => { ui.wild = null; rerender(); });
  on('[data-respond]', (b) => send('game:respond', { jsn: b.dataset.respond === 'no' }));
  on('[data-counter]', (b) => send('game:respond', { jsn: !!b.dataset.jsn, for: b.dataset.counter }));
  on('[data-pay]', (b) => { const id = b.dataset.pay; ui.pay = ui.pay.includes(id) ? ui.pay.filter((x) => x !== id) : [...ui.pay, id]; rerender(); });
  on('#md-pay-clear', () => { ui.pay = []; rerender(); });
  on('#md-pay', () => send('game:pay', { cards: ui.pay }));
  on('#md-discard', () => send('game:discard', { cards: ui.give }));
  on('#md-again', () => send('game:play-again'));
}
