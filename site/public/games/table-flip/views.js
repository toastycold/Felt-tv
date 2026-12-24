// Table Flip: the TV, the phone controller, solo on one phone, and nearby play.
import { Fight } from './sim.js';
import { FIGHTERS, ORDER, MOVE_KEYS } from './fighters.js';
import { STAGES, stageById } from './stages.js';
import { MODES, LADDER, MAX } from './engine.js';
import { View, drawStagePic, COLORS, TEAM } from './draw.js';
import { drawStill } from './art.js';
import { Broadcaster, Mirror } from './mirror.js';
import { sfx, unlock, isMuted, setMuted } from './sound.js';
import { escapeHtml as esc } from '../../js/catalog.js';

const SOLO_PAGE = /solo\.html$/.test(location.pathname) || !!globalThis.__feltSolo;
const LVL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }, STAT = ['Power', 'Speed', 'Range'];
const nameOf = (s, id, players = []) => s.fighters?.find((f) => f.id === id)?.name || players.find((p) => p.id === id)?.name || 'Someone';

function styles() {
  if (document.getElementById('tf-css')) return;
  const st = document.createElement('style'); st.id = 'tf-css';
  st.textContent = `
  body.in-game .page:has(.tf-tv) { max-width: none; }
  .tf-tv { position: relative; width: 100%; border-radius: 12px; overflow: hidden; background: #2a1d1a; }
  .tf-full { position: fixed; inset: 0; z-index: 70; background: #2a1d1a; user-select: none; -webkit-user-select: none; touch-action: none; overflow: hidden; }
  .tf-stage { position: absolute; inset: 0; } .tf-stage canvas { display: block; }
  .tf-over { position: absolute; inset: 0; z-index: 5; display: flex; color: #fff6e0; font-family: var(--body); }
  .tf-over[hidden] { display: none; } .tf-over.solid { background: #33221d; } .tf-over.clear { pointer-events: none; } .tf-over.clear .tf-card { pointer-events: auto; }
  .tf-over button, .tf-phone button { font: 700 1em var(--body); color: inherit; cursor: pointer; touch-action: manipulation; }
  .tf-over button:focus-visible { outline: 4px solid #ffe08a; outline-offset: 2px; }
  .tf-corner { position: absolute; z-index: 9; top: calc(.4rem + env(safe-area-inset-top)); right: calc(.5rem + env(safe-area-inset-right)); display: flex; gap: .4rem; }
  .tf-corner button { border: 0; background: rgba(28,18,16,.72); color: #fff; border-radius: 10px; min-width: 40px; height: 36px; font: 700 .95rem var(--body); padding: 0 .55rem; }
  .tf-scr { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: clamp(.35rem,1.5vh,1rem); padding: calc(clamp(.5rem,2vh,1.4rem) + env(safe-area-inset-top)) calc(clamp(.7rem,2.4vw,2rem) + env(safe-area-inset-right)) calc(clamp(.5rem,2vh,1.2rem) + env(safe-area-inset-bottom)) calc(clamp(.7rem,2.4vw,2rem) + env(safe-area-inset-left)); }
  .tf-scr h2 { margin: 0; font: 800 clamp(1.15rem,4.6vh,2.5rem)/1.05 var(--display); } .tf-scr h2 small { font: 400 clamp(.72rem,2.3vh,1.05rem) var(--body); color: #e3cfae; margin-left: .7rem; }
  .tf-main { background: #ffc53c; color: #2a1d1a !important; border: 0; border-radius: 12px; padding: .5em 1.3em; font: 800 clamp(1rem,3.2vh,1.5rem) var(--display) !important; box-shadow: inset 0 -4px 0 rgba(120,70,0,.35); }
  .tf-alt { background: rgba(255,246,224,.12); border: 0; border-radius: 12px; padding: .5em 1em; font-size: clamp(.85rem,2.5vh,1.1rem) !important; }
  .tf-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
  /* menu */
  .tf-title { font: 800 clamp(2rem,11vh,5.4rem)/.9 var(--display); letter-spacing: -.02em; color: #ffc53c; transform: rotate(-2.5deg); transform-origin: left; text-shadow: 0 4px 0 #7a2f22; margin: 0; }
  .tf-modes { display: grid; grid-template-columns: repeat(4,1fr); gap: .6rem; } .tf-mode { all: unset; box-sizing: border-box; background: rgba(255,246,224,.09); border-radius: 14px; padding: clamp(.45rem,1.8vh,1rem); border: 3px solid transparent; }
  .tf-mode[aria-pressed=true] { background: #7a2f22; border-color: #ffc53c; } .tf-mode b { display: block; font: 800 clamp(.95rem,3vh,1.4rem) var(--display); } .tf-mode small { display: block; font-size: clamp(.68rem,2vh,.95rem); line-height: 1.25; color: #ecd9ba; margin-top: .15rem; }
  .tf-rules { display: flex; flex-wrap: wrap; gap: .45rem .9rem; } .tf-rule { display: flex; align-items: center; gap: .4rem; font-size: clamp(.78rem,2.3vh,1.05rem); color: #ecd9ba; }
  .tf-seg { display: inline-flex; background: rgba(0,0,0,.25); border-radius: 10px; overflow: hidden; } .tf-seg button { border: 0; background: none; padding: .38em .7em; font-size: 1em; min-width: 2.1em; } .tf-seg button[aria-pressed=true] { background: #ffc53c; color: #2a1d1a; }
  /* fighter select */
  .tf-grid { display: grid; grid-template-columns: repeat(6,minmax(0,1fr)); gap: clamp(.25rem,.9vh,.55rem); } .tf-cell { all: unset; box-sizing: border-box; position: relative; background: #ecdcb8; border-radius: 10px; aspect-ratio: 1.12; overflow: hidden; border: 4px solid transparent; min-width: 0; }
  .tf-cell canvas { width: 100%; height: 100%; display: block; } .tf-cell i { position: absolute; left: 0; right: 0; bottom: 0; font: 700 clamp(.52rem,1.6vh,.82rem) var(--body); text-align: center; background: rgba(42,29,26,.82); color: #fff6e0; padding: .1em 0; white-space: nowrap; }
  .tf-ph { height: 2.3rem; display: flex; align-items: center; padding-right: 7rem; white-space: nowrap; } .tf-grid.fill { flex: 1; min-height: 0; grid-template-rows: repeat(2,minmax(0,1fr)); } .tf-grid.fill .tf-cell { aspect-ratio: auto; }
  .tf-cell.on { border-color: var(--c,#ffc53c); } .tf-tags { position: absolute; top: 2px; left: 2px; display: flex; flex-wrap: wrap; gap: 2px; } .tf-tags span { background: var(--c); color: #fff; font: 800 clamp(.55rem,1.6vh,.8rem) var(--body); border-radius: 5px; padding: 0 .35em; }
  .tf-panels { flex: 1; min-height: 0; display: flex; gap: .6rem; } .tf-panel { flex: 1; min-width: 0; position: relative; border-radius: 14px; overflow: hidden; background: linear-gradient(var(--c),color-mix(in srgb,var(--c) 45%,#2a1d1a)); display: flex; flex-direction: column; }
  .tf-panel canvas { flex: 1; min-height: 0; width: 100%; } .tf-panel div { background: rgba(42,29,26,.85); padding: .25rem .5rem; text-align: center; line-height: 1.15; font-size: clamp(.68rem,2vh,.95rem); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .tf-panel div b { display: block; font: 800 clamp(.82rem,2.7vh,1.3rem) var(--display); }
  .tf-panel em { position: absolute; top: .4rem; right: .4rem; font: 800 clamp(.7rem,2.1vh,1rem) var(--display); background: #ffc53c; color: #2a1d1a; border-radius: 8px; padding: .1em .5em; }
  .tf-pick { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0,5fr) minmax(0,7fr); gap: .8rem; } .tf-info { min-height: 0; display: flex; flex-direction: column; gap: .25rem; background: rgba(255,246,224,.08); border-radius: 14px; padding: .5rem .7rem; overflow: hidden; }
  .tf-info .hero { flex: 1; min-height: 0; display: flex; gap: .5rem; } .tf-info canvas { width: 44%; height: 100%; flex: none; } .tf-info h3 { margin: 0; font: 800 clamp(1rem,4.8vh,1.7rem)/1 var(--display); } .tf-info p { margin: .2rem 0 0; font-size: clamp(.7rem,2.9vh,.95rem); line-height: 1.25; color: #ecd9ba; }
  .tf-stat { display: grid; grid-template-columns: 3.2rem 1fr; align-items: center; font-size: .74rem; gap: .3rem; } .tf-stat u { display: block; height: 7px; border-radius: 4px; background: linear-gradient(90deg,#ffc53c var(--p),rgba(255,255,255,.14) 0); }
  .tf-side { min-height: 0; min-width: 0; display: flex; flex-direction: column; gap: .4rem; justify-content: space-between; } .tf-sw { all: unset; width: 30px; height: 30px; border-radius: 9px; box-sizing: border-box; border: 3px solid rgba(255,255,255,.25); background: linear-gradient(135deg,var(--a) 50%,var(--b) 0); } .tf-sw[aria-pressed=true] { border-color: #ffc53c; transform: scale(1.12); }
  .tf-moves { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; justify-content: space-evenly; gap: .1rem; } .tf-moves div { font-size: clamp(.64rem,2.65vh,.92rem); line-height: 1.18; color: #ecd9ba; } .tf-moves b { color: #ffc53c; } .tf-moves small { opacity: .7; }
  /* map select */
  .tf-maps { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(4,1fr); grid-template-rows: repeat(3,minmax(0,1fr)); gap: clamp(.3rem,1.2vh,.7rem); } .tf-map { all: unset; box-sizing: border-box; position: relative; border-radius: 12px; overflow: hidden; border: 4px solid transparent; background: #1f1512; }
  .tf-map canvas { width: 100%; height: 100%; object-fit: cover; display: block; } .tf-map span.t { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(42,29,26,.84); padding: .1rem .45rem .2rem; font-size: clamp(.58rem,1.8vh,.85rem); line-height: 1.15; color: #ecd9ba; } .tf-map span.t b { display: block; color: #fff6e0; font: 800 clamp(.78rem,2.5vh,1.2rem) var(--display); } .tf-map.on { border-color: #ffc53c; } .tf-map.rand { display: grid; place-items: center; font: 800 clamp(1rem,4vh,2rem) var(--display); background: #7a2f22; }
  @media (max-height: 460px) { .tf-map span.t small { display: none; } } .tf-map span.t small { font-size: 1em; }
  /* banners */
  .tf-card { margin: auto; background: #fff6e0; color: #2a1d1a; border-radius: 18px; padding: clamp(.7rem,2.6vh,1.6rem) clamp(1rem,3vw,2.4rem); text-align: center; max-width: 92%; box-shadow: 0 14px 44px rgba(0,0,0,.45); } .tf-card h2 { margin: 0 0 .3rem; font: 800 clamp(1.4rem,6.4vh,3.2rem)/1.05 var(--display); } .tf-card p { margin: .2rem 0; } .tf-card .tf-row { justify-content: center; margin-top: .6rem; } .tf-card .tf-alt { background: rgba(42,29,26,.1); }
  .tf-card table { margin: .3rem auto; border-collapse: collapse; font-size: clamp(.78rem,2.4vh,1.1rem); } .tf-card td, .tf-card th { padding: .1rem .7rem; text-align: right; } .tf-card td:first-child, .tf-card th:first-child { text-align: left; font-weight: 700; } .tf-card th { font-weight: 400; color: #7a6552; font-size: .85em; }
  .tf-count { font: 800 clamp(2.4rem,16vh,8rem)/1 var(--display); color: #ffc53c; -webkit-text-stroke: 3px #2a1d1a; paint-order: stroke fill; margin: auto; text-align: center; } .tf-count small { display: block; font-size: .3em; color: #fff6e0; -webkit-text-stroke: 2px #2a1d1a; }
  .tf-card.mv { width: min(94%,760px); text-align: left; } .tf-card.mv .tf-moves div { color: #4a382e; } .tf-card.mv .tf-moves b { color: #a3392a; } .tf-card.mv h2 { font-size: clamp(1.1rem,5vh,1.8rem); }
  /* controls */
  .tf-pad { position: absolute; inset: 0; z-index: 3; touch-action: none; } .tf-stick { position: absolute; left: 0; top: 3rem; bottom: 0; width: 46%; touch-action: none; } .tf-stick span { position: absolute; left: 0; right: 0; bottom: 14%; text-align: center; font: 700 .85rem var(--body); color: #fff; opacity: .4; pointer-events: none; }
  .tf-knob { position: absolute; width: 116px; height: 116px; margin: -58px; border-radius: 50%; background: rgba(255,255,255,.1); border: 2px solid rgba(255,255,255,.3); pointer-events: none; opacity: 0; } .tf-knob.on { opacity: 1; } .tf-knob i { position: absolute; left: 32px; top: 32px; width: 48px; height: 48px; border-radius: 50%; background: #ffc53c; box-shadow: inset 0 -4px 0 rgba(0,0,0,.25); }
  .tf-btns { --s: clamp(54px,18.5vh,84px); position: absolute; right: calc(.7rem + env(safe-area-inset-right)); bottom: calc(.7rem + env(safe-area-inset-bottom)); display: grid; grid-template-columns: repeat(3,var(--s)); grid-auto-rows: var(--s); gap: .5rem; }
  .tf-btns button { border: 0; border-radius: 50%; background: var(--b); color: #fff; font: 800 clamp(.72rem,2.9vh,1rem) var(--display); opacity: .86; box-shadow: inset 0 -4px 0 rgba(0,0,0,.3); touch-action: none; padding: 0; } .tf-btns button.dn { transform: scale(.92); opacity: 1; filter: brightness(1.2); } .tf-btns .flip { grid-column: 3; grid-row: 1; background: #4a3a33; opacity: .5; } .tf-btns .flip.go { background: #ffc53c; color: #2a1d1a; opacity: 1; box-shadow: 0 0 18px #ffc53c; }
  .tf-phone { position: fixed; inset: 2.9rem 0 0; z-index: 40; background: #33221d; color: #fff6e0; overflow: hidden; user-select: none; -webkit-user-select: none; display: flex; font-family: var(--body); } .tf-phone .tf-pad { inset: 0; } .tf-phone .tf-stick { top: 0; } .tf-me { position: absolute; left: 50%; top: .6rem; transform: translateX(-50%); text-align: center; font: 800 1.5rem var(--display); pointer-events: none; } .tf-me small { display: block; font: 400 .85rem var(--body); opacity: .8; } .tf-wait { margin: auto; text-align: center; padding: 1rem; } .tf-wait h2 { margin: 0; }
  .tf-turn { display: none; }
  @media (orientation: portrait) {
    .tf-pick { grid-template-columns: minmax(0,1fr); grid-template-rows: minmax(0,1fr) auto; } .tf-modes { grid-template-columns: repeat(2,1fr); } .tf-side .tf-grid { grid-template-columns: repeat(4,minmax(0,1fr)); grid-template-rows: repeat(3,20vw); } .tf-maps { grid-template-columns: repeat(2,minmax(0,1fr)); grid-template-rows: repeat(6,minmax(0,1fr)); }
    .tf-stick { width: 40%; top: 45%; } .tf-btns { --s: 17vw; } .tf-turn { display: block; position: absolute; left: 0; right: 0; top: 24%; text-align: center; font-weight: 700; color: #fff; opacity: .8; pointer-events: none; z-index: 4; } .tf-title { font-size: 15vw; }
  }`;
  document.head.appendChild(st);
}
styles();

