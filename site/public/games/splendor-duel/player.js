// Phone view for Splendor Duel.
import { esc, nameOf } from '../../js/ui.js';
import { COLORS, GOLD, TOKENS } from './cards.js';
import { boardHtml, cardHtml, deckHtml, royalHtml, panelHtml, token, duelStyles, abilityText, GEM, RPS, scrollIcon } from './shared.js';
import { paymentFor, isLine, WIN } from './engine.js';

let ui = { key: '', sel: [], mode: 'take', card: null, give: {}, refillArmed: false, pendingReserve: null };

export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  duelStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  if (s.phase === 'rps') {
    const r = s.rps, other = s.seats.find((x) => x !== me);
    let body;
    if (!s.seats.includes(me)) body = '<p class="center muted">The two players are deciding who goes first.</p>';
    else if (r.show) body = `<div class="sd-rps-duel"><div class="who"><div class="hand">${RPS[r.show[me]]}</div>You</div><div class="vs">vs</div><div class="who"><div class="hand">${RPS[r.show[other]]}</div>${esc(nameOf(other, players))}</div></div>
      <p class="lede">${!r.winner ? "It's a tie. Go again!" : r.winner === me ? 'You win! You go first.' : `${esc(nameOf(other, players))} goes first. You get a privilege.`}</p>`;
    else if (r.in.includes(me)) body = `<p class="lede">Locked in. Waiting for ${esc(nameOf(other, players))}…</p>`;
    else body = `<p class="lede">Winner goes first. Loser gets a privilege.</p>
      <div class="sd-rps-btns">${Object.entries(RPS).map(([k, v]) => `<button data-rps="${k}">${v}<small>${k[0].toUpperCase() + k.slice(1)}</small></button>`).join('')}</div>`;
    el.innerHTML = `<div class="sd sd-rps"><div class="display-l">Rock, paper, scissors</div>${body}</div>`;
    el.querySelectorAll('[data-rps]').forEach((b) => (b.onclick = () => sendAction('game:rps', { pick: b.dataset.rps })));
    return;
  }
  const key = `${s.turn}|${s.phase}|${s.log.length}|${s.log[0] || ''}|${s.mainDone}`;
  if (ui.key !== key) ui = { key, sel: [], mode: 'take', card: null, give: {}, refillArmed: false, pendingReserve: null };

  const pl = s.players[me];
  const oppId = s.seats.find((x) => x !== me);
  const opp = s.players[oppId];
  const myTurn = s.seats[s.turn] === me && s.phase !== 'over';
  const isVip = players[0]?.id === me;
  const total = pl ? TOKENS.reduce((a, c) => a + pl.tokens[c], 0) : 0;
  const canMain = myTurn && s.phase === 'turn';

  let html = pl ? panelHtml(pl, { name: 'You' }) : '<div class="sd-panel"><h4>Watching</h4><p class="small muted">Splendor Duel is for 2 players. You can follow along here.</p></div>';

  // ----- what to do -----
  let prompt = '', acts = '', boardCell = () => '';
  if (s.phase === 'over') {
    prompt = `<div class="display-l center">${s.winner === me ? 'You win! 🏆' : `${esc(nameOf(s.winner, players))} wins`}</div>`;
    if (isVip) acts = '<button class="btn btn-primary btn-big" id="sd-again">Play again</button>';
  } else if (!myTurn) {
    prompt = `<p class="center"><strong>${esc(nameOf(s.seats[s.turn], players))}</strong> is taking their turn.</p>`;
  } else if (s.phase === 'turn') {
    if (ui.mode === 'privilege') {
      prompt = '<p class="sd-prompt">Tap any token except gold to take it with a privilege.</p>';
      acts = '<button class="btn btn-ghost" id="sd-cancel">Cancel</button>';
      boardCell = (pos, t) => (t && t !== GOLD ? 'class="sd-cell tap" data-tap="1"' : 'class="sd-cell dim"');
    } else if (ui.mode === 'gold') {
      prompt = '<p class="sd-prompt">Tap the gold you want to take.</p>';
      acts = '<button class="btn btn-ghost" id="sd-cancel">Cancel</button>';
      boardCell = (pos, t) => (t === GOLD ? 'class="sd-cell tap" data-tap="1"' : 'class="sd-cell dim"');
    } else {
      const valid = ui.sel.length && isLine(ui.sel);
      prompt = `<div class="display-l center" style="margin:.2rem 0">Your turn</div><p class="sd-prompt small">Tap 1–3 tokens next to each other in a line (no gold), or tap a card to buy or reserve it.</p>`;
      acts = `${ui.sel.length ? `<button class="btn btn-ghost" id="sd-clear">Clear</button><button class="btn btn-primary" id="sd-take" ${valid ? '' : 'disabled'}>Take ${ui.sel.length}</button>` : ''}`;
      if (!s.mainDone && pl.privileges > 0) acts += `<button class="btn btn-ghost" id="sd-priv">${scrollIcon()} Use a privilege (${pl.privileges})</button>`;
      if (!s.mainDone && s.bag > 0 && !s.didRefill) acts += `<button class="btn btn-ghost" id="sd-refill">${ui.refillArmed ? `Tap again: ${esc(nameOf(oppId, players))} gets a privilege` : '👜 Refill the board'}</button>`;
      boardCell = (pos, t) => (t && t !== GOLD ? `class="sd-cell tap ${ui.sel.includes(pos) ? 'sel' : ''}" data-tap="1"` : 'class="sd-cell"');
    }
  } else if (s.phase === 'pick') {
    const color = s.pending[0].color;
    prompt = `<p class="sd-prompt">Your card lets you take a ${color} token. Tap one.</p>`;
    boardCell = (pos, t) => (t === color ? 'class="sd-cell tap" data-tap="1"' : 'class="sd-cell dim"');
  } else if (s.phase === 'steal') {
    prompt = `<p class="sd-prompt">Take a token from ${esc(nameOf(oppId, players))} (not gold).</p>`;
    acts = `<div class="sd-pick">${TOKENS.filter((c) => c !== GOLD && opp.tokens[c]).map((c) => `<button data-steal="${c}">${token(c, opp.tokens[c])}</button>`).join('')}</div>`;
  } else if (s.phase === 'royal') {
    prompt = '<p class="sd-prompt">You earned a royal card! Tap one to take it.</p>';
    acts = `<div class="sd-royals" style="grid-template-columns:repeat(${s.royals.length},70px);display:grid;justify-content:center">${s.royals.map((r) => royalHtml(r, `data-royal="${r.id}"`)).join('')}</div>
      <p class="small center muted">${s.royals.map((r) => `${r.points} pts${r.ability ? ` + ${abilityText(r.ability).toLowerCase()}` : ''}`).join(' · ')}</p>`;
  } else if (s.phase === 'discard') {
    const excess = total - 10;
    const chosen = TOKENS.reduce((a, c) => a + (ui.give[c] || 0), 0);
    prompt = `<p class="sd-prompt">You can hold 10 tokens. Put back ${excess}.</p>`;
    acts = `<div class="sd-pick">${TOKENS.filter((c) => pl.tokens[c]).map((c) => `<button data-give="${c}" ${pl.tokens[c] - (ui.give[c] || 0) <= 0 ? 'disabled' : ''}>${token(c, pl.tokens[c] - (ui.give[c] || 0))}${ui.give[c] ? `<span class="sel">-${ui.give[c]}</span>` : ''}</button>`).join('')}</div>
      <div class="sd-acts"><button class="btn btn-ghost" id="sd-give-reset">Reset</button><button class="btn btn-primary" id="sd-give" ${chosen === excess ? '' : 'disabled'}>Put back ${chosen}/${excess}</button></div>`;
  }
  html += prompt;
  if (s.error?.to === me) html += `<div class="sd-err">${esc(s.error.text)}</div>`;
  if (acts) html += `<div class="sd-acts">${acts}</div>`;
  html += `<div class="sd-phone">${boardHtml(s.board, boardCell)}`;

  // ----- card sheet -----
  if (ui.card?.royal) {
    const r = s.royals.find((x) => x.id === ui.card.royal);
    if (r) html += `<div class="sd-sheet">${royalHtml(r)}<div class="btns"><strong>Royal card: ${r.points} points</strong>
      ${r.ability ? `<span class="small">Also: ${abilityText(r.ability).toLowerCase()}.</span>` : ''}
      <span class="small">You get to pick a royal card when you reach 3 crowns and again at 6.${pl ? ` You have ${pl.crowns} crown${pl.crowns === 1 ? '' : 's'}.` : ''}</span>
      <button class="link" id="sd-close">Close</button></div></div>`;
  } else if (ui.card && pl) {
    const sel = ui.card;
    let card = null, where = '';
    if (sel.tier) where = 'deck';
    else {
      for (const t of [1, 2, 3]) card ||= s.pyramid[t].find((c) => c?.id === sel.id);
      if (card) where = 'pyramid';
      else { card = pl.reserved.find((c) => c.id === sel.id); where = card ? 'reserved' : ''; }
    }
    if (where) {
      const pay = card ? paymentFor(pl, card) : null;
      const goldOnBoard = s.board.filter((t) => t === GOLD).length;
      const jokerOk = card?.color !== 'joker' || COLORS.some((c) => pl.bonus[c]);
      const payText = pay ? TOKENS.filter((c) => pay[c]).map((c) => token(c, pay[c], 'pip')).join('') || 'free!' : '';
      let buy = '';
      if (!canMain && where !== 'deck' && card) {
        // Not your turn (or mid-turn): still show whether you could afford it.
        buy = pay && jokerOk ? `<span class="small"><strong>You can afford this.</strong> You'd pay: ${payText}</span>`
          : `<span class="small"><strong>You can't afford this yet.</strong>${pay && !jokerOk ? ' A joker needs one of your card colors to copy.' : ''}</span>`;
      } else if (canMain && where !== 'deck') {
        if (!pay) buy = `<span class="small">You can't afford this yet.${pl.tokens[GOLD] && !card.gold && paymentFor(pl, { ...card, gold: true }) ? ' Your gold only works on the card you reserved it with.' : ''}</span>`;
        else if (!jokerOk) buy = '<span class="small">A joker copies one of your card colors. Buy a colored card first.</span>';
        else if (card.color === 'joker') buy = `<span class="small">You'd pay: ${payText}. Copy which color?</span><div class="sd-acts" style="justify-content:flex-start">${COLORS.filter((c) => pl.bonus[c]).map((c) => `<button class="btn btn-primary" data-as="${c}" style="background:${GEM[c].fill};color:${GEM[c].text}">${c}</button>`).join('')}</div>`;
        else buy = `<span class="small">You'd pay: ${payText}</span><button class="btn btn-primary" id="sd-buy">Buy</button>`;
      }
      const reserve = canMain && where !== 'reserved'
        ? `<button class="btn btn-ghost" id="sd-reserve" ${pl.reserved.length >= 3 || !goldOnBoard ? 'disabled' : ''}>Reserve + take a gold for it</button>${!goldOnBoard ? '<span class="small">No gold on the board to reserve with.</span>' : ''}`
        : '';
      html += `<div class="sd-sheet">
        ${where === 'deck' ? deckHtml(sel.tier, s.decks[sel.tier]) : cardHtml(card)}
        <div class="btns">
          ${where === 'deck' ? `<strong>Level ${sel.tier} deck</strong><span class="small">Reserve the top card without seeing it.</span>` : ''}
          ${card?.ability ? `<span class="small"><strong>${abilityText(card.ability)}</strong> when bought.</span>` : ''}
          ${buy}${reserve}
          <button class="link" id="sd-close">Close</button>
        </div></div>`;
    }
  }

  // ----- pyramid, reserved, royals, log -----
  const afford = (c) => s.phase !== 'over' && pl && c && paymentFor(pl, c) && (c.color !== 'joker' || COLORS.some((x) => pl.bonus[x]));
  html += `${[3, 2, 1].map((t) => `<div class="sd-pyr-row">${deckHtml(t, s.decks[t], `data-tier="${t}"`)}${s.pyramid[t].map((c) => cardHtml(c, { attrs: c ? `data-card="${c.id}"` : '', cls: `${ui.card?.id === c?.id ? 'selected' : ''} ${afford(c) ? 'can-buy' : ''}` })).join('')}</div>`).join('<div style="height:.25rem"></div>')}`;
  if (pl?.reserved.length) html += `<div class="sd-section">Your reserved cards</div><div class="sd-pyr-row" style="justify-content:flex-start">${pl.reserved.map((c) => cardHtml(c, { attrs: `data-card="${c.id}"`, cls: `${ui.card?.id === c.id ? 'selected' : ''} ${afford(c) ? 'can-buy' : ''}` })).join('')}</div>`;
  if (s.phase !== 'royal' && s.royals.length) html += `<div class="sd-section">Royal cards (at 3 and 6 crowns). Tap one to see it.</div><div class="sd-royals" style="display:grid;grid-template-columns:repeat(4,56px);gap:.3rem">${s.royals.map((r) => royalHtml(r, `data-royal-info="${r.id}"`, ui.card?.royal === r.id ? 'selected' : '')).join('')}</div>`;
  if (opp && pl) html += `<div class="sd-section">${esc(nameOf(oppId, players))}</div>${panelHtml(opp, { name: esc(nameOf(oppId, players)) })}`;
  html += `${s.log.length ? `<ul class="sd-log center">${s.log.slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
    <p class="small muted center">Win: ${WIN.points} points, ${WIN.crowns} crowns, or ${WIN.color} points in one color.</p></div>`;

  el.innerHTML = `<div class="sd">${html}</div>`;

  // ----- wiring -----
  el.querySelectorAll('[data-tap]').forEach((c) => (c.onclick = () => {
    const pos = Number(c.dataset.pos);
    if (s.phase === 'pick') return sendAction('game:pick', { pos });
    if (ui.mode === 'privilege') return sendAction('game:privilege', { pos });
    if (ui.mode === 'gold') return sendAction('game:reserve', { ...ui.pendingReserve, goldPos: pos });
    ui.sel = ui.sel.includes(pos) ? ui.sel.filter((x) => x !== pos) : ui.sel.length < 3 ? [...ui.sel, pos] : ui.sel;
    rerender();
  }));
  el.querySelector('#sd-clear')?.addEventListener('click', () => { ui.sel = []; rerender(); });
  el.querySelector('#sd-take')?.addEventListener('click', () => sendAction('game:take', { positions: ui.sel }));
  el.querySelector('#sd-priv')?.addEventListener('click', () => { ui.mode = 'privilege'; ui.sel = []; ui.card = null; rerender(); });
  el.querySelector('#sd-cancel')?.addEventListener('click', () => { ui.mode = 'take'; ui.pendingReserve = null; rerender(); });
  el.querySelector('#sd-refill')?.addEventListener('click', () => {
    if (ui.refillArmed) return sendAction('game:refill');
    ui.refillArmed = true; rerender();
  });
  el.querySelectorAll('[data-card]').forEach((d) => (d.onclick = () => { ui.card = { id: d.dataset.card }; rerender(); }));
  el.querySelectorAll('[data-tier]').forEach((d) => (d.onclick = () => { ui.card = { tier: Number(d.dataset.tier) }; rerender(); }));
  el.querySelector('#sd-close')?.addEventListener('click', () => { ui.card = null; rerender(); });
  el.querySelectorAll('[data-royal-info]').forEach((d) => (d.onclick = () => { ui.card = { royal: d.dataset.royalInfo }; rerender(); }));
  el.querySelector('#sd-buy')?.addEventListener('click', () => sendAction('game:buy', { cardId: ui.card.id }));
  el.querySelectorAll('[data-as]').forEach((b) => (b.onclick = () => sendAction('game:buy', { cardId: ui.card.id, as: b.dataset.as })));
  el.querySelector('#sd-reserve')?.addEventListener('click', () => {
    const what = ui.card.tier ? { tier: ui.card.tier } : { cardId: ui.card.id };
    const golds = s.board.filter((t) => t === GOLD).length;
    if (golds > 1) { ui.mode = 'gold'; ui.pendingReserve = what; ui.card = null; rerender(); return; }
    sendAction('game:reserve', what);
  });
  el.querySelectorAll('[data-steal]').forEach((b) => (b.onclick = () => sendAction('game:steal', { color: b.dataset.steal })));
  el.querySelectorAll('[data-royal]').forEach((b) => (b.onclick = () => sendAction('game:royal', { id: b.dataset.royal })));
  el.querySelectorAll('[data-give]').forEach((b) => (b.onclick = () => {
    const c = b.dataset.give;
    const chosen = TOKENS.reduce((a, x) => a + (ui.give[x] || 0), 0);
    if (chosen < total - 10) { ui.give[c] = (ui.give[c] || 0) + 1; rerender(); }
  }));
  el.querySelector('#sd-give-reset')?.addEventListener('click', () => { ui.give = {}; rerender(); });
  el.querySelector('#sd-give')?.addEventListener('click', () => sendAction('game:discard', { tokens: ui.give }));
  el.querySelector('#sd-again')?.addEventListener('click', () => sendAction('game:play-again'));
}
