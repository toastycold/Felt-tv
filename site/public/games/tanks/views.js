// Tanks: the TV arena, the phone controller, and story mode on one phone.
import { Battle, KINDS, PLAYER_COLORS, PLAYER_COLOR_NAMES, enemyCounts } from './sim.js';
import { Arena, loadArt } from './draw.js';
import { CAMPAIGN, BATTLE } from './maps.js';
import { sfx, unlock, isMuted, setMuted } from './sound.js';
import { escapeHtml as esc } from '../../js/catalog.js';
import { Broadcaster, Mirror } from './mirror.js';

const MISSIONS = CAMPAIGN.length;
const SOLO_PAGE = /solo\.html$/.test(location.pathname);
loadArt();

function styles() {
  if (document.getElementById('tk-css')) return;
  const st = document.createElement('style');
  st.id = 'tk-css';
  st.textContent = `
  body.in-game .page:has(.tk-tv) { max-width: none; }
  .tk-tv { display: flex; flex-direction: column; gap: .4rem; width: 100%; }
  .tk-hud { display: flex; align-items: center; gap: .8rem; font-size: 1rem; min-height: 2.2rem; }
  .tk-mode { font-family: var(--display); white-space: nowrap; }
  .tk-chips { display: flex; flex-wrap: wrap; gap: .35rem .9rem; flex: 1; justify-content: flex-end; }
  .tk-chip { display: inline-flex; align-items: center; gap: .35rem; white-space: nowrap; }
  .tk-chip b { color: var(--gold); letter-spacing: .05em; }
  .tk-mute { padding: .2rem .6rem; min-height: 0; }
  .tk-arena { position: relative; flex: 1; min-height: 0; display: flex; }
  .tk-stage { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; min-height: 0; }
  .tk-canvas { display: block; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,.35); touch-action: none; }
  .tk-over { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
  .tk-over[hidden] { display: none; }
  .tk-banner { pointer-events: auto; background: rgba(247,240,220,.95); color: var(--ink); border-radius: 18px; padding: 1.1rem 2rem 1.3rem;
    text-align: center; box-shadow: 0 12px 40px rgba(0,0,0,.4); max-width: 92%; animation: tk-pop .35s cubic-bezier(.2,1.4,.4,1); }
  .tk-banner h2 { font-size: clamp(1.4rem, 4.2vw, 3rem); margin: .1rem 0 .4rem; display: flex; align-items: center; justify-content: center; gap: .5rem; flex-wrap: wrap; }
  .tk-banner.win h2 { color: #1f6b3a; } .tk-banner.lose h2 { color: #a3302a; }
  .tk-banner p { margin: .2rem 0; }
  .tk-kicker { font-weight: 800; letter-spacing: .12em; text-transform: uppercase; font-size: .85rem; color: var(--ink-soft); }
  .tk-enemies { display: flex; flex-wrap: wrap; justify-content: center; gap: .3rem 1.1rem; margin: .3rem 0; font-weight: 700; }
  .tk-enemies span { display: inline-flex; align-items: center; gap: .35rem; }
  .tk-lives b { color: #c0392b; letter-spacing: .1em; }
  .tk-bonus { color: #c0392b; font-weight: 800; }
  .tk-count { font-family: var(--display); font-size: clamp(2rem, 6vw, 4rem); color: #d35400; line-height: 1; margin-top: .3rem; min-height: 1em; }
  .tk-choose { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; margin: .6rem 0; }
  .tk-banner .btn-ghost { color: var(--ink); border-color: rgba(0,0,0,.25); }
  .tk-banner .muted { color: var(--ink-soft); max-width: 40em; margin: .3rem auto 0; font-size: .95rem; }
  .tk-dot { width: .9em; height: .9em; border-radius: 50%; background: var(--c); display: inline-block; box-shadow: inset 0 -2px 0 rgba(0,0,0,.25), 0 0 0 2px rgba(0,0,0,.25); flex: none; }
  .tk-dot.big { width: 1.15em; height: 1.15em; }
  @keyframes tk-pop { from { transform: scale(.6); opacity: 0; } }

  .tk-phone, .tk-solo { display: flex; flex-direction: column; gap: .5rem; height: calc(100dvh - 4.2rem); user-select: none; -webkit-user-select: none; }
  .tk-me { display: flex; align-items: center; gap: .6rem; padding: .5rem .8rem; border-radius: 14px; background: rgba(0,0,0,.2); border-left: 6px solid var(--me, #3a7bd5); }
  .tk-me small { display: block; color: var(--ink-soft); color: rgba(243,236,214,.7); }
  .tk-me .tk-stat { margin-left: auto; font-weight: 700; }
  .tk-msg { text-align: center; min-height: 1.5rem; }
  .tk-msg p { margin: 0; }
  .tk-pick { display: flex; flex-wrap: wrap; gap: .4rem; justify-content: center; }
  .tk-sticks { flex: 1; display: grid; grid-template-columns: 1fr auto 1fr; gap: .5rem; min-height: 180px; touch-action: none; }
  .tk-pad { position: relative; border-radius: 22px; background: rgba(0,0,0,.18); border: 2px dashed rgba(255,255,255,.12); touch-action: none; overflow: hidden; }
  .tk-hint { position: absolute; left: 0; right: 0; bottom: .6rem; text-align: center; font-size: .8rem; opacity: .55; pointer-events: none; }
  .tk-knob { position: absolute; left: 50%; top: 50%; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%; background: rgba(255,255,255,.08);
    border: 2px solid rgba(255,255,255,.18); pointer-events: none; opacity: .55; }
  .tk-knob.on { opacity: 1; }
  .tk-knob i { position: absolute; left: 50%; top: 50%; width: 54px; height: 54px; margin: -27px 0 0 -27px; border-radius: 50%; background: var(--me, #3a7bd5);
    box-shadow: inset 0 -4px 0 rgba(0,0,0,.25), 0 4px 10px rgba(0,0,0,.3); }
  .tk-knob.aim i { background: #e8c66a; }
  .tk-mine { align-self: center; width: 64px; height: 64px; border-radius: 50%; border: 0; background: #3b3b40; color: #fff; font-size: 1.4rem; line-height: 1;
    box-shadow: inset 0 -4px 0 rgba(0,0,0,.35), 0 4px 10px rgba(0,0,0,.3); touch-action: none; }
  .tk-mine small { display: block; font-size: .65rem; margin-top: .15rem; }
  .tk-mine:active { transform: scale(.94); }
  .tk-solo { position: fixed; left: 0; right: 0; bottom: 0; top: 3.3rem; padding: .4rem .6rem max(.6rem, env(safe-area-inset-bottom)); height: auto;
    display: grid; grid-template-columns: 1fr auto 1fr; grid-template-rows: minmax(0, 62fr) auto minmax(150px, 38fr);
    grid-template-areas: "arena arena arena" "bar bar bar" "move mine aim"; gap: .45rem; }
  .tk-solo .tk-arena { grid-area: arena; }
  .tk-solo .tk-sticks { display: contents; }
  .tk-solo .tk-pad[data-side="move"] { grid-area: move; } .tk-solo .tk-pad[data-side="aim"] { grid-area: aim; }
  .tk-solo .tk-mine { grid-area: mine; }
  .tk-solo-bar { grid-area: bar; }
  .tk-solo .tk-banner { padding: .6rem 1rem .8rem; border-radius: 14px; }
  .tk-solo .tk-banner h2 { font-size: 1.3rem; }
  .tk-solo .tk-enemies { font-size: .85rem; gap: .2rem .7rem; }
  .tk-solo .tk-count { font-size: 2rem; }
  .tk-solo .tk-choose .btn { font-size: 1rem; }
  .tk-solo-bar { display: flex; align-items: center; gap: .5rem; font-weight: 700; padding: 0 .3rem; }
  .tk-solo-bar .tk-mute { margin-left: auto; background: rgba(0,0,0,.2); border: 0; color: inherit; border-radius: 10px; font-size: 1.1rem; padding: .25rem .6rem; }
  .tk-turn { display: none; }
  @media (orientation: portrait) {
    .tk-solo { grid-template-rows: auto auto auto minmax(150px, 1fr); grid-template-areas: "arena arena arena" "turn turn turn" "bar bar bar" "move mine aim"; }
    .tk-solo .tk-arena { aspect-ratio: 24 / 18; }
    .tk-turn { display: block; grid-area: turn; text-align: center; font-size: .85rem; opacity: .7; pointer-events: none; }
  }
  @media (orientation: landscape) {
    .tk-solo { grid-template-columns: minmax(120px, 1fr) minmax(0, 3.2fr) minmax(120px, 1fr); grid-template-rows: auto minmax(0, 1fr) auto;
      grid-template-areas: "bar arena aim" "move arena aim" "mine arena aim"; }
    .tk-solo .tk-mine { justify-self: center; }
    .tk-solo-bar { flex-wrap: wrap; font-size: .85rem; }
  }
  .tk-phone { height: calc(100dvh - 7rem); }
  @media (orientation: landscape) {
    .tk-phone .tk-sticks { min-height: 140px; }
  }
  `;
  document.head.appendChild(st);
}
styles();

