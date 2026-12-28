// Solo: play a game on one phone against bots, no TV and no internet room. The game's own engine
// runs right here, your phone view sits at the bottom, and the TV view (the table) is drawn in a
// frame above it (or opens full screen from a button, for games where your phone view already
// shows everything). Bots are robots, picked at random, and play at the difficulty you choose.
import { loadGame, escapeHtml, markPlayed } from './catalog.js';
import { morphable } from './morph.js';
import { hasHowTo, openHowTo } from './howto.js';
import { autoFullscreen, resetFullscreen, stopFullscreen } from './fullscreen.js';
import { spriteHtml, matchPerson, pickRobots, personName } from './people.js';
import { guardBack } from './nav-guard.js';

// Arcade (Tetris): just you, no robots, and a high-score table everyone shares.
const ARCADE = params_has('arcade');
function params_has(k) { return new URLSearchParams(location.search).has(k); }
let fb = null;
const firebase = () => (fb ||= import('./firebase.js').then(async (m) => { const user = await m.ensureUser(); return { ...m, uid: user.uid }; }));
async function topScores(gameId, n = 10) {
  const m = await firebase();
  const snap = await m.get(m.query(m.ref(m.db, `leaderboards/${gameId}`), m.orderByChild('score'), m.limitToLast(n)));
  const rows = [];
  snap.forEach((c) => { rows.push({ id: c.key, ...c.val() }); });
  return rows.sort((a, b) => b.score - a.score);
}
function boardHtml(rows, mark = '') {
  if (!rows.length) return '<p class="muted center">No scores yet. Be the first!</p>';
  return `<ol class="arcade-list">${rows.map((r, i) => `<li class="${r.id === mark ? 'me' : ''}"><span class="rk">${i + 1}</span>${spriteHtml(r.person, i === 0 ? 'cheering' : 'idle', 30)}<span class="nm">${escapeHtml(r.name)}</span><b>${Number(r.score).toLocaleString()}</b></li>`).join('')}</ol>`;
}

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const gameId = params.get('game') || '';
let motion = null;
import('./motion.js').then((m) => (motion = m)).catch(() => {});
import('./fling.js').then((m) => m.watchFling($('#app'))).catch(() => {});
guardBack(() => location.replace('index.html'));

const LEVELS = [['easy', 'Easy', 'Learning'], ['medium', 'Medium', 'A fair fight'], ['hard', 'Hard', 'Plays to win']];
const load = () => { try { return JSON.parse(localStorage.getItem('felt-solo') || '{}'); } catch { return {}; } };
const save = (o) => { try { localStorage.setItem('felt-solo', JSON.stringify(o)); } catch { /* private mode */ } };

let game;
main().catch((err) => {
  console.error(err);
  $('#app').innerHTML = `<div class="sheet center"><h2>Couldn't start that game</h2><p class="muted">${escapeHtml(err.message)}</p><a class="btn btn-primary" href="index.html">All games</a></div>`;
});

async function main() {
  game = await loadGame(gameId);
  document.title = `${game.config.name} · Felt`;
  const modes = modesOf(game.config);
  if (!modes.length) throw new Error(`${game.config.name} needs a TV to play.`);
  // Some games (Karts) run their own menu, solo or nearby included: straight in, no setup page.
  if (game.config.solo?.direct && !ARCADE) {
    const who = localStorage.getItem('tt-person') || '';
    return play({ name: personName(who) || localStorage.getItem('tt-realname') || 'You', person: who, robots: [], level: 'medium' });
  }
  const pick = ARCADE ? 'arcade' : params.get('mode');
  const chosen = pick ? modes.find((m) => m.id === pick) : modes.length === 1 ? modes[0] : null;
  if (!chosen) return showModes(modes);
  if (chosen.id === 'local' || (chosen.id === 'arcade' && !ARCADE)) return location.replace(chosen.href);
  showSetup();
}

/** The ways this game can be played on a phone. */
function modesOf(cfg) {
  const id = encodeURIComponent(cfg.id);
  return [
    cfg.solo?.arcade && { id: 'arcade', icon: cfg.solo.arcadeIcon || '🕹', title: cfg.solo.arcadeTitle || 'Arcade', text: cfg.solo.arcadeText || 'Just you. Go for the high score.', href: `solo.html?game=${id}&arcade=1` },
    cfg.solo && !cfg.solo.noBots && { id: 'solo', icon: cfg.solo.soloIcon || '🤖', title: cfg.solo.soloTitle || 'Solo vs robots', text: cfg.solo.soloText || 'You against robots, at the difficulty you pick.', href: `solo.html?game=${id}&mode=solo` },
    cfg.party && { id: 'local', icon: '👥', title: 'With someone nearby', text: 'They scan a code on your phone. No TV needed.', href: `host.html?game=${id}&phone=1` },
  ].filter(Boolean);
}

