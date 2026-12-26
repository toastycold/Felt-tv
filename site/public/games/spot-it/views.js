// Spot It: the TV shows the middle card and everyone's pile; each phone shows the middle card
// and your own card. Tap the one symbol they share.
import { layout, match } from './deck.js';
import { THEMES, loadTheme, pick } from './themes.js';
import { escapeHtml as esc } from '../../js/catalog.js';
import { spriteHtml } from '../../js/people.js';

const nameOf = (players, id) => players.find((p) => p.id === id)?.name || 'Someone';
let syms = { id: null, list: null };

function styles() {
  if (document.getElementById('si-css')) return;
  const st = document.createElement('style');
  st.id = 'si-css';
  st.textContent = `
  .si-card { position: relative; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fffdf6, #f3ead2 70%, #e6d7b0);
    box-shadow: 0 0 0 4px #fff, 0 0 0 7px rgba(0,0,0,.18), 0 10px 26px rgba(0,0,0,.35); container-type: inline-size; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
  .si-card.still { pointer-events: none; }
  .si-card button, .si-card > i { position: absolute; transform: translate(-50%, -50%) rotate(var(--r)); width: var(--w); height: var(--w); padding: 0; border: 0; background: none;
    display: flex; align-items: center; justify-content: center; border-radius: 50%; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .12s; }
  .si-card > i { cursor: default; font-style: normal; }
  .si-card button img, .si-card > i img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; filter: drop-shadow(0 1.5px 1px rgba(0,0,0,.25)); }
  .si-card button span, .si-card > i span { font-size: calc(var(--w) * .8); line-height: 1; pointer-events: none; font-family: 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif; }
  .si-card button:active { transform: translate(-50%, -50%) rotate(var(--r)) scale(.9); }
  .si-card button.hit, .si-card > i.hit { animation: si-hit .7s ease; z-index: 2; }
  .si-card button.hit::after, .si-card > i.hit::after { content: ''; position: absolute; top: -12%; right: -12%; bottom: -12%; left: -12%; border-radius: 50%; border: 5px solid #2fbf5b; box-shadow: 0 0 18px #2fbf5b; }
  .si-card.wrong { animation: si-shake .4s; }
  .si-card.frozen::after { content: '❄'; position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: flex; align-items: center; justify-content: center; font-size: 40cqw;
    background: rgba(160,210,255,.55); border-radius: 50%; color: #fff; text-shadow: 0 2px 8px rgba(0,60,120,.5); }
  .si-card.new { animation: si-in .35s cubic-bezier(.2,1.4,.4,1); }
  @keyframes si-hit { 30% { transform: translate(-50%, -50%) rotate(var(--r)) scale(1.35); } }
  @keyframes si-shake { 20%, 60% { translate: -8px 0; } 40%, 80% { translate: 8px 0; } }
  @keyframes si-in { from { transform: scale(.4) rotate(-40deg); opacity: 0; } }

  /* Phone: always one screen, the cards sized by the height they have. */
  .si-phone { position: fixed; left: 0; right: 0; top: 2.9rem; bottom: 0; z-index: 40; display: flex; flex-direction: column; align-items: center; gap: .5rem;
    padding: .2rem .7rem calc(.4rem + env(safe-area-inset-bottom)); overflow: hidden; background: var(--felt); }
  .si-phone h2 { margin: .2rem 0; }
  .si-phone.playing { display: grid; justify-items: center; align-content: center; gap: .3rem;
    grid-template-columns: 1fr; grid-template-areas: "l1" "mid" "flash" "mine" "l2" "score"; }
  .si-phone .si-mid { width: min(66vw, 28dvh); } .si-phone .si-mine { width: min(92vw, 44dvh); }
  .si-phone .si-mid, .si-phone .si-mine { aspect-ratio: 1; }
  .si-phone .si-mid { grid-area: mid; } .si-phone .si-mine { grid-area: mine; }
  .si-phone .si-card { width: 100%; height: 100%; }
  .si-phone .l1 { grid-area: l1; } .si-phone .l2 { grid-area: l2; } .si-phone #si-flash { grid-area: flash; min-height: 1.2rem; } .si-phone #si-score { grid-area: score; }
  @media (orientation: landscape) {
    .si-phone.playing { grid-template-columns: 1fr 1fr; column-gap: 1.2rem; grid-template-areas: "l1 l2" "mid mine" "flash score"; }
    .si-phone .si-mid, .si-phone .si-mine { width: min(44vw, calc(100dvh - 8.5rem)); }
    .si-phone .si-themes { grid-template-columns: repeat(5, 1fr); gap: .4rem; }
    .si-phone .si-themes button { padding: .4rem; font-size: .8rem; }
    .si-phone .si-themes .ic { font-size: 1.5rem; }
    .si-phone .si-over h2 { font-size: 1.3rem; }
  }
  .si-label { font-weight: 800; font-size: .85rem; letter-spacing: .08em; text-transform: uppercase; opacity: .7; margin: 0; }
  .si-score { display: flex; flex-wrap: wrap; justify-content: center; gap: .2rem .8rem; font-size: .9rem; }
  .si-score b { color: var(--gold); }
  .si-score .me { text-decoration: underline; }
  .si-board .si-themes button { pointer-events: auto; }
  .si-themes { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .6rem; width: 100%; max-width: 46rem; margin: .6rem auto; }
  .si-themes button { display: flex; flex-direction: column; align-items: center; gap: .2rem; padding: .8rem .6rem; border-radius: 16px; border: 2px solid rgba(255,255,255,.15);
    background: rgba(0,0,0,.2); color: inherit; font: 700 1rem var(--body); cursor: pointer; }
  .si-themes button:focus-visible, .si-themes button:hover { border-color: var(--gold); outline: none; }
  .si-themes .ic { font-size: 2.2rem; line-height: 1.1; }
  .si-themes.row { grid-template-columns: repeat(5, 1fr); max-width: 60rem; }
  .si-themes.row button { padding: .5rem; }
  .si-over h1 { margin: 0 0 .2rem; }
  .si-podium { margin: .4rem 0 !important; }
  .si-themes.small { grid-template-columns: 1fr 1fr; gap: .4rem; max-width: 100%; }
  .si-themes.small button { flex-direction: row; justify-content: flex-start; gap: .45rem; padding: .5rem .6rem; font-size: .9rem; text-align: left; min-width: 0; }
  .si-themes.small .ic { font-size: 1.4rem; }
  .si-phone .si-over { width: 100%; }
  .si-count { font-family: var(--display); font-size: 5rem; color: var(--gold); text-align: center; line-height: 1; }
  .si-wait { text-align: center; }
  .si-flash { min-height: 1.4rem; text-align: center; font-weight: 700; }

  .si-tv { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 1rem 1.5rem; align-items: center; height: calc(100dvh - 7rem); overflow: hidden; }
  .si-tv .si-mid { width: min(40vw, calc(100vh - 10rem)); justify-self: center; }
  .si-col { min-width: 0; max-height: 100%; }
  .si-p { max-width: 100%; }
  .si-p .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .si-col { display: flex; flex-direction: column; gap: .8rem; }
  .si-col.left { align-items: flex-end; } .si-col.right { align-items: flex-start; }
  .si-p { display: flex; align-items: center; gap: .4rem; padding: .3rem .8rem .3rem .3rem; border-radius: 999px; background: rgba(0,0,0,.18); transition: background .2s; }
  .si-col.left .si-p { flex-direction: row-reverse; padding: .3rem .3rem .3rem .8rem; }
  .si-p .si-card { width: clamp(56px, 11vh, 110px); flex: none; box-shadow: 0 0 0 3px #fff, 0 6px 14px rgba(0,0,0,.3); }
  .si-p .nm { font-weight: 800; font-size: 1.05rem; }
  .si-p .ct { font-family: var(--display); font-size: 1.7rem; color: var(--gold); min-width: 1.2em; text-align: center; flex: none; }
  .si-p.won { background: rgba(47,191,91,.45); }
  .si-p.frz { background: rgba(120,180,255,.35); }
  .si-p .sprite { margin: -.5rem -.5rem; flex: none; }
  .si-center { display: flex; flex-direction: column; align-items: center; gap: .5rem; }
  .si-left { opacity: .75; }
  .si-over { text-align: center; }
  .si-podium { display: flex; justify-content: center; align-items: flex-end; gap: 1.2rem; margin: 1rem 0; flex-wrap: wrap; }
  .si-podium div { display: flex; flex-direction: column; align-items: center; font-weight: 800; }
  .si-podium .n { font-family: var(--display); font-size: 2.4rem; color: var(--gold); }
  `;
  document.head.appendChild(st);
}
styles();

