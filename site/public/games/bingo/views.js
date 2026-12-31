// Bingo: the TV caller board and the phone card.
import { injectStyles, esc, nameOf } from '../../js/ui.js';
import { LETTERS, letterOf, PATTERNS, SPEEDS, winningCells } from './engine.js';

const ball = (n, cls = '') => `<span class="bg-ball ${cls}"><b>${letterOf(n)}</b><span>${n}</span></span>`;

/** Any line mode: how many lines each person has so far. */
function lineTally(s, players, big = false) {
  if (s.pattern !== 'line' || !s.lines?.length) return '';
  const n = {};
  for (const l of s.lines) n[l.id] = (n[l.id] || 0) + 1;
  const rows = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([id, k]) => `<span><b>${esc(nameOf(id, players))}</b> ${k} line${k > 1 ? 's' : ''}</span>`).join('');
  return `<div class="bg-tally ${big ? 'big' : ''}">${big ? '<small>Lines this game</small>' : '<small>Lines so far</small>'}${rows}</div>`;
}

/** A tiny 5×5 picture of a pattern, for the setup screen. */
function patternPic(key) {
  const ok = Array(25).fill(true);
  const cells = key === 'line' ? [10, 11, 12, 13, 14] : winningCells(key, ok);
  return `<span class="bg-pic">${Array.from({ length: 25 }, (_, i) => `<i class="${cells.includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
}