/** Pick how to play (only when there's more than one way). */
function showModes(modes) {
  const cfg = game.config;
  const saved = localStorage.getItem('tt-realname') || '';
  $('#app').innerHTML = `
    <div class="solo-setup">
      <a href="index.html" class="muted small">← All games</a>
      <h1>${escapeHtml(cfg.name)}</h1>
      <p class="muted">How do you want to play?</p>
      ${saved ? '' : `<div class="field"><label for="solo-name">Your name</label>
        <input id="solo-name" class="name-input" autocomplete="off" maxlength="16" autocapitalize="words" placeholder="Your name"></div>`}
      <div class="modes">${modes.map((m) => `<a class="mode-card" href="${m.href}" data-mode="${m.id}"><span class="mi">${m.icon}</span><span><b>${m.title}</b><small>${m.text}</small></span></a>`).join('')}</div>
      ${hasHowTo(cfg) ? '<button class="btn btn-ghost" data-howto style="width:100%;margin-top:.8rem">How to play</button>' : ''}
    </div>`;
  $('[data-howto]')?.addEventListener('click', () => openHowTo(cfg));
  document.querySelectorAll('.mode-card').forEach((a) => a.addEventListener('click', () => {
    const real = ($('#solo-name')?.value || '').trim().replace(/\s+/g, ' ');
    if (real) { const who = matchPerson(real); localStorage.setItem('tt-person', who); localStorage.setItem('tt-realname', personName(who) || real); }
  }));
}