// ===================================================================================
// Screens. `me` is the person picking on this device ('' on the TV); `boss` shows the main buttons.
// ===================================================================================
const seg = (k, opts, cur) => `<span class="tf-seg">${opts.map(([v, t]) => `<button data-rule="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${v === cur}">${t}</button>`).join('')}</span>`;
function menuHtml(s, players, boss) {
  const r = s.rules, max = MAX - players.length, min = players.length <= 1 ? 1 : 0, fight = s.mode === 'versus' || s.mode === 'teams';
  if (!boss) return `<div class="tf-scr" style="justify-content:center"><h1 class="tf-title">Table Flip</h1><h2>${MODES[s.mode].name}<small>The host is setting things up…</small></h2></div>`;
  return `<div class="tf-scr" style="justify-content:space-evenly"><h1 class="tf-title">Table Flip</h1>
    <div class="tf-modes">${Object.entries(MODES).map(([k, m]) => `<button class="tf-mode" data-mode="${k}" aria-pressed="${s.mode === k}"><b>${m.icon} ${m.name}</b><small>${m.text}</small></button>`).join('')}</div>
    <div class="tf-rules">${s.mode === 'training' ? '' : `<span class="tf-rule">Lives ${seg('lives', [1, 2, 3, 4, 5].map((n) => [n, n]), r.lives)}</span>`}
      ${fight ? `<span class="tf-rule">Clock ${seg('time', [[0, 'Off'], [120, '2:00'], [180, '3:00'], [300, '5:00']], r.time)}</span><span class="tf-rule">Robots ${seg('cpus', [...Array(Math.min(max, 5) - min + 1)].map((_, i) => [i + min, i + min]), Math.max(min, Math.min(max, r.cpus)))}</span><span class="tf-rule">Robot skill ${seg('level', Object.entries(LVL), r.level)}</span>` : ''}
      <span class="tf-rule">Map surprises ${seg('hazards', [[true, 'On'], [false, 'Off']], r.hazards)}</span><span class="tf-rule">Snacks and gadgets ${seg('items', [[true, 'On'], [false, 'Off']], r.items)}</span></div>
    <div class="tf-row"><button class="tf-main" data-go>Pick fighters</button></div></div>`;
}
const movesHtml = (c) => `<div class="tf-moves">${MOVE_KEYS.map(([k, , how]) => `<div><b>${esc(c.moves[k].n)}</b> <small>${how}</small><br>${esc(c.moves[k].d)}</div>`).join('')}</div>`;
let showMoves = false;
function pickHtml(s, me, boss) {
  const k = s.picks[me] || { char: ORDER[0], pal: 0 }, c = FIGHTERS[k.char], by = (id) => Object.entries(s.picks).filter(([q, p]) => q !== me && p.char === id && p.ready).length;
  return `<div class="tf-scr"><div class="tf-pick"><div class="tf-info">${showMoves ? `<h3>${esc(c.name)}</h3>${movesHtml(c)}` : `<div class="hero"><canvas data-still="${k.char}|${k.pal}|${k.ready ? 'win' : 'idle'}"></canvas><div><h3>${esc(c.name)}</h3><p><b>${esc(c.style)}</b> · ${esc(c.from)}</p><p>${esc(c.bio)}</p></div></div>${STAT.map((n, i) => `<div class="tf-stat">${n}<u style="--p:${c.stats[i] * 20}%"></u></div>`).join('')}`}</div>
    <div class="tf-side"><h2 class="tf-ph">Pick your fighter</h2><div class="tf-grid fill">${ORDER.map((id) => `<button class="tf-cell ${id === k.char ? 'on' : ''}" data-char="${id}" aria-label="${esc(FIGHTERS[id].name)}" ${k.ready ? 'disabled' : ''}><canvas data-still="${id}|${id === k.char ? k.pal : 0}|idle"></canvas>${by(id) ? '<span class="tf-tags"><span style="--c:#7a2f22">taken</span></span>' : ''}</button>`).join('')}</div>
      <div class="tf-row">${c.pals.map((p, i) => `<button class="tf-sw" data-pal="${i}" aria-label="Color ${i + 1}" aria-pressed="${i === k.pal}" style="--a:${p[0]};--b:${p[1]}" ${k.ready ? 'disabled' : ''}></button>`).join('')}<button class="tf-alt" data-moves>${showMoves ? 'Back' : 'Moves'}</button>
        ${s.mode === 'teams' ? `<button class="tf-alt" data-team="${s.team[me] ? 0 : 1}" style="background:${TEAM[s.team[me] || 0]}">${s.team[me] ? 'Blue' : 'Red'} team</button>` : ''}${boss ? '<button class="tf-alt" data-next="menu">Menu</button>' : ''}
        <button class="tf-main" style="margin-left:auto" data-ready="${k.ready ? 0 : 1}">${k.ready ? 'Change' : 'Ready!'}</button></div></div></div></div>`;
}
function boardPickHtml(s, players) {
  const col = (p, i) => (s.mode === 'teams' ? TEAM[s.team[p.id] || 0] : COLORS[i % 8]);
  return `<div class="tf-scr"><h2>Pick your fighter<small>${s.mode === 'gauntlet' ? 'The Gauntlet: everyone on the same side.' : 'Choose on your phone. Tap Moves to see what they do.'}</small></h2>
    <div class="tf-grid" style="grid-template-columns:repeat(12,minmax(0,1fr))">${ORDER.map((id) => { const on = players.map((p, i) => [p, i]).filter(([p]) => s.picks[p.id]?.char === id); return `<div class="tf-cell ${on.length ? 'on' : ''}" style="--c:${on.length ? col(...on[0]) : ''}"><canvas data-still="${id}|0|idle"></canvas><div class="tf-tags">${on.map(([p, i]) => `<span style="--c:${col(p, i)}">${esc(p.name.slice(0, 7))}</span>`).join('')}</div></div>`; }).join('')}</div>
    <div class="tf-panels">${players.slice(0, MAX).map((p, i) => { const k = s.picks[p.id]; if (!k) return ''; const c = FIGHTERS[k.char]; return `<div class="tf-panel" style="--c:${col(p, i)}"><canvas data-still="${k.char}|${k.pal}|${k.ready ? 'win' : 'idle'}"></canvas>${k.ready ? '<em>Ready</em>' : ''}<div><b>${esc(c.name)}</b>${players.length > 5 ? esc(p.name) : `${esc(p.name)} · ${esc(c.style)}`}</div></div>`; }).join('')}</div></div>`;
}
function mapHtml(s, players, me, boss) {
  const names = (id) => players.map((p, i) => (s.votes[p.id] === id ? `<span style="--c:${COLORS[i % 8]}">${esc(p.name.slice(0, 7))}</span>` : '')).join('');
  const T = me ? 'button' : 'div';
  return `<div class="tf-scr"><h2>${me ? 'Pick a map' : 'Vote for a map'}<small>${players.length > 1 ? 'If you disagree, one of your votes gets drawn.' : ''}</small></h2><div class="tf-maps">
    ${STAGES.map((m) => `<${T} class="tf-map ${me ? (s.votes[me] === m.id ? 'on' : '') : Object.values(s.votes).includes(m.id) ? 'on' : ''}" data-map="${m.id}"><canvas data-map-pic="${m.id}" width="400" height="225"></canvas><span class="tf-tags">${players.length > 1 ? names(m.id) : ''}</span><span class="t"><b>${esc(m.name)}</b><small>${esc(m.note)}</small></span></${T}>`).join('')}
    <${T} class="tf-map rand ${me && s.votes[me] === 'random' ? 'on' : ''}" data-map="random">Surprise me<span class="tf-tags">${players.length > 1 ? names('random') : ''}</span></${T}>
    <div class="tf-row" style="justify-content:center">${boss && !me ? '<button class="tf-main" data-skipmap>Draw a vote</button>' : ''}${boss ? '<button class="tf-alt" data-next="fighters">Fighters</button>' : ''}</div></div></div>`;
}
function overHtml(s, players, boss) {
  const r = s.result || {}, team = s.mode === 'teams', g = s.mode === 'gauntlet';
  const title = g ? (r.beat ? 'You beat the Gauntlet!' : r.cleared ? `${LADDER[s.rung - 1].name}: cleared` : s.tries > 0 ? 'Knocked off!' : 'That’s the end of the run') : team ? `${r.team ? 'Blue' : 'Red'} team wins!` : `${esc(nameOf(s, r.winner, players))} wins!`;
  const sub = g ? (r.end ? (r.beat ? 'All six fights, giant included.' : `You made it to fight ${s.rung + 1} of ${LADDER.length}.`) : `Next: fight ${s.rung + 1} of ${LADDER.length}, ${LADDER[s.rung].name.toLowerCase()}. ${s.tries} ${s.tries === 1 ? 'try' : 'tries'} left.`) : '';
  return `<div class="tf-card"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}<table><tr><th></th><th>Knockoffs</th><th>Falls</th><th>Wobble dealt</th>${g ? '' : '<th>Wins</th>'}</tr>${(r.order || []).map((id) => { const f = s.fighters.find((q) => q.id === id), t = r.stats?.[id] || {}; return `<tr><td>${esc(f.name)} <small>(${esc(FIGHTERS[f.char].name)})</small></td><td>${t.kos || 0}</td><td>${t.falls || 0}</td><td>${t.dealt || 0}</td>${g ? '' : `<td>${s.wins[id] || 0}</td>`}</tr>`; }).join('')}</table>
    ${boss ? `<div class="tf-row"><button class="tf-main" data-next="again">${g ? (r.end ? 'Start over' : r.cleared ? 'Next fight' : 'Try again') : 'Fight again'}</button><button class="tf-alt" data-next="fighters">New fighters</button><button class="tf-alt" data-next="menu">Menu</button></div>` : ''}</div>`;
}