const colorOf = (s, id) => PLAYER_COLORS[(s.colors?.[id] ?? 0) % PLAYER_COLORS.length];
const colorName = (s, id) => PLAYER_COLOR_NAMES[(s.colors?.[id] ?? 0) % PLAYER_COLOR_NAMES.length];
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || 'Someone';
const dot = (c, big) => `<span class="tk-dot${big ? ' big' : ''}" style="--c:${c}"></span>`;
const ENEMY_ORDER = ['brown', 'ash', 'teal', 'yellow', 'pink', 'green', 'violet', 'white', 'black', 'boss'];

// ===================================================================================
// The arena and its battle, shared by the TV and story mode on a phone.
// ===================================================================================
export class Runner {
  constructor(root, { send, inputs, me = null, sound = true, rotate = false, source = null, broadcast = null, hidden = null }) {
    this.root = root;
    this.source = source;          // play nearby, other phones: draw someone else's battle
    this.broadcast = broadcast;    // play nearby, hosting phone: send the battle to the others
    this.hidden = hidden;
    this.send = send;
    this.inputs = inputs;
    this.me = me;
    this.sound = sound;
    root.innerHTML = `<div class="tk-stage"><canvas class="tk-canvas"></canvas><div class="tk-over" hidden></div></div>`;
    this.stage = root.querySelector('.tk-stage');
    this.canvas = root.querySelector('canvas');
    this.over = root.querySelector('.tk-over');
    this.arena = new Arena(this.canvas);
    this.arena.allowRotate = rotate;
    this.battle = null;
    this.round = -1;
    this.sent = -1;
    this.last = performance.now();
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(this.stage);
    this.fit();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
    window.__tanks = this;   // handy for testing
  }