// ---------------- Setup ----------------
function showSetup() {
  const cfg = game.config, saved = load();
  const TEAM = ARCADE && cfg.solo.arcadeBots;   // story mode with optional robot teammates (Tanks)
  const maxBots = cfg.solo.max - 1, minBots = TEAM ? 0 : Math.max(1, cfg.players.min - 1);
  let bots = Math.min(maxBots, Math.max(minBots, saved.bots?.[cfg.id] ?? (TEAM ? 0 : Math.min(maxBots, Math.max(minBots, (cfg.players.recommended || 2) - 1)))));
  let level = saved.level || 'medium';
  let robots = pickRobots(maxBots + 1);   // the order they'd join in; you see the first `bots` of them (minus yours)
  let person = localStorage.getItem('tt-person') || '';
  $('#app').innerHTML = `
    <div class="solo-setup">
      <a href="${modesOf(cfg).length > 1 ? `solo.html?game=${encodeURIComponent(cfg.id)}` : 'index.html'}" class="muted small">← ${modesOf(cfg).length > 1 ? 'Game modes' : 'All games'}</a>
      <h1>${escapeHtml(cfg.name)}${ARCADE ? `: ${escapeHtml(cfg.solo.arcadeTitle || 'Arcade')}` : ''}</h1>
      <p class="muted">${ARCADE ? escapeHtml(cfg.solo.arcadeText || 'Just you. Go for the high score.') : 'Just you and some robots, on this phone.'}</p>
      <div class="solo-cast ${ARCADE ? 'solo-cast-big' : ''}" id="cast"></div>
      <div class="field"><label for="solo-name">Your name</label>
        <input id="solo-name" class="name-input" autocomplete="off" maxlength="16" autocapitalize="words" placeholder="Your name" value="${escapeHtml(localStorage.getItem('tt-realname') || personName(person))}"></div>
      ${ARCADE && !TEAM ? '' : maxBots > minBots ? `<div class="field"><label>${TEAM ? 'Robot teammates' : 'Robots'}</label><div class="seg" id="solo-bots">${Array.from({ length: maxBots - minBots + 1 }, (_, k) => `<button type="button" data-n="${k + minBots}">${k + minBots}</button>`).join('')}</div></div>` : ''}
      ${TEAM ? `<div class="field" id="team-level"><label>Teammates' skill</label><div class="seg" id="level">${LEVELS.map(([v, t, sub]) => `<button type="button" data-v="${v}">${t}<small>${sub}</small></button>`).join('')}</div></div>` : ''}
      ${ARCADE ? '<div class="field"><label>High scores</label><div id="arcade-top"><p class="muted center">Loading…</p></div></div>' : `<div class="field"><label>Difficulty</label><div class="seg" id="level">${LEVELS.map(([v, t, sub]) => `<button type="button" data-v="${v}">${t}<small>${sub}</small></button>`).join('')}</div></div>`}
      <button class="btn btn-primary btn-big solo-go" id="go" style="width:100%">Start</button>
      ${hasHowTo(cfg) ? '<button class="btn btn-ghost" data-howto style="width:100%;margin-top:.6rem">How to play</button>' : ''}
    </div>`;
  const nameEl = $('#solo-name');
  const draw = () => {
    person = matchPerson(nameEl.value);
    const foes = robots.filter((r) => r.person !== person);   // if you're playing as a robot, it isn't also an opponent
    // Everyone fits on one row at the same height, however many robots there are, so nothing jumps.
    const w = Math.max(240, $('#cast').clientWidth || 340);
    const cell = ARCADE && !(TEAM && bots) ? 160 : Math.floor((w - 64) / (bots + 1));
    const sz = ARCADE && !(TEAM && bots) ? 120 : Math.min(84, Math.round(cell * 1.4));   // arcade: just you, so you can be big   // the pictures have empty space around them, so they can overlap a bit
    $('#cast').style.setProperty('--cell', `${Math.min(cell, 90)}px`);
    $('#cast').classList.toggle('solo-cast-big', ARCADE && !(TEAM && bots));
    $('#cast').innerHTML = `<figure>${spriteHtml(person, 'waving', sz) || `<div style="font-size:${sz * 0.6}px">🙂</div>`}<figcaption>${escapeHtml(personName(person) || nameEl.value.trim() || 'You')}</figcaption></figure>
      <span class="vs">vs</span>${foes.slice(0, bots).map((r) => `<figure>${spriteHtml(r.person, 'idle', sz)}<figcaption>${r.name}</figcaption></figure>`).join('')}`;
    document.querySelectorAll('#solo-bots button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.n === bots)));
    if (ARCADE && !(TEAM && bots)) { $('#cast').innerHTML = $('#cast').innerHTML.replace(/<span class="vs">vs<\/span>[\s\S]*$/, ''); }
    else if (TEAM) $('#cast').innerHTML = $('#cast').innerHTML.replace('<span class="vs">vs</span>', '<span class="vs">+</span>');
    if ($('#team-level')) $('#team-level').hidden = !bots;
    document.querySelectorAll('#level button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === level)));
    motion?.scan($('#cast'));
  };
  nameEl.addEventListener('input', draw);
  $('#solo-bots')?.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { bots = +b.dataset.n; draw(); } });
  $('#level')?.addEventListener('click', (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) { level = v; draw(); } });
  $('[data-howto]')?.addEventListener('click', () => openHowTo(cfg));
  draw();
  if (ARCADE) topScores(cfg.id, 5).then((rows) => { $('#arcade-top') && ($('#arcade-top').innerHTML = boardHtml(rows)); })
    .catch(() => { $('#arcade-top') && ($('#arcade-top').innerHTML = '<p class="muted center">High scores need the internet.</p>'); });
  $('#go').onclick = () => {
    const real = nameEl.value.trim().replace(/\s+/g, ' ');
    person = matchPerson(real);
    if (real) { localStorage.setItem('tt-person', person); localStorage.setItem('tt-realname', personName(person) || real); }
    const s = load();
    save({ ...s, level, bots: { ...(s.bots || {}), [cfg.id]: bots } });
    const name = personName(person) || (real ? real.replace(/\b\p{L}/gu, (c) => c.toUpperCase()) : 'You');
    play({ name, person, robots: ARCADE && !TEAM ? [] : robots.filter((r) => r.person !== person).slice(0, bots), level });
  };
}

// ---------------- Playing ----------------
const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const pace = params.has('fast') ? { easy: [5, 10], medium: [5, 10], hard: [5, 10] } : { easy: [900, 1500], medium: [700, 1200], hard: [550, 950] };   // ?fast=1 for tests

function play({ name, person, robots, level }) {
  markPlayed(gameId);
  const cfg = game.config;
  const players = [
    { id: 'me', name, person, isVip: true, connected: true, joinedAt: 1 },
    ...robots.map((r, i) => ({ id: `bot${i + 1}`, name: r.name, person: r.person, isVip: false, connected: true, joinedAt: i + 2, bot: true })),
  ];
  const bots = players.filter((p) => p.bot);
  const media = {};
  let ver = 0, queued = false, state = {};
  const engine = new game.Engine({
    getPlayers: () => players,
    sync: () => { ver++; schedule(); },
    putMedia: (id, data) => { media[id] = data; },
  });
  const act = (from, type, payload = {}) => {
    try {
      engine.processAction(type, payload || {}, { playerId: from, isBoard: from === 'board', isVip: from === 'me', timestamp: Date.now() });
    } catch (err) { console.error('[engine]', err); }
  };
  // Like the real thing, actions arrive a moment later rather than in the middle of drawing.
  const mine = (type, payload) => setTimeout(() => act('me', type, payload), 0);
  const fromTable = (type, payload) => setTimeout(() => act('board', type, payload), 0);

  // Live boards (Tetris): straight to the table without going through the game.
  const live = {};
  let liveCb = null;
  const pushLive = () => liveCb?.({ ...live });
  const onLive = (cb) => { liveCb = cb; };

  const table = cfg.solo.table || 'top';
  $('#app').innerHTML = `
    <div class="solo-bar"><button id="quit" aria-label="Quit">✕</button><span class="grow">${escapeHtml(cfg.name)}</span>
      ${table === 'button' ? '<button id="see-table">📺 Table</button>' : ''}
      ${hasHowTo(cfg) ? '<button data-howto aria-label="How to play">?</button>' : ''}</div>
    ${table === 'none' ? '' : `<div class="solo-table" id="table" ${table === 'button' ? 'style="display:none"' : ''}>
      <button class="grow-btn" id="grow">⤢ Bigger</button></div>`}
    ${ARCADE ? '<div class="arcade-end" id="arcade-end" hidden></div>' : ''}
    <div class="solo-diff" id="solo-diff" hidden><span>Robots</span><div class="seg">${LEVELS.map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</div></div>
    <div id="controller" class="controller"></div>`;
  $('[data-howto]')?.addEventListener('click', () => openHowTo(cfg));
  // Playing: no title bar, just two small buttons in the corner, and the phone goes full screen on the first tap.
  document.body.classList.add('solo-full');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#000000');
  autoFullscreen(); resetFullscreen();
  $('#solo-diff').addEventListener('click', (e) => {
    const v = e.target.closest('[data-v]')?.dataset.v;
    if (!v || v === level) return;
    level = v;
    handles.forEach((h) => h.setLevel?.(v));
    const saved = load(); save({ ...saved, level: v });
    schedule();
  });
  let quitAsk = 0;
  $('#quit').onclick = (e) => {
    if (Date.now() - quitAsk < 2500) { stop(); stopFullscreen(); location.replace('index.html'); return; }
    quitAsk = Date.now(); e.target.textContent = 'Tap again to quit';
    setTimeout(() => { if ($('#quit')) $('#quit').textContent = '✕'; }, 2500);
  };

  // The table: the game's TV view in a frame, laid out as if on a TV and shrunk to fit.
  const box = $('#table');
  let frame = null, tableReady = null;
  const ensureTable = () => {
    if (tableReady) return tableReady;
    frame = document.createElement('iframe');
    frame.title = 'Table';
    frame.src = 'solo-table.html';
    box.prepend(frame);
    tableReady = new Promise((res) => frame.addEventListener('load', res, { once: true }))
      .then(() => frame.contentWindow.__soloTable.load(cfg.id))
      .then(() => { size(); schedule(); });
    return tableReady;
  };
  const [TW, TH] = cfg.solo.tv || [1180, 680];
  function size() {
    if (!frame) return;
    const big = document.body.classList.contains('table-big');
    if (!big) {
      const s = box.clientWidth / TW;
      Object.assign(frame.style, { width: `${TW}px`, height: `${TH}px`, transform: `scale(${s})` });
      box.style.height = `${Math.round(TH * s)}px`;
      return;
    }
    // Full screen: sideways on a phone held upright, so the table gets the long side.
    const W = innerWidth, H = innerHeight, upright = H > W;
    const long = Math.max(W, H), short = Math.min(W, H);
    const vw = 1280, vh = Math.round(1280 * short / long), s = long / vw;
    box.style.height = '';
    Object.assign(frame.style, { width: `${vw}px`, height: `${vh}px`, transform: upright ? `translate(${W}px,0) rotate(90deg) scale(${s})` : `scale(${s})` });
  }
  addEventListener('resize', size);
  const setBig = (big) => {
    document.body.classList.toggle('table-big', big);
    if (table === 'button') box.style.display = big ? '' : 'none';
    $('#grow').textContent = big ? (table === 'button' ? '✕ Close table' : '⤡ Smaller') : '⤢ Bigger';
    ensureTable().then(size);
    size();
  };
  if ($('#grow')) $('#grow').onclick = () => setBig(!document.body.classList.contains('table-big'));
  $('#see-table')?.addEventListener('click', () => setBig(true));
  if (table === 'top') ensureTable();

  // Drawing, at most once a frame.
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }
  function draw() {
    state = clone(engine.state);
    const el = $('#controller');
    if (!el) return;
    // Between games: change how hard the robots are for the next one.
    const diff = $('#solo-diff');
    if (ARCADE) arcadeEnd(state);
    if (diff) {
      diff.hidden = ARCADE || state.phase !== 'over';
      diff.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === level)));
    }
    morphable(el);
    game.renderPlayer(el, {
      state, priv: clone(engine.private.me) || {}, me: 'me', players, sendAction: mine, media,
      setLive: (d) => { live.me = d; pushLive(); },
      peek: () => live,   // the robots' boards, for games that show them on your phone (Tetris)
    });
    motion?.scan(el, { state, me: 'me' });
    if (frame?.contentWindow?.__soloTable && (table !== 'button' || document.body.classList.contains('table-big'))) {
      try { frame.contentWindow.__soloTable.render({ state: clone(engine.state), players, sendAction: fromTable, media, onLive }); } catch (err) { console.error('[table]', err); }
    }
    think();
    for (const h of handles) h.update(state);
  }

  // ---- Arcade: save the score when you top out, then show where it landed ----
  let savedRound = -1;
  function arcadeEnd(st) {
    const box = $('#arcade-end');
    if (!box) return;
    if (st.phase !== 'over') { box.hidden = true; return; }
    if (savedRound === st.round) return;
    savedRound = st.round;
    const b = st.boards?.me || {};
    box.hidden = false;
    box.innerHTML = '<p class="muted center">Saving your score…</p>';
    firebase().then(async (m) => {
      const entry = { uid: m.uid, name: name.slice(0, 16), person: (person || '').slice(0, 16), score: b.score || 0, lines: b.lines || 0, level: b.level || 1, at: m.serverTimestamp() };
      const r = m.push(m.ref(m.db, `leaderboards/${cfg.id}`));
      await m.set(r, entry);
      const rows = await topScores(cfg.id);
      const rank = rows.findIndex((x) => x.id === r.key);
      box.innerHTML = `<h3>${rank === 0 ? '🏆 New high score!' : rank > 0 ? `You made the board: #${rank + 1}` : `${(b.score || 0).toLocaleString()} points`}</h3>${boardHtml(rows, r.key)}`;
      if (rank === 0) motion?.fx?.confetti?.(box);
    }).catch(() => { box.innerHTML = `<p class="muted center">${(b.score || 0).toLocaleString()} points. Couldn't save it (no internet?).</p>`; });
  }

  // ---- Bots ----
  // Turn-based games give a move (or nothing) for a bot; we wait a human-ish moment, check the
  // move still stands, and play it. Real-time games (Tetris) run their own bot loop.
  const timers = {}, stuck = {};
  const ctxFor = (b) => ({ state: clone(engine.state), priv: clone(engine.private[b.id]) || {}, me: b.id, players, level });
  function think() {
    if (!game.soloMove) return;
    for (const b of bots) {
      if (timers[b.id] || stuck[b.id] === ver) continue;
      let mv;
      try { mv = game.soloMove(ctxFor(b)); } catch (err) { console.error('[bot]', err); continue; }
      if (!mv) continue;
      const [lo, hi] = (!params.has('fast') && cfg.solo.pace) || pace[level] || pace.medium;   // some games want bots slower, to follow along
      const wait = params.has('fast') ? lo : mv[2] ?? lo + Math.random() * (hi - lo);
      timers[b.id] = setTimeout(() => {
        timers[b.id] = 0;
        let now;
        try { now = game.soloMove(ctxFor(b)); } catch (err) { console.error('[bot]', err); }
        if (now) {
          const before = ver;
          act(b.id, now[0], now[1]);
          if (ver === before) stuck[b.id] = ver;   // the game said no: don't try again until something changes
        }
        think();
      }, wait);
    }
  }
  const handles = game.startBot ? bots.map((b) => game.startBot({
    me: b.id, level,
    send: (type, payload) => setTimeout(() => act(b.id, type, payload), 0),
    setLive: (d) => { live[b.id] = d; pushLive(); },
  })) : [];

  function stop() {
    for (const t of Object.values(timers)) clearTimeout(t);
    handles.forEach((h) => h.stop());
    try { engine.destroy(); } catch { /* fine */ }
  }

  engine.onInit();
  players.forEach((p) => engine.onPlayerJoin(p.id, p.name, false));
  engine.onGameStart();
  engine.sync();
  window.__solo = { engine, players, act };   // handy for testing
}