function paint(root) {
  requestAnimationFrame(() => {
    root.querySelectorAll('canvas[data-still]').forEach((cv) => { const [c, p, st] = cv.dataset.still.split('|'); drawStill(cv, c, Number(p), st, st === 'win' ? 14 : 20); });
    root.querySelectorAll('canvas[data-map-pic]').forEach((cv) => { if (!cv.dataset.ok) { cv.dataset.ok = 1; drawStagePic(cv, cv.dataset.mapPic); } });
  });
}
function wire(root, send, redraw, s, me) {
  const on = (q, fn) => root.querySelectorAll(q).forEach((b) => (b.onclick = () => { unlock(); sfx('pick'); fn(b.dataset, b); }));
  on('[data-mode]', (d) => send('game:mode', { mode: d.mode })); on('[data-rule]', (d) => send('game:rule', { k: d.rule, v: JSON.parse(d.v) })); on('[data-go]', () => send('game:go')); on('[data-next]', (d) => send('game:next', { to: d.next })); on('[data-skipmap]', () => send('game:skipmap')); on('[data-pause]', () => send('game:pause'));
  if (me) { on('button[data-char]', (d) => send('game:pick', { char: d.char, pal: 0 })); on('[data-pal]', (d) => send('game:pick', { char: s.picks[me].char, pal: Number(d.pal) })); on('[data-ready]', (d) => send('game:ready', { on: d.ready === '1' })); on('[data-team]', (d) => send('game:team', { t: Number(d.team) })); on('button[data-map]', (d) => send('game:vote', { stage: d.map })); on('[data-moves]', () => { showMoves = !showMoves; redraw(); }); }
}