  fit() {
    const r = this.stage.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    this.arena.fit(r.width, r.height);
    if (this.battle) this.arena.draw(this.battle, { me: this.me });
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }

  update(s, players, live = {}) {
    this.s = s; this.players = players;
    if (!this.source && ['intro', 'play', 'result'].includes(s.phase) && s.round !== this.round) this.newBattle(s, players, live);
    if (s.phase === 'play' && !this.playing) { this.playing = true; if (this.sound) sfx('go'); }
    if (s.phase !== 'play') this.playing = false;
    this.overlay(s, players);
  }

  newBattle(s, players, live) {
    this.round = s.round;
    const rows = (s.mode === 'campaign' ? CAMPAIGN[s.map] : BATTLE[s.map])?.rows || BATTLE[0].rows;
    const ids = (s.fighters || players.map((p) => p.id)).filter((id) => players.some((p) => p.id === id));
    const botIds = {};
    for (const id of ids) if (live[id]?.bot) botIds[id] = live[id].bot;
    this.battle = new Battle({
      rows, mode: s.mode,
      players: ids.map((id) => ({ id, name: nameOf(players, id), color: colorOf(s, id) })),
      botIds,
      on: (type, d) => this.event(type, d),
    });
    this.arena.reset(this.battle);
    this.fit();
  }

