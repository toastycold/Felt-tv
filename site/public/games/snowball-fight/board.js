// TV view for Snowball Fight: the whole snowy field, drawn and run exactly like the solo snow
// (snowcore.js). Phones send where their finger is; the TV streams the field back to them.
import { makeWorld, makeArt, TEAMS, W, H } from './snowcore.js';
import { sfStyles, setupHtml, wireSetup, clock, teamName, MODES } from './shared.js';
import { sfx, unlock } from '../tanks/sound.js';
import { esc } from '../../js/ui.js';

let tv = null;
const nameOf = (players, s, id) => players.find((p) => p.id === id)?.name || s.bots?.find((b) => b.id === id)?.name || 'Someone';

export function renderBoard(el, { state: s, players, sendAction, onLive, sendLive }) {
  sfStyles();
  if (!tv || !el.contains(tv.root)) {
    if (tv) cancelAnimationFrame(tv.raf);
    el.innerHTML = '<div class="sf-tv"><div class="sf-hud"></div><div class="sf-stage"><canvas></canvas><div class="sf-layer"></div></div></div>';
    const root = el.querySelector('.sf-tv');
    tv = { root, stage: root.querySelector('.sf-stage'), canvas: root.querySelector('canvas'), layer: root.querySelector('.sf-layer'), hud: root.querySelector('.sf-hud'), live: {}, world: null, round: -1, snapT: 0, fbT: 0, upT: 0, gT: 0, last: performance.now(), send: (t, p) => setTimeout(() => sendAction(t, p), 0) };
    tv.art = makeArt(tv.canvas);
    onLive?.((all) => { tv.live = all || {}; });
    // Phones without a direct line get the field through Firebase instead (a little less often).
    const room = new URLSearchParams(location.search).get('room');
    if (room) import('../../js/firebase.js').then((f) => { tv.fb = (v) => f.set(f.ref(f.db, `rooms/${room}/media/sfsnap`), v).catch(() => {}); }).catch(() => {});
    const size = () => {
      if (!root.isConnected) return removeEventListener('resize', size);
      const top = root.getBoundingClientRect().top + scrollY;
      root.style.height = `${Math.max(300, innerHeight - top - 12)}px`;
      const r = tv.stage.getBoundingClientRect(), k = Math.min((r.width - 6) / W, (r.height - 6) / H), dpr = Math.min(devicePixelRatio || 1, 2);
      tv.canvas.style.width = `${W * k}px`; tv.canvas.style.height = `${H * k}px`;
      tv.canvas.width = Math.round(W * k * dpr); tv.canvas.height = Math.round(H * k * dpr);
    };
    size(); addEventListener('resize', size); setTimeout(size, 120);
    const loop = (now) => {
      tv.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - tv.last) / 1000); tv.last = now;
      const w = tv.world;
      if (!w) return;
      try {
        const live = tv.s && ['build', 'fight', 'play'].includes(tv.s.phase);
        w.throwing = !!tv.s && (tv.s.phase === 'fight' || tv.s.mode === 'snowday');
        w.step(dt, live ? tv.live : {});
        if (live) stream(w, now);
        const gloves = Object.values(w.hands).filter((h) => !h.brain).map((h) => ({ x: h.x, y: h.y, color: w.mode === 'snowday' ? '#e8eef6' : TEAMS[h.team].color, name: h.name }));
        const flash = Object.values(w.heads).filter((hd) => hd.alive && hd.safe > 0).map((hd) => hd.root);
        tv.art.draw(w, { fight: w.mode !== 'snowday', gloves, flash });
      } catch (err) { console.error('[snowball]', err); }
      hud(tv);
    };
    tv.raf = requestAnimationFrame(loop);
  }
  tv.s = s; tv.players = players; tv.sendLive = sendLive;
  if (['build', 'play'].includes(s.phase) && s.round !== tv.round) {
    tv.round = s.round;
    const list = [...players.filter((p) => s.teams[p.id] !== undefined).map((p) => ({ id: p.id, name: p.name, team: s.teams[p.id] })),
      ...(s.bots || []).map((b) => ({ id: b.id, name: b.name, team: b.team, robot: true, level: b.level }))];
    tv.humans = players.filter((p) => s.teams[p.id] !== undefined).length;
    tv.world = makeWorld({ mode: s.mode, players: list, on: (type, d) => event(type, d) });
    tv.up = '';
    sfx('go');
  }
  if (!tv.world) tv.world = makeWorld({ mode: 'snowday', players: [] });   // a quiet field behind the start screen
  layer(tv, s, players, sendAction);
}