// ===================================================================================
// The fight on screen, with menus and banners on top.
// ===================================================================================
class Runner {
  constructor(root, o) {
    Object.assign(this, { root, me: '', small: false, inputs: () => ({}), sound: true }, o);
    root.innerHTML = '<div class="tf-stage"><canvas></canvas></div><div class="tf-over" hidden></div>';
    this.box = root.querySelector('.tf-stage'); this.over = root.querySelector('.tf-over'); this.view = new View(root.querySelector('canvas'), { small: this.small });
    this.round = -1; this.acc = 0; this.last = performance.now();
    this.ro = new ResizeObserver(() => { const r = this.box.getBoundingClientRect(); if (r.width > 20 && r.height > 20) this.view.fit(r.width, r.height); this.key2 = ''; }); this.ro.observe(this.box);
    if (this.mirror) this.mirror.on = (...e) => this.event(...e);
    this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }
  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }
  event(type, ...a) {
    this.view.event(type, ...a); this.broadcast?.note([type, ...a]);
    if (!this.sound || this.hidden?.()) return;
    if (type === 'hit') sfx('hit', a[3]); else if (type === 'swing') sfx('swing', a[2]); else if (type === 'charge') sfx('charge', a[2]); else if (type !== 'tick') sfx(type);
    if (type === 'ko' && a[2] === this.me) navigator.vibrate?.(180);
  }
  opts(s) { const free = s.mode === 'training'; return { stage: s.stage, players: s.fighters, lives: free ? 0 : s.rules.lives, time: s.mode === 'versus' || s.mode === 'teams' ? s.rules.time : 0, hazards: s.rules.hazards, items: s.rules.items && !free, training: free, seed: s.round * 7919 + 17, on: (...e) => this.event(...e) }; }
  update(s, players, boss) {
    this.s = s; this.boss = boss;
    if (['intro', 'play', 'over'].includes(s.phase) && s.round !== this.round && s.fighters?.length) {
      this.round = s.round; this.sent = false;
      if (this.mirror) { this.mirror.begin(s.round, { ...this.opts(s), on: () => {} }); this.fight = this.mirror.b; } else if (this.source) this.fight = null; else this.fight = new Fight(this.opts(s));
      if (this.fight) this.view.reset(this.fight);
    }
    if (s.phase === 'play' && this.was === 'intro' && this.sound) sfx('go'); if (s.phase === 'over' && this.was === 'play' && this.sound) sfx('win'); this.was = s.phase;
    this.overlay(s, players, boss);
  }
  overlay(s, players, boss) {
    const key = JSON.stringify([s.phase, s.mode, s.rules, s.picks, s.team, s.votes, s.round, s.paused, s.result, boss, showMoves, players.map((p) => p.id + p.name), innerWidth > innerHeight]);
    if (key === this.key2) return; this.key2 = key;
    const el = this.over, focus = el.contains(document.activeElement) ? [...el.querySelectorAll('button')].indexOf(document.activeElement) : -1, phase0 = el.dataset.ph;
    let html = '', cls = 'solid';
    if (s.phase === 'menu') html = menuHtml(s, players, boss);
    else if (s.phase === 'fighters') html = this.me ? pickHtml(s, this.me, boss) : boardPickHtml(s, players);
    else if (s.phase === 'map') html = mapHtml(s, players, this.me, boss);
    else if (s.phase === 'intro') { cls = 'clear'; html = `<div class="tf-count"><small>${s.mode === 'gauntlet' ? `Fight ${s.rung + 1}: ${LADDER[s.rung].name}` : esc(stageById(s.stage).name)}</small><span data-n></span></div>`; }
    else if (s.phase === 'over') { cls = 'clear'; html = overHtml(s, players, boss); }
    else if (s.phase === 'play' && s.paused) { const f = s.fighters.find((q) => q.id === this.me), c = f && FIGHTERS[f.char]; cls = ''; html = `<div class="tf-card ${c ? 'mv' : ''}"><h2>${c ? esc(c.name) : 'Paused'}</h2>${c ? movesHtml(c) : ''}${boss ? '<div class="tf-row"><button class="tf-main" data-pause>Keep fighting</button><button class="tf-alt" data-next="fighters">New fighters</button><button class="tf-alt" data-next="menu">Menu</button></div>' : '<p>Paused</p>'}</div>`; }
    el.hidden = !html; el.className = `tf-over ${cls}`; el.innerHTML = html; el.dataset.ph = s.phase; paint(el); wire(el, this.send, () => { this.key2 = ''; this.overlay(this.s, players, boss); }, s, this.me);
    // Keep a TV remote on the button it was on; a new screen starts on the yellow one.
    if (!this.small) { const b = phase0 === s.phase && focus >= 0 ? el.querySelectorAll('button')[focus] : el.querySelector('.tf-main'); b?.focus({ preventScroll: true }); }
  }
  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; const s = this.s; if (!s) return;
    if (this.source) { const f = this.source(); if (f && f !== this.fight) { this.fight = f; this.view.reset(f); f.watch = (...e) => this.event(...e); } }
    const b = this.fight; if (!b || !['intro', 'play', 'over'].includes(s.phase)) return;
    const n = this.over.querySelector('[data-n]'); if (n) { const c = Math.ceil((s.startAt - Date.now()) / 1000), txt = c > 3 ? '' : c > 0 ? `${c}` : 'Flip out!'; if (n.textContent !== txt) { n.textContent = txt; if (this.sound && c > 0) sfx('tick'); } }
    this.acc += dt; let k = 0;
    while (this.acc >= 1 / 60 && k++ < 6) {
      this.acc -= 1 / 60; if (s.paused) continue;
      if (!this.mirror && !this.source && s.phase !== 'intro' && !(b.over && b.t - b.overAt > 100)) {
        if (s.phase === 'play') { const inp = this.inputs(); for (const f of b.f) { const v = inp[f.id]; if (v?.bot) f.cpu = v.bot; else if (v) b.setInput(f.id, v); if (b.opts.training) f.flip = 100; } }
        // Slow motion for a beat when somebody wins.
        if (!b.over || b.t % 1 === 0 && (this.slow = !this.slow)) b.step();
      }
      if (this.mirror) this.mirror.tick();
      this.view.tick();
    }
    if (k > 6) this.acc = 0;
    if (b.over && !this.sent && !this.mirror && !this.source && b.t - b.overAt > 40) { this.sent = true; this.send('game:result', { round: this.round, ...b.over }); }
    if (s.phase === 'over') for (const f of b.f) if (f.gnd && ['idle', 'run', 'win', 'lose'].includes(f.st)) { const w = s.result?.team >= 0 ? f.team === s.result.team : f.id === s.result?.winner; f.st = w ? 'win' : 'lose'; f.t++; }
    this.broadcast?.frame(b, this.round, now); this.onFrame?.(b, now);
    if (!this.hidden?.()) this.view.draw(b, { me: this.me });
  }
}

