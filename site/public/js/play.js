// Player (phone) page: join a room by code, then show the game's controller UI.
import { hasHowTo, openHowTo } from './howto.js';
import { morphable } from './morph.js';
import { autoFullscreen } from './fullscreen.js';
import {
  db, ref, get, set, update, push, onValue, onDisconnect, serverTimestamp,
  ensureUser, warnIfNotConfigured,
} from './firebase.js';
import { buildRoster } from './roster.js';
import { guardBack } from './nav-guard.js';
import { loadGame, escapeHtml } from './catalog.js';
import { wireTileInput, tileInputHtml } from './ui.js';
import { spriteHtml, matchPerson, personName } from './people.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const BOT = params.has('bot');
const SOLO = params.has('solo'); // your own controller inside the TV page (phone test mode)
let person = BOT ? params.get('person') || '' : localStorage.getItem('tt-person') || '';
// Animations load on the side (never for test bots). If they fail, the controller still works.
let motion = null;
const motionReady = BOT ? Promise.resolve() : import('./motion.js').then((m) => (motion = m)).catch((err) => console.warn('[motion] off:', err.message));
// Throwing cards and tiles (Skyjo, Scrabble, Splendor gems). Tapping keeps working without it.
if (!BOT) import('./fling.js').then((m) => m.watchFling(document.querySelector('#app'))).catch((err) => console.warn('[fling] off:', err.message));

// Back goes to the Felt home page instead of closing the app.
if (!BOT && !SOLO) guardBack(() => location.replace('index.html'));

main().catch((err) => {
  console.error(err);
  showJoinForm(err.message);
});

async function main() {
  if (warnIfNotConfigured()) return;
  const user = await ensureUser();
  if (BOT) {
    await join(user, (params.get('code') || '').toUpperCase(), params.get('name') || 'Bot');
    (await import('./bot.js')).startBot();
    return;
  }

  // The host's own controller when hosting from a phone: join right away with the saved name.
  if (SOLO && params.has('auto')) {
    const nick = localStorage.getItem('tt-nick') || '', real = localStorage.getItem('tt-realname') || '';
    person = localStorage.getItem('tt-person') || '';
    return join(user, (params.get('code') || '').toUpperCase(), nick || personName(person) || real || 'Host');
  }

  // Rejoin automatically after a refresh in the same tab.
  let saved = null;
  try { saved = SOLO ? null : JSON.parse(localStorage.getItem('tt-room') || 'null'); } catch { /* none */ }
  if (saved && Date.now() - (saved.at || 0) > 12 * 3600 * 1000) saved = null;   // only rejoin games from today
  const urlCode = (params.get('code') || '').toUpperCase();
  if (saved && (!urlCode || urlCode === saved.code)) {
    try {
      return await join(user, saved.code, saved.name);
    } catch {
      localStorage.removeItem('tt-room');
    }
  }
  showJoinForm();
}


