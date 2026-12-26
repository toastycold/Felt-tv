// Patchwork: TV board and phone screens.
import { esc, nameOf, injectStyles } from '../../js/ui.js';
import { spriteHtml } from '../../js/people.js';
import { BY_ID, ORIENT, N, END, INCOME_AT, LEATHER_AT, market, placeCells, fits, score } from './rules.js';
import { chooseMove, chooseLeather } from './ai.js';

const art = (f) => new URL(`./art/${f}.webp`, import.meta.url).href;
const fabric = (id) => (id === -1 ? art('leather') : art(`f${(id * 7) % 12}`));
const SPOOL = ['spool1', 'spool2'];
const SEAT_COLOR = ['#3f9a5a', '#e0a91a'];

function styles() {
  injectStyles('patchwork', `
    .pw { --wood: #6b4a2b; --cream: #f6eedb; }
    body:has(.pw-tv) { background: linear-gradient(rgba(30,20,10,.35), rgba(30,20,10,.35)), #5a3d22 url(${art('bg')}) center / cover; }
    .pw-patch { display: inline-grid; gap: 0; filter: drop-shadow(0 3px 3px rgba(0,0,0,.35)); }
    .pw-patch i { width: var(--u, 18px); height: var(--u, 18px); }
    .pw-patch i.on { background: var(--fab) center / calc(var(--u, 18px) * 3); box-shadow: inset 0 0 0 1px rgba(0,0,0,.18); border-radius: 2px; position: relative; }
    .pw-patch i.bt::after, .pw-quilt i.bt::after { content: ''; position: absolute; top: 18%; right: 18%; bottom: 18%; left: 18%; background: url(${art('button')}) center / contain no-repeat; }
    .pw-offer { display: flex; flex-direction: column; align-items: center; gap: .3rem; padding: .5rem .6rem; border-radius: 12px; background: rgba(246,238,219,.92); color: #3b2a1a; min-width: 6rem; }
    .pw-offer .tags { font: 800 .9rem var(--body); display: flex; gap: .5rem; }
    .pw-offer.pick { cursor: pointer; } .pw-offer.sel { box-shadow: 0 0 0 4px var(--gold), 0 0 16px var(--gold); }
    .pw-offer.cant { opacity: .45; }
    .pw-quilt { display: grid; grid-template-columns: repeat(9, 1fr); gap: 1px; padding: 6px; background: #ead9b3; border-radius: 10px; box-shadow: 0 0 0 4px #b68f55, 0 10px 20px rgba(0,0,0,.35); aspect-ratio: 1; width: var(--qw, 300px); }
    .pw-quilt i { position: relative; box-sizing: border-box; background: rgba(160,130,90,.15); box-shadow: inset 0 0 0 1px rgba(150,120,80,.25); }
    .pw-quilt i.f { background: var(--fab) center / 300%; box-shadow: inset 0 0 0 1px rgba(0,0,0,.15); }
    .pw-quilt i.f { --s: rgba(70,45,20,.75); box-shadow: inset 0 0 0 0 transparent; }
    .pw-quilt i.f.et { border-top: 2px dashed var(--s); } .pw-quilt i.f.eb { border-bottom: 2px dashed var(--s); }
    .pw-quilt i.f.el { border-left: 2px dashed var(--s); } .pw-quilt i.f.er { border-right: 2px dashed var(--s); }
    .pw-quilt i.f.lea { background-size: cover; border: 0; border-radius: 3px; }
    .pw-quilt i.new { animation: pw-sew .5s ease-out; }
    @keyframes pw-sew { from { transform: scale(.4); opacity: 0; } }
    .pw-quilt i.ghost { background: var(--fab) center / 300%; opacity: .75; box-shadow: inset 0 0 0 2px #fff; }
    .pw-quilt i.bad { background: rgba(214,69,61,.7); }
    .pw-quilt i.tap { cursor: pointer; }
    .pw-stat { display: flex; gap: .6rem; align-items: center; justify-content: center; font: 800 1rem var(--body); flex-wrap: wrap; }
    .pw-stat .b { display: inline-flex; align-items: center; gap: .2rem; }
    .pw-stat .b img { width: 1.2em; }
    .pw-err { color: #ffb37a; text-align: center; font-weight: 800; min-height: 1.1rem; }

    /* TV */
    .pw-tv { display: grid; grid-template-columns: auto 1fr auto; gap: 1.2rem; align-items: center; height: calc(100vh - 6.4rem); color: var(--cream); --qw: min(27vw, calc(100vh - 13rem)); }
    .pw-side { display: flex; flex-direction: column; align-items: center; gap: .5rem; }
    .pw-side .who { display: flex; align-items: center; gap: .4rem; font: 800 clamp(1.1rem, 2.8vh, 1.6rem) var(--display); padding: .2rem .8rem; border-radius: 999px; text-shadow: 0 2px 4px #000; }
    .pw-side.now .who { background: var(--c); text-shadow: none; color: #fff; box-shadow: 0 0 16px var(--c); }
    .pw-side .rosette { width: 2.2rem; }
    .pw-mid { display: flex; flex-direction: column; gap: .8rem; align-items: center; min-width: 0; overflow: hidden; }
    .pw-banner { font: 800 clamp(1.1rem, 3vh, 1.7rem) var(--display); text-shadow: 0 2px 6px #000; text-align: center; }
    .pw-market { display: flex; gap: .5rem; align-items: flex-end; --u: clamp(10px, 1.9vh, 20px); }
    .pw-market .pw-offer { min-width: 0; padding: .4rem .45rem; }
    .pw-next { display: flex; gap: .35rem; align-items: center; --u: 8px; opacity: .85; flex-wrap: nowrap; overflow: hidden; max-width: 100%; }
    .pw-track { display: grid; grid-template-columns: repeat(9, 1fr); gap: 3px; width: min(100%, 30rem); }
    .pw-track b { position: relative; aspect-ratio: 1; border-radius: 6px; background: rgba(246,238,219,.82); display: grid; place-items: center; font: 700 .6rem var(--body); color: #7a6648; }
    .pw-track b.inc::before { content: ''; position: absolute; top: 15%; right: 15%; bottom: 15%; left: 15%; background: url(${art('button')}) center / contain no-repeat; opacity: .8; }
    .pw-track b.lea::before { content: ''; position: absolute; top: 15%; right: 15%; bottom: 15%; left: 15%; background: url(${art('leather')}) center / contain no-repeat; }
    .pw-track b.end { background: #e9c46a; }
    .pw-track .sp { position: absolute; width: 70%; height: 110%; bottom: 10%; background: center / contain no-repeat; z-index: 2; filter: drop-shadow(0 3px 2px rgba(0,0,0,.5)); }
    .pw-track .sp.s1 { left: -10%; } .pw-track .sp.s2 { right: -10%; }
    .pw-log { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: .25rem; font: 600 .88rem var(--body); text-align: center; }
    .pw-log li { background: rgba(0,0,0,.4); padding: .25rem .6rem; border-radius: 8px; }

    /* phone */
    .pw-phone { --qw: min(92vw, 400px); --u: 13px; }
    .pw-phone .pw-quilt { margin: .5rem auto; }
    .pw-phone h2 { text-align: center; font: 800 1.3rem var(--display); margin: .2rem 0; }
    .pw-phone .row { display: flex; gap: .45rem; justify-content: center; flex-wrap: wrap; margin: .4rem 0; }
    .pw-phone .hint { text-align: center; font: 600 .9rem var(--body); margin: .2rem 0; }
    .pw-phone .opp { text-align: center; font: 700 .85rem var(--body); opacity: .85; }
    .pw-news { background: rgba(246,238,219,.95); color: #3b2a1a; border-radius: 14px; padding: .55rem .75rem; margin: .4rem 0 .6rem; min-height: 3.2rem; box-shadow: 0 4px 0 rgba(0,0,0,.25); }
    .pw-news li { list-style: none; display: flex; align-items: center; gap: .5rem; font: 700 .95rem var(--body); margin: .15rem 0; }
    .pw-news ul { margin: 0; padding: 0; }
    .pw-news .pw-patch { --u: 9px; flex: none; }
    .pw-news.fresh li { animation: pw-line .45s cubic-bezier(.2,1.4,.4,1) both; animation-delay: calc(var(--n) * .55s); }
    @keyframes pw-line { from { opacity: 0; transform: translateX(-18px) scale(.96); } }
    .pw-news .lead { font: 800 .72rem var(--body); letter-spacing: .02em; opacity: .6; margin-bottom: .1rem; }
    .pw-phone { display: flex; flex-direction: column; gap: .3rem; overflow: hidden; }
    .pw-head { display: flex; align-items: center; justify-content: space-between; gap: .4rem; }
    .pw-head h2 { margin: 0; text-align: left; font-size: 1.15rem; }
    .pw-chips { display: flex; gap: .3rem; }
    .pw-chip { position: relative; display: flex; align-items: center; gap: .25rem; padding: .2rem .5rem; border-radius: 999px; background: rgba(0,0,0,.25); border: 2px solid var(--c); font: 700 .8rem var(--body); }
    .pw-chip.now { background: var(--c); color: #fff; box-shadow: 0 0 10px var(--c); }
    .pw-chip .money { display: inline-flex; align-items: center; gap: .15rem; font: 800 1.05rem var(--display); }
    .pw-chip .money img { width: 1rem; }
    .pw-chip small { opacity: .85; }
    .pw-phone .pw-news { margin: 0; padding: .4rem .6rem; min-height: 0; }
    .pw-phone .pw-news li { font-size: .85rem; }
    .pw-tabs { display: flex; gap: .3rem; }
    .pw-tabs button { flex: 1 1 0; position: relative; padding: .4rem .2rem; border-radius: 10px; border: 2px solid rgba(255,255,255,.25); background: rgba(0,0,0,.2); color: #fff; font: 700 .8rem var(--body); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pw-tabs button[aria-pressed="true"] { background: var(--cream); color: #3b2a1a; border-color: var(--cream); }
    .pw-tabs .dot { position: absolute; top: 3px; right: 5px; width: 8px; height: 8px; border-radius: 50%; background: #ff7a59; }
    .pw-main { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: .2rem; }
    .pw-main .offers { --u: 14px; margin: 0; flex-wrap: nowrap; }
    .pw-main .offers .pw-offer { min-width: 0; padding: .3rem .4rem; }
    .pw-main .hint { margin: 0; font-size: .82rem; }
    .pw-main .pw-err { min-height: 0; }
    .pw-main .acts { margin: 0; }
    .pw-qwrap, .pw-twrap { flex: 1; min-height: 0; container-type: size; display: grid; place-items: center; }
    .pw-qwrap .pw-quilt { width: min(100cqw - 10px, 100cqh - 10px); box-sizing: border-box; margin: 0; }
    .pw-twrap .pw-track { width: min(100cqw, 150cqh); }
    .pw-legend { list-style: none; padding: 0; margin: .2rem 0; font: 600 .85rem var(--body); display: flex; flex-direction: column; gap: .35rem; }
    .pw-legend li { display: flex; gap: .4rem; align-items: flex-start; }
    .pw-legend img { width: 1.1rem; flex: none; }
    .pw-legend.big { font-size: .95rem; gap: .6rem; padding: .3rem .2rem; }
    .pw-duo { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; margin: .3rem 0; align-items: start; }
    .pw-card { background: rgba(0,0,0,.22); border-radius: 12px; padding: .45rem .5rem; text-align: center; position: relative; border: 2px solid transparent; }
    .pw-card.now { border-color: var(--gold); box-shadow: 0 0 12px rgba(242,194,48,.5); }
    .pw-card h4 { margin: 0 0 .25rem; font: 800 .95rem var(--display); display: flex; justify-content: center; align-items: center; gap: .3rem; }
    .pw-card .money { font: 800 1.6rem var(--display); display: inline-flex; align-items: center; gap: .3rem; }
    .pw-card .money img { width: 1.4rem; }
    .pw-card .sub { font: 600 .78rem var(--body); opacity: .9; }
    .pw-card .pw-quilt { --qw: 92px; padding: 3px; gap: 0; margin: .3rem auto 0; box-shadow: 0 0 0 2px #b68f55; border-radius: 6px; }
    .pw-card .pw-quilt i.f { border-width: 1px !important; }
    .pw-card .pw-quilt i.bt::after { top: 8%; right: 8%; bottom: 8%; left: 8%; }
    .pw-float { position: absolute; left: 50%; top: -.4rem; z-index: 5; transform: translateX(-50%); font: 800 1.4rem var(--display); pointer-events: none; animation: pw-float 1.6s ease-out forwards; text-shadow: 0 2px 4px #000; }
    .pw-float.up { color: #8fe39f; } .pw-float.down { color: #ffb37a; }
    @keyframes pw-float { 0% { opacity: 0; transform: translate(-50%, 8px) scale(.7); } 15% { opacity: 1; transform: translate(-50%, 0) scale(1.15); } 100% { opacity: 0; transform: translate(-50%, -34px) scale(1); } }
    .pw-bar { position: relative; height: 34px; margin: .9rem .5rem .2rem; }
    .pw-bar .line { position: absolute; left: 0; right: 0; top: 15px; height: 5px; border-radius: 3px; background: rgba(246,238,219,.35); }
    .pw-bar .m { position: absolute; top: 8px; width: 18px; height: 18px; transform: translateX(-50%); background: center / contain no-repeat; }
    .pw-bar .tok { position: absolute; top: -6px; transform: translateX(-50%); transition: left .9s cubic-bezier(.3,1.3,.5,1); display: flex; flex-direction: column; align-items: center; font: 800 .62rem var(--body); z-index: 2; }
    .pw-bar .tok b { width: 16px; height: 16px; border-radius: 50%; background: var(--c); border: 2px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,.5); }
    .pw-bar .tok.lo { top: 14px; flex-direction: column-reverse; }
    .pw-bar .fin { position: absolute; right: -6px; top: 6px; font-size: 1.1rem; }
    .pw-why { font: 600 .8rem var(--body); text-align: center; opacity: .85; margin: .1rem 0 .4rem; }
  `);
}

