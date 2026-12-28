// Host (TV) page: creates a room, shows the code + QR, runs the game engine.
import {
  db, ref, get, set, update, remove, onValue, onChildAdded, onDisconnect, serverTimestamp,
  ensureUser, warnIfNotConfigured,
} from './firebase.js';
import { buildRoster, seatToReclaim } from './roster.js';
import { morphable } from './morph.js';
import { guardBack } from './nav-guard.js';
import { keepAwake } from './wake.js';
import { loadCatalog, loadGame, escapeHtml, markPlayed, recentFirst } from './catalog.js';
import { hasHowTo, openHowTo } from './howto.js';
import { groupApproved } from './suggestions.js';
import { spriteHtml, castHtml, pickRobots } from './people.js';
import { startTvFocus } from './tv-focus.js';
import { startTvKeys } from './tv-keys.js';

const $ = (s) => document.querySelector(s);
startTvKeys();
startTvFocus();   // the remote's focus always lands on the yellow button
// Animations load on the side: if they ever fail, the games still work, just without the bounce.
let motion = null;
const motionReady = import('./motion.js').then((m) => (motion = m)).catch((err) => console.warn('[motion] off:', err.message));
const params = new URLSearchParams(location.search);
const PHONE = params.has('phone');   // hosting from a phone: no TV, the host plays on this same phone
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels = no accidental words

main().catch((err) => {
  console.error(err);
  $('#app').innerHTML = `<div class="sheet"><h2>Couldn't set up the room</h2><p>${escapeHtml(err.message)}</p><a class="btn btn-primary" href="index.html">Back to games</a></div>`;
});

/**
 * TV remotes: put the cursor on the yellow (main) button so pressing OK does the obvious thing.
 * Leaves it alone if someone has already moved to another button on the screen.
 */
async function main() {
  if (warnIfNotConfigured()) return;
  const user = await ensureUser();

  let code = (params.get('room') || '').toUpperCase();
  let gameId = params.get('game');
  let resume = null;

  if (code) {
    const meta = (await get(ref(db, `rooms/${code}/meta`))).val();
    if (meta && meta.hostUid === user.uid && meta.status !== 'closed') {
      const [stateSnap, secretSnap, privateSnap] = await Promise.all(
        ['state', 'secret', 'private'].map((k) => get(ref(db, `rooms/${code}/${k}`)).then((x) => x.val())));
      resume = {
        meta,
        state: stateSnap ? JSON.parse(stateSnap.json) : null,
        secret: secretSnap ? JSON.parse(secretSnap.json) : {},
        private: Object.fromEntries(Object.entries(privateSnap || {}).map(([id, v]) => [id, JSON.parse(v.json)])),
      };
      gameId = meta.gameId;
    } else {
      code = '';
    }
  }

  if (!gameId) return showPicker();

  const game = await loadGame(gameId);
  markPlayed(gameId);
  if (!resume) {
    code = await createRoom(gameId, user.uid);
    history.replaceState(history.state, '', `?room=${code}${PHONE ? '&phone=1' : ''}`);
    if (PHONE) await update(ref(db, `rooms/${code}/meta`), { phoneHost: true });   // phones show each other's boards
  }
  runRoom({ code, game, user, resume });
}

async function showPicker() {
  const games = (await loadCatalog()).filter((g) => !g.soloOnly);
  $('#app').innerHTML = `
    <div class="picker">
      <h1>What are we playing?</h1>
      <p class="lede" style="margin-left:0">This screen becomes the game board. Players join on their phones.</p>
      <div id="flow"></div>
    </div>`;
  const { coverFlow } = await import('./coverflow.js');
  coverFlow($('#flow'), recentFirst(games), { start: 0, onChoose: (g) => { location.href = `host.html?game=${encodeURIComponent(g.id)}`; } });
}