  event(type, d) {
    const bc = this.broadcast;
    if (bc) {
      if (type === 'dead') bc.note(['b', d.x, d.y, KINDS[d.kind]?.heavy ? 2.4 : 1.6, d.color]);
      else if (type === 'boom') bc.note(['b', d.x, d.y, 2.8]);
      else if (type === 'hit') bc.note(['b', d.x, d.y, 0.8]);
      const snd = type === 'shot' ? (d.rocket ? 'rocket' : 'shot') : ['bounce', 'pop', 'hit', 'dead', 'boom', 'mine'].includes(type) ? type : null;
      if (snd) bc.note(['s', snd]);
    }
    if (!this.sound) return;
    if (type === 'shot') sfx(d.rocket ? 'rocket' : 'shot');
    else if (type === 'bounce') sfx('bounce');
    else if (type === 'pop') sfx('pop');
    else if (type === 'hit') sfx('hit');
    else if (type === 'dead') { sfx('dead'); if (d.id === this.me) navigator.vibrate?.(200); }
    else if (type === 'boom') sfx('boom');
    else if (type === 'mine') sfx('mine');
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.source) {
      const m = this.source(dt);
      if (m && m !== this.battle) { this.battle = m; this.arena.reset(m); this.fit(); }
      if (this.battle && !this.hidden?.()) this.arena.draw(this.battle, { now, me: this.me });
      this.countdown();
      return;
    }
    const b = this.battle;
    if (!b) return;
    if (this.s?.phase === 'play') {
      const inp = this.inputs();
      for (const t of b.tanks) if (t.human) b.setInput(t.id, inp[t.id]);
      // Robots that joined as test players drive themselves.
      for (const t of b.tanks) if (t.kind === 'player' && inp[t.id]?.bot && !t.bot) { t.human = false; t.bot = { ...KINDS.player, turn: 2.6, noise: 0.1, think: 0.2, sweep: 1, dodge: true, mineEvery: 9 }; }
      b.step(dt);
      if (b.over && b.t - b.overAt > 1.6 && this.sent !== this.round) {
        this.sent = this.round;
        this.send('game:result', { round: this.round, ...b.over });
        if (this.sound) sfx(b.mode === 'campaign' ? (b.over.cleared ? 'win' : 'lose') : 'win');
      }
    } else b.stepFx(dt);
    if (this.broadcast) {
      for (const d of b.decals) if (d.type !== 'tread' && !d.sent) { d.sent = true; this.broadcast.note(['d', d.type, d.x, d.y, d.size ? { size: d.size } : d.color ? { color: d.color } : null]); }
      this.broadcast.frame(b, this.round, this.s?.phase, now);
    }
    if (this.hidden?.()) return;   // the host's own controller draws this battle (and its marks) instead
    this.arena.draw(b, { now, me: this.me });
    this.countdown();
  }

  countdown() {
    const el = this.over.querySelector('.tk-count');
    if (!el || this.s?.phase !== 'intro') return;
    const n = Math.ceil((this.s.startAt - Date.now()) / 1000);
    const txt = n > 0 ? String(Math.min(3, n)) : 'GO!';
    if (el.textContent !== txt) { el.textContent = txt; if (this.sound && n > 0 && n <= 3) sfx('tick'); }
  }

  /** Banners on top of the arena: mission intro, round results, game over, picking a mode. */
  overlay(s, players) {
    const key = `${s.phase}|${s.round}|${s.mode}|${JSON.stringify(s.result)}|${players.length}|${JSON.stringify(s.wins)}`;
    if (key === this.overKey) return;
    this.overKey = key;
    let html = '';
    if (s.phase === 'intro' && s.mode === 'campaign') {
      const c = enemyCounts(CAMPAIGN[s.map]?.rows || []);
      html = `<div class="tk-banner">
        <div class="tk-kicker">Mission ${s.mission} of ${MISSIONS}</div>
        <h2>${esc(CAMPAIGN[s.map]?.name || '')}</h2>
        <div class="tk-enemies">${ENEMY_ORDER.filter((k) => c[k]).map((k) => `<span>${dot(KINDS[k].color, true)} ${c[k]} × ${esc(KINDS[k].name)}</span>`).join('')}</div>
        <div class="tk-lives">Tanks left: <b>${'♥'.repeat(Math.min(9, s.lives))}${s.lives > 9 ? ` ×${s.lives}` : ''}</b></div>
        <div class="tk-count"></div></div>`;
    } else if (s.phase === 'intro') {
      html = `<div class="tk-banner">
        <div class="tk-kicker">Round ${s.round} · first to ${Math.floor(s.bestOf / 2) + 1}</div>
        <h2>${esc(BATTLE[s.map]?.name || 'Battle')}</h2>
        <div class="tk-enemies">${(s.fighters || []).map((id) => `<span>${dot(colorOf(s, id), true)} ${esc(nameOf(players, id))} ${'★'.repeat(s.wins?.[id] || 0)}</span>`).join('')}</div>
        <div class="tk-count"></div></div>`;
    } else if (s.phase === 'result' && s.mode === 'campaign') {
      html = s.result?.cleared
        ? `<div class="tk-banner win"><h2>Mission cleared!</h2>${s.result.bonus ? '<p class="tk-bonus">Bonus tank! ♥ +1</p>' : ''}<p>Next: mission ${s.mission}</p></div>`
        : `<div class="tk-banner lose"><h2>Destroyed!</h2><p>Tanks left: ${s.lives}. Trying mission ${s.mission} again…</p></div>`;
    } else if (s.phase === 'result') {
      const w = s.result?.winner;
      html = `<div class="tk-banner win"><h2>${w ? `${dot(colorOf(s, w), true)} ${esc(nameOf(players, w))} wins the round!` : 'Nobody survived!'}</h2>
        <div class="tk-enemies">${(s.fighters || []).map((id) => `<span>${dot(colorOf(s, id))} ${esc(nameOf(players, id))} ${'★'.repeat(s.wins?.[id] || 0)}</span>`).join('')}</div></div>`;
    } else if (s.phase === 'over') {
      if (s.mode === 'campaign') {
        const killers = Object.entries(s.kills || {}).sort((a, b) => b[1] - a[1]);
        html = `<div class="tk-banner ${s.won ? 'win' : 'lose'}"><h2>${s.won ? '🏆 You beat the Iron Baron!' : 'Game over'}</h2>
          <p>${s.won ? `All ${MISSIONS} missions cleared.` : `You made it to mission ${s.mission}.`} Score <b>${(s.score || 0).toLocaleString()}</b></p>
          ${killers.length > 1 ? `<div class="tk-enemies">${killers.map(([id, k]) => `<span>${dot(colorOf(s, id))} ${esc(nameOf(players, id))}: ${k} tank${k === 1 ? '' : 's'}</span>`).join('')}</div>` : ''}
          ${this.buttons ? '<button class="btn btn-primary btn-big" data-again>Play again</button>' : ''}</div>`;
      } else {
        html = `<div class="tk-banner win"><h2>🏆 ${dot(colorOf(s, s.champ), true)} ${esc(nameOf(players, s.champ))} wins the match!</h2>
          <div class="tk-enemies">${Object.keys(s.colors || {}).filter((id) => players.some((p) => p.id === id)).map((id) => `<span>${dot(colorOf(s, id))} ${esc(nameOf(players, id))} ${'★'.repeat(s.wins?.[id] || 0)} · ${s.kills?.[id] || 0} hits</span>`).join('')}</div>
          ${this.buttons ? '<button class="btn btn-primary btn-big" data-again>Play again</button>' : ''}</div>`;
      }
    } else if (s.phase === 'choose') {
      html = `<div class="tk-banner"><h2>What kind of game?</h2>
        ${this.buttons ? `<div class="tk-choose">
          <button class="btn btn-primary btn-big" data-mode="battle" data-n="3">⚔ Battle each other · best of 3</button>
          <button class="btn btn-ghost btn-big" data-mode="battle" data-n="5">Best of 5</button>
          <button class="btn btn-ghost btn-big" data-mode="battle" data-n="7">Best of 7</button>
          <button class="btn btn-ghost btn-big" data-mode="campaign">🛡 Team up vs enemy tanks</button></div>
          <p class="muted">Battle: everyone against everyone, last tank rolling wins the round. Story mode: team up against ${MISSIONS} missions of enemy tanks.</p>`
        : '<p>The host is picking…</p>'}</div>`;
    }
    this.over.hidden = !html;
    this.over.innerHTML = html;
    this.over.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { unlock(); this.send('game:mode', { mode: b.dataset.mode, n: Number(b.dataset.n) || 3 }); }));
    this.over.querySelector('[data-again]')?.addEventListener('click', () => { unlock(); this.send('game:again'); });
    this.over.querySelector('.btn-primary')?.focus?.({ preventScroll: true });
  }
}