/** A patch drawn in its own shape, with buttons on the first few squares. */
export function patchHtml(id, cls = '', attrs = '') {
  const cells = ORIENT[id][0], h = Math.max(...cells.map((c) => c[0])) + 1, w = Math.max(...cells.map((c) => c[1])) + 1;
  const btn = BY_ID[id].buttons;
  const on = new Map(cells.map(([r, c], i) => [r * 10 + c, i]));
  let html = '';
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const i = on.get(r * 10 + c);
    html += i === undefined ? '<i></i>' : `<i class="on ${i < btn ? 'bt' : ''}"></i>`;
  }
  return `<div class="pw-patch ${cls}" style="grid-template-columns:repeat(${w},var(--u,18px));--fab:url(${fabric(id)})" ${attrs}>${html}</div>`;
}

const BTN = () => `<img src="${art('button')}" alt="buttons" style="width:1.1em;vertical-align:-.2em">`;
const offerHtml = (id, { cls = '', attrs = '' } = {}) => `<div class="pw-offer ${cls}" ${attrs}>${patchHtml(id)}<div class="tags"><span>${BTN()} ${BY_ID[id].cost}</span><span>⏳ ${BY_ID[id].time}</span>${BY_ID[id].buttons ? `<span>+${BY_ID[id].buttons}</span>` : ''}</div></div>`;