function showJoinForm(error = '') {
  $('#app').innerHTML = `
    <form id="join" class="sheet join-form">
      <h1>Join the game</h1>
      ${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
      <label>Room code</label>
      <div id="tiles">${tileInputHtml()}</div>
      ${navigator.mediaDevices?.getUserMedia ? '<button type="button" class="btn btn-primary qr-btn" id="scan-qr">📷 Scan the code on the TV</button>' : ''}
      <label for="who-name">Name</label>
      <div class="who-me"><span id="me-sprite">${spriteHtml(person, 'waving', 56)}</span>
      <input id="who-name" class="name-input" maxlength="16" required autocomplete="given-name" autocapitalize="words"
             value="${escapeHtml(localStorage.getItem('tt-realname') || personName(person))}" placeholder="Your name"></div>
      <label for="name">On-screen nickname (optional)</label>
      <input id="name" class="name-input" maxlength="16" autocomplete="off" autocapitalize="words"
             value="${escapeHtml(localStorage.getItem('tt-nick') || '')}" placeholder="Leave blank to use your name">
      <button class="btn btn-primary btn-big" id="join-btn">Join</button>
    </form>`;
  motionReady.then(() => motion?.joinForm($('#join')));
  const getCode = wireTileInput($('#tiles'), (params.get('code') || '').toUpperCase());
  $('#scan-qr')?.addEventListener('click', async () => {
    const { scanForCode } = await import('./qr-scan.js');
    const code = await scanForCode();
    if (!code) return;
    [...$('#tiles').querySelectorAll('input')].forEach((input, i) => { input.value = code[i] || ''; });
    $('#who-name').focus();
  });
  const first = [...$('#tiles').querySelectorAll('input')].find((i) => !i.value);
  (first || $('#who-name')).focus();
  // Typing a family name (any capitalization) picks that person's character.
  const whoEl = $('#who-name');
  const sync = () => {
    const prev = person;
    person = matchPerson(whoEl.value);
    if (person === prev) return;
    localStorage.setItem('tt-person', person);
    $('#me-sprite').innerHTML = spriteHtml(person, 'waving', 56);
    if (person) motion?.fx.pop($('#me-sprite').firstElementChild);
  };
  whoEl.addEventListener('input', sync);
  sync();
  $('#join').onsubmit = async (e) => {
    e.preventDefault();
    const code = getCode();
    const real = whoEl.value.trim().replace(/\s+/g, ' ');
    const nick = $('#name').value.trim().replace(/\s+/g, ' ');
    if (code.length !== 4) return showJoinForm('Room codes are 4 letters. Check the TV.');
    if (!real) return;
    person = matchPerson(real);
    localStorage.setItem('tt-person', person);
    localStorage.setItem('tt-realname', personName(person) || real);
    localStorage.setItem('tt-nick', nick);
    // The TV shows the nickname, or the name (capitalized) when there isn't one.
    const name = nick || personName(person) || real.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
    $('#join-btn').disabled = true;
    try {
      await join(await ensureUser(), code, name);
    } catch (err) {
      showJoinForm(err.message);
    }
  };
}