// ===================================================================================
// TV (and the hidden host page in nearby play)
// ===================================================================================
let tv = null;
export function renderBoard(el, { state: s, players, sendAction, onLive, sendLive }) {
  if (!tv || !el.contains(tv.root)) {
    tv?.runner.destroy();
    el.innerHTML = '<div class="tf-tv"><div class="tf-play" style="position:absolute;inset:0"></div><div class="tf-corner"><button data-p aria-label="Pause">⏸</button><button data-m aria-label="Sound"></button></div></div>';
    const root = el.querySelector('.tf-tv'), live = { all: {} }, qs = new URLSearchParams(location.search); onLive?.((all) => { live.all = all || {}; });
    let broadcast = null, lastHud = 0;
    if (qs.has('phone') && qs.get('room')) { let w = null; import('../../js/firebase.js').then((f) => { w = (x) => f.set(f.ref(f.db, `rooms/${qs.get('room')}/media/arena`), x).catch(() => {}); }); broadcast = new Broadcaster((x) => w?.(x)); }
    const send = (t, p) => setTimeout(() => sendAction(t, p), 0), hidden = broadcast ? () => document.body.classList.contains('show-me') : null;
    const runner = new Runner(root.querySelector('.tf-play'), { send, inputs: () => live.all, broadcast, hidden,
      // Phones with a direct line show your wobble and light up Flip.
      onFrame: (b, now) => { if (!broadcast && now - lastHud > 200) { lastHud = now; sendLive?.({ tf: Object.fromEntries(b.f.map((f) => [f.id, [Math.round(f.wob), f.lives, Math.round(f.flip), f.i]])) }); } } });
    if (broadcast) { const ev = runner.event.bind(runner); runner.event = (...e) => { ev(...e); runner.fight?.watch?.(...e); }; }
    tv = { root, runner }; window.__tfBoard = runner;
    const size = () => { const page = root.closest('.page'), pad = page ? parseFloat(getComputedStyle(page).paddingBottom) || 0 : 0; root.style.height = `${Math.max(240, innerHeight - (root.getBoundingClientRect().top + scrollY) - pad - 4)}px`; };
    size(); addEventListener('resize', size); setTimeout(size, 100);
    const m = root.querySelector('[data-m]'), show = () => { m.textContent = isMuted() ? '🔇' : '🔊'; }; show(); m.onclick = () => { setMuted(!isMuted()); unlock(); show(); };
    root.querySelector('[data-p]').onclick = () => send('game:pause');
  }
  tv.root.querySelector('[data-p]').hidden = s.phase !== 'play';
  tv.runner.update(s, players, true);
}

