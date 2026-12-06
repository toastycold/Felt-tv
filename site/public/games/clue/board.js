// TV view for Clue: the whole screen is the mansion. Hallway squares connect the room doors, so
// you can see how far everyone has to walk. The player whose turn it is sits on top. Suggestions
// pop up over the map, then the map comes back.
import { esc, nameOf } from '../../js/ui.js';
import { ROOMS, WEAPONS, SUSPECTS, PASSAGES, NAME, HALLS, nodeSteps } from './cards.js';
import { cardHtml, backHtml, pawnHtml, weaponIcon, dieHtml, clueStyles, artSrc } from './shared.js';

let lastRoll = 0, again = null;
const popGone = new Set();     // suggestions whose pop-up has already closed

// Room boxes on the map, in % of the map (x0, y0, x1, y1).
const COLS = [[1.5, 27], [37.5, 62.5], [73, 98.5]];
const ROWS = [[3, 23], [31, 47], [53, 69], [77, 97]];
const BOX = Object.fromEntries(ROOMS.map((r) => [r.id, [COLS[r.c][0], ROWS[r.r][0], COLS[r.c][1], ROWS[r.r + (r.span || 1) - 1][1]]]));
// Start squares at the edges of the house.
const START_AT = { scarlett: [67.5, 1], mustard: [99.3, 27], white: [67.5, 99.2], green: [32.5, 99.2], peacock: [0.7, 73], plum: [0.7, 27] };
const center = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
// Where a hallway leaves a room: the edge of the room's box, toward the other end.
function door(id, toward) {
  if (id.startsWith('S:')) return START_AT[id.slice(2)];
  const b = BOX[id], [cx, cy] = center(b), [tx, ty] = toward;
  const dx = tx - cx, dy = ty - cy;
  const t = Math.min(Math.abs(dx) > 1e-6 ? (b[2] - b[0]) / 2 / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-6 ? (b[3] - b[1]) / 2 / Math.abs(dy) : Infinity);
  return [cx + dx * t, cy + dy * t];
}
const nodeAt = (id) => (id.startsWith('S:') ? START_AT[id.slice(2)] : center(BOX[id]));
// The squares of one hallway: k = 1 … len-1 steps from a.
function squares([a, b, len]) {
  const pa = door(a, nodeAt(b)), pb = door(b, nodeAt(a));
  return Array.from({ length: len - 1 }, (_, i) => { const t = (i + 1) / len; return [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t]; });
}
const hall = (a, b) => HALLS.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
function squareOf(pos) {
  const [x, y, len] = hall(...pos.edge);
  const k = x === pos.edge[0] ? pos.k : len - pos.k;
  return squares([x, y, len])[k - 1];
}