/** One round card. */
function cardHtml(card, seed, list, cls = '', tap = true) {
  if (card < 0 || !list) return `<div class="si-card ${cls}"></div>`;
  const tag = tap ? 'button type="button"' : 'i';   // the TV's cards are just to look at
  return `<div class="si-card ${cls}${tap ? '' : ' still'}" data-card="${card}">${layout(card, seed).map((p) => {
    const it = list[p.s] || {};
    return `<${tag} data-s="${p.s}" aria-label="${esc(it.name || '')}" style="left:${(p.x * 100).toFixed(1)}%;top:${(p.y * 100).toFixed(1)}%;--w:${(p.size * 100).toFixed(1)}cqw;--r:${p.rot.toFixed(0)}deg">${it.img ? `<img src="${it.img}" alt="" draggable="false">` : `<span>${it.emoji || '?'}</span>`}</${tap ? 'button' : 'i'}>`;
  }).join('')}</div>`;
}

/** Load the theme's symbols, then draw again. */
function withTheme(id, redraw, seed = 0) {
  if (syms.id === id && syms.list) {
    if (syms.seed !== seed || !syms.game) { syms.seed = seed; syms.game = pick(syms.list, seed); }
    return syms.game;
  }
  if (syms.id !== id) {
    syms = { id, list: null };
    loadTheme(id).then((list) => { if (syms.id === id) { syms.list = list; redraw(); } });
  }
  return null;
}