// ===================================================================================
// Thumb controls: a stick wherever the left thumb lands, and buttons under the right.
// ===================================================================================
function controls(box, onChange) {
  const B = [['g', 'Guard', '#4f7f9c'], ['p', 'Power', '#c0392b'], ['f', 'Flip', '#4a3a33'], ['c', 'Grab', '#6b5a8a'], ['a', 'Attack', '#d9772b'], ['s', 'Special', '#2f8f6b'], ['j', 'Jump', '#8a6a2f']], ORD = ['a', 'p', 's', 'j', 'g', 'c', 'f'];
  const place = { g: '1/1', p: '1/2', f: '1/3', c: '2/1', a: '2/2', s: '2/3', j: '3/2 / 4/4' };
  box.innerHTML = `<div class="tf-stick"><span>Move</span><div class="tf-knob"><i></i></div></div><div class="tf-btns">${B.map(([k, n, c]) => `<button type="button" data-b="${k}" class="${k === 'f' ? 'flip' : ''}" style="${k === 'f' ? '' : `--b:${c};`}grid-area:${place[k]};${k === 'j' ? 'border-radius:999px;height:78%' : ''}">${n}</button>`).join('')}</div>`;
  const inp = { x: 0, y: 0, h: '', n: [0, 0, 0, 0, 0, 0, 0] }, held = new Set(), area = box.querySelector('.tf-stick'), knob = box.querySelector('.tf-knob'); let tid = null, ox = 0, oy = 0;
  const emit = (now) => { inp.h = [...held].join(''); onChange({ ...inp, n: [...inp.n] }, now); };
  const down = (k) => { if (held.has(k)) return; held.add(k); inp.n[ORD.indexOf(k)]++; navigator.vibrate?.(8); emit(true); }, up = (k) => { if (held.delete(k)) emit(true); };
  area.addEventListener('pointerdown', (e) => { if (tid !== null) return; e.preventDefault(); unlock(); tid = e.pointerId; try { area.setPointerCapture(tid); } catch { /* fine */ } const r = area.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; knob.style.left = `${ox - r.left}px`; knob.style.top = `${oy - r.top}px`; knob.classList.add('on'); area.firstElementChild.style.display = 'none'; });
  area.addEventListener('pointermove', (e) => { if (e.pointerId !== tid) return; const R = 46; let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; const px = inp.x, py = inp.y; inp.x = Math.round((dx / R) * 100) / 100; inp.y = Math.round((dy / R) * 100) / 100; emit(Math.abs(px - inp.x) + Math.abs(py - inp.y) > 0.5); });
  const end = (e) => { if (e.pointerId !== tid) return; tid = null; inp.x = inp.y = 0; knob.classList.remove('on'); knob.firstElementChild.style.transform = ''; emit(true); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(n, end);
  // Buttons follow the finger, so a thumb can slide from Attack to Special without lifting.
  const btns = box.querySelector('.tf-btns'), touch = {};
  const at = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.tf-btns [data-b]')?.dataset.b || '';
  const set = (id, k) => { const o = touch[id]; if (o === k) return; if (o) { up(o); btns.querySelector(`[data-b="${o}"]`).classList.remove('dn'); } touch[id] = k; if (k) { down(k); btns.querySelector(`[data-b="${k}"]`).classList.add('dn'); } };
  btns.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); try { btns.setPointerCapture(e.pointerId); } catch { /* fine */ } set(e.pointerId, at(e)); });
  btns.addEventListener('pointermove', (e) => { if (e.pointerId in touch) { const k = at(e); if (k) set(e.pointerId, k); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) btns.addEventListener(n, (e) => { if (e.pointerId in touch) { set(e.pointerId, ''); delete touch[e.pointerId]; } });
  // Keyboard: arrows or WASD, then J attack, K power, L special, space jump, shift guard, U grab, I flip.
  const KEY = { j: 'a', k: 'p', l: 's', ' ': 'j', shift: 'g', u: 'c', i: 'f' }, dir = new Set();
  const kd = (e) => { const k = e.key.toLowerCase(); if (KEY[k]) { if (!e.repeat) down(KEY[k]); if (k === ' ') e.preventDefault(); } else mv(k, true); }, ku = (e) => { const k = e.key.toLowerCase(); if (KEY[k]) up(KEY[k]); else mv(k, false); };
  const mv = (k, on) => { const m = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' }[k]; if (!m) return; if (on) dir.add(m); else dir.delete(m); inp.x = (dir.has('r') ? 1 : 0) - (dir.has('l') ? 1 : 0); inp.y = (dir.has('d') ? 1 : 0) - (dir.has('u') ? 1 : 0); emit(true); };
  const away = () => { if (document.visibilityState === 'visible') return; held.clear(); dir.clear(); tid = null; inp.x = inp.y = 0; knob.classList.remove('on'); emit(true); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); document.addEventListener('visibilitychange', away);
  const flip = box.querySelector('.flip');
  return { inp, setFlip: (on) => flip.classList.toggle('go', on), stop: () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', away); } };
}
/** Sends the stick to the TV at most every 40ms, button presses right away. */
function pusher(setLive) { let at = 0, tm = 0; return (inp, now) => { clearTimeout(tm); const go = () => { at = performance.now(); setLive?.({ ...inp, t: Date.now() }); }; if (now || performance.now() - at > 40) go(); else tm = setTimeout(go, 40); }; }
function landscape() { try { const el = document.documentElement; if (!document.fullscreenElement && el.requestFullscreen && matchMedia('(pointer: coarse)').matches) el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch { /* not supported */ } }

// ===================================================================================
// Phones
// ===================================================================================
let phone = null;
export function renderPlayer(el, ctx) {
  if (SOLO_PAGE || ctx.peek) return renderFull(el, ctx);
  const { state: s, me, players, sendAction, setLive, onTvLive } = ctx;
  if (!phone || !el.contains(phone.root)) {
    phone?.pad?.stop(); phone?.off?.();
    el.innerHTML = '<div class="tf-phone"></div>'; const root = el.querySelector('.tf-phone'); root.addEventListener('pointerdown', landscape, { once: true }); phone = { root, key: '', stats: null };
    phone.off = onTvLive?.((m) => { const v = m?.tf?.[phone.me]; if (!v || !phone.pad) return; phone.pad.setFlip(v[2] >= 100); const t = root.querySelector('.tf-me'); if (t) t.innerHTML = `${v[0]}<small>${v[1] ? `${v[1]} ${v[1] === 1 ? 'life' : 'lives'} left` : 'wobble'}</small>`; });
  }
  phone.me = me;
  const fighting = ['intro', 'play'].includes(s.phase) && s.fighters?.some((f) => f.id === me), key = JSON.stringify([s.phase, fighting, s.round, s.mode, s.phase === 'fighters' ? [s.picks, s.team, showMoves] : s.phase === 'map' ? s.votes : '']);
  if (key === phone.key) return; phone.key = key;
  const root = phone.root, redraw = () => { phone.key = ''; renderPlayer(el, ctx); };
  // The pad stays put from the countdown into the fight, so a thumb already down keeps working.
  if (fighting && phone.pad && phone.round === s.round) return;
  phone.pad?.stop(); phone.pad = null;
  if (fighting) { phone.round = s.round; const f = s.fighters.find((q) => q.id === me); root.innerHTML = `<div class="tf-pad"></div><div class="tf-me">${esc(FIGHTERS[f.char].name)}</div><div class="tf-turn">Turn your phone sideways</div>`; phone.pad = controls(root.querySelector('.tf-pad'), pusher(setLive)); return; }
  if (s.phase === 'fighters' && s.picks[me]) root.innerHTML = pickHtml(s, me, false);
  else if (s.phase === 'map') root.innerHTML = mapHtml(s, players, me, false);
  else root.innerHTML = `<div class="tf-wait"><h2>${s.phase === 'menu' ? 'Table Flip' : s.phase === 'over' ? (s.result?.winner === me || (s.result?.team >= 0 && s.fighters.find((f) => f.id === me)?.team === s.result.team) ? 'You won!' : 'Good fight') : 'Fight’s on'}</h2><p>${s.phase === 'play' || s.phase === 'intro' ? 'You’re in the next one.' : 'Look at the TV.'}</p></div>`;
  paint(root); wire(root, sendAction, redraw, s, me);
}

/** Solo and nearby: the whole fight on this phone, with the controls on top of it. */
let full = null;
function renderFull(el, ctx) {
  const { state: s, me, players, sendAction, setLive } = ctx, near = !SOLO_PAGE;
  if (!full || !el.contains(full.root)) {
    full?.runner.destroy(); full?.pad.stop(); full?.off?.();
    el.innerHTML = '<div class="tf-full"><div class="tf-play" style="position:absolute;inset:0"></div><div class="tf-pad"></div><div class="tf-turn">Turn your phone sideways</div><div class="tf-corner"><button data-p aria-label="Pause and moves">⏸</button><button data-m aria-label="Sound"></button><button data-q aria-label="Leave">✕</button></div></div>';
    const root = el.querySelector('.tf-full'); root.addEventListener('pointerdown', landscape, { once: true });
    let host = null; if (near) try { host = window.parent !== window && window.parent.__tfBoard ? window.parent : null; } catch { host = null; }
    const inputs = {}, send = (t, p) => setTimeout(() => sendAction(t, p), 0), mirror = near && !host ? new Mirror(() => {}) : null, push = near ? pusher(setLive) : null;
    const pad = controls(root.querySelector('.tf-pad'), (inp, now) => { if (near) push(inp, now); else inputs[me] = inp; });
    const runner = new Runner(root.querySelector('.tf-play'), { send, inputs: () => inputs, me, small: true, mirror, source: host ? () => host.__tfBoard?.fight || null : null, onFrame: (b) => pad.setFlip((b.f.find((f) => f.id === full?.me)?.flip || 0) >= 100) });
    full = { root, runner, pad, me, off: null }; window.__tf = full;
    if (mirror) { let code = new URLSearchParams(location.search).get('code'); try { code ||= JSON.parse(localStorage.getItem('tt-room') || '{}').code; } catch { /* none */ } import('../../js/firebase.js').then((f) => { full.off = f.onValue(f.ref(f.db, `rooms/${(code || '').toUpperCase()}/media/arena`), (snap) => mirror.apply(snap.val())); }); }
    const m = root.querySelector('[data-m]'), show = () => { m.textContent = isMuted() ? '🔇' : '🔊'; }; show(); m.onclick = () => { setMuted(!isMuted()); unlock(); show(); };
    root.querySelector('[data-p]').onclick = () => send('game:pause');
    const q = root.querySelector('[data-q]'); let at = 0;
    q.onclick = () => { if (Date.now() - at > 2500) { at = Date.now(); q.textContent = 'Leave?'; setTimeout(() => { q.textContent = '✕'; }, 2500); return; } if (!near) { const b = document.querySelector('#quit'); b?.click(); b?.click(); } else if (host) { try { host.document.querySelector('#end')?.click(); host.document.querySelector('#end-yes')?.click(); } catch { /* fine */ } } else { localStorage.removeItem('tt-room'); location.replace('index.html'); } };
  }
  full.me = me; full.runner.me = me;
  const boss = !near || !!players.find((p) => p.id === me)?.isVip, play = s.phase === 'play';
  full.root.querySelector('.tf-pad').style.display = play || s.phase === 'intro' ? '' : 'none'; full.root.querySelector('.tf-turn').hidden = !play; full.root.querySelector('[data-p]').hidden = !play || !boss;
  full.runner.update(s, players, boss);
}

/** Robots added in the lobby: they tell the TV "drive me" and ready up by themselves. */
export function startBot({ level, setLive, send }) {
  let lv = level || 'medium', key = '';
  const say = () => { setLive?.({ bot: lv, t: Date.now() }); send?.('game:bot', { level: lv }); }; say();
  return { update(s) { const k = `${s?.phase}|${s?.round}`; if (k !== key) { key = k; if (['menu', 'fighters', 'map'].includes(s?.phase)) say(); } }, stop() {}, setLevel(v) { lv = v; say(); } };
}