// ===================================================================================
// TV
// ===================================================================================
let tv = null;
export function renderBoard(el, { state: s, players, sendAction, onLive }) {
  if (!tv || !el.contains(tv.root)) {
    tv?.runner.destroy();
    el.innerHTML = `<div class="tk-tv"><div class="tk-hud"></div><div class="tk-arena"></div></div>`;
    const root = el.querySelector('.tk-tv');
    const live = { all: {} };
    onLive?.((all) => { live.all = all || {}; });
    // Hosting from a phone (no TV): send the battle to the other phones.
    const qs = new URLSearchParams(location.search);
    let broadcast = null;
    if (qs.has('phone') && qs.get('room')) {
      let writer = null;
      import('../../js/firebase.js').then((f) => { writer = (snap) => f.set(f.ref(f.db, `rooms/${qs.get('room')}/media/arena`), snap).catch(() => {}); });
      broadcast = new Broadcaster((snap) => writer?.(snap));
    }
    tv = {
      root, live,
      runner: new Runner(root.querySelector('.tk-arena'), {
        send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => live.all, broadcast,
        hidden: broadcast ? () => document.body.classList.contains('show-me') : null,
      }),
    };
    window.__tanksBoard = tv.runner;
    tv.runner.buttons = true;
    // Fill the screen under the game bar (TVs never scroll).
    const size = () => {
      const top = root.getBoundingClientRect().top;
      root.style.height = `${Math.max(240, innerHeight - top - 12)}px`;
    };
    size(); addEventListener('resize', size); setTimeout(size, 100);
    root.querySelector('.tk-hud').addEventListener('click', (e) => {
      if (e.target.closest('[data-mute]')) { setMuted(!isMuted()); unlock(); tv.hudKey = ''; renderBoard(el, { state: s, players, sendAction, onLive }); }
    });
  }
  tv.runner.update(s, players, tv.live.all);
  const hud = tv.root.querySelector('.tk-hud');
  const hudKey = JSON.stringify([s.mode, s.phase, s.mission, s.lives, s.wins, s.kills, players.map((p) => p.id + p.name), isMuted()]);
  if (hudKey !== tv.hudKey) {
    tv.hudKey = hudKey;
    const chips = players.map((p) => `<span class="tk-chip">${dot(colorOf(s, p.id))}${esc(p.name)}${s.mode === 'battle' ? ` <b>${'★'.repeat(s.wins?.[p.id] || 0)}</b>` : ''}</span>`).join('');
    hud.innerHTML = `<span class="tk-mode">${s.mode === 'campaign' ? `Mission <b>${s.mission}</b>/${MISSIONS} · ♥ ${s.lives}` : s.phase === 'choose' ? 'Tanks' : `Battle · first to ${Math.floor(s.bestOf / 2) + 1}`}</span>
      <span class="tk-chips">${chips}</span><button class="btn btn-ghost tk-mute" data-mute>${isMuted() ? '🔇' : '🔊'}</button>`;
  }
}