function styles() {
  injectStyles('bingo', `
    body.in-game .page:has(.bg-root.tv) { max-width: none; }
    .bg-root { --a: #c62a2a; --b: #1f7a43; --hi: #f6c945; --paper: #fff8ea; --ink2: #2a1a12;
      position: relative; overflow: hidden; border-radius: 16px; color: #fff; }
    .bg-root.classic { --a: #2f6fd6; --b: #6b3fc2; --hi: #ffd23f; }
    .bg-root.tv { background: radial-gradient(ellipse at 30% 20%, color-mix(in srgb, var(--b) 75%, #000), color-mix(in srgb, var(--b) 35%, #000) 70%);
      display: flex; flex-direction: column; padding: 1.2vh 1.4vw; gap: 1.2vh; }
    .bg-root.tv:fullscreen { border-radius: 0; width: 100vw; height: 100vh; padding: 2vh 2vw; }
    .bg-root.christmas.tv { background: radial-gradient(ellipse at 30% 15%, #1f6b3c, #0c2f1b 70%); }
    /* Falling snow (Christmas only). */
    .bg-snow { position: absolute; top: 0; right: 0; bottom: 0; left: 0; pointer-events: none; overflow: hidden; }
    .bg-snow i { position: absolute; top: -5%; color: #fff; opacity: .7; animation: bg-fall linear infinite; font-style: normal; }
    @keyframes bg-fall { to { transform: translateY(115vh) rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .bg-snow { display: none; } }
    .bg-top { position: relative; display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; z-index: 1; }
    .bg-title { font: 800 clamp(1.4rem, 3.2vh, 2.4rem) var(--display); margin-right: auto; text-shadow: 0 2px 0 rgba(0,0,0,.35); }
    .bg-chip { background: rgba(0,0,0,.3); border-radius: 99px; padding: .3rem .8rem; font-weight: 700; font-size: clamp(.85rem, 1.9vh, 1.3rem); }
    .bg-tool { border: 0; background: rgba(255,255,255,.14); color: #fff; border-radius: 10px; padding: .35rem .7rem; font: 700 clamp(.85rem, 1.9vh, 1.3rem) var(--body); cursor: pointer; }
    .bg-tool.on { background: var(--hi); color: var(--ink2); }
    .bg-main { position: relative; z-index: 1; flex: 1; min-height: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2.5vw; align-items: center; }
    .bg-left { display: flex; flex-direction: column; align-items: center; gap: 2vh; }
    .bg-big { position: relative; width: min(40vh, 28vw); aspect-ratio: 1; border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--a) 55%, #fff), var(--a) 55%, color-mix(in srgb, var(--a) 55%, #000));
      box-shadow: 0 1.5vh 4vh rgba(0,0,0,.5), inset 0 -1vh 3vh rgba(0,0,0,.3); display: grid; place-items: center; }
    .bg-root.christmas .bg-big::before { content: ''; position: absolute; top: -6%; left: 50%; width: 22%; height: 10%; transform: translateX(-50%);
      background: linear-gradient(#e9d27a, #b8962e); border-radius: 6px 6px 3px 3px; box-shadow: 0 2px 0 rgba(0,0,0,.3); }
    .bg-big .face { width: 64%; aspect-ratio: 1; border-radius: 50%; background: #fff; color: var(--ink2); display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .bg-big .face b { font: 800 min(7vh, 5vw)/1 var(--display); color: var(--a); }
    .bg-big .face span { font: 800 min(15vh, 11vw)/1 var(--display); }
    .bg-big.new { animation: bg-pop .6s cubic-bezier(.2, 1.6, .4, 1); }
    @keyframes bg-pop { from { transform: scale(.3) rotate(-20deg); opacity: 0; } }
    .bg-recent { display: flex; gap: 1vh; align-items: center; }
    .bg-recent small { font-weight: 700; opacity: .8; font-size: clamp(.8rem, 1.8vh, 1.2rem); }
    .bg-ball { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; width: 6.5vh; aspect-ratio: 1; border-radius: 50%;
      background: #fff; color: var(--ink2); box-shadow: inset 0 0 0 .5vh var(--a); line-height: 1; }
    .bg-ball b { font: 800 1.5vh var(--display); color: var(--a); }
    .bg-ball span { font: 800 2.6vh var(--display); }
    .bg-timer { width: min(40vh, 28vw); height: 1vh; border-radius: 99px; background: rgba(255,255,255,.18); overflow: hidden; }
    .bg-timer i { display: block; height: 100%; background: var(--hi); transform-origin: left; }
    .bg-boardnums { display: grid; grid-template-columns: auto repeat(15, minmax(0, 1fr)); gap: min(1vh, .6vw); align-content: center; min-width: 0; }
    .bg-boardnums .L { display: grid; place-items: center; width: min(8vh, 5vw); border-radius: 1vh; background: var(--a); font: 800 min(5.5vh, 3.4vw) var(--display); }
    .bg-boardnums .n { display: grid; place-items: center; aspect-ratio: 1; border-radius: 50%; background: rgba(255,255,255,.1); color: rgba(255,255,255,.45);
      font: 800 min(3.6vh, 2.1vw) var(--display); }
    .bg-boardnums .n.on { background: #fff; color: var(--ink2); box-shadow: inset 0 0 0 .35vh var(--a); }
    .bg-boardnums .n.cur { background: var(--hi); color: var(--ink2); box-shadow: 0 0 2vh var(--hi); }
    .bg-over { position: absolute; top: 0; right: 0; bottom: 0; left: 0; z-index: 3; display: grid; place-items: center; background: rgba(0,0,0,.55); }
    .bg-panel { background: color-mix(in srgb, var(--b) 60%, #000); border: .4vh solid var(--hi); border-radius: 2vh; padding: 2.5vh 3vw; text-align: center; max-width: 94%; }
    .bg-panel h2 { margin: 0 0 1.5vh; font: 800 min(7vh, 5vw)/1.05 var(--display); color: var(--hi); }
    .bg-cards { display: flex; gap: 3vw; justify-content: center; flex-wrap: wrap; margin-bottom: 2vh; }
    .bg-mini { display: grid; grid-template-columns: repeat(5, 5.2vh); gap: .4vh; }
    .bg-mini span { aspect-ratio: 1; display: grid; place-items: center; border-radius: .6vh; background: var(--paper); color: var(--ink2); font: 800 2.2vh var(--display); }
    .bg-mini span.win { background: var(--a); color: #fff; }
    .bg-mini-name { font: 800 2.6vh var(--display); margin-bottom: .6vh; }
    .bg-row { display: flex; gap: 1vw; justify-content: center; flex-wrap: wrap; margin-top: 1.5vh; }
    .bg-pats { display: grid; grid-template-columns: repeat(5, 1fr); gap: 1.4vh; margin: 1vh 0 2vh; }
    .bg-pat { border: .4vh solid transparent; background: rgba(255,255,255,.12); color: #fff; border-radius: 1.6vh; padding: 1.4vh 1vw; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; gap: .8vh; font: 700 2vh var(--body); }
    .bg-pat.on { border-color: var(--hi); background: rgba(255,255,255,.22); }
    .bg-pic { display: grid; grid-template-columns: repeat(5, 2vh); gap: .3vh; }
    .bg-pic i { aspect-ratio: 1; border-radius: .3vh; background: rgba(255,255,255,.25); }
    .bg-pic i.on { background: var(--hi); }
    .bg-opts { display: flex; gap: .8vw; justify-content: center; flex-wrap: wrap; align-items: center; font-weight: 700; font-size: 2vh; margin: .8vh 0; }
    .bg-panel .btn-big { font-size: 2.6vh; padding: 1.4vh 3vw; }
    /* Phone */
    .bg-root.phone { padding: .7rem; background: linear-gradient(160deg, color-mix(in srgb, var(--b) 80%, #000), color-mix(in srgb, var(--b) 45%, #000)); display: flex; flex-direction: column; gap: .6rem; }
    .bg-root.christmas.phone { background: linear-gradient(160deg, #1f6b3c, #0c2f1b); }
    .bg-ptop { display: flex; justify-content: space-between; align-items: center; font-weight: 700; position: relative; z-index: 1; }
    .bg-card { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(5, 1fr); gap: .35rem; background: var(--a); padding: .45rem; border-radius: 14px;
      box-shadow: 0 6px 0 color-mix(in srgb, var(--a) 60%, #000); }
    .bg-card .h { display: grid; place-items: center; font: 800 1.9rem var(--display); color: #fff; text-shadow: 0 2px 0 rgba(0,0,0,.3); }
    .bg-card button { position: relative; aspect-ratio: 1; border: 0; border-radius: 10px; background: var(--paper); color: var(--ink2); font: 800 min(8.5vw, 2.3rem) var(--display);
      cursor: pointer; touch-action: manipulation; padding: 0; }
    .bg-card button.called { box-shadow: inset 0 0 0 4px var(--hi), 0 0 12px var(--hi); background: #fff3b0; animation: bg-glow .6s ease-in-out infinite alternate; }
    @keyframes bg-glow { to { box-shadow: inset 0 0 0 4px var(--hi), 0 0 2px var(--hi); } }
    .bg-card button.mark { background: radial-gradient(circle, color-mix(in srgb, var(--a) 80%, transparent) 0 58%, transparent 60%), var(--paper); color: #fff;
      text-shadow: 0 1px 2px rgba(0,0,0,.5); animation: bg-dab .18s ease-out; }
    .bg-root.christmas .bg-card button.mark { background: radial-gradient(circle, rgba(31, 122, 67, .9) 0 58%, transparent 60%), var(--paper); }
    .bg-card button.free { background: var(--hi); font-size: min(4.6vw, 1.2rem); }
    .bg-card button.win { background: var(--hi); }
    @keyframes bg-dab { from { transform: scale(.85); } }
    .bg-bingo { position: relative; z-index: 1; border: 0; border-radius: 18px; padding: 1rem; font: 800 2.4rem var(--display); letter-spacing: .08em; color: var(--ink2);
      background: var(--hi); box-shadow: 0 6px 0 color-mix(in srgb, var(--hi) 55%, #000); touch-action: manipulation; }
    .bg-bingo:active { transform: translateY(3px); box-shadow: 0 3px 0 color-mix(in srgb, var(--hi) 55%, #000); }
    .bg-msg { position: relative; z-index: 1; text-align: center; font-weight: 700; min-height: 1.4em; }
    .bg-tally { position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: .3rem 1.4rem; justify-content: center; align-items: baseline; font-size: 2.2vh; margin-top: 1vh; }
    .bg-tally small { opacity: .8; }
    .bg-tally.big small { width: 100%; text-align: center; }
    .bg-tally.big { font-size: 2.3vh; margin: .5vh 0; }
    .bg-flash { pointer-events: none; }
    .bg-msg.bad { color: #ffb3a6; animation: bg-shake .4s; }
    @keyframes bg-shake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
    .bg-help { position: relative; z-index: 1; display: flex; justify-content: center; gap: .5rem; }
    .bg-help button { border: 0; background: rgba(255,255,255,.15); color: #fff; border-radius: 99px; padding: .35rem .9rem; font: 700 .9rem var(--body); }
    .bg-body { display: contents; }
    .bg-help button:disabled { opacity: .5; }
    .bg-help button.on { background: var(--hi); color: var(--ink2); }
  `);
}