/** A quilt. Button marks: the first N squares (reading order) of each patch with N buttons. */
function quiltHtml(q, { ghost = null, bad = false, tap = false, newCells = [] } = {}) {
  const seen = {}, btnCell = new Set();
  q.forEach((id, i) => { if (id > 0) { seen[id] = (seen[id] || 0) + 1; if (seen[id] <= BY_ID[id].buttons) btnCell.add(i); } });
  const g = ghost ? new Map(ghost.cells.map(([r, c]) => [r * N + c, true])) : null;
  const nw = new Set(newCells.map(([r, c]) => r * N + c));
  return `<div class="pw-quilt">${q.map((id, i) => {
    if (g?.has(i)) return `<i class="${bad ? 'bad' : 'ghost'}" style="--fab:url(${fabric(ghost.id)})" data-cell="${i}"></i>`;
    if (id) {
      const r = Math.floor(i / N), c = i % N, same = (rr, cc) => rr >= 0 && rr < N && cc >= 0 && cc < N && q[rr * N + cc] === id && id !== -1;
      const edge = `${same(r - 1, c) ? '' : 'et'} ${same(r, c + 1) ? '' : 'er'} ${same(r + 1, c) ? '' : 'eb'} ${same(r, c - 1) ? '' : 'el'}`;
      return `<i class="f ${id === -1 ? 'lea' : ''} ${edge} ${btnCell.has(i) ? 'bt' : ''} ${nw.has(i) ? 'new' : ''}" style="--fab:url(${fabric(id)})" ${tap ? `data-cell="${i}"` : ''}></i>`;
    }
    return `<i class="${tap ? 'tap' : ''}" data-cell="${i}"></i>`;
  }).join('')}</div>`;
}