// ===================================================================================
// Phones: two thumb sticks. Left drives, right aims (let go to fire), and a mine button.
// ===================================================================================
function sticks(box, onChange) {
  box.innerHTML = `<div class="tk-pad" data-side="move"><span class="tk-hint">Drive</span><div class="tk-knob"><i></i></div></div>
    <button class="tk-mine" type="button">💣<small>Mine</small></button>
    <div class="tk-pad" data-side="aim"><span class="tk-hint">Aim · let go to fire</span><div class="tk-knob aim"><i></i></div></div>`;
  const inp = { mx: 0, my: 0, ax: 1, ay: 0, fire: 0, mine: 0 };
  const touches = {};
  const RAD = 56;
  const knob = (pad, dx, dy, on) => {
    const k = pad.querySelector('.tk-knob');
    k.classList.toggle('on', on);
    if (on) { k.style.left = `${pad._ox}px`; k.style.top = `${pad._oy}px`; }
    k.querySelector('i').style.transform = `translate(${dx}px, ${dy}px)`;
  };
  box.querySelectorAll('.tk-pad').forEach((pad) => {
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlock();
      pad.setPointerCapture(e.pointerId);
      const r = pad.getBoundingClientRect();
      pad._ox = e.clientX - r.left; pad._oy = e.clientY - r.top;
      touches[e.pointerId] = { pad, x: e.clientX, y: e.clientY, t: performance.now(), far: 0 };
      knob(pad, 0, 0, true);
    });
    pad.addEventListener('pointermove', (e) => {
      const tch = touches[e.pointerId];
      if (!tch) return;
      let dx = e.clientX - tch.x, dy = e.clientY - tch.y;
      const d = Math.hypot(dx, dy);
      tch.far = Math.max(tch.far, d);
      if (d > RAD) { dx = dx / d * RAD; dy = dy / d * RAD; }
      knob(pad, dx, dy, true);
      if (pad.dataset.side === 'move') { inp.mx = dx / RAD; inp.my = dy / RAD; }
      else if (d > 10) { inp.ax = dx / RAD; inp.ay = dy / RAD; }
      onChange(inp, false);
    });
    const end = (e) => {
      const tch = touches[e.pointerId];
      if (!tch) return;
      delete touches[e.pointerId];
      knob(pad, 0, 0, false);
      if (pad.dataset.side === 'move') { inp.mx = 0; inp.my = 0; onChange(inp, false); }
      else if (e.type === 'pointerup') { inp.fire += 1; navigator.vibrate?.(15); onChange(inp, true); }
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
  });
  box.querySelector('.tk-mine').addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); inp.mine += 1; navigator.vibrate?.(30); onChange(inp, true); });
  // Keyboard too (handy on a laptop): WASD drive, arrows aim, space fires, M lays a mine.
  const keys = new Set();
  const kd = (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === ' ') { inp.fire += 1; e.preventDefault(); }
    if (k === 'm') inp.mine += 1;
    keyMove(); onChange(inp, k === ' ' || k === 'm');
  };
  const ku = (e) => { keys.delete(e.key.toLowerCase()); keyMove(); onChange(inp, false); };
  const keyMove = () => {
    const x = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0), y = (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0);
    if (x || y || !Object.keys(touches).length) { inp.mx = x; inp.my = y; }
    const ax = (keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0), ay = (keys.has('arrowdown') ? 1 : 0) - (keys.has('arrowup') ? 1 : 0);
    if (ax || ay) { inp.ax = ax; inp.ay = ay; }
  };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  return { inp, stop: () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
}