const themePicker = (cls = '') => `<div class="si-themes ${cls}">${THEMES.map((t) => `<button type="button" data-theme="${t.id}"><span class="ic">${t.icon}</span>${esc(t.name)}</button>`).join('')}</div>`;

// ---- tiny sounds ----
let ac = null;
function beep(kind) {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime;
    const notes = kind === 'win' ? [880, 1175] : kind === 'miss' ? [180, 140] : [660];
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = kind === 'miss' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.18, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.18);
      o.connect(g); g.connect(ac.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.2);
    });
  } catch { /* no sound */ }
}

// ===================================================================================
// Phone
// ===================================================================================
let ph = {};
export function renderPlayer(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  const redraw = () => renderPlayer(el, ctx);
  const vip = !!players.find((p) => p.id === me)?.isVip;
  if (!el.querySelector('.si-phone')) {
    el.innerHTML = '<div class="si-phone"></div>';
    ph = { key: '' };
    // Taps: as fast as possible (pointerdown), and only one per middle card.
    el.querySelector('.si-phone').addEventListener('pointerdown', (e) => {
      const th = e.target.closest('[data-theme]');
      if (th) { beep('tick'); ph.send('game:theme', { theme: th.dataset.theme }); return; }
      if (e.target.closest('[data-again]')) { ph.send('game:again'); return; }
      const b = e.target.closest('.si-card button');
      if (!b || ph.s?.phase !== 'play') return;
      const card = b.closest('.si-card');
      if (ph.frozenUntil > Date.now()) return;
      const symbol = Number(b.dataset.s);
      const right = symbol === match(ph.s.cards[ph.me], ph.s.center);
      if (right) { b.classList.add('hit'); beep('win'); navigator.vibrate?.(20); }
      else {
        beep('miss'); navigator.vibrate?.([60, 40, 60]);
        ph.frozenUntil = Date.now() + 1500;
        const mine = el.querySelector('.si-mine');
        mine?.classList.add('wrong', 'frozen');
        setTimeout(() => el.querySelector('.si-mine')?.classList.remove('wrong', 'frozen'), 1500);
      }
      void card;
      ph.send('game:tap', { symbol, center: ph.s.center });
    });
  }
  Object.assign(ph, { s, me, send: sendAction });
  const box = el.querySelector('.si-phone');
  box.classList.toggle('playing', s.phase === 'play' || s.phase === 'count');
  if (s.phase === 'choose' || s.phase === 'lobby') {
    const key = `choose|${vip}`;
    if (ph.key !== key) { ph.key = key; box.innerHTML = vip ? `<h2>Pick a deck</h2>${themePicker()}` : '<div class="si-wait"><h2>Get ready!</h2><p class="muted">The host is picking a deck…</p></div>'; }
    return;
  }
  const list = withTheme(s.theme, redraw, s.seed);
  if (!list) { box.innerHTML = '<p class="muted">Shuffling…</p>'; ph.key = ''; return; }
  if (s.phase === 'over') {
    const key = `over|${s.round}|${vip}`;
    if (ph.key === key) return;
    ph.key = key;
    const rank = s.places.indexOf(me) + 1;
    box.innerHTML = `<div class="si-over"><h2>${rank === 1 ? '🏆 You win!' : `You came #${rank}`}</h2>
      <div class="si-score">${s.places.map((id) => `<span class="${id === me ? 'me' : ''}">${esc(nameOf(players, id))} <b>${s.counts[id]}</b></span>`).join('')}</div>
      ${vip ? `<h3 style="margin:.8rem 0 .2rem">Play again?</h3>${themePicker('small')}` : '<p class="muted">Waiting for the host…</p>'}</div>`;
    return;
  }
  // Counting down, or playing.
  const counting = s.phase === 'count';
  const key = `${s.round}|${s.center}|${s.cards[me]}|${counting}`;
  if (ph.key !== key) {
    const newMid = ph.center !== s.center;
    ph.center = s.center;
    ph.key = key;
    box.innerHTML = `
      <p class="si-label l1">Middle card</p>
      ${counting ? `<div class="si-mid"><div class="si-card"><div class="si-count" style="position:absolute;top: 0; right: 0; bottom: 0; left: 0;display:flex;align-items:center;justify-content:center" id="si-cd">3</div></div></div>` : `<div class="si-mid">${cardHtml(s.center, s.round, list, newMid ? 'new' : '')}</div>`}
      <div class="si-flash" id="si-flash"></div>
      <div class="si-mine">${cardHtml(s.cards[me], s.round, list)}</div>
      <p class="si-label l2">Your card · ${s.counts[me] || 0} won · ${s.left} left</p>
      <div class="si-score" id="si-score"></div>`;
    if (ph.frozenUntil > Date.now()) el.querySelector('.si-mine')?.classList.add('frozen');
    if (counting) tickCount(el, s);
  }
  // Who just won the middle card.
  if (s.last && s.last.k !== ph.lastK) {
    ph.lastK = s.last.k;
    const f = el.querySelector('#si-flash');
    if (f) f.textContent = s.last.id === me ? '✓ Got it!' : `${nameOf(players, s.last.id)} got it!`;
  }
  const sc = el.querySelector('#si-score');
  const scHtml = Object.keys(s.counts).sort((a, b) => s.counts[b] - s.counts[a]).map((id) => `<span class="${id === me ? 'me' : ''}">${esc(nameOf(players, id))} <b>${s.counts[id]}</b></span>`).join('');
  if (sc && sc.innerHTML !== scHtml) sc.innerHTML = scHtml;
}

function tickCount(el, s) {
  const tick = () => {
    const c = el.querySelector('#si-cd');
    if (!c) return;
    const n = Math.ceil((s.startAt - Date.now()) / 1000);
    c.textContent = n > 0 ? String(Math.min(3, n)) : 'Go!';
    if (n > 0) setTimeout(tick, 200);
  };
  tick();
}

// ===================================================================================
// TV
// ===================================================================================
let tv = {};
export function renderBoard(el, ctx) {
  const { state: s, players, sendAction } = ctx;
  const redraw = () => renderBoard(el, ctx);
  if (!el.querySelector('.si-board')) {
    el.innerHTML = '<div class="si-board"></div>';
    tv = { key: '' };
    el.querySelector('.si-board').addEventListener('click', (e) => {
      const th = e.target.closest('[data-theme]');
      if (th) tv.send('game:theme', { theme: th.dataset.theme });
    });
  }
  tv.send = sendAction;
  const box = el.querySelector('.si-board');
  if (s.phase === 'choose' || s.phase === 'lobby') {
    if (tv.key !== 'choose') {
      tv.key = 'choose';
      box.innerHTML = `<div class="si-over"><h1>Spot It!</h1><p class="muted">Find the one picture your card shares with the middle card, and tap it first.</p><h2>Pick a deck</h2>${themePicker()}</div>`;
      box.querySelector('[data-theme]')?.focus();
    }
    return;
  }
  const list = withTheme(s.theme, redraw, s.seed);
  if (!list) return;
  if (s.phase === 'over') {
    const key = `over|${s.round}`;
    if (tv.key === key) return;
    tv.key = key;
    const top = s.places.slice(0, 3);
    box.innerHTML = `<div class="si-over"><h1>🏆 ${esc(nameOf(players, s.places[0]))} wins!</h1>
      <div class="si-podium">${top.map((id, i) => `<div>${spriteHtml(players.find((p) => p.id === id)?.person, i === 0 ? 'cheering' : 'idle', i === 0 ? 110 : 80)}<span>${esc(nameOf(players, id))}</span><span class="n">${s.counts[id]}</span></div>`).join('')}</div>
      <div class="si-score">${s.places.slice(3).map((id) => `<span>${esc(nameOf(players, id))} <b>${s.counts[id]}</b></span>`).join('')}</div>
      <h2>Play again?</h2>${themePicker('row')}</div>`;
    box.querySelector('[data-theme]')?.focus();
    return;
  }
  const ids = Object.keys(s.cards);
  const half = Math.ceil(ids.length / 2);
  const pl = (id, side) => `<div class="si-p" data-p="${id}">${spriteHtml(players.find((p) => p.id === id)?.person, 'idle', 46)}
    <span class="nm">${esc(nameOf(players, id))}</span><span class="ct">${s.counts[id] || 0}</span>${cardHtml(s.cards[id], s.round, list, '', false)}</div>`;
  const key = `${s.round}|${s.center}|${s.phase}|${ids.map((id) => s.cards[id]).join(',')}`;
  if (tv.key !== key) {
    const newMid = tv.center !== s.center;
    tv.center = s.center;
    tv.key = key;
    box.innerHTML = `<div class="si-tv">
      <div class="si-col left">${ids.slice(0, half).map((id) => pl(id, 'l')).join('')}</div>
      <div class="si-center"><div class="si-mid">${s.phase === 'count' ? '<div class="si-card"><div class="si-count" id="si-cd" style="position:absolute;top: 0; right: 0; bottom: 0; left: 0;display:flex;align-items:center;justify-content:center">3</div></div>' : cardHtml(s.center, s.round, list, newMid ? 'new' : '', false)}</div>
        <div class="si-left">${s.left} card${s.left === 1 ? '' : 's'} left in the pile</div></div>
      <div class="si-col right">${ids.slice(half).map((id) => pl(id, 'r')).join('')}</div></div>`;
    if (s.phase === 'count') tickCount(el, s);
    if (s.last && s.last.k !== tv.lastK) {
      tv.lastK = s.last.k;
      box.querySelector(`[data-p="${s.last.id}"]`)?.classList.add('won');
      // Show which symbol it was, on the winner's new card.
      box.querySelector(`[data-p="${s.last.id}"] [data-s="${s.last.symbol}"]`)?.classList.add('hit');
      beep('win');
    }
  }
  // Frozen players (wrong tap) light up blue for a moment.
  const now = Date.now();
  for (const id of ids) box.querySelector(`[data-p="${id}"]`)?.classList.toggle('frz', (s.frozen?.[id] || 0) > now);
  if (s.miss && s.miss.k !== tv.missK) { tv.missK = s.miss.k; setTimeout(redraw, 1600); }
}

// ===================================================================================
// Robots: they find the match after a while (faster on hard), and sometimes tap the wrong thing.
// ===================================================================================
const SPEED = { easy: [3800, 7500, 0.12], medium: [2300, 4600, 0.06], hard: [1300, 2900, 0.02] };
export function startBot({ me, level, send }) {
  let lv = level || 'medium', timer = 0, seen = null, latest = null;
  return {
    update(s) {
      latest = s;
      if (s.phase === 'choose' || s.phase === 'over') { clearTimeout(timer); seen = null; return; }
      if (s.phase !== 'play' || s.cards?.[me] === undefined) return;
      const key = `${s.round}|${s.center}|${s.cards[me]}`;
      if (key === seen) return;
      seen = key;
      clearTimeout(timer);
      const [lo, hi, oops] = SPEED[lv] || SPEED.medium;
      timer = setTimeout(() => {
        const sym = match(s.cards[me], s.center);
        const wrong = Math.random() < oops;
        const pick = wrong ? (sym + 1 + Math.floor(Math.random() * 30)) % 31 : sym;
        send('game:tap', { symbol: pick, center: s.center });
        if (wrong) { seen = null; setTimeout(() => { if (seen === null && latest) this.update(latest); }, 1700); }
      }, lo + Math.random() * (hi - lo));
    },
    stop() { clearTimeout(timer); },
    setLevel(v) { lv = v; },
  };
}
