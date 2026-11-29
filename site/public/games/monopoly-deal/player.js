// Phone view for Monopoly Deal.
import { esc, nameOf } from '../../js/ui.js';
import { COLORS, COLOR_KEYS, ACTIONS, NO_BUILDINGS, cardName } from './cards.js';
import { cardHtml, tableHtml, bankLine, dealStyles } from './shared.js';
import { PLAYS, HAND_MAX, SETS_TO_WIN, isComplete, payable, worth, fullColors, rentOf } from './engine.js';

let ui = { key: '', sel: null, mode: null, take: null, target: null, doubles: 0, pay: [], give: [], wild: null };

const colorBtn = (color, attrs, label = COLORS[color].name) => `<button class="md-colorbtn" style="background:${COLORS[color].fill};color:${COLORS[color].text}" ${attrs}>${label}</button>`;

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  dealStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  const pd = s.pending;
  const key = `${s.turn}|${s.plays}|${s.phase}|${s.log.length}|${s.log[0] || ''}|${pd ? JSON.stringify(pd.targets) : ''}`;
  if (ui.key !== key) ui = { key, sel: null, mode: null, take: null, target: null, doubles: 0, pay: [], give: [], wild: null };

  const pl = s.players[me];
  if (!pl) { el.innerHTML = '<div class="md md-phone"><p class="center muted">Monopoly Deal seats 5. You can watch on the TV.</p></div>'; return; }
  const hand = priv.hand || [];
  const cur = s.seats[s.turn];
  const myTurn = cur === me && s.phase === 'play' && !pd;
  const left = PLAYS - s.plays;
  const others = s.seats.filter((x) => x !== me);
  const name = (id) => esc(nameOf(id, players));
  let html = '';

  // ----- top line -----
  html += `<div class="md-top"><strong>${s.phase === 'over' ? (s.winner === me ? 'You win! 🏆' : `${name(s.winner)} wins`) : cur === me ? (s.phase === 'discard' ? 'Discard down to 7' : `Your turn · ${left} play${left === 1 ? '' : 's'} left`) : `${name(cur)}'s turn`}</strong>
    ${bankLine(pl)}</div>`;
  if (s.phase === 'over' && players[0]?.id === me) html += '<div class="md-row" style="justify-content:center;margin:.5rem 0"><button class="btn btn-primary btn-big" id="md-again">Play again</button></div>';
  if (s.error?.to === me) html += `<div class="md-err">${esc(s.error.text)}</div>`;

  // ----- something waiting on me -----
  let payMode = false;
  if (pd) {
    const mine = pd.targets[me];
    const what = pd.kind === 'pay' ? `wants $${pd.amount}M (${esc(pd.label)})` : pd.kind === 'sly' ? 'played Sly Deal on you' : pd.kind === 'force' ? 'played Forced Deal on you' : 'played Deal Breaker on you!';
    const hasNo = hand.some((c) => c.action === 'justsayno');
    if (mine?.stage === 'respond') {
      html += `<div class="md-prompt">${name(pd.actor)} ${what}
        <div class="md-row">${hasNo ? '<button class="btn btn-primary" data-respond="no">Just Say No!</button>' : ''}<button class="btn btn-ghost" data-respond="ok">${pd.kind === 'pay' ? 'Pay' : 'Accept'}</button></div></div>`;
    } else if (mine?.stage === 'pay') {
      payMode = true;
      const pick = payable(pl).filter((c) => ui.pay.includes(c.id));
      const sum = pick.reduce((a, c) => a + c.value, 0);
      const all = worth(pl);
      html += `<div class="md-prompt">Pay ${name(pd.actor)} $${pd.amount}M. Tap cards from your bank and table below. No change is given.
        <div class="md-row"><button class="btn btn-primary" id="md-pay" ${sum >= pd.amount || (pick.length && sum >= all) ? '' : 'disabled'}>Pay $${sum}M</button>${ui.pay.length ? '<button class="btn btn-ghost" id="md-pay-clear">Clear</button>' : ''}</div></div>`;
    } else if (me === pd.actor) {
      const blocks = Object.entries(pd.targets).filter(([, t]) => t.stage === 'counter');
      for (const [id] of blocks) html += `<div class="md-prompt">${name(id)} said Just Say No!
        <div class="md-row">${hasNo ? `<button class="btn btn-primary" data-counter="${id}" data-jsn="1">Just Say No back</button>` : ''}<button class="btn btn-ghost" data-counter="${id}">Okay</button></div></div>`;
      if (!blocks.length) html += '<div class="md-prompt">Waiting for the other players…</div>';
    } else if (mine?.stage === 'counter') html += `<div class="md-prompt">Waiting to see if ${name(pd.actor)} says No back…</div>`;
    else html += `<div class="md-prompt" style="background:rgba(0,0,0,.25);color:inherit">${name(pd.actor)} ${pd.kind === 'pay' ? `is collecting $${pd.amount}M` : 'is making a deal'}…</div>`;
  }

  // ----- the selected card's options -----
  const selCard = hand.find((c) => c.id === ui.sel);
  if (selCard && myTurn && !ui.mode) html += sheet(selCard);

  function sheet(c) {
    const bank = c.type !== 'property' && c.type !== 'wild' ? `<button class="btn btn-ghost" id="md-bank">Bank it as $${c.value}M</button>` : '';
    let opts = '';
    const colorsOf = (cc) => (cc.colors === 'any' ? COLOR_KEYS : cc.colors);
    if (c.type === 'money') opts = '';
    else if (c.type === 'property') opts = '<button class="btn btn-primary" id="md-prop">Play property</button>';
    else if (c.type === 'wild') opts = `<span class="small">Play it as:</span><div class="md-row">${colorsOf(c).map((k) => colorBtn(k, `data-wild="${k}"`)).join('')}</div>`;
    else if (c.type === 'rent') {
      const mine = colorsOf(c).filter((k) => pl.sets.some((x) => x.color === k));
      const dbl = hand.filter((h) => h.action === 'double').length;
      const maxD = Math.min(dbl, left - 1);
      if (!mine.length) opts = '<span class="small">You don\'t have properties of these colors yet.</span>';
      else {
        const mult = 2 ** Math.min(ui.doubles, maxD);
        if (c.colors === 'any') opts += `<span class="small">Who pays?</span><div class="md-row">${others.map((id) => `<button class="btn ${ui.target === id ? 'btn-primary' : 'btn-ghost'}" data-target="${id}">${name(id)}</button>`).join('')}</div>`;
        if (maxD) opts += `<span class="small">Double the Rent: <button class="btn btn-ghost small" id="md-dbl">${ui.doubles ? `×${mult} (tap to change)` : 'add one'}</button></span>`;
        opts += `<span class="small">${c.colors === 'any' ? 'Charge for:' : 'Everyone pays for:'}</span><div class="md-row">${mine.map((k) => colorBtn(k, `data-rent="${k}"`, `${COLORS[k].name} $${Math.max(...pl.sets.filter((x) => x.color === k).map(rentOf)) * mult}M`)).join('')}</div>`;
      }
    } else if (c.type === 'action') {
      const a = c.action;
      if (a === 'passgo' || a === 'birthday') opts = `<button class="btn btn-primary" id="md-act">${a === 'passgo' ? 'Play: draw 2 cards' : 'Play: everyone pays $2M'}</button>`;
      else if (a === 'debt') opts = `<span class="small">Who pays $5M?</span><div class="md-row">${others.map((id) => `<button class="btn btn-primary" data-debt="${id}">${name(id)}</button>`).join('')}</div>`;
      else if (a === 'house' || a === 'hotel') {
        const ok = pl.sets.filter((x) => isComplete(x) && !NO_BUILDINGS.has(x.color) && (a === 'house' ? !x.house : x.house && !x.hotel));
        opts = ok.length ? `<span class="small">Build on:</span><div class="md-row">${ok.map((x) => colorBtn(x.color, `data-build="${x.id}"`)).join('')}</div>` : `<span class="small">You need a full set${a === 'hotel' ? ' with a house' : ''} (not railroads or utilities).</span>`;
      } else if (a === 'slydeal' || a === 'forcedeal' || a === 'dealbreaker') opts = `<button class="btn btn-primary" id="md-pick">${a === 'dealbreaker' ? 'Pick a full set to steal' : a === 'slydeal' ? 'Pick a property to steal' : 'Pick the swap'}</button>`;
      else opts = `<span class="small">${a === 'justsayno' ? 'Keep it to block someone, or bank it.' : 'Play it together with a rent card.'}</span>`;
    }
    return `<div class="md-sheet">${cardHtml(c)}<div class="btns"><strong>${esc(cardName(c))}</strong>${c.type === 'action' ? `<span class="small">${esc(ACTIONS[c.action].text)}</span>` : ''}
      ${opts}${bank}${left < 1 ? '<span class="small">No plays left.</span>' : ''}<button class="link" id="md-close">Close</button></div></div>`;
  }

  // ----- steal / swap picking -----
  if (ui.mode && myTurn) {
    const c = selCard;
    const msg = ui.mode === 'dealbreaker' ? 'Tap a full set on another player\'s table.'
      : ui.mode === 'slydeal' ? 'Tap a property (not from a full set) on another player\'s table.'
        : !ui.take ? 'First tap the property you want (not from a full set).' : 'Now tap one of your own properties to give (not from a full set).';
    html += `<div class="md-prompt">${esc(ACTIONS[c.action].name)}: ${msg}<div class="md-row"><button class="btn btn-ghost" id="md-cancel">Cancel</button></div></div>`;
  }

  // ----- my hand -----
  if (s.phase === 'discard' && cur === me) {
    const extra = hand.length - HAND_MAX;
    html += `<div class="md-prompt">You have ${hand.length} cards. Tap ${extra} to discard.<div class="md-row"><button class="btn btn-primary" id="md-discard" ${ui.give.length === extra ? '' : 'disabled'}>Discard ${ui.give.length}/${extra}</button></div></div>`;
  }
  html += `<div class="md-sec"><span>Your hand (${hand.length})</span>${myTurn ? '<button class="btn btn-ghost small" id="md-end">End turn</button>' : ''}</div>
    <div class="md-hand">${hand.map((c) => cardHtml(c, { attrs: `data-hand="${c.id}"`, cls: `${ui.sel === c.id || ui.give.includes(c.id) ? 'sel' : ''}` })).join('') || '<span class="muted small">No cards</span>'}</div>`;

  // ----- my table -----
  const payIds = payMode ? new Set(payable(pl).map((c) => c.id)) : null;
  html += `<div class="md-sec"><span>Your table · ${fullColors(pl).size}/${SETS_TO_WIN} full sets</span></div>`;
  if (payMode && pl.bank.length) html += `<div class="md-row" style="margin-bottom:.3rem">${pl.bank.map((c) => cardHtml(c, { cls: `sm tap ${ui.pay.includes(c.id) ? 'sel' : ''}`, attrs: `data-pay="${c.id}"` })).join('')}</div>`;
  else if (pl.bank.length) html += `<div class="md-row" style="margin-bottom:.3rem">${pl.bank.map((c) => cardHtml(c, { cls: 'sm' })).join('')}</div>`;
  html += tableHtml(pl, {
    tap: (c, set) => {
      if (payMode && payIds.has(c.id)) return `data-pay="${c.id}"`;
      if (ui.mode === 'forcedeal' && ui.take && !isComplete(set) && (c.type === 'property' || c.type === 'wild')) return `data-give="${c.id}"`;
      if (myTurn && !ui.mode && c.type === 'wild') return `data-wildmove="${c.id}"`;
      return '';
    },
  });
  if (ui.wild && myTurn) {
    const f = pl.sets.flatMap((x) => x.cards).find((c) => c.id === ui.wild);
    if (f) html += `<div class="md-prompt">Move this wild to:<div class="md-row">${(f.colors === 'any' ? COLOR_KEYS : f.colors).filter((k) => k !== f.color).map((k) => colorBtn(k, `data-moveto="${k}"`)).join('')}<button class="btn btn-ghost" id="md-wild-close">Cancel</button></div></div>`;
  }

  // ----- everyone else -----
  for (const id of others) {
    const op = s.players[id];
    html += `<div class="md-opp"><h5><span>${name(id)}</span><span class="small">${bankLine(op)} · ✋ ${op.hand} · ${fullColors(op).size}/${SETS_TO_WIN}</span></h5>
      ${tableHtml(op, {
        compact: true,
        tap: (c, set) => ((ui.mode === 'slydeal' || (ui.mode === 'forcedeal' && !ui.take)) && !isComplete(set) && (c.type === 'property' || c.type === 'wild') ? `data-take="${c.id}" data-owner="${id}"` : ''),
        setTap: (set) => (ui.mode === 'dealbreaker' && isComplete(set) ? `data-breaker="${set.id}" data-owner="${id}"` : ''),
      })}</div>`;
  }
  html += `<ul class="md-log center" style="list-style:none;padding:0;font-size:.85rem">${s.log.slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`;

  el.innerHTML = `<div class="md md-phone">${html}</div>`;

  // tappable markers: cards with data-take/give/wildmove/breaker get the highlight class
  el.querySelectorAll('[data-take],[data-give],[data-wildmove]').forEach((d) => d.classList.add('tap'));
  el.querySelectorAll('[data-breaker]').forEach((d) => d.classList.add('tap'));
  el.querySelectorAll('[data-pay]').forEach((d) => { d.classList.add('tap'); d.classList.toggle('sel', ui.pay.includes(d.dataset.pay)); });

  // ----- wiring -----
  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); fn(b); }));
  const send = (t, p) => sendAction(t, p);
  on('[data-hand]', (b) => {
    const id = b.dataset.hand;
    if (s.phase === 'discard' && cur === me) { ui.give = ui.give.includes(id) ? ui.give.filter((x) => x !== id) : [...ui.give, id]; return rerender(); }
    if (!myTurn) return;
    ui.sel = ui.sel === id ? null : id; ui.mode = null; ui.take = null; ui.target = null; ui.doubles = 0; ui.wild = null; rerender();
  });
  on('#md-close', () => { ui.sel = null; rerender(); });
  on('#md-bank', () => send('game:bank', { cardId: ui.sel }));
  on('#md-prop', () => send('game:property', { cardId: ui.sel }));
  on('[data-wild]', (b) => send('game:property', { cardId: ui.sel, color: b.dataset.wild }));
  on('[data-target]', (b) => { ui.target = b.dataset.target; rerender(); });
  on('#md-dbl', () => { const dbl = hand.filter((h) => h.action === 'double').length; ui.doubles = (ui.doubles + 1) % (Math.min(dbl, left - 1) + 1); rerender(); });
  on('[data-rent]', (b) => {
    const c = selCard;
    if (c.colors === 'any' && !ui.target) { s.error = { to: me, text: 'Pick who pays first.' }; return rerender(); }
    send('game:action', { cardId: c.id, color: b.dataset.rent, target: ui.target, doubles: hand.filter((h) => h.action === 'double').slice(0, ui.doubles).map((h) => h.id) });
  });
  on('#md-act', () => send('game:action', { cardId: ui.sel }));
  on('[data-debt]', (b) => send('game:action', { cardId: ui.sel, target: b.dataset.debt }));
  on('[data-build]', (b) => send('game:action', { cardId: ui.sel, setId: b.dataset.build }));
  on('#md-pick', () => { ui.mode = selCard.action; rerender(); });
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
  on('#md-end', () => send('game:end-turn'));
  on('[data-respond]', (b) => send('game:respond', { jsn: b.dataset.respond === 'no' }));
  on('[data-counter]', (b) => send('game:respond', { jsn: !!b.dataset.jsn, for: b.dataset.counter }));
  on('[data-pay]', (b) => { const id = b.dataset.pay; ui.pay = ui.pay.includes(id) ? ui.pay.filter((x) => x !== id) : [...ui.pay, id]; rerender(); });
  on('#md-pay-clear', () => { ui.pay = []; rerender(); });
  on('#md-pay', () => send('game:pay', { cards: ui.pay }));
  on('#md-discard', () => send('game:discard', { cards: ui.give }));
  on('#md-again', () => send('game:play-again'));
}