function snow(on) {
  if (!on) return '';
  return `<div class="bg-snow" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => {
    const left = (i * 37) % 100, dur = 9 + ((i * 7) % 11), delay = -((i * 13) % 17), size = 0.7 + ((i * 5) % 9) / 8;
    return `<i style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s;font-size:${size}rem">❄</i>`;
  }).join('')}</div>`;
}

// ===================================================================================
// The TV
// ===================================================================================
let tv = null;
let voice = true;
function say(n) {
  if (!voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`${letterOf(n)}… ${n}`);
    u.rate = 0.85;
    speechSynthesis.speak(u);
  } catch { /* no voice on this device */ }
}

export function renderBoard(el, ctx0) {
  const { state: s, players, sendAction } = ctx0;
  styles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; return; }
  if (!tv || !el.contains(tv.root)) {
    el.innerHTML = '<div class="bg-root tv"><div class="bg-snowbox"></div><div class="bg-body"></div></div>';
    tv = { root: el.querySelector('.bg-root'), last: 0 };
    tv.snowbox = tv.root.querySelector('.bg-snowbox'); tv.body = tv.root.querySelector('.bg-body');
    tv.el = el;
    const size = () => {
      if (document.fullscreenElement === tv.root) { tv.root.style.height = ''; return; }
      const top = tv.root.getBoundingClientRect().top + scrollY;
      tv.root.style.height = `${Math.max(320, innerHeight - top - 12)}px`;
    };
    tv.size = size;
    size(); addEventListener('resize', size); document.addEventListener('fullscreenchange', size);
    tv.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const a = b.dataset.act;
      if (a === 'full') {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else (tv.root.requestFullscreen || tv.root.webkitRequestFullscreen)?.call(tv.root);
        return;
      }
      if (a === 'voice') { voice = !voice; if (voice && tv.s?.current) say(tv.s.current); tv.key = ''; return renderBoard(el, { state: tv.s, players: tv.players, sendAction }); }
      if (a === 'pattern') return sendAction('game:setup', { pattern: b.dataset.v });
      if (a === 'speed') return sendAction('game:setup', { speed: Number(b.dataset.v) });
      if (a === 'settings') { tv.settings = !tv.settings; tv.key = ''; return renderBoard(el, { state: tv.s, players: tv.players, sendAction }); }
      if (a === 'new') tv.settings = false;
      if (a === 'theme') return sendAction('game:theme', { theme: b.dataset.v });
      sendAction(`game:${a}`);
    });
  }
  tv.s = s; tv.players = players;
  const root = tv.root;
  root.className = `bg-root tv ${s.theme}`;
  // The snow is drawn once and keeps falling; it only changes when the look changes.
  if (tv.snowTheme !== s.theme) { tv.snowTheme = s.theme; tv.snowbox.innerHTML = snow(s.theme === 'christmas'); }
  if (s.current && s.current !== tv.last) { tv.last = s.current; say(s.current); tv.fresh = true; } else tv.fresh = false;

  // On the setup screen, changing a choice only moves the highlight, so the remote stays on that button.
  if (s.phase === 'setup' && tv.phase === 'setup' && root.querySelector('.bg-pats')) {
    root.querySelectorAll('[data-act="pattern"]').forEach((b) => b.classList.toggle('on', b.dataset.v === s.pattern));
    root.querySelectorAll('[data-act="speed"]').forEach((b) => b.classList.toggle('on', Number(b.dataset.v) === s.speed));
    root.querySelectorAll('[data-act="theme"]').forEach((b) => b.classList.toggle('on', b.dataset.v === s.theme));
    const xmas = s.theme === 'christmas';
    root.querySelectorAll('.bg-title, .bg-panel h2').forEach((h) => { h.textContent = xmas ? '🎄 Christmas Bingo' : 'Bingo'; });
    const star = root.querySelector('.bg-big .face b');
    if (star && !s.current) star.textContent = xmas ? '🎅' : '★';
    root.querySelectorAll('.bg-chip')[0] && (root.querySelectorAll('.bg-chip')[0].textContent = PATTERNS[s.pattern].name);
    return;
  }
  tv.phase = s.phase;
  tv.ctx = ctx0;
  const key = JSON.stringify([s.phase, s.calls.length, s.pattern, s.speed, s.theme, s.paused, s.winners.length, (s.lines || []).length, voice, players.length]);
  if (key !== tv.key) {
    tv.key = key;
    const xmas = s.theme === 'christmas';
    const called = new Set(s.calls);
    const recent = s.calls.slice(-6, -1).reverse();
    const speedBtns = SPEEDS.map((v) => `<button class="bg-tool ${s.speed === v ? 'on' : ''}" data-act="speed" data-v="${v}">${v ? `${v}s` : 'Manual'}</button>`).join('');
    const top = `<div class="bg-top"><span class="bg-title">${xmas ? '🎄 Christmas Bingo' : 'Bingo'}</span>
      <span class="bg-chip">${PATTERNS[s.pattern].name}</span><span class="bg-chip">${s.calls.length} called</span>
      ${s.phase === 'play' ? `${!s.speed ? '' : `<button class="bg-tool ${s.paused ? 'on' : ''}" data-act="pause">${s.paused ? '▶ Resume' : '⏸ Pause'}</button><button class="bg-tool" data-act="next">Call now</button>`}` : ''}
      ${s.phase === 'play' ? '<button class="bg-tool" data-act="settings">⚙ Settings</button>' : ''}
      <button class="bg-tool" data-act="voice" title="Read numbers out loud">${voice ? '🔊' : '🔇'}</button>
      <button class="bg-tool" data-act="full" title="Full screen">⛶ Full screen</button></div>`;
    const board = `<div class="bg-boardnums">${[...LETTERS].map((L, r) => `<span class="L">${L}</span>${Array.from({ length: 15 }, (_, k) => {
      const n = r * 15 + k + 1;
      return `<span class="n ${called.has(n) ? 'on' : ''} ${n === s.current ? 'cur' : ''}">${n}</span>`;
    }).join('')}`).join('')}</div>`;
    const left = `<div class="bg-left">
      ${s.current ? `<div class="bg-big ${tv.fresh ? 'new' : ''}"><div class="face"><b>${letterOf(s.current)}</b><span>${s.current}</span></div></div>`
        : `<div class="bg-big"><div class="face"><b>${xmas ? '🎅' : '★'}</b><span style="font-size:min(5vh,3.5vw)">Get ready!</span></div></div>`}
      ${s.speed && s.phase === 'play' && !s.paused ? '<div class="bg-timer"><i></i></div>' : ''}
      ${s.phase === 'play' && !s.speed ? '<button class="btn btn-primary btn-big" data-act="next" style="font-size:3vh;padding:1.4vh 3vw">Next number</button>' : ''}
      ${recent.length ? `<div class="bg-recent"><small>Before:</small>${recent.map((n) => ball(n)).join('')}</div>` : ''}</div>`;
    let over = '';
    if (s.phase === 'setup') {
      over = `<div class="bg-over"><div class="bg-panel"><h2>${xmas ? '🎄 Christmas Bingo' : 'Bingo'}</h2>
        <div style="font-weight:700;font-size:2.2vh">What do you need to win?</div>
        <div class="bg-pats">${Object.entries(PATTERNS).map(([k, v]) => `<button class="bg-pat ${s.pattern === k ? 'on' : ''}" data-act="pattern" data-v="${k}">${patternPic(k)}${v.name}</button>`).join('')}</div>
        <div class="bg-opts">Call a number every: ${speedBtns}</div>
        <div class="bg-opts">Look: <button class="bg-tool ${xmas ? 'on' : ''}" data-act="theme" data-v="christmas">🎄 Christmas</button><button class="bg-tool ${!xmas ? 'on' : ''}" data-act="theme" data-v="classic">★ Classic</button></div>
        <div class="bg-row"><button class="btn btn-primary btn-big" data-act="start">Deal the cards</button></div></div></div>`;
    } else if (s.phase === 'play' && tv.settings) {
      // In-game settings: change these without starting over.
      over = `<div class="bg-over"><div class="bg-panel" data-keep-focus><h2>⚙ Settings</h2>
        <div style="font-weight:700;font-size:2.2vh">What wins</div>
        <div class="bg-pats">${Object.entries(PATTERNS).map(([k, v]) => `<button class="bg-pat ${s.pattern === k ? 'on' : ''}" data-act="pattern" data-v="${k}">${patternPic(k)}${v.name}</button>`).join('')}</div>
        <div class="bg-opts">Call a number: ${speedBtns}</div>
        <div class="bg-opts">Look: <button class="bg-tool ${xmas ? 'on' : ''}" data-act="theme" data-v="christmas">🎄 Christmas</button><button class="bg-tool ${!xmas ? 'on' : ''}" data-act="theme" data-v="classic">★ Classic</button></div>
        <div class="bg-row"><button class="btn btn-primary btn-big" data-act="settings">Back to the game</button><button class="btn btn-ghost btn-big" data-act="new">New game (new cards)</button></div></div></div>`;
    } else if (s.phase === 'play' && s.pattern === 'line' && s.flash && Date.now() - s.flash.at < 4500) {
      // Someone got a line: a quick banner over the board, then the calling carries on.
      const w = s.flash;
      const got = (s.lines || []).filter((l) => l.n === w.n);
      const shown = got.length ? got : [w];
      const names = [...new Set(shown.map((l) => esc(nameOf(l.id, players))))];
      const who = names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
      over = `<div class="bg-over bg-flash"><div class="bg-panel"><h2>${xmas ? '🎁 ' : '🎉 '}${who} got ${shown.length > 1 ? 'lines' : 'a line'}!</h2>
        <div class="bg-cards">${shown.slice(0, 6).map((l) => `<div>${names.length > 1 ? `<div class="bg-mini-name">${esc(nameOf(l.id, players))}</div>` : ''}<div class="bg-mini">${l.card.map((n, i) => `<span class="${l.cells.includes(i) ? 'win' : ''}">${n || '★'}</span>`).join('')}</div></div>`).join('')}</div>
        <div style="font-weight:700;font-size:2vh;opacity:.85">Keep going: a blackout ends the game.</div></div></div>`;
      clearTimeout(tv.flashT);
      tv.flashT = setTimeout(() => { tv.key = ''; renderBoard(tv.el, tv.ctx); }, Math.max(200, 4600 - (Date.now() - s.flash.at)));
    } else if (s.phase === 'won') {
      const blackout = s.pattern === 'line';
      over = `<div class="bg-over"><div class="bg-panel"><h2>${xmas ? '🎁 ' : ''}${blackout ? 'BLACKOUT!' : 'BINGO!'}</h2>
        <div class="bg-cards">${s.winners.map((w) => `<div><div class="bg-mini-name">${esc(nameOf(w.id, players))}</div>
          <div class="bg-mini">${w.card.map((n, i) => `<span class="${w.cells.includes(i) ? 'win' : ''}">${n || '★'}</span>`).join('')}</div></div>`).join('')}</div>
        <div style="font-weight:700;font-size:2vh;opacity:.85">Last number: ${letterOf(s.current)} ${s.current}</div>
        ${blackout ? lineTally(s, players, true) : ''}
        <div class="bg-row">${blackout ? '' : '<button class="btn btn-primary btn-big" data-act="keep-going">Keep going (same cards)</button>'}<button class="btn ${blackout ? 'btn-primary' : 'btn-ghost'} btn-big" data-act="new">New game</button></div></div></div>`;
    }
    const had = document.activeElement && root.contains(document.activeElement) ? document.activeElement : null;
    const was = had ? `[data-act="${had.dataset.act}"]${had.dataset.v !== undefined ? `[data-v="${had.dataset.v}"]` : ''}` : '';
    tv.body.innerHTML = `${top}<div class="bg-main">${left}${board}</div>${lineTally(s, players)}${over}`;
    if (was && had.dataset.act) root.querySelector(`.bg-over ${was}`)?.focus({ preventScroll: true });
    tv.size();
  }
  // The little bar that counts down to the next call.
  const bar = root.querySelector('.bg-timer i');
  if (bar && s.nextAt) {
    const left = Math.max(0, s.nextAt - Date.now());
    bar.style.transition = 'none';
    bar.style.transform = `scaleX(${Math.min(1, left / (s.speed * 1000))})`;
    requestAnimationFrame(() => { bar.style.transition = `transform ${left}ms linear`; bar.style.transform = 'scaleX(0)'; });
  }
}

// ===================================================================================
// The phone
// ===================================================================================
// The card is drawn once per game; after that only the parts that changed get updated, so other
// people's taps (or someone mashing BINGO) never make your card flash or bounce.
let ph = null;
const HINTS = 2, HINT_MS = 3000;
function hintsFor(key) {
  try { const h = JSON.parse(localStorage.getItem('bingo-hints') || '{}'); return h.key === key ? h : { key, used: 0 }; } catch { return { key, used: 0 }; }
}
function saveHints(h) { try { localStorage.setItem('bingo-hints', JSON.stringify(h)); } catch { /* private mode */ } }

export function renderPlayer(el, ctx) {
  const { state: s, priv = {}, me, players, sendAction, code } = ctx;
  styles();
  if (!s.phase || s.phase === 'lobby') { el.innerHTML = ''; ph = null; return; }
  const xmas = s.theme === 'christmas';
  const card = priv.card;
  const shape = JSON.stringify([s.phase === 'setup' || !card ? 'wait' : 'card', s.gameNo, card ? card.join(',') : '', s.theme]);
  if (!ph || ph.el !== el || !el.contains(ph.root) || ph.shape !== shape) {
    const waiting = s.phase === 'setup' || !card;
    el.innerHTML = `<div class="bg-root phone ${s.theme}"><div class="bg-snowbox">${snow(xmas)}</div>
      <div class="bg-ptop"><span class="t"></span><span class="g"></span></div>
      ${waiting ? `<div class="bg-msg" style="font-size:1.3rem;margin:2rem 0">${xmas ? '🎄 ' : ''}Bingo is about to start!<br><small style="opacity:.8">Your card will show up here.</small></div><div class="vip"></div>`
        : `<div class="bg-card">${[...LETTERS].map((L) => `<span class="h">${L}</span>`).join('')}
        ${card.map((n, i) => (n === 0 ? `<button class="free" disabled>${xmas ? '🎄' : '★'}<br>FREE</button>` : `<button data-i="${i}">${n}</button>`)).join('')}</div>
        <div class="bg-msg"></div>
        <button class="bg-bingo" data-act="bingo" hidden>BINGO!</button>
        <div class="bg-help"><button data-act="hint"></button></div>
        <div class="vip"></div>`}</div>`;
    ph = { el, shape, root: el.firstElementChild, msg: '', vip: '', badUntil: 0, badSeen: ph?.badSeen ?? s.bad?.n };
    ph.root.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      e.preventDefault();
      b.classList.toggle('mark');   // show it right away
      navigator.vibrate?.(10);
      ph.ctx.sendAction('game:mark', { i: Number(b.dataset.i) });
    });
    ph.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const a = b.dataset.act;
      if (a === 'hint') {
        const c = ph.ctx;
        const h = hintsFor(`${c.code || ''}|${c.state.gameNo}`);
        if (h.used >= HINTS || Date.now() < (ph.hintUntil || 0)) return;
        h.used += 1; saveHints(h);
        ph.hintUntil = Date.now() + HINT_MS;
        clearTimeout(ph.hintT);
        ph.hintT = setTimeout(() => update(ph.ctx), HINT_MS + 30);
        return update(c);
      }
      if (a === 'bingo') navigator.vibrate?.([40, 30, 40]);
      ph.ctx.sendAction(`game:${a}`);
    });
  }
  update(ctx);
}

function update(ctx) {
  const { state: s, priv = {}, me, players, code } = ctx;
  ph.ctx = ctx;
  const root = ph.root, xmas = s.theme === 'christmas';
  const isVip = players[0]?.id === me;
  const mine = (s.bingos || {})[me] || 0;
  const set = (sel, html) => { const n = root.querySelector(sel); if (n && n.innerHTML !== html) n.innerHTML = html; };
  set('.bg-ptop .t', `${xmas ? '🎄 ' : ''}Bingo · ${PATTERNS[s.pattern].name}`);
  set('.bg-ptop .g', `${mine ? `🏆 ${mine} bingo${mine > 1 ? 's' : ''} · ` : ''}Game ${s.gameNo || 1}`);
  const card = priv.card;
  if (!card || s.phase === 'setup') {
    set('.vip', isVip && s.phase === 'setup' ? '<button class="btn btn-primary btn-big" data-act="start">Deal the cards</button>' : '');
    return;
  }
  const marks = new Set(priv.marks || []);
  const called = new Set(s.calls || []);
  const won = s.winners.find((w) => w.id === me);
  const myLines = (s.lines || []).filter((l) => l.id === me);
  const newest = myLines[myLines.length - 1];
  const hinting = Date.now() < (ph.hintUntil || 0);
  root.querySelectorAll('[data-i]').forEach((b) => {
    const i = Number(b.dataset.i), n = card[i];
    b.classList.toggle('mark', marks.has(i));
    b.classList.toggle('called', hinting && called.has(n) && !marks.has(i));
    b.classList.toggle('win', !!(won?.cells.includes(i) || newest?.cells.includes(i)));
  });
  // The message under the card.
  if (s.bad?.id === me && s.bad.n !== ph.badSeen) { ph.badSeen = s.bad.n; ph.badUntil = Date.now() + 3000; clearTimeout(ph.badT); ph.badT = setTimeout(() => update(ph.ctx), 3050); }
  let msg, bad = false;
  if (s.phase === 'won') msg = won ? `🎉 ${s.pattern === 'line' ? 'BLACKOUT' : 'BINGO'}! You won${xmas ? ' a treat' : ''}!` : `${s.winners.map((w) => esc(nameOf(w.id, players))).join(' & ')} got ${s.pattern === 'line' ? 'a blackout! Game over.' : 'bingo!'}`;
  else if (Date.now() < ph.badUntil) { msg = 'Not quite! Check your card against the TV.'; bad = true; }
  else if (newest && s.flash?.id === me && Date.now() - s.flash.at < 6000) msg = `🎉 Line! That's ${myLines.length} for you${xmas ? ' (grab a treat!)' : ''}. Keep going for a blackout.`;
  else msg = s.pattern === 'line' ? `Tap your numbers. Every line wins${myLines.length ? ` (you have ${myLines.length})` : ''}; a blackout ends it.` : `Watch the TV and tap your numbers. Win with: ${PATTERNS[s.pattern].name.toLowerCase()}.`;
  const m = root.querySelector('.bg-msg');
  if (m && (m.innerHTML !== msg || m.classList.contains('bad') !== bad)) { m.innerHTML = msg; m.classList.toggle('bad', bad); }
  root.querySelector('.bg-bingo').hidden = !(s.phase === 'play' || (s.phase === 'won' && !won));
  // Hints: two per game, each one lights up the called numbers you haven't tapped for 3 seconds.
  const h = hintsFor(`${code || ''}|${s.gameNo}`), left = Math.max(0, HINTS - h.used);
  const hb = root.querySelector('[data-act="hint"]');
  const label = hinting ? '💡 Look for the glowing numbers!' : left ? `💡 Hint (${left} left)` : '💡 No hints left';
  if (hb.textContent !== label) hb.textContent = label;
  hb.classList.toggle('on', hinting);
  hb.disabled = !hinting && (!left || s.phase !== 'play');
  set('.vip', s.phase === 'won' && isVip ? `<div class="bg-row">${s.pattern === 'line' ? '' : '<button class="btn btn-primary" data-act="keep-going">Keep going</button>'}<button class="btn ${s.pattern === 'line' ? 'btn-primary' : 'btn-ghost'}" data-act="new">New game</button></div>` : '');
}

/** Test robots: mark called numbers and shout bingo when they can. */
export function botMove({ state: s, priv = {}, me, sendAction }) {
  if (s.phase !== 'play' || !priv.card) return s.phase !== 'setup';
  const called = new Set(s.calls);
  const marks = new Set(priv.marks || []);
  const todo = priv.card.findIndex((n, i) => n && called.has(n) && !marks.has(i));
  if (todo >= 0) { sendAction('game:mark', { i: todo }); return true; }
  const ok = priv.card.map((n, i) => n === 0 || marks.has(i));
  const used = (s.lines || []).filter((l) => l.id === me).map((l) => l.cells.join(','));
  if (s.pattern === 'line' ? winningCells('blackout', ok) || winningCells('line', ok, used) : winningCells(s.pattern, ok)) sendAction('game:bingo');
  return true;
}