const statHtml = (pl) => `<div class="pw-stat"><span class="b"><img src="${art('button')}" alt="">${pl.buttons}</span><span>+${pl.income} income</span><span>${score(pl)} pts</span></div>`;

/** The time track: 0 to 53 snaking back and forth, with paydays, leather squares and both spools. */
function trackHtml(s) {
  return Array.from({ length: END + 1 }, (_, i) => {
    const row = Math.floor(i / 9), col = row % 2 ? 8 - (i % 9) : i % 9;
    const spools = s.seats.map((id, k) => (s.p[id].pos === i ? `<span class="sp s${k + 1}" style="background-image:url(${art(SPOOL[k])})"></span>` : '')).join('');
    const cls = `${INCOME_AT.includes(i) ? 'inc' : ''} ${s.leathersLeft.includes(i) ? 'lea' : ''} ${i === END ? 'end' : ''}`;
    return `<b class="${cls}" style="grid-row:${row + 1};grid-column:${col + 1}">${INCOME_AT.includes(i) || s.leathersLeft.includes(i) ? '' : i}${spools}</b>`;
  }).join('');
}

// ---------------- TV ----------------
let lastK = 0;
export function renderBoard(el, { state: s, players, sendAction }) {
  styles();
  if (!s.seats?.length || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const name = (id) => esc(nameOf(id, players));
  const fresh = s.last && s.last.k !== lastK ? s.last : null; lastK = s.last?.k || 0;
  const side = (id, i) => {
    const pl = s.p[id], person = players.find((x) => x.id === id)?.person;
    const pose = s.phase === 'over' ? (s.winner === id ? 'cheering' : 'idle') : s.turn === id || s.leatherFor === id ? 'thinking' : 'idle';
    return `<div class="pw-side ${s.phase !== 'over' && (s.turn === id && s.phase === 'play' || s.leatherFor === id) ? 'now' : ''}" style="--c:${SEAT_COLOR[i]}">
      <div class="who">${spriteHtml(person, pose, 42)}${name(id)}${pl.bonus ? `<img class="rosette" src="${art('rosette')}" alt="7x7 bonus">` : ''}</div>
      ${quiltHtml(pl.quilt, { newCells: fresh?.id === id ? fresh.cells || [] : [] })}${statHtml(pl)}</div>`;
  };
  const track = trackHtml(s);
  const offer = market(s.ring, s.token);
  const after = s.ring.length > 3 ? Array.from({ length: Math.min(9, s.ring.length - 3) }, (_, k) => s.ring[(s.token + 3 + k) % s.ring.length]) : [];
  const banner = s.phase === 'over' ? `🏆 ${name(s.winner)} wins! ${s.seats.map((id) => `${name(id)} ${s.final[id]}`).join(' · ')}`
    : s.phase === 'leather' ? `${name(s.leatherFor)} is sewing on a leather patch` : `${name(s.turn)}'s turn`;
  el.innerHTML = `<div class="pw pw-tv">
    ${side(s.seats[0], 0)}
    <div class="pw-mid"><div class="pw-banner">${banner}</div>
      <div class="pw-market">${offer.map((id) => offerHtml(id)).join('')}</div>
      <div class="pw-next">Then: ${after.map((id) => patchHtml(id)).join('')}</div>
      <div class="pw-track">${track}</div>
      <ul class="pw-log">${s.log.slice(0, 3).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      ${s.phase === 'over' ? '<button class="btn btn-primary btn-big" id="pw-again">Play again</button>' : ''}</div>
    ${s.seats[1] ? side(s.seats[1], 1) : '<div></div>'}</div>`;
  el.querySelector('#pw-again')?.addEventListener('click', () => sendAction('game:again'));
}

// ---------------- phone ----------------
let ui = { key: '', pick: null, o: 0, at: null };
let seenNews = -1, seenSew = -1, seenMoney = {}, unseenTheirs = false, turnSeen = '';

/** The "what just happened" box: the last move, in plain words. */
function newsHtml(s, who, fresh) {
  const items = (s.news?.items || []).filter((e) => e.t !== 'end');
  const lines = items.map((e) => {
    const n = (x) => `${x} ${BTN()}`;
    switch (e.t) {
      case 'buy': return `${patchHtml(e.patch)}<span>${who(e.id)} bought a patch for ${n(e.cost)} and sewed it on${e.plus ? `. It has ${e.plus} button${e.plus > 1 ? 's' : ''} on it: +${e.plus} income at every payday` : ''}.</span>`;
      case 'advance': return `<span>⏩ ${who(e.id)} skipped ahead ${e.spaces} space${e.spaces > 1 ? 's' : ''} and got ${n(e.n)} (one per space).</span>`;
      case 'income': return `<span>💰 Payday! ${who(e.id)} passed a button on the track and collected ${n(e.n)}.</span>`;
      case 'leather': return `<span>🟫 ${who(e.id)} passed a leather square: a free 1×1 patch.</span>`;
      case 'sewleather': return `<span>🪡 ${who(e.id)} sewed on the leather square.</span>`;
      case 'bonus': return `<span>🏅 ${who(e.id)} filled a full 7×7 square: +7 points!</span>`;
      default: return '';
    }
  }).filter(Boolean);
  if (!lines.length) return `<div class="pw-news"><div class="lead">What's happening</div><ul><li><span>Buy patches with buttons and sew them on your quilt. The bigger the patch, the fewer empty squares at the end.</span></li></ul></div>`;
  return `<div class="pw-news ${fresh ? 'fresh' : ''}"><div class="lead">Just now</div><ul>${lines.map((l, i) => `<li style="--n:${i}">${l}</li>`).join('')}</ul></div>`;
}
export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  styles();
  if (!s.seats?.length || s.phase === 'lobby') { el.innerHTML = ''; return; }
  const rerender = () => renderPlayer(el, ctx);
  if (!s.seats.includes(me)) { el.innerHTML = '<div class="pw pw-phone"><h2>Watching</h2><p class="hint">Patchwork is for 2 players. Follow along on the TV.</p></div>'; return; }
  const key = `${s.k}|${s.phase}|${s.turn}`;
  if (ui.key !== key) ui = { key, pick: null, o: 0, at: null, tab: ui.tab };
  const pl = s.p[me], oppId = s.seats.find((x) => x !== me), opp = oppId ? s.p[oppId] : null;
  const isVip = players[0]?.id === me;
  const myTurn = s.phase === 'play' && s.turn === me;
  const sewingLeather = s.phase === 'leather' && s.leatherFor === me;
  const offer = market(s.ring, s.token);

  let ghost = null, bad = false;
  if (myTurn && ui.pick && ui.at) {
    const shape = ORIENT[ui.pick][ui.o % ORIENT[ui.pick].length];
    const h = Math.max(...shape.map((c) => c[0])), w = Math.max(...shape.map((c) => c[1]));
    // Center the patch under the tapped square.
    const r0 = Math.max(0, Math.min(N - 1 - h, ui.at[0] - Math.floor(h / 2))), c0 = Math.max(0, Math.min(N - 1 - w, ui.at[1] - Math.floor(w / 2)));
    ghost = { id: ui.pick, cells: placeCells(ui.pick, ui.o, r0, c0) };
    bad = !fits(pl.quilt, ghost.cells);
  }

  let head, hint = '', acts = '';
  if (s.phase === 'over') {
    head = s.winner === me ? 'You win! 🏆' : `${esc(nameOf(s.winner, players))} wins`;
    hint = `Your score: ${s.final[me]} · theirs: ${opp ? s.final[oppId] : '-'}`;
    if (isVip) acts = '<button class="btn btn-primary btn-big" id="pw-again">Play again</button>';
  } else if (sewingLeather) {
    head = 'Leather patch!'; hint = 'Tap any empty square to sew on your 1×1 leather patch.';
  } else if (myTurn) {
    head = 'Your turn';
    const gain = Math.min(END, (opp ? opp.pos : pl.pos) + 1) - pl.pos;
    hint = !ui.pick ? 'Pick a patch, or skip ahead for buttons.' : !ui.at ? 'Tap your quilt where it should go. Use Turn to rotate or flip it.' : bad ? "It doesn't fit there." : 'Looks good! Sew it on, or tap somewhere else.';
    acts = `${ui.pick ? `<button class="btn btn-ghost" id="pw-turn">⟳ Turn</button><button class="btn btn-primary" id="pw-sew" ${ghost && !bad ? '' : 'disabled'}>Sew it on</button>` : ''}
      <button class="btn btn-ghost" id="pw-adv">Skip ahead: +${gain} ${BTN()}</button>`;
  } else {
    head = s.phase === 'leather' ? `${esc(nameOf(s.leatherFor, players))} is sewing leather` : `${esc(nameOf(s.turn, players))}'s turn`;
    hint = `You're at space ${pl.pos} of ${END}; they're at ${opp?.pos ?? '-'}. The one further behind goes next.`;
  }

  const offers = offer.map((id) => offerHtml(id, {
    cls: `${myTurn ? 'pick' : ''} ${ui.pick === id ? 'sel' : ''} ${BY_ID[id].cost > pl.buttons ? 'cant' : ''}`,
    attrs: myTurn && BY_ID[id].cost <= pl.buttons ? `data-pick="${id}"` : '',
  })).join('');
  const err = s.error?.to === me ? s.error.text : '';
  const fresh = s.news && s.news.k !== seenNews;
  const mineNew = s.last && s.last.id === me && s.last.k !== seenSew ? s.last.cells || [] : [];
  const theirNew = s.last && s.last.id === oppId && s.last.k !== seenSew ? s.last.cells || [] : [];
  if (theirNew.length && ui.tab !== 'theirs') unseenTheirs = true;
  if (ui.tab === 'theirs') unseenTheirs = false;
  // Your turn (or a leather patch to sew): back to your own quilt.
  if ((myTurn || sewingLeather) && turnSeen !== key) { turnSeen = key; ui.tab = 'mine'; }
  const tab = ui.tab || 'mine';
  const who = (id) => (id === me ? 'You' : esc(nameOf(id, players)));
  const oppName = opp ? esc(nameOf(oppId, players)) : '';
  const chip = (id, i) => {
    const p = s.p[id], now = (s.phase === 'play' && s.turn === id) || s.leatherFor === id;
    return `<div class="pw-chip ${now ? 'now' : ''}" data-who="${id === me ? 'me' : 'them'}" style="--c:${SEAT_COLOR[i]}">
      <b>${who(id)}${p.bonus ? ' 🏅' : ''}</b><span class="money"><img src="${art('button')}" alt="buttons">${p.buttons}</span><small>+${p.income}</small></div>`;
  };
  let panel = '';
  if (tab === 'mine') {
    panel = `${s.phase !== 'over' ? `<div class="row offers">${offers}</div>` : ''}
      <p class="hint">${hint}</p><div class="pw-err">${esc(err)}</div>
      <div class="pw-qwrap">${quiltHtml(pl.quilt, { ghost, bad, tap: (myTurn && !!ui.pick) || sewingLeather, newCells: mineNew })}</div>
      ${acts.trim() ? `<div class="row acts">${acts}</div>` : ''}`;
  } else if (tab === 'theirs' && opp) {
    panel = `<p class="hint">${oppName}'s quilt · ${BTN()} ${opp.buttons} · +${opp.income} income · score if it ended now: ${score(opp)}</p>
      <div class="pw-qwrap">${quiltHtml(opp.quilt, { newCells: theirNew })}</div>`;
  } else if (tab === 'track') {
    panel = `<p class="hint">Space ${pl.pos} for you, ${opp?.pos ?? '-'} for ${oppName}, ${END} is the end.</p>
      <div class="pw-twrap"><div class="pw-track">${trackHtml(s)}</div></div>
      <ul class="pw-legend"><li><img src="${art('button')}" alt=""> Payday: pass it and collect your income</li>
        <li><img src="${art('leather')}" alt=""> First to pass it gets a free 1×1 leather patch</li>
        <li>Whoever is further behind takes the next turn.</li></ul>`;
  } else {
    panel = `<ul class="pw-legend big">
      <li><img src="${art('button')}" alt=""> Buttons are money. Whatever you have at the end is your points.</li>
      <li>🧵 Buy one of the next 3 patches and sew it on your quilt. Its price is in buttons, and it costs time (⏳ spaces on the track).</li>
      <li>⏩ Or skip ahead: jump just past ${oppName || 'the other player'} and get 1 button per space.</li>
      <li>+ Buttons printed on patches are income: you collect it at every payday on the track.</li>
      <li>⬜ Each empty square on your quilt costs 2 points at the end. 🏅 First to fill a 7×7 square gets +7.</li></ul>`;
  }
  const tabs = [['mine', 'My quilt'], ...(opp ? [['theirs', `${oppName}'s quilt`]] : []), ['track', 'Track'], ['rules', 'Rules']];
  el.innerHTML = `<div class="pw pw-phone">
    <div class="pw-head"><h2>${head}</h2><div class="pw-chips">${s.seats.map((id, i) => chip(id, i)).join('')}</div></div>
    ${newsHtml(s, who, fresh)}
    <div class="pw-tabs">${tabs.map(([t, label]) => `<button data-tab="${t}" aria-pressed="${t === tab}">${label}${t === 'theirs' && unseenTheirs ? ' <i class="dot"></i>' : ''}</button>`).join('')}</div>
    <div class="pw-main">${panel}</div></div>`;
  // Fill exactly the rest of the screen, no scrolling.
  const box = el.querySelector('.pw-phone');
  box.style.height = `${Math.max(420, innerHeight - box.getBoundingClientRect().top - 6)}px`;
  const extra = document.scrollingElement.scrollHeight - innerHeight;   // page padding below us
  if (extra > 0 && !el.closest('.pw-tv')) box.style.height = `${Math.max(420, box.offsetHeight - extra)}px`;
  el.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { ui.tab = b.dataset.tab; seenNews = s.news?.k ?? seenNews; rerender(); }));
  // Buttons going up or down float over the counter.
  for (const id of s.seats) {
    const was = seenMoney[id], nowB = s.p[id].buttons;
    if (was !== undefined && was !== nowB) {
      const c = el.querySelector(`.pw-chip[data-who="${id === me ? 'me' : 'them'}"]`);
      if (c) { const f = document.createElement('span'); f.className = `pw-float ${nowB > was ? 'up' : 'down'}`; f.textContent = `${nowB > was ? '+' : '−'}${Math.abs(nowB - was)}`; c.appendChild(f); }
    }
    seenMoney[id] = nowB;
  }
  if (s.news) seenNews = s.news.k;
  if (s.last && (tab !== 'theirs' || true)) seenSew = s.last.k;

  el.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => { const id = Number(b.dataset.pick); ui.pick = ui.pick === id ? null : id; ui.o = 0; ui.at = null; rerender(); }));
  el.querySelectorAll('[data-cell]').forEach((d) => (d.onclick = () => {
    const i = Number(d.dataset.cell), r = Math.floor(i / N), c = i % N;
    if (sewingLeather) { sendAction('game:leather', { cell: [r, c] }); return; }
    if (myTurn && ui.pick) { ui.at = [r, c]; rerender(); }
  }));
  el.querySelector('#pw-turn')?.addEventListener('click', () => { ui.o = (ui.o + 1) % ORIENT[ui.pick].length; if (!ui.at) ui.at = [4, 4]; rerender(); });
  el.querySelector('#pw-sew')?.addEventListener('click', () => { if (ghost && !bad) sendAction('game:buy', { patch: ui.pick, cells: ghost.cells }); });
  el.querySelector('#pw-adv')?.addEventListener('click', () => sendAction('game:advance'));
  el.querySelector('#pw-again')?.addEventListener('click', () => sendAction('game:again'));
}

// ---------------- test bots ----------------
let botK = '';
export function botMove({ state: s, me, sendAction }) {
  if (!s.seats?.includes(me) || s.phase === 'over' || s.phase === 'lobby') return true;
  const key = `${s.k}|${s.phase}|${s.leatherN}`;
  if (botK === key) return true;
  if (s.phase === 'leather' && s.leatherFor === me) { botK = key; sendAction('game:leather', { cell: chooseLeather(s.p[me].quilt) }); return true; }
  if (s.phase === 'play' && s.turn === me) {
    botK = key;
    const mv = chooseMove(s, me);
    if (mv.type === 'buy') sendAction('game:buy', { patch: mv.patch, cells: mv.cells }); else sendAction('game:advance');
  }
  return true;
}