let phone = null;
export function renderPlayer(el, ctx) {
  if (SOLO_PAGE) return renderSolo(el, ctx);
  if (ctx.peek) return renderNearby(el, ctx);   // no TV: the arena is on every phone
  const { state: s, me, players, sendAction, setLive } = ctx;
  if (!phone || !el.contains(phone.root)) {
    phone?.pad.stop();
    el.innerHTML = `<div class="tk-phone"><div class="tk-me"></div><div class="tk-msg"></div><div class="tk-sticks"></div></div>`;
    const root = el.querySelector('.tk-phone');
    let lastSend = 0, timer = 0;
    const push = (inp, now) => {
      clearTimeout(timer);
      const go = () => { lastSend = performance.now(); setLive?.({ ...inp, t: Date.now() }); };
      if (now || performance.now() - lastSend > 50) go(); else timer = setTimeout(go, 50);
    };
    phone = { root, pad: sticks(root.querySelector('.tk-sticks'), push) };
  }
  const p = players.find((x) => x.id === me);
  const vip = !!p?.isVip;
  const c = colorOf(s, me);
  phone.root.style.setProperty('--me', c);
  const top = `${dot(c, true)}<span><b>${esc(colorName(s, me))} tank</b><small>${esc(p?.name || '')}</small></span>
    <span class="tk-stat">${s.mode === 'campaign' ? `Mission ${s.mission}/${MISSIONS} · ♥ ${s.lives}` : `${'★'.repeat(s.wins?.[me] || 0) || '☆'} · ${s.kills?.[me] || 0} hits`}</span>`;
  if (phone.top !== top) { phone.top = top; phone.root.querySelector('.tk-me').innerHTML = top; }
  // Between battles the VIP picks from their phone too.
  let msg = '';
  if (s.phase === 'choose') {
    msg = vip ? `<div class="tk-pick"><button class="btn btn-primary" data-mode="battle" data-n="3">⚔ Battle each other</button>
      <button class="btn btn-ghost" data-mode="battle" data-n="5">Best of 5</button><button class="btn btn-ghost" data-mode="campaign">🛡 Team up vs enemy tanks</button></div>`
      : '<p class="muted">The host is picking a game…</p>';
  } else if (s.phase === 'over') msg = vip ? '<button class="btn btn-primary" data-again>Play again</button>' : '<p class="muted">Game over! Look at the TV.</p>';
  else if (s.phase === 'intro') msg = '<p class="muted">Get ready! Look at the TV.</p>';
  else if (s.phase === 'result') msg = '<p class="muted">Round over…</p>';
  const mkey = `${s.phase}|${vip}|${s.round}`;
  if (phone.mkey !== mkey) {
    phone.mkey = mkey;
    const m = phone.root.querySelector('.tk-msg');
    m.innerHTML = msg;
    m.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => sendAction('game:mode', { mode: b.dataset.mode, n: Number(b.dataset.n) || 3 })));
    m.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:again'));
  }
}

// ===================================================================================
// Story mode on one phone: the arena on top, sticks underneath.
// ===================================================================================
let solo = null;
function renderSolo(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  if (!solo || !el.contains(solo.root)) {
    solo?.runner.destroy(); solo?.pad.stop();
    el.innerHTML = `<div class="tk-solo"><div class="tk-arena"></div>
      <div class="tk-solo-bar"><span class="tk-stat"></span><button class="tk-mute" data-mute></button></div><div class="tk-turn">↻ Turn your phone sideways</div>
      <div class="tk-sticks"></div></div>`;
    const root = el.querySelector('.tk-solo');
    const inputs = {};
    let runner = null;
    // The sticks work in screen directions; if the arena is turned sideways, turn them too.
    const toArena = (inp) => {
      const a = runner?.arena;
      const m = a ? a.toWorldVec(inp.mx, inp.my) : { x: inp.mx, y: inp.my };
      const v = a ? a.toWorldVec(inp.ax, inp.ay) : { x: inp.ax, y: inp.ay };
      return { ...inp, mx: m.x, my: m.y, ax: v.x, ay: v.y };
    };
    const pad = sticks(root.querySelector('.tk-sticks'), (inp) => { inputs[me] = toArena(inp); });
    runner = new Runner(root.querySelector('.tk-arena'), { send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => inputs, me, rotate: false });
    runner.buttons = true;
    // Tap the arena to shoot at that spot.
    runner.canvas.addEventListener('pointerdown', (e) => {
      const b = runner.battle, t = b?.tanks.find((x) => x.id === me);
      if (!t || !t.alive || runner.s?.phase !== 'play') return;
      const w = runner.arena.toWorld(e.clientX, e.clientY);
      const ax = w.x - t.x, ay = w.y - t.y, m = Math.hypot(ax, ay) || 1;
      pad.inp.fire += 1;
      inputs[me] = { ...toArena(pad.inp), ax: ax / m, ay: ay / m };
      unlock();
    });
    const mute = root.querySelector('[data-mute]');
    const showMute = () => { mute.textContent = isMuted() ? '🔇' : '🔊'; };
    mute.onclick = () => { setMuted(!isMuted()); unlock(); showMute(); };
    showMute();
    solo = { root, runner, pad };
  }
  solo.runner.update(s, players, ctx.peek?.() || {});   // robot teammates say they're robots
  const stat = s.phase === 'choose' ? '' : s.mode === 'campaign' ? `Mission ${s.mission}/${MISSIONS} · ♥ ${s.lives} · ${(s.score || 0).toLocaleString()} pts`
    : `Round ${s.round} · first to ${Math.floor(s.bestOf / 2) + 1} · you ${'★'.repeat(s.wins?.[me] || 0) || '0 wins'}`;
  const st = solo.root.querySelector('.tk-stat');
  if (st.textContent !== stat) st.textContent = stat;
}