/** Send the field to the phones: straight down each direct line often, through Firebase for the rest. */
function stream(w, now) {
  if (now - tv.snapT > 60) {
    tv.snapT = now;
    const full = now - tv.gT > 300;
    if (full) tv.gT = now;
    const reached = tv.sendLive?.({ sf: w.snapshot(full), r: tv.round }) || 0;
    if (reached < tv.humans && now - tv.fbT > 150) { tv.fbT = now; tv.fb?.({ sf: w.snapshot(true), r: tv.round }); }
  }
  // How many head snowmen each team has left (the game ends on this in Last fort standing).
  if (w.mode !== 'snowday' && now - tv.upT > 500) {
    tv.upT = now;
    const up = [w.standing(0), w.standing(1)], k = up.join();
    if (k !== tv.up) { tv.up = k; tv.send('game:map', { round: tv.round, up }); }
  }
}

function event(type, d) {
  if (type === 'ko') { tv.send('game:ko', { round: tv.round, ...d }); sfx('boom'); }
  else if (type === 'wipe') tv.send('game:wipe', { round: tv.round, loser: d.loser });
  else if (type === 'throw') sfx('pop');
  else if (type === 'thud' || type === 'hit') sfx('hit');
  else if (type === 'wallbreak') sfx('boom');
  else if (type === 'wall') sfx('mine');
  else if (type === 'blocked') sfx('bounce');
}

function hud(box) {
  const s = box.s, w = box.world;
  if (!s) return;
  let html = '';
  if (['build', 'fight'].includes(s.phase) && w) {
    const left = s.deadline ? clock(s.deadline - Date.now()) : '';
    const val = (t) => (s.mode === 'fort' ? `${w.standing(t)} standing` : s.score[t] || 0);
    html = `<span class="t" style="background:${TEAMS[0].color}">${TEAMS[0].name} ${val(0)}</span><span class="clock">${s.phase === 'build' ? 'Build ' : ''}${left}</span><span class="t" style="background:${TEAMS[1].color}">${TEAMS[1].name} ${val(1)}</span>`;
  } else if (s.phase === 'play') html = '<span class="clock">Snow day</span>';
  if (box.hudKey !== html) { box.hudKey = html; box.hud.innerHTML = html; }
}

function layer(box, s, players, sendAction) {
  const name = (id) => esc(nameOf(players, s, id));
  let html = '';
  if (s.phase === 'setup') html = `<div class="sf-over"><div class="sf-card">${setupHtml(s)}</div></div>`;
  else if (s.phase === 'build') html = `<div class="sf-banner">Build your fort!<small>Drag through the snow to roll a ball. Drop it on another to stack: two make a snowman, five pack into a wall. Throwing starts when the clock runs out.</small></div>`;
  else if (s.phase === 'fight' && s.last && Date.now() - (box.koAt || 0) < 2500) html = `<div class="sf-banner">💥 ${name(s.last.by)} knocked down ${name(s.last.victim)}!</div>`;
  else if (s.phase === 'play') html = `<div class="sf-banner" style="top:auto;bottom:4%;font-size:1rem">Everyone builds together. <button class="btn btn-ghost" data-end style="pointer-events:auto;margin-left:.5rem">Done</button></div>`;
  else if (s.phase === 'over') {
    const mvp = Object.entries(s.kos || {}).sort((a, b) => b[1] - a[1])[0];
    html = `<div class="sf-over"><div class="sf-card"><h2>${s.winner < 0 ? 'It\'s a tie!' : `${teamName(s.winner)} wins!`}</h2>
      <div>${s.mode === 'knock' ? `${TEAMS[0].name} ${s.score[0]} · ${TEAMS[1].name} ${s.score[1]}` : MODES[s.mode].name}</div>
      ${mvp ? `<div>⭐ Most knockdowns: ${name(mvp[0])} (${mvp[1]})</div>` : ''}
      <button class="btn btn-primary btn-big" data-again>Play again</button></div></div>`;
  }
  if (s.last?.n !== box.lastN) { box.lastN = s.last?.n; box.koAt = Date.now(); }
  if (box.layerKey === html) return;
  box.layerKey = html;
  box.layer.innerHTML = html;
  wireSetup(box.layer, (t, p) => { unlock(); sendAction(t, p); });
  box.layer.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:again'));
  box.layer.querySelector('[data-end]')?.addEventListener('click', () => sendAction('game:end'));
}
export { W, H };