async function createRoom(gameId, hostUid) {
  for (let attempt = 0; attempt < 15; attempt++) {
    const code = Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');
    try {
      // Security rules only allow writing meta if the room doesn't exist yet (or is ours).
      const existing = (await get(ref(db, `rooms/${code}/meta`))).val();
      if (existing && existing.hostUid !== hostUid) {
        // An abandoned room from yesterday or earlier can be cleared out and its code reused.
        if (!(existing.createdAt < Date.now() - 25 * 60 * 60 * 1000)) continue;
        await remove(ref(db, `rooms/${code}`));
      }
      await set(ref(db, `rooms/${code}/meta`), {
        gameId, hostUid, status: 'lobby', hostConnected: true, createdAt: serverTimestamp(),
      });
      try {
        const cleanup = await import('./cleanup.js');
        await cleanup.indexRoom(code);
        cleanup.cleanOldRooms();   // tidy up yesterday's rooms in the background
      } catch (err) { console.warn('[cleanup]', err.message); }
      return code;
    } catch (err) {
      console.warn('Room code taken, retrying', code, err.message);
    }
  }
  throw new Error('Could not create a room. Check your Firebase rules are deployed.');
}

function runRoom({ code, game, user, resume }) {
  const roomPath = `rooms/${code}`;
  let status = resume?.meta.status || 'lobby';
  let players = [];

  // Only write what changed: secret/private data can be sizable.
  const lastWritten = {};
  const writeIfChanged = (path, value) => {
    const json = JSON.stringify(value ?? null);
    if (lastWritten[path] === json) return;
    lastWritten[path] = json;
    set(ref(db, `${roomPath}/${path}`), value == null ? null : { json, at: Date.now() });
  };
  // Phones' fast-lane updates (see setLive in play.js). One listener, shared by whoever asks.
  // Phones with a direct WebRTC line (see rtc.js) send here instead; those win over Firebase.
  let liveCb = null, liveOn = false, fbLive = {}, tvRtc = null;
  // And the other way: the TV can stream to every phone with a direct line (Felt Karts' follow cam).
  // Returns how many phones it reached; the rest need another way (Firebase media).
  const sendLive = (data) => tvRtc?.broadcast(data) || 0;
  const rtcLive = {};
  const emitLive = () => {
    const all = {};
    for (const [uid, v] of Object.entries(fbLive)) all[aliases[uid] || uid] = v;
    // A direct line can go quiet without saying so (busy Wi-Fi), while the phone keeps writing to
    // Firebase too: whichever copy the phone stamped later wins, so a tank never sticks on old input.
    for (const [uid, v] of Object.entries(rtcLive)) {
      const k = aliases[uid] || uid, fb = all[k];
      if (!fb || !(fb.t > 0) || !(v?.t > 0) || v.t >= fb.t) all[k] = v;
    }
    liveCb?.(all);
  };
  const onLive = (cb) => {
    liveCb = cb;
    if (!liveOn) {
      liveOn = true;
      onValue(ref(db, `${roomPath}/live`), (snap) => { fbLive = snap.val() || {}; emitLive(); });
      if (!PHONE && !params.has('nortc')) {
        import('./rtc.js').then((m) => { tvRtc = m.tvLink(roomPath, (uid, data) => {
          if (data === null) delete rtcLive[uid]; else rtcLive[uid] = data;
          emitLive();
        }); }).catch((err) => console.warn('[rtc] off:', err.message));
      }
    }
  };
  const mediaCache = {};
  const media = (id) => {
    if (id in mediaCache) return mediaCache[id];
    mediaCache[id] = null;
    get(ref(db, `${roomPath}/media/${id}`)).then((snap) => { mediaCache[id] = snap.val(); render(); });
    return null;
  };

  const engine = new game.Engine({
    getPlayers: () => players,
    sync: (state, secret, priv) => {
      writeIfChanged('state', state);
      writeIfChanged('secret', secret && Object.keys(secret).length ? secret : null);
      for (const [id, data] of Object.entries(priv || {})) writeIfChanged(`private/${id}`, data);
      render();
    },
    putMedia: (id, data) => {
      mediaCache[id] = data;
      set(ref(db, `${roomPath}/media/${id}`), data);
    },
  });

  // Approved player suggestions (extra prompts, words, …) stay up to date while the room is open.
  onValue(ref(db, `content/${game.config.id}`), (snap) => { engine.extras = groupApproved(snap.val()); }, () => {});

  if (resume?.state) {
    engine.secret = resume.secret || {};
    engine.private = resume.private || {};
    engine.state = resume.state;
    engine.hasStarted = status === 'playing';
    // Games with timers set them up again after the host screen reloads.
    if (engine.hasStarted) setTimeout(() => safely(() => engine.onResume?.()), 0);
  } else {
    engine.onInit();
    engine.sync();
  }

  // Let phones know if the host screen drops.
  // Firebase marks us offline when the connection drops (an iPad going to sleep, Wi-Fi blips),
  // so every time it comes back we say we're here again and re-arm the offline marker.
  const hostConnRef = ref(db, `${roomPath}/meta/hostConnected`);
  const announce = () => { onDisconnect(hostConnRef).set(false); set(hostConnRef, true).catch(() => {}); };
  announce();
  onValue(ref(db, '.info/connected'), (snap) => { if (snap.val() === true) announce(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') announce(); });

  // Players joining / leaving (and coming back: see roster.js)
  let firstSnapshot = true;
  let rawPlayers = {}, aliases = {};
  const applyRoster = () => {
    // Someone new with the same name as a player who dropped out takes their seat back.
    for (const uid of Object.keys(rawPlayers)) {
      if (players.some((p) => p.id === uid) || aliases[uid]) continue;
      const seat = seatToReclaim(rawPlayers, aliases, uid, players);
      if (!seat) continue;
      if (status === 'lobby') { remove(ref(db, `${roomPath}/players/${seat.id}`)); continue; }   // before the game: just drop the old entry
      aliases = { ...aliases, [uid]: seat.id };
      set(ref(db, `${roomPath}/aliases/${uid}`), seat.id);
    }
    const next = buildRoster(rawPlayers, aliases);
    const prevIds = new Set(players.map((p) => p.id));
    const nextIds = new Set(next.map((p) => p.id));
    const joined = next.filter((p) => !prevIds.has(p.id));
    const left = players.filter((p) => !nextIds.has(p.id));
    players = next;

    if (!(firstSnapshot && resume?.state)) {
      joined.forEach((p) => safely(() => engine.onPlayerJoin(p.id, p.name, engine.hasStarted)));
      left.forEach((p) => safely(() => engine.onPlayerLeave(p.id)));
    }
    firstSnapshot = false;
    render();
  };
  onValue(ref(db, `${roomPath}/aliases`), (snap) => { aliases = snap.val() || {}; applyRoster(); });
  onValue(ref(db, `${roomPath}/players`), (snap) => { rawPlayers = snap.val() || {}; applyRoster(); });

  // Actions from phones: process, then delete from the queue.
  onChildAdded(ref(db, `${roomPath}/actions`), (snap) => {
    const a = snap.val();
    remove(snap.ref);
    const pid = aliases[a.uid] || a.uid;   // a rejoined phone acts as its old seat
    const player = players.find((p) => p.id === pid);
    if (!player || typeof a.type !== 'string') return;
    safely(() => engine.processAction(a.type, a.payload || {}, {
      playerId: pid, isBoard: false, isVip: !!player.isVip, timestamp: a.ts || Date.now(),
    }));
  });

  const boardSendAction = (type, payload = {}) =>
    safely(() => engine.processAction(type, payload, { playerId: 'board', isBoard: true, isVip: false, timestamp: Date.now() }));

  const joinUrl = new URL(`play.html?code=${code}`, location.href).href;
  const shortJoinUrl = new URL('play.html', location.href).href.replace(/^https?:\/\//, '');

  $('#app').innerHTML = `
    <section id="lobby" class="lobby" hidden>
      <div class="lobby-join">
        <p class="how">On your phone, go to</p>
        <p class="join-url">${escapeHtml(shortJoinUrl)}</p>
        <div class="code-tiles" aria-label="Room code ${code}">${code.split('').map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="qr-wrap"><canvas id="qr" width="180" height="180"></canvas><span class="muted small">or scan to join</span></div>
      </div>
      <div class="lobby-side">
        <h1>${escapeHtml(game.config.name)}</h1>
        <p class="muted">${escapeHtml(game.config.subtitle || '')}</p>
        ${hasHowTo(game.config) ? '<button class="btn btn-ghost howto-btn" data-howto>How to play</button>' : ''}
        <h3>At the table <span id="count" class="muted"></span></h3>
        <ul id="player-list" class="player-list"></ul>
        <button id="start" class="btn btn-primary btn-big">Start the game</button>
        <button id="change-game" class="btn btn-ghost">Pick a different game</button>
        <div class="bot-tools">
          <button id="add-bot" class="btn btn-ghost">Add a robot</button>
          <button id="clear-bots" class="btn btn-ghost" hidden>Remove robots</button></div>
        <p id="start-hint" class="muted small" style="margin-top:.75rem"></p>
      </div>
    </section>
    <section id="game" hidden>
      <div class="game-bar">
        <span>${escapeHtml(game.config.name)} · room <strong>${code}</strong></span>
        <span id="awake" hidden></span><button class="btn btn-ghost" data-refresh>↻ Refresh</button>
        ${hasHowTo(game.config) ? '<button class="btn btn-ghost" data-howto>How to play</button>' : ''}
        <button id="end" class="btn btn-ghost">End game</button>
      </div>
      <div id="board"></div>
      <div id="cast" class="cast"></div>
    </section>`;

  drawQr($('#qr'), joinUrl);
  let codeShown = false;
  motionReady.then(() => render());

  $('#start').onclick = async () => {
    status = 'playing';
    await update(ref(db, `${roomPath}/meta`), { status: 'playing' });
    safely(() => engine.onGameStart());
    render();
    if (PHONE) document.body.classList.add('show-me');
  };
  // End game: ask on the page itself (TV apps handle pop-up dialogs badly), then go back to picking a game.
  $('#end').onclick = () => {
    if (document.querySelector('.end-ask')) return;
    const ask = document.createElement('div');
    ask.className = 'end-ask';
    ask.innerHTML = `<div class="end-card"><h2>End this game?</h2>
      <p class="muted">Pick another game, or start ${game.config.name} over with more people. Everyone stays in room ${code}, no new code to type.</p>
      <div class="row-center"><button class="btn btn-ghost" id="end-no">Keep playing</button><button class="btn btn-primary" id="end-switch">Pick another game</button><button class="btn btn-ghost" id="end-add">Add players</button><button class="btn btn-ghost" id="end-yes">End for everyone</button></div></div>`;
    document.body.appendChild(ask);
    ask.querySelector('#end-no').onclick = () => ask.remove();
    ask.querySelector('#end-switch').onclick = () => { ask.remove(); pickNext(); };
    // Same game, back to its lobby: everyone stays, new people scan the code, then start again.
    ask.querySelector('#end-add').onclick = () => { ask.remove(); switchTo(game.config.id); };
    ask.querySelector('#end-yes').onclick = async () => {
      engine.destroy();
      await update(ref(db, `${roomPath}/meta`), { status: 'closed' }).catch(() => {});
      location.replace('index.html#games');
    };
    ask.querySelector('#end-switch').focus();
  };
  $('#change-game').onclick = () => pickNext();

  // Same room, different game: everyone who joined stays in, their phones switch over by themselves.
  async function pickNext() {
    if (document.querySelector('.end-ask')) return;
    const ask = document.createElement('div');
    ask.className = 'end-ask pick-next';
    ask.innerHTML = `<div class="end-card pick-card"><h2>Pick the next game</h2><p class="muted">Everyone stays in room ${code}.</p>
      <div id="next-flow"></div><button class="btn btn-ghost" id="next-no">Never mind</button></div>`;
    document.body.appendChild(ask);
    ask.querySelector('#next-no').onclick = () => ask.remove();
    const games = recentFirst((await loadCatalog()).filter((g) => g.id !== game.config.id && !g.soloOnly));
    const { coverFlow } = await import('./coverflow.js');
    coverFlow(ask.querySelector('#next-flow'), games, { start: 0, autoFocus: true, onChoose: (g) => switchTo(g.id) });
  }
  async function switchTo(nextId) {
    try { engine.destroy(); } catch { /* fine */ }
    // Test robots leave (their hidden phones go away with this page).
    for (const p of players) if (botHolder.querySelector(`[data-bot="${CSS.escape(p.name)}"]`)) await remove(ref(db, `${roomPath}/players/${p.id}`)).catch(() => {});
    await Promise.all(['state', 'secret', 'private', 'actions', 'media', 'aliases'].map((k) => remove(ref(db, `${roomPath}/${k}`)).catch(() => {})));
    markPlayed(nextId);
    await update(ref(db, `${roomPath}/meta`), { gameId: nextId, status: 'lobby' });
    location.replace(`host.html?room=${code}${PHONE ? '&phone=1' : ''}`);
  }
  // Back (phone, tablet or TV remote) asks before ending instead of leaving; Back again keeps playing.
  guardBack((rearm) => {
    rearm();
    const open = document.querySelector('.end-ask');
    if (open) open.remove(); else $('#end').click();
  });
  keepAwake($('#awake'));   // hosting on a computer or tablet: don't let the screen sleep mid-game
  // Test bots: hidden phones that join and tap around, so one person can try any game.
  let botHolder = document.querySelector('#bots');
  if (!botHolder) { botHolder = document.createElement('div'); botHolder.id = 'bots'; document.body.appendChild(botHolder); }
  $('#add-bot').onclick = () => {
    const taken = [...players.map((p) => p.name), ...[...botHolder.querySelectorAll('[data-bot]')].map((f) => f.dataset.bot)];
    const used = players.map((p) => p.person);   // someone playing as a robot: don't add that robot again
    const bot = pickRobots(20, taken).find((r) => !used.includes(r.person));
    if (!bot || players.length >= game.config.players.max) return;
    const name = bot.name;
    const f = document.createElement('iframe');
    f.dataset.bot = name;
    f.title = name;
    let level = 'medium';
    try { level = JSON.parse(localStorage.getItem('felt-solo') || '{}').level || 'medium'; } catch { /* default */ }
    f.src = `play.html?bot=1&code=${code}&name=${encodeURIComponent(name)}&person=${bot.person}&level=${level}`;
    botHolder.appendChild(f);
  };
  $('#clear-bots').onclick = () => {
    for (const p of players) if (botHolder.querySelector(`[data-bot="${p.name}"]`)) remove(ref(db, `${roomPath}/players/${p.id}`));
    botHolder.innerHTML = '';
  };
  if (PHONE) startPhoneHost(code, status !== 'lobby');
  document.querySelectorAll('[data-howto]').forEach((b) => (b.onclick = () => openHowTo(game.config, { tv: true })));
  $('#player-list').onclick = (e) => {
    const id = e.target.closest('[data-kick]')?.dataset.kick;
    if (id) remove(ref(db, `${roomPath}/players/${id}`));
  };

  function render() {
    const lobby = $('#lobby');
    if (!lobby) return;
    lobby.hidden = status !== 'lobby';
    document.body.classList.toggle('in-game', status !== 'lobby');
    $('#game').hidden = status === 'lobby';

    if (status === 'lobby') {
      const { min, max } = game.config.players;
      $('#count').textContent = `(${players.length}/${max})`;
      $('#player-list').innerHTML = players.length
        ? players.map((p) => `
            <li class="${p.connected ? '' : 'offline'}">
              ${spriteHtml(p.person, 'idle', 56)}<span>${escapeHtml(p.name)}</span>${p.isVip ? '<span class="vip">VIP</span>' : ''}
              <button class="link" data-kick="${p.id}" aria-label="Remove ${escapeHtml(p.name)}">✕</button>
            </li>`).join('')
        : '<li class="waiting">Nobody yet. Scan the code to join.</li>';
      $('#clear-bots').hidden = !botHolder.children.length;
      $('#add-bot').disabled = players.length >= max;
      // Some games can't split evenly into teams at certain sizes (config players.not).
      const odd = (game.config.players.not || []).includes(players.length);
      const enough = players.length >= min && !odd;
      $('#start').disabled = !enough;
      $('#start-hint').textContent = enough ? '' : odd
        ? (game.config.players.notHint || `${game.config.name} can't be played with ${players.length} players.`)
        : `${game.config.name} needs at least ${min} player${min > 1 ? 's' : ''}.`;
      if (motion) {
        if (!codeShown) { codeShown = true; motion.roomCode($('.code-tiles')); }
        motion.scan($('#player-list'));
        motion.breathe($('#start'), enough);
      }
    } else {
      motion?.breathe($('#start'), false);
      game.renderBoard(morphable($('#board')), { state: engine.state, players, sendAction: boardSendAction, media, onLive, sendLive });
      motion?.scan($('#board'), { state: engine.state });
      const cast = game.config.cast === false ? '' : castHtml(players, engine.state);
      if ($('#cast').dataset.html !== cast) { $('#cast').innerHTML = cast; $('#cast').dataset.html = cast; motion?.scan($('#cast')); }
      // A new phase or round is a new screen: the picture may grow back to fit it.
      // Games whose screens change size a lot between phases keep one zoom for the whole game
      // (it only ever shrinks), so the TV doesn't keep zooming in and out (config steadyZoom).
      const phaseKey = game.config.steadyZoom ? String(engine.state?.phase === 'over') : `${engine.state?.phase}|${engine.state?.round ?? ''}`;
      if (phaseKey !== lastPhaseKey) { lastPhaseKey = phaseKey; fitMayGrow = true; fitToScreen(); }
      // Fast games whose screen never changes size mid-round skip the re-measuring (config steadyLayout).
      else if (!game.config.steadyLayout) fitToScreen();
    }
  }
  render();
}

/**
 * Hosting from a phone (no TV): this page runs the game, and your own controller fills the screen
 * once the game starts. Before that you see the room code and QR so someone nearby can join.
 */
function startPhoneHost(code, playing) {
  document.body.classList.add('phone-host');
  $('#add-bot').textContent = 'Add a robot';
  $('#clear-bots').textContent = 'Remove robots';
  $('.lobby-join .how').textContent = 'Have them scan this, or type the code on their phone';
  const wrap = document.createElement('div');
  wrap.id = 'me-wrap';
  wrap.innerHTML = `<iframe id="me-frame" title="Your controller" src="play.html?solo=1&auto=1&code=${code}"></iframe>`;
  document.body.append(wrap);
  if (playing) document.body.classList.add('show-me');
}

/**
 * Phone test mode: this page becomes a pretend TV (laid out 1280px wide and shrunk to the screen),
 * and your own controller lives in a panel on top. A button flips between the two.
 */
function startPhoneTest(code) {
  if (document.querySelector('#me-frame')) return;
  document.querySelector('meta[name=viewport]').content = 'width=1280';
  document.body.classList.add('phone-test');
  const wrap = document.createElement('div');
  wrap.id = 'me-wrap';
  wrap.innerHTML = `<iframe id="me-frame" title="Your phone" src="play.html?solo=1&code=${code}"></iframe>`;
  const flip = document.createElement('button');
  flip.id = 'me-flip';
  document.body.append(wrap, flip);
  const show = (mine) => {
    document.body.classList.toggle('show-me', mine);
    flip.textContent = mine ? '📺 See the TV' : '📱 My phone';
  };
  flip.onclick = () => show(!document.body.classList.contains('show-me'));
  // Size the controller at the phone's real width (in either orientation), then scale it to the pretend-TV layout.
  const size = () => {
    const f = wrap.querySelector('iframe');
    const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
    const realW = innerWidth > innerHeight ? b : a;
    const scale = innerWidth / realW;
    f.style.width = `${realW}px`;
    f.style.height = `${innerHeight / scale}px`;
    f.style.transform = `scale(${scale})`;
    flip.style.fontSize = `${14 * scale}px`;
  };
  addEventListener('resize', size);
  setTimeout(size, 50);
  size();
  show(true);
}

/**
 * TVs show the page at a small size (often 960×540), so shrink the whole game view until it fits
 * the screen without scrolling. Only ever shrinks, never grows.
 */
let fitQueued = false;
let fitZoom = 1, fitMayGrow = true, lastPhaseKey = '';
function fitToScreen() {
  if (fitQueued) return;
  fitQueued = true;
  requestAnimationFrame(() => {
    fitQueued = false;
    const lobby = document.querySelector('#lobby');
    if (lobby && !lobby.hidden && !document.body.classList.contains('phone-host')) {
      // The lobby: shrink it to fit too (a short TV screen cut off the buttons at the bottom).
      lobby.style.zoom = 1;
      const top = lobby.getBoundingClientRect().top + window.scrollY;
      const lz = Math.max(0.5, Math.min(1, (window.innerHeight - top - 12) / Math.max(1, lobby.scrollHeight)));
      lobby.style.zoom = lz < 0.999 ? lz : '';
      const spill = document.scrollingElement.scrollHeight - window.innerHeight;   // page padding below
      if (spill > 0) lobby.style.zoom = Math.max(0.5, lz - (spill + 4) / Math.max(1, lobby.scrollHeight));
      return;
    }
    const game = document.querySelector('#game');
    if (!game || game.hidden) return;
    // Measure at full size (no paint happens in between, so this never shows).
    game.style.zoom = 1;
    game.style.minHeight = '';
    const box = game.getBoundingClientRect();
    const room = window.innerHeight - (box.top + window.scrollY) - 8;
    const roomW = document.documentElement.clientWidth - box.left - 4;
    let z = Math.min(1, room / Math.max(1, game.scrollHeight), roomW / Math.max(1, game.scrollWidth));
    z = Math.max(0.35, z);
    // Shrink right away when something no longer fits, but only grow back on a new screen (phase
    // or round). Little changes (a line of text, a card played) never make the whole TV bounce.
    if (z < fitZoom || (fitMayGrow && z > fitZoom + 0.01)) fitZoom = z;
    fitMayGrow = false;
    game.style.zoom = fitZoom;
    // Anything still spilling past the bottom (page padding, the cast row): shrink a little more.
    const over = document.scrollingElement.scrollHeight - window.innerHeight;
    if (over > 0) {
      fitZoom = Math.max(0.35, fitZoom - (over + 2) / Math.max(1, game.scrollHeight) - 0.005);
      game.style.zoom = fitZoom;
    }
    // Fill the screen top to bottom, so the cast row sits on the bottom edge and never jumps when
    // the board above it changes height.
    if (document.body.classList.contains('in-game') && !document.body.classList.contains('phone-host')) {
      game.style.minHeight = `${Math.floor(room / fitZoom)}px`;
      const extra = document.scrollingElement.scrollHeight - window.innerHeight;   // page padding below
      if (extra > 0) game.style.minHeight = `${Math.max(0, Math.floor((room - extra) / fitZoom))}px`;
    }
  });
}
addEventListener('resize', () => { fitMayGrow = true; fitToScreen(); });
// (Confetti and sparkles from motion.js come and go in their own layer: those never change the size.)
new MutationObserver((recs) => { if (recs.some((r) => !r.target.closest?.('.fx-layer'))) fitToScreen(); })
  .observe(document.documentElement, { subtree: true, childList: true });
document.addEventListener('load', fitToScreen, true); // images finishing can change the height

function safely(fn) {
  try {
    fn();
  } catch (err) {
    console.error('[engine]', err);
  }
}

async function drawQr(canvas, text) {
  try {
    const QRCode = (await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm')).default;
    await QRCode.toCanvas(canvas, text, { width: 180, margin: 1, color: { dark: '#22201b', light: '#ffffff' } });
  } catch (err) {
    console.warn('QR code failed to load', err);
    canvas.parentElement.remove();
  }
}
