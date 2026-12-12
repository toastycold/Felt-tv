// Phone view for Clue: your turn controls, your cards, and a detective notepad.
import { esc, nameOf } from '../../js/ui.js';
import { SUSPECTS, WEAPONS, ROOMS, PASSAGES, NAME } from './cards.js';
import { cardHtml, dieHtml, clueStyles, artSrc } from './shared.js';

let ui = { key: '', mode: '', pick: {}, tab: 'notes', armed: false };
const MARKS = ['', '✗', '?', '✓'];

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction } = ctx;
  clueStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  const name = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const seated = s.seats.includes(me);
  const isVip = players[0]?.id === me;
  const cur = s.seats[s.turn];
  const myTurn = s.phase === 'play' && cur === me && !s.out.includes(me);
  const hand = priv.hand || [];
  const g = s.suggestion;

  const key = `${s.turn}|${s.step}|${g?.k || 0}|${s.phase}`;
  if (ui.key !== key) { ui = { ...ui, key, mode: ui.mode === 'accuse' && myTurn ? 'accuse' : '', pick: ui.mode === 'accuse' && myTurn ? ui.pick : {}, armed: false }; }

  if (!seated) {
    el.innerHTML = '<div class="cl cl-phone"><div class="display-l center">Watching</div><p class="center muted">Clue is for up to 6 detectives. Follow along on the TV.</p></div>';
    return;
  }
  const mySus = s.as[me];
  const here = s.pos[mySus]?.room;

  // ---------- what to do now ----------
  let top = '', acts = '';
  const pickRow = (list, slot) => `<div class="cl-row">${list.map((x) => cardHtml(x.id, { cls: `pick ${ui.pick[slot] === x.id ? 'on' : ui.pick[slot] ? 'dim' : ''}`, attrs: `data-pick="${slot}:${x.id}"` })).join('')}</div>`;

  if (s.phase === 'over') {
    top = `<div class="display-l center">${s.winner === me ? 'You solved it! 🔎' : s.winner ? `${name(s.winner)} solved it` : 'Nobody solved it'}</div>
      <p class="center">It was ${esc(NAME[s.answer.suspect])} with the ${esc(NAME[s.answer.weapon])} in the ${esc(NAME[s.answer.room])}.</p>`;
    if (isVip) acts = '<button class="btn btn-primary btn-big" id="cl-again">Play again</button>';
  } else if (ui.mode === 'accuse') {
    const ready = ui.pick.suspect && ui.pick.weapon && ui.pick.room;
    top = `<div class="display-l center">Accuse</div><p class="center small">Pick who, with what, and where. <strong>If you're wrong, you're out</strong> (you'll still show cards).</p>
      <h3>Who</h3>${pickRow(SUSPECTS, 'suspect')}<h3>With what</h3>${pickRow(WEAPONS, 'weapon')}<h3>Where</h3>${pickRow(ROOMS, 'room')}`;
    acts = `<button class="btn btn-ghost" id="cl-cancel">Cancel</button><button class="btn btn-primary" id="cl-accuse-go" ${ready ? '' : 'disabled'}>${ui.armed ? 'Press again to accuse' : 'Accuse!'}</button>`;
  } else if (s.step === 'show' && g?.shower === me) {
    const can = priv.mustShow || [];
    top = `<div class="display-l center">Show a card</div><p class="center">${name(g.by)} suggested ${esc(NAME[g.suspect])} with the ${esc(NAME[g.weapon])} in the ${esc(NAME[g.room])}. Pick one of your matching cards to show them secretly.</p>
      <div class="cl-row">${can.map((c) => cardHtml(c, { cls: `pick ${ui.pick.show === c ? 'on' : ''}`, attrs: `data-pick="show:${c}"` })).join('')}</div>`;
    acts = `<button class="btn btn-primary btn-big" id="cl-show" ${ui.pick.show ? '' : 'disabled'}>Show it</button>`;
  } else if (myTurn) {
    if (s.step === 'move') {
      top = `<div class="display-l center">Your turn</div><p class="center">You're ${esc(NAME[mySus])}${here ? ` in the ${esc(NAME[here])}` : ''}.</p>`;
      acts = '<button class="btn btn-primary btn-big" id="cl-roll">🎲 Roll</button>';
      if (PASSAGES[here]) acts += `<button class="btn btn-ghost" id="cl-passage">🚪 Secret passage to the ${esc(NAME[PASSAGES[here]])}</button>`;
      if (s.pulled?.[me] && here) acts += `<button class="btn btn-ghost" id="cl-stay">Stay and suggest in the ${esc(NAME[here])}</button>`;
      acts += '<button class="btn btn-ghost" id="cl-accuse">Accuse…</button>';
    } else if (s.step === 'walk') {
      const total = s.dice[0] + s.dice[1];
      const cell = (r) => {
        const d = s.reach[r.id];
        if (d == null) return `<button class="empty" style="grid-row:${r.r + 1};grid-column:${r.c + 1}"></button>`;
        return `<button class="${d <= total ? 'in' : ''}" data-walk="${r.id}" style="grid-row:${r.r + 1}${r.span ? ` / span ${r.span}` : ''};grid-column:${r.c + 1};background-image:url(${artSrc(r.id)})"><span>${esc(r.name)}</span><small>${d <= total ? 'Go in' : `${d - total} more steps`}</small></button>`;
      };
      top = `<div class="cl-row" style="--dw:52px;margin:.3rem 0">${dieHtml(s.dice[0])}${dieHtml(s.dice[1])}</div><p class="center"><strong>You rolled ${total}.</strong> Pick a room to head for. Green ones you can reach now.</p>
        <div class="cl-roomsel" style="grid-template-rows:repeat(4,auto)">${ROOMS.map(cell).join('')}</div>`;
    } else if (s.step === 'suggest') {
      const ready = ui.pick.suspect && ui.pick.weapon;
      top = `<div class="display-l center">Suggest</div><p class="center">You're in the <strong>${esc(NAME[here])}</strong>. Who did it, and with what?</p>
        <h3>Who</h3>${pickRow(SUSPECTS, 'suspect')}<h3>With what</h3>${pickRow(WEAPONS, 'weapon')}`;
      acts = `<button class="btn btn-ghost" id="cl-nosugg">Don't suggest</button><button class="btn btn-primary" id="cl-suggest" ${ready ? '' : 'disabled'}>Suggest</button>`;
    } else if (s.step === 'after') {
      top = '<div class="display-l center">Your turn</div>';
      acts = '<button class="btn btn-primary btn-big" id="cl-end">End turn</button><button class="btn btn-ghost" id="cl-accuse">Accuse…</button>';
    } else if (s.step === 'show') {
      top = `<p class="center">Waiting for ${name(g.shower)} to show you a card…</p>`;
    }
  } else {
    top = `<p class="center">${s.out.includes(me) ? "You're out, but you still show cards when asked. " : ''}<strong>${name(cur)}</strong> ${s.step === 'show' ? `asked, and ${name(g.shower)} is choosing a card` : 'is taking their turn'}.</p>`;
  }

  // A card someone just showed you.
  const lastShown = (priv.shown || []).at(-1);
  const shownNow = lastShown && g && g.by === me && g.card && !g.old
    ? `<div class="cl-shown"><p><strong>${name(lastShown.from)}</strong> showed you:</p><div class="cl-row">${cardHtml(lastShown.card)}</div></div>` : '';

  // ---------- notepad ----------
  const nkey = `felt-clue-${s.seats.join('')}-${[...hand].sort().join('')}`;
  let marks = {};
  try { marks = JSON.parse(localStorage.getItem(nkey) || '{}'); } catch { marks = {}; }
  const auto = {};
  for (const c of hand) auto[c] = 'yours';
  for (const c of s.faceUp || []) auto[c] = 'face up';
  for (const x of priv.shown || []) auto[x.card] = `from ${name(x.from)}`;
  // Two columns of short rows, so the whole notepad fits on one screen.
  const noteRows = (list) => list.map((x) => `<div class="cl-n ${auto[x.id] ? 'mine' : ''}" ${auto[x.id] ? `title="${esc(auto[x.id])}"` : `data-mark="${x.id}"`}>
    <span class="nm">${esc(x.name)}</span>${auto[x.id] && auto[x.id].startsWith('from') ? `<small>${esc(auto[x.id])}</small>` : ''}<b class="mk">${auto[x.id] ? '✗' : marks[x.id] || ''}</b></div>`).join('');
  const section = (title, list) => `<div class="cl-nh">${title}</div><div class="cl-ng">${noteRows(list)}</div>`;
  const notes = `<div class="cl-note">${section('Suspects', SUSPECTS)}${section('Weapons', WEAPONS)}${section('Rooms', ROOMS)}</div>
    <p class="small muted center" style="margin:.3rem 0 0">Tap a name to mark it ✗, ?, or ✓. Cards you've seen are crossed off.</p>`;
  const cards = `<div class="cl-row cl-hand">${hand.map((c) => cardHtml(c)).join('')}</div>${s.faceUp?.length ? `<h3>Face up for everyone</h3><div class="cl-row cl-hand">${s.faceUp.map((c) => cardHtml(c)).join('')}</div>` : ''}`;
  const hist = `<ul class="cl-hist">${(s.history || []).map((h) => `<li><strong>${name(h.by)}</strong>: ${esc(NAME[h.suspect])}, ${esc(NAME[h.weapon])}, ${esc(NAME[h.room])} · ${h.shower === '' ? 'nobody showed' : `${name(h.shower)} showed`}</li>`).join('') || '<li>No suggestions yet.</li>'}</ul>`;
  const tabs = `<div class="cl-tabs">${[['notes', 'Notepad'], ['cards', `My cards (${hand.length})`], ['hist', 'Suggestions']].map(([k, l]) => `<button data-tab="${k}" class="${ui.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;

  const err = s.error?.to === me ? s.error.text : '';
  el.innerHTML = `<div class="cl cl-phone">
    ${top}${shownNow}<div class="cl-err">${esc(err)}</div><div class="cl-acts">${acts}</div>
    ${ui.mode === 'accuse' || (['walk', 'suggest'].includes(s.step) && s.seats[s.turn] === me) ? '' : `${tabs}${ui.tab === 'notes' ? notes : ui.tab === 'cards' ? cards : hist}`}</div>`;   // picking a room: just the rooms

  // ---------- wiring ----------
  const on = (sel, fn) => el.querySelector(sel)?.addEventListener('click', fn);
  on('#cl-again', () => sendAction('game:again'));
  on('#cl-roll', () => sendAction('game:roll'));
  on('#cl-passage', () => sendAction('game:passage'));
  on('#cl-stay', () => sendAction('game:stay'));
  on('#cl-end', () => sendAction('game:end'));
  on('#cl-nosugg', () => sendAction('game:no-suggest'));
  on('#cl-suggest', () => sendAction('game:suggest', { suspect: ui.pick.suspect, weapon: ui.pick.weapon }));
  on('#cl-show', () => sendAction('game:show', { card: ui.pick.show }));
  on('#cl-accuse', () => { ui.mode = 'accuse'; ui.pick = {}; rerender(); });
  on('#cl-cancel', () => { ui.mode = ''; ui.pick = {}; rerender(); });
  on('#cl-accuse-go', () => {
    if (!ui.armed) { ui.armed = true; rerender(); return; }
    sendAction('game:accuse', { suspect: ui.pick.suspect, weapon: ui.pick.weapon, room: ui.pick.room });
    ui.mode = ''; ui.armed = false;
  });
  el.querySelectorAll('[data-walk]').forEach((b) => (b.onclick = () => sendAction('game:walk', { room: b.dataset.walk })));
  el.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => {
    const [slot, id] = b.dataset.pick.split(':');
    ui.pick[slot] = ui.pick[slot] === id ? '' : id; ui.armed = false; rerender();
  }));
  el.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { ui.tab = b.dataset.tab; rerender(); }));
  el.querySelectorAll('[data-mark]').forEach((td) => (td.onclick = () => {
    const id = td.dataset.mark;
    if (auto[id]) return;
    marks[id] = MARKS[(MARKS.indexOf(marks[id] || '') + 1) % MARKS.length];
    try { localStorage.setItem(nkey, JSON.stringify(marks)); } catch { /* fine */ }
    td.textContent = marks[id];
  }));
}