export function renderBoard(el, args) {
  const { state: s, players, sendAction } = args;
  clueStyles();
  if (!s.phase || s.phase === 'lobby' || !s.seats?.length) { el.innerHTML = ''; return; }
  again = () => renderBoard(el, args);
  const name = (id) => esc(nameOf(id, players));
  const cur = s.seats[s.turn];
  const curSus = s.as[cur];
  const who = Object.fromEntries(Object.entries(s.as).map(([id, sid]) => [sid, id]));
  const total = s.dice ? s.dice[0] + s.dice[1] : 0;
  const walking = s.phase === 'play' && s.step === 'walk';

  // How far the current player is from every node (lights up the squares they can reach).
  const near = walking ? nodeSteps(s.pos[curSus]) : null;

  // Hallway squares.
  const dots = HALLS.map((h) => {
    const [a, b, len] = h;
    return squares(h).map(([x, y], i) => {
      const k = i + 1;
      const d = near ? Math.min(near[a] + k, near[b] + len - k) : 99;
      const cls = !near ? '' : d < total ? 'go' : d === total ? 'go end' : '';
      return `<i class="sq ${cls}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"></i>`;
    }).join('');
  }).join('') + Object.entries(START_AT).map(([sid, [x, y]]) => `<i class="sq start" style="left:${x}%;top:${y}%;--ring:${SUSPECTS.find((q) => q.id === sid).color}"></i>`).join('');

  const rooms = ROOMS.map((r) => {
    const b = BOX[r.id];
    const pawns = SUSPECTS.filter((x) => s.pos[x.id]?.room === r.id).map((x) => pawnHtml(x.id, x.id === curSus && s.phase === 'play' ? 'now' : '')).join('');
    const weaps = WEAPONS.filter((w) => s.weapons[w.id] === r.id).map((w) => weaponIcon(w.id)).join('');
    let badge = '';
    if (walking && r.id in (s.reach || {})) {
      const d = s.reach[r.id];
      badge = d <= total ? `<span class="badge in">✓ ${d} step${d === 1 ? '' : 's'}</span>` : `<span class="badge">${d - total} short</span>`;
    }
    return `<div class="cl-room ${s.pos[curSus]?.room === r.id ? 'here' : ''} ${walking && s.reach?.[r.id] <= total ? 'reach' : ''}" style="left:${b[0]}%;top:${b[1]}%;width:${b[2] - b[0]}%;height:${b[3] - b[1]}%;background-image:url(${artSrc(r.id)})">
      <div class="nm">${esc(r.name)}</div>${PASSAGES[r.id] ? `<div class="pass" title="Secret passage to the ${NAME[PASSAGES[r.id]]}">🚪 ${esc(NAME[PASSAGES[r.id]])}</div>` : ''}
      ${badge}<div class="tok">${pawns}${weaps}</div></div>`;
  }).join('');

  // Pawns standing in hallways or on their start square.
  const halls = SUSPECTS.filter((x) => !s.pos[x.id]?.room).map((x) => {
    const p = s.pos[x.id];
    const [px, py] = p.node ? START_AT[x.id] : squareOf(p);
    return `<div class="cl-hallpawn" style="left:${px.toFixed(2)}%;top:${py.toFixed(2)}%">${pawnHtml(x.id, x.id === curSus && s.phase === 'play' ? 'now' : who[x.id] ? '' : 'idle')}</div>`;
  }).join('');

  const fresh = s.rollN !== lastRoll; lastRoll = s.rollN;
  const dice = s.dice ? `<div class="cl-dice">${dieHtml(s.dice[0], fresh ? 'roll' : '')}${dieHtml(s.dice[1], fresh ? 'roll' : '')}</div>` : '';
  const STEP = { move: 'Rolling the dice…', walk: `Rolled ${total}. Picking where to walk…`, suggest: 'Making a suggestion…', show: 'Waiting for a card…', after: 'Finishing their turn…' };
  const top = s.phase === 'over'
    ? `<div class="cl-now">${s.winner ? `${pawnHtml(s.as[s.winner], 'big')}<div><b>${name(s.winner)} solved the case!</b></div>` : '<div><b>The culprit got away!</b></div>'}</div>`
    : `<div class="cl-now">${pawnHtml(curSus, 'big now')}<div><b>${name(cur)}'s turn</b><small>${esc(NAME[curSus])} · ${STEP[s.step]}</small><em>${esc(s.log[0] || '')}</em></div>${dice}</div>`;
  const chips = s.seats.map((id, i) => `<span class="cl-chip ${i === s.turn && s.phase === 'play' ? 'on' : ''} ${s.out.includes(id) ? 'out' : ''}">${pawnHtml(s.as[id])}${name(id)}<small>${s.counts?.[id] ?? 0} cards</small></span>`).join('');
  const faceUp = s.faceUp.length ? `<div class="cl-faceup" title="Everyone can see these">${s.faceUp.map((c) => cardHtml(c, { small: true })).join('')}</div>` : '';

  // The suggestion pop-up: open while someone is choosing a card, then for a few seconds after.
  const g = s.suggestion;
  let pop = '';
  if (g && !g.old && s.phase === 'play' && !popGone.has(g.k)) {
    const done = s.step !== 'show';
    const status = g.shower === '' ? 'Nobody could show a card! 😮'
      : g.card ? `${name(g.shower)} secretly showed ${name(g.by)} a card 🤫`
      : `${g.asked.length ? `${g.asked.map(name).join(', ')} couldn't help. ` : ''}${name(g.shower)} is choosing a card to show…`;
    pop = `<div class="cl-pop ${done ? 'closing' : ''}"><div class="box"><div class="who">${pawnHtml(s.as[g.by], 'big')}<b>${name(g.by)} suggests…</b></div>
      <div class="row">${cardHtml(g.suspect)}${cardHtml(g.weapon)}${cardHtml(g.room)}</div><p>${status}</p></div></div>`;
    if (done) setTimeout(() => { if (!popGone.has(g.k)) { popGone.add(g.k); again?.(); } }, 4200);
  }

  let reveal = '';
  if (s.phase === 'over' && s.answer) {
    reveal = `<div class="cl-reveal"><div><div class="display-l">${s.winner ? `${name(s.winner)} solved it!` : 'Nobody solved it!'}</div>
      <p class="lede">It was ${esc(NAME[s.answer.suspect])} with the ${esc(NAME[s.answer.weapon])} in the ${esc(NAME[s.answer.room])}.</p>
      <div class="row">${cardHtml(s.answer.suspect)}${cardHtml(s.answer.weapon)}${cardHtml(s.answer.room)}</div>
      <button class="btn btn-primary btn-big" id="cl-again">Play again</button></div></div>`;
  }

  el.innerHTML = `<div class="cl cl-tv">
    <div class="cl-top">${top}<div class="cl-chips">${chips}</div>${faceUp}${s.phase === 'play' ? '<button class="btn btn-ghost small" id="cl-skip">Skip</button>' : ''}</div>
    <div class="cl-mapwrap"><div class="cl-map">${dots}${rooms}
      <div class="cl-mid" style="left:${COLS[1][0] + 3}%;top:${ROWS[1][0] + 2}%;width:${COLS[1][1] - COLS[1][0] - 6}%;height:${ROWS[2][1] - ROWS[1][0] - 4}%"><div class="cl-env3">${backHtml()}${backHtml()}${backHtml()}</div><div class="cl-envlbl">The envelope</div></div>
      ${halls}${pop}</div></div>${reveal}</div>`;
  el.querySelector('#cl-again')?.addEventListener('click', () => sendAction('game:again'));
  const skip = el.querySelector('#cl-skip');
  if (skip) skip.onclick = () => {
    if (skip.dataset.armed) { sendAction('game:skip'); return; }
    skip.dataset.armed = '1'; skip.textContent = s.step === 'show' ? `Press again to show a card for ${nameOf(g.shower, players)}` : `Press again to skip ${nameOf(cur, players)}`;
    setTimeout(() => { if (skip.isConnected) { delete skip.dataset.armed; skip.textContent = 'Skip'; } }, 4000);
  };
}