// ===================================================================================
// Play nearby (no TV): the hosting phone runs the battle; every phone shows it with sticks under it.
// ===================================================================================
let near = null;
function renderNearby(el, { state: s, me, players, sendAction, setLive }) {
  if (!near || !el.contains(near.root)) {
    near?.runner.destroy(); near?.pad.stop(); near?.off?.();
    el.innerHTML = `<div class="tk-solo tk-near"><div class="tk-arena"></div>
      <div class="tk-solo-bar"><span class="tk-dot big"></span><span class="tk-stat"></span><button class="tk-mute" data-mute></button></div><div class="tk-turn">↻ Turn your phone sideways</div>
      <div class="tk-sticks"></div></div>`;
    const root = el.querySelector('.tk-solo');
    // The hosting phone's own controller sits inside the host page, so it can look at the battle directly.
    let host = null;
    try { host = window.parent !== window && window.parent.__tanksBoard ? window.parent : null; } catch { host = null; }
    const mirror = new Mirror({ sound: (n) => sfx(n) });
    let off = null;
    if (!host) {
      let code = new URLSearchParams(location.search).get('code');
      try { code ||= JSON.parse(localStorage.getItem('tt-room') || '{}').code; } catch { /* none */ }
      import('../../js/firebase.js').then((f) => {
        off = f.onValue(f.ref(f.db, `rooms/${(code || '').toUpperCase()}/media/arena`), (snap) => mirror.apply(snap.val()));
      });
    }
    const source = host ? () => host.__tanksBoard?.battle || null : (dt) => mirror.view(dt);
    let runner = null;
    const toArena = (inp) => {
      const a = runner?.arena;
      const m = a ? a.toWorldVec(inp.mx, inp.my) : { x: inp.mx, y: inp.my };
      const v = a ? a.toWorldVec(inp.ax, inp.ay) : { x: inp.ax, y: inp.ay };
      return { ...inp, mx: m.x, my: m.y, ax: v.x, ay: v.y };
    };
    let lastSend = 0, timer = 0;
    const push = (inp, now) => {
      clearTimeout(timer);
      const go = () => { lastSend = performance.now(); setLive?.({ ...toArena(inp), t: Date.now() }); };
      if (now || performance.now() - lastSend > 50) go(); else timer = setTimeout(go, 50);
    };
    const pad = sticks(root.querySelector('.tk-sticks'), push);
    runner = new Runner(root.querySelector('.tk-arena'), { send: (t, p) => sendAction(t, p), inputs: () => ({}), me, rotate: false, source, sound: !!host });
    // Tap the arena to shoot at that spot.
    runner.canvas.addEventListener('pointerdown', (e) => {
      const t = runner.battle?.tanks.find((x) => x.id === me);
      if (!t || !t.alive || runner.s?.phase !== 'play') return;
      const w = runner.arena.toWorld(e.clientX, e.clientY);
      const ax = w.x - t.x, ay = w.y - t.y, m = Math.hypot(ax, ay) || 1;
      pad.inp.fire += 1;
      const a = runner.arena.rot ? { x: -ay / m, y: ax / m } : { x: ax / m, y: ay / m };   // back to screen directions; push turns it again
      pad.inp.ax = a.x; pad.inp.ay = a.y;
      push(pad.inp, true);
      unlock();
    });
    const mute = root.querySelector('[data-mute]');
    const showMute = () => { mute.textContent = isMuted() ? '🔇' : '🔊'; };
    mute.onclick = () => { setMuted(!isMuted()); unlock(); showMute(); };
    showMute();
    near = { root, runner, pad, get off() { return off; } };
  }
  const p = players.find((x) => x.id === me);
  near.runner.buttons = !!p?.isVip;
  near.runner.update(s, players, {});
  near.root.querySelector('.tk-solo-bar .tk-dot').style.setProperty('--c', colorOf(s, me));
  const stat = s.mode === 'campaign' ? `Mission ${s.mission}/${MISSIONS} · ♥ ${s.lives}` : `${esc(colorName(s, me))} · ${'★'.repeat(s.wins?.[me] || 0) || 'no wins yet'}`;
  const st = near.root.querySelector('.tk-stat');
  if (st.innerHTML !== stat) st.innerHTML = stat;
  near.root.style.setProperty('--me', colorOf(s, me));
}

// ===================================================================================
// Test robots on the TV: they just tell the TV "drive me", and the TV's brain does the rest.
// ===================================================================================
export function startBot({ level, setLive }) {
  let lv = level || 'medium';
  const say = () => setLive?.({ bot: lv, t: Date.now() });
  say();
  return { update() {}, stop() {}, setLevel(v) { lv = v; say(); } };
}