async function join(user, code, name) {
  const roomPath = `rooms/${code}`;
  const meta = (await get(ref(db, `${roomPath}/meta`))).val();
  if (!meta || meta.status === 'closed') throw new Error(`There's no game with code ${code} right now. Check the TV and try again.`);

  const game = await loadGame(meta.gameId);
  const meRef = ref(db, `${roomPath}/players/${user.uid}`);
  const existing = (await get(meRef)).val();
  if (existing) await update(meRef, { name, person: person || '', connected: true });
  else await set(meRef, { name, person: person || '', connected: true, joinedAt: serverTimestamp() });
  // Same for this phone: after it sleeps and wakes, mark it connected again.
  const connRef = ref(db, `${roomPath}/players/${user.uid}/connected`);
  const announce = () => { if (removed || roomMeta?.status === "closed") return; onDisconnect(connRef).set(false); set(connRef, true).catch(() => {}); };
  onDisconnect(connRef).set(false);
  let backOnline = false;
  onValue(ref(db, '.info/connected'), (snap) => { if (snap.val() === true) { if (backOnline) announce(); backOnline = true; } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') announce(); });
  if (!BOT && !SOLO) localStorage.setItem('tt-room', JSON.stringify({ code, name, at: Date.now() }));

  let roomMeta = meta;
  let players = [];
  let state = {};
  let priv = {};
  // A fast lane for games that stream lots of small updates (Tetris boards): straight to the TV, skipping the game logic.
  // On a real phone with a TV, it goes down a direct WebRTC line once one is open (see rtc.js), else through Firebase.
  const fbLive = (data) => set(ref(db, `${roomPath}/live/${user.uid}`), data).catch(() => {});
  let rtc = null, lastLive = null, mirror = 0;
  // What the TV streams back down the direct line (see sendLive in host.js).
  const tvLiveCbs = new Set();
  const onTvLive = (cb) => { tvLiveCbs.add(cb); return () => tvLiveCbs.delete(cb); };
  const setLive = (data) => {
    lastLive = data;
    if (!rtc && !BOT && !SOLO && !roomMeta?.phoneHost && !params.has('nortc')) {
      rtc = { send: () => false };
      import('./rtc.js').then((m) => {
        rtc = m.phoneLink(roomPath, user.uid, (open) => {
          // Line just opened: catch the TV up. Line dropped: Firebase takes over with the latest.
          if (lastLive) { if (!(open && rtc.send(lastLive))) fbLive(lastLive); }
        }, (msg) => tvLiveCbs.forEach((cb) => cb(msg)));
      }).catch(() => {});
    }
    if (rtc?.send(data)) {
      // Keep Firebase a step behind as a backup, in case the direct line goes quiet without closing.
      if (!mirror) mirror = setTimeout(() => { mirror = 0; fbLive(lastLive); }, 300);
      return Promise.resolve();
    }
    clearTimeout(mirror); mirror = 0;
    return fbLive(data);
  };
  const mediaCache = {};
  const media = (id) => {
    if (id in mediaCache) return mediaCache[id];
    mediaCache[id] = null;
    // Not there yet (the TV is still saving it): try again shortly instead of remembering "nothing".
    get(ref(db, `${roomPath}/media/${id}`)).then((snap) => {
      const v = snap.val();
      if (v != null) { mediaCache[id] = v; render(); }
      else setTimeout(() => { if (mediaCache[id] == null) { delete mediaCache[id]; render(); } }, 900);
    }).catch(() => setTimeout(() => { delete mediaCache[id]; render(); }, 1500));
    return null;
  };
  let removed = false, playersLoaded = false;
  let greeted = false;
  let lastScreen = '', coolTimer = 0;
  let botHandle = null, liveOn = false, liveAll = {};

  const sendAction = (type, payload = {}) =>
    push(ref(db, `${roomPath}/actions`), { uid: user.uid, type, payload, ts: serverTimestamp() });

  $('#app').innerHTML = `
    <div class="phone-bar"><span>${escapeHtml(name)}</span><span>${escapeHtml(game.config.name)} <span class="room">${code}</span>${hasHowTo(game.config) ? '<button class="bar-help" data-howto aria-label="How to play">?</button>' : ''}${SOLO && params.has('auto') ? '<button class="bar-end" id="bar-end">End</button>' : ''}</span></div>
    <div id="notice" class="banner" hidden></div>
    <div id="controller" class="controller"></div>
    <a class="suggest-link" href="suggest.html?game=${encodeURIComponent(meta.gameId)}" target="_blank">Suggest something for ${escapeHtml(game.config.name)}</a>`;
  $('#app [data-howto]')?.addEventListener('click', () => openHowTo(game.config));
  // Hosting from this phone: End asks the host page (around this controller) to end the game.
  $('#bar-end')?.addEventListener('click', () => { try { window.parent.document.querySelector('#end')?.click(); } catch { /* not hosted here */ } });

  onValue(ref(db, `${roomPath}/meta`), (snap) => {
    roomMeta = snap.val() || { status: 'closed' };
    // The host picked a different game in the same room: reload into it (this phone rejoins by itself).
    if (roomMeta.gameId && roomMeta.gameId !== meta.gameId && roomMeta.status !== 'closed' && !BOT) {
      const el = $('#controller');
      if (el) el.innerHTML = '<div class="sheet center"><h2>Switching games…</h2><p class="muted">Hang on, you stay in the room.</p></div>';
      if (!SOLO) localStorage.setItem('tt-room', JSON.stringify({ code, name, at: Date.now() }));
      setTimeout(() => location.reload(), 600);
      return;
    }
    render();
  });
  // If the TV linked this phone to an old seat (rejoining), play as that seat.
  let rawPlayers = {}, aliases = {}, me = user.uid, privOff = null;
  const watchPrivate = () => {
    privOff?.();
    privOff = onValue(ref(db, `${roomPath}/private/${me}`), (snap) => {
      const v = snap.val();
      priv = v ? JSON.parse(v.json) : {};
      render();
    });
  };
  const applyRoster = () => {
    players = buildRoster(rawPlayers, aliases);
    removed = playersLoaded && !rawPlayers[user.uid];   // the list may not have loaded yet
    const seat = aliases[user.uid] || user.uid;
    if (seat !== me) { me = seat; watchPrivate(); }
    render();
  };
  onValue(ref(db, `${roomPath}/aliases`), (snap) => { aliases = snap.val() || {}; applyRoster(); });
  onValue(ref(db, `${roomPath}/players`), (snap) => { rawPlayers = snap.val() || {}; playersLoaded = true; applyRoster(); });
  onValue(ref(db, `${roomPath}/state`), (snap) => {
    const v = snap.val();
    state = v ? JSON.parse(v.json) : {};
    render();
  });
  watchPrivate();

  function render() {
    const el = $('#controller');
    const notice = $('#notice');
    if (!el) return;

    if (roomMeta.status === 'closed' || removed) {
      localStorage.removeItem('tt-room');
      el.innerHTML = `<div class="sheet center"><h2>${removed ? 'The host removed you from this game.' : 'The host ended the game.'}</h2>
        <a class="btn btn-primary btn-big" href="play.html">Join another game</a></div>`;
      notice.hidden = true;
      return;
    }

    notice.hidden = roomMeta.hostConnected !== false;
    notice.textContent = 'The host screen disconnected. Waiting for it to come back…';

    if (roomMeta.status === 'lobby') {
      const mine = players.find((p) => p.id === me);
      el.innerHTML = `<div class="waiting-room">
        <h2>You're in!</h2>
        <p class="muted">${mine?.isVip ? "You're the VIP, so you can start rounds from your phone. " : ''}Waiting for the host to start.</p>
        <ul class="player-list">${players.map((p) => `<li>${escapeHtml(p.name)}${p.isVip ? '<span class="vip">VIP</span>' : ''}</li>`).join('')}</ul>
      </div>`;
      motion?.scan(el, { state, me });
      if (motion && !greeted) { greeted = true; motion.celebrate('small'); motion.buzz(25); }
      return;
    }
    // Robots in games with a real-time bot (Tetris) run that instead of tapping the screen.
    if (BOT && game.startBot) {
      window.__feltSmart = true;
      botHandle ||= game.startBot({ me, level: params.get('level') || 'medium', send: sendAction, setLive });
      botHandle.update(state);
      return;
    }
    // No TV (hosted from a phone): phones show each other's boards themselves.
    if (roomMeta.phoneHost && !liveOn) {
      liveOn = true;
      onValue(ref(db, `${roomPath}/live`), (snap) => { liveAll = snap.val() || {}; });
    }
    // The Suggest link only shows between games, so it never pushes the game off the screen or
    // gets hit by a thumb mid-game. (Set before drawing, so games that size themselves count it.)
    const sl = $('#app > .suggest-link');
    if (sl) sl.hidden = !(!state?.phase || /^(lobby|over|gameover|game-over|end|ended|final|results?)$/i.test(state.phase));
    if (!BOT && state?.phase && state.phase !== 'lobby') autoFullscreen();   // the phone's own bars go away on the next tap
    morphable(el);
    game.renderPlayer(el, { state, priv, me, players, code, sendAction, media, setLive, onTvLive, noTv: !!roomMeta.phoneHost, peek: roomMeta.phoneHost ? () => liveAll : undefined });
    // Test bots: games that know how to play well get to decide the bot's moves.
    if (BOT) window.__feltBot = { game, ctx: { state, priv, me, players, sendAction } };
    // A new screen (round over, next phase): the suggest link ignores taps for a moment, so a
    // finger still mashing game controls can't open it by accident.
    // Fast games (Tetris): no Suggest link mid-game, where a thumb can hit it by accident.
    const screenKey = `${state?.phase}|${state?.round}`;
    if (screenKey !== lastScreen) {
      lastScreen = screenKey;
      const link = $('#app > .suggest-link');
      if (link) { link.classList.add('cool'); clearTimeout(coolTimer); coolTimer = setTimeout(() => link.classList.remove('cool'), 1500); }
    }
    motion?.scan(el, { state, me });
  }
}
