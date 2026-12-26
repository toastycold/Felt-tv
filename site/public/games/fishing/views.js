// Fishing Frenzy: the pond on the TV (or your phone in solo), and your phone as the fishing rod.
import { Pond, SPECIES, COLORS, COLOR_NAMES, W, H, PONDS, POND_ORDER, BOBBER_SPEED } from './sim.js';
import { Painter } from './draw.js';
import { sfx, unlock, isMuted, setMuted } from '../tanks/sound.js';
import { escapeHtml as esc } from '../../js/catalog.js';

const SOLO_PAGE = /solo\.html$/.test(location.pathname);
const colorOf = (s, id) => COLORS[(s.colors?.[id] ?? 0) % COLORS.length];
const colorName = (s, id) => COLOR_NAMES[(s.colors?.[id] ?? 0) % COLOR_NAMES.length];
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || 'Someone';
const dot = (c) => `<span class="fs-dot" style="--c:${c}"></span>`;
const clock = (sec) => { sec = Math.max(0, Math.ceil(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const WX = { clear: '☀️ Sunny', rain: '🌧️ Rain: fish bite faster', storm: '⛈️ Thunderstorm: the big ones come up', fog: '🌫️ Fog: you only see near your bobber', night: '🌙 Night: fish by bobber light', snow: '❄️ Snowing' };
const TEAMS = [{ name: 'Team Bass', color: '#57b36b' }, { name: 'Team Trout', color: '#f08a3c' }];
const isJunk = (k) => !!SPECIES[k]?.junk && !SPECIES[k]?.treasure;
const fishImg = (kind) => `games/fishing/art/${SPECIES[kind]?.junk ? kind : `fish-${kind}`}.webp`;

function styles() {
  if (document.getElementById('fs-css')) return;
  const st = document.createElement('style');
  st.id = 'fs-css';
  st.textContent = `
  body.in-game .page:has(.fs-tv) { max-width: none; }
  .fs-tv { display: flex; flex-direction: column; gap: .4rem; }
  .fs-hud { display: flex; gap: .4rem; flex-wrap: wrap; justify-content: center; align-items: center; }
  .fs-chip { display: inline-flex; align-items: center; gap: .35rem; background: rgba(0,0,0,.35); padding: .2rem .65rem; border-radius: 99px; font-weight: 700; }
  .fs-chip b { color: var(--gold); }
  .fs-chip.lead { box-shadow: 0 0 0 2px var(--gold); }
  .fs-dot { display: inline-block; width: .85rem; height: .85rem; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 2px rgba(0,0,0,.35); flex: none; }
  .fs-stage { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; }
  .fs-canvas { display: block; border-radius: 14px; box-shadow: 0 0 0 4px #6b4a2a, 0 0 0 7px #3d2a17, 0 14px 40px rgba(0,0,0,.5); }
  .fs-over { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; pointer-events: none; }
  .fs-over > * { pointer-events: auto; }
  .fs-top { position: absolute; top: .5rem; left: 50%; transform: translateX(-50%); display: flex; gap: .5rem; align-items: center; pointer-events: none; z-index: 2; }
  .fs-time { background: rgba(0,0,0,.55); color: #fff; font: 800 clamp(1rem, 2.6vw, 1.8rem) var(--display); padding: .15rem .8rem; border-radius: 99px; }
  .fs-time.low { color: #ff8a80; }
  .fs-call { display: flex; align-items: center; gap: .5rem; background: linear-gradient(#ffe082, #ffb300); color: #4a2c00; font: 800 clamp(.9rem, 2.1vw, 1.4rem) var(--display);
    padding: .2rem .9rem .2rem .4rem; border-radius: 99px; box-shadow: 0 4px 14px rgba(0,0,0,.4); animation: fs-pulse 1s ease-in-out infinite; }
  .fs-call img { height: 2em; }
  @keyframes fs-pulse { 50% { transform: scale(1.05); } }
  .fs-banner { background: rgba(10, 40, 50, .9); color: #eafcff; border: 3px solid #7fd8e8; border-radius: 20px; padding: 1rem 1.6rem; text-align: center;
    box-shadow: 0 10px 40px rgba(0,0,0,.45); max-width: 94%; max-height: 94%; overflow: hidden; }
  .fs-banner h2 { margin: .1rem 0 .4rem; font: 800 clamp(1.4rem, 4vw, 2.6rem) var(--display); }
  .fs-count { font: 800 clamp(3rem, 10vw, 6rem)/1 var(--display); color: #ffd54f; }
  .fs-banner .row { display: flex; gap: .4rem 1rem; flex-wrap: wrap; justify-content: center; font-weight: 700; margin: .3rem 0; }
  .fs-podium { display: grid; gap: .3rem; margin: .5rem auto; text-align: left; min-width: min(30rem, 80vw); }
  .fs-podium .r { display: grid; grid-template-columns: 2rem auto 1fr auto; gap: .5rem; align-items: center; background: rgba(255,255,255,.08); border-radius: 12px; padding: .25rem .6rem; font-weight: 700; }
  .fs-podium .r.first { background: rgba(255, 213, 79, .25); box-shadow: inset 0 0 0 2px #ffd54f; }
  .fs-podium .pts { font: 800 1.3rem var(--display); color: #ffd54f; }
  .fs-podium small { opacity: .8; font-weight: 600; display: flex; align-items: center; gap: .3rem; }
  .fs-podium small img { height: 1.4em; }
  .fs-legend { display: flex; flex-wrap: wrap; gap: .3rem .8rem; justify-content: center; font-size: .9rem; opacity: .9; }
  .fs-legend span { display: inline-flex; align-items: center; gap: .25rem; }
  .fs-legend img { height: 1.5em; }
  .fs-wx { font-weight: 800; color: #ffe08a; margin-bottom: .2rem; }
  .fs-setup { display: flex; flex-direction: column; gap: .5rem; align-items: center; }
  .fs-optrow { display: flex; flex-wrap: wrap; gap: .4rem; align-items: center; justify-content: center; }
  .fs-optrow > span:first-child { font-weight: 800; min-width: 5rem; text-align: right; opacity: .8; }
  .fs-optrow.muted { opacity: .8; font-size: .95rem; }
  .fs-opt { border: 2px solid rgba(127,216,232,.4); background: rgba(0,0,0,.25); color: inherit; border-radius: 99px; padding: .45rem .9rem; font: 700 1rem var(--body, system-ui); cursor: pointer; }
  .fs-opt.on { background: linear-gradient(#ffe082, #ffb300); color: #3b2500; border-color: #ffd54f; }
  .fs-results .kicker { font-weight: 800; opacity: .8; }
  .fs-results h2 { margin: .1rem 0 .3rem; }
  .fs-cols { display: flex; gap: 1rem; align-items: flex-start; justify-content: center; text-align: left; }
  .fs-results .fs-podium { margin: 0; min-width: min(24rem, 45vw); }
  .fs-awards { display: grid; gap: .3rem; min-width: min(20rem, 38vw); }
  .fs-awards h3 { margin: 0; font: 800 1.1rem var(--display); color: #7fd8e8; }
  .fs-awards .aw { display: grid; grid-template-columns: auto 1fr; gap: 0 .5rem; background: rgba(255,255,255,.07); border-radius: 10px; padding: .25rem .5rem; align-items: center; }
  .fs-awards .aw img { grid-row: span 2; height: 2.2em; }
  .fs-awards .aw b { font-size: .95rem; } .fs-awards .aw span { font-size: .85rem; opacity: .9; }
  .fs-teams { display: flex; gap: .6rem; justify-content: center; margin-bottom: .4rem; }
  .fs-teams > div { display: flex; gap: .6rem; align-items: center; padding: .3rem .9rem; border-radius: 12px; background: color-mix(in srgb, var(--t) 30%, transparent); box-shadow: inset 0 0 0 2px var(--t); font-weight: 800; }
  .fs-teams span { font: 800 1.4rem var(--display); color: #ffd54f; }
  .fs-chip.team { box-shadow: inset 0 0 0 2px var(--t); }
  .fs-banner.small { padding: .35rem .6rem; font-size: .8rem; }
  .fs-banner.small h2 { font-size: 1rem; margin: 0 0 .2rem; }
  .fs-banner.small .fs-cols { flex-direction: column; gap: .3rem; } .fs-banner.small .fs-awards { display: none; }
  .fs-banner.small .fs-opt { padding: .25rem .55rem; font-size: .78rem; } .fs-banner.small .fs-optrow > span:first-child { display: none; }
  .fs-banner.small .btn-big { padding: .4rem 1rem; font-size: .95rem; }
  /* Overlays scroll if they ever get too tall. */
  .fs-over { overflow: auto; place-items: safe center; padding: .3rem; }
  .fs-banner { max-height: none; overflow: visible; }
  /* Phones: sideways only. */
  .fs-turn { display: none; }
  @media (orientation: portrait) {
    .fs-phone > :not(.fs-turn), .fs-solo > :not(.fs-turn) { visibility: hidden; }
    .fs-turn { display: grid; place-content: center; text-align: center; gap: .6rem; position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 60; background: #0e3a30; color: #eafcff; font-size: 1.3rem; padding: 2rem; }
    .fs-turn div { font-size: 4rem; animation: fs-tilt 1.6s ease-in-out infinite; }
  }
  @keyframes fs-tilt { 0%, 30% { transform: rotate(0); } 60%, 100% { transform: rotate(-90deg); } }
  /* The rod: drag anywhere. */
  .fs-phone { position: relative; display: flex; flex-direction: column; gap: .4rem; height: calc(100dvh - 4.6rem); touch-action: none; user-select: none; -webkit-user-select: none; }
  .fs-me { display: flex; align-items: center; gap: .5rem; font-weight: 800; font-size: 1rem; }
  .fs-me > span:first-child { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fs-me .pts { font: 800 1.6rem var(--display); color: var(--gold); }
  .fs-chips { display: flex; gap: .3rem; }
  .fs-set { border: 0; color: inherit; font-size: .8rem; cursor: pointer; }
  .fs-ctl { position: relative; flex: 1; min-height: 0; border-radius: 20px; touch-action: none; overflow: hidden;
    background: radial-gradient(circle at center, rgba(127,216,232,.16), rgba(0,0,0,.2)); box-shadow: inset 0 0 0 3px var(--me, #7fd8e8);
    display: flex; flex-direction: column; justify-content: center; align-items: center; gap: .6rem; padding: .6rem; }
  .fs-ctl.flicked, .fs-layer.flicked .fs-status { filter: brightness(1.3); }
  .fs-status { border-radius: 16px; padding: .5rem 1rem; text-align: center; font-weight: 800; font-size: 1.15rem; background: rgba(0,0,0,.4); color: #fff; pointer-events: none; max-width: 90%; }
  .fs-status.nibble { background: #1e5a6b; }
  .fs-status.bite { background: #d32f2f; color: #fff; font-size: 1.7rem; animation: fs-pulse .35s infinite; }
  .fs-status.reel { background: #2e5e2e; }
  .fs-status.reel.thrash { background: #8e1f1f; }
  .fs-bars { display: grid; gap: .3rem; width: min(22rem, 70%); pointer-events: none; }
  .fs-bar { height: .8rem; border-radius: 99px; background: rgba(0,0,0,.45); overflow: hidden; }
  .fs-bar > i { display: block; height: 100%; width: 0; transition: width .2s; }
  .fs-bar.prog > i { background: #66bb6a; } .fs-bar.ten > i { background: linear-gradient(90deg, #ffeb3b, #ff9800 60%, #f44336); }
  .fs-ring { position: absolute; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%; border: 3px dashed rgba(255,255,255,.45); display: none; pointer-events: none; }
  .fs-knob { position: absolute; width: 3.4rem; height: 3.4rem; margin: -1.7rem 0 0 -1.7rem; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff, #e53935 55%, #a31a17);
    box-shadow: 0 0 0 4px var(--me, #fff), 0 6px 14px rgba(0,0,0,.4); display: none; pointer-events: none; opacity: .85; }
  .fs-act { position: absolute; right: .7rem; bottom: .7rem; border: 0; border-radius: 22px; width: 8.5rem; height: 6rem; font: 800 1.5rem var(--display); color: #2b1800; background: linear-gradient(#ffe082, #ffb300);
    box-shadow: 0 6px 0 #b27b00; touch-action: none; z-index: 3; }
  .fs-act[hidden] { display: none; }
  .fs-act:active, .fs-act.hit { transform: translateY(4px); box-shadow: 0 2px 0 #b27b00; }
  .fs-act.reel { background: linear-gradient(#a5d6a7, #43a047); box-shadow: 0 6px 0 #1b5e20; color: #08240a; }
  .fs-act.reel.thrash { background: linear-gradient(#ef9a9a, #c62828); box-shadow: 0 6px 0 #6d0f0f; color: #fff; }
  .fs-msg { position: absolute; top: 2.6rem; right: 0; bottom: 0; left: 0; z-index: 4; overflow: auto; display: grid; place-items: safe center; gap: .4rem; background: rgba(8,30,26,.92); border-radius: 20px; padding: .5rem; }
  .fs-msg[hidden] { display: none; }
  .fs-mute { border: 0; color: inherit; }
  /* Solo: the pond fills the whole phone. */
  body.phone .page:has(.fs-solo), body.phone .page:has(.fs-phone) { max-width: none; }
  .fs-solo { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 40; background: #123a2c; touch-action: none; user-select: none; -webkit-user-select: none; overflow: hidden; }
  .fs-solo .fs-arena { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: flex; }
  .fs-solo .fs-stage { width: 100%; height: 100%; }
  .fs-solo .fs-canvas { border-radius: 8px; box-shadow: 0 0 0 3px #6b4a2a; }
  .fs-solo .fs-layer { position: absolute; top: 0; right: 0; bottom: 0; left: 0; pointer-events: none; z-index: 3; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: .3rem; padding: .5rem; }
  .fs-solo .fs-layer .fs-act { pointer-events: auto; width: 7rem; height: 5rem; font-size: 1.25rem; }
  .fs-solo .fs-status { font-size: .95rem; padding: .25rem .8rem; background: rgba(0,0,0,.55); }
  .fs-solo .fs-status.bite { font-size: 1.3rem; }
  .fs-solo .fs-bars { width: min(16rem, 50%); }
  .fs-bar-top { position: absolute; top: .3rem; left: .3rem; right: .3rem; z-index: 5; display: flex; justify-content: space-between; align-items: flex-start; gap: .3rem; pointer-events: none; }
  .fs-bar-top > * { pointer-events: auto; }
  .fs-solo .fs-hud { font-size: .72rem; gap: .2rem; flex: 1; justify-content: flex-start; pointer-events: none; }
  .fs-solo .fs-chip { padding: .1rem .45rem; background: rgba(0,0,0,.5); }
  .fs-x { border: 0; color: #fff; cursor: pointer; }
  .fs-solo .fs-top { top: .25rem; gap: .3rem; }
  .fs-solo .fs-time { font-size: .85rem; padding: .05rem .5rem; }
  .fs-solo .fs-call { font-size: .75rem; padding: .05rem .5rem .05rem .2rem; }
  .fs-solo .fs-over { z-index: 6; }
  .fs-solo .fs-banner { padding: .4rem .8rem; border-radius: 12px; } .fs-solo .fs-banner h2 { font-size: 1.1rem; }
  .fs-solo .fs-count { font-size: 2.4rem; }
  .fs-solo .fs-top { top: auto; bottom: .45rem; left: .6rem; transform: none; }
  .fs-banner.small.fs-results .fs-podium { grid-template-columns: 1fr 1fr; min-width: min(36rem, 88vw); }
  .fs-banner.small.fs-results .fs-podium .r { grid-template-columns: 1.4rem auto 1fr auto; }
  .fs-banner.small .fs-teams { margin-bottom: .2rem; } .fs-banner.small .fs-teams > div { padding: .1rem .6rem; } .fs-banner.small .fs-teams span { font-size: 1rem; }
  .fs-results .btn-big { position: sticky; bottom: 0; margin-top: .3rem; }
  .fs-solo .fs-podium { min-width: 0; font-size: .75rem; gap: .15rem; } .fs-solo .fs-podium .r { padding: .1rem .4rem; } .fs-solo .fs-podium .pts { font-size: .95rem; }
  `;
  document.head.appendChild(st);
}
styles();

// ===================================================================================
// The pond, shared by the TV and solo.
// ===================================================================================
class Runner {
  constructor(root, { send, inputs, me = null, sound = true, buttons = false, compact = false }) {
    this.root = root; this.send = send; this.inputs = inputs; this.me = me; this.sound = sound; this.buttons = buttons; this.compact = compact;
    root.innerHTML = '<div class="fs-stage"><canvas class="fs-canvas"></canvas><div class="fs-top"></div><div class="fs-over"></div></div>';
    this.stage = root.querySelector('.fs-stage');
    this.canvas = root.querySelector('canvas');
    this.paint = new Painter(this.canvas);
    this.top = root.querySelector('.fs-top');
    this.over = root.querySelector('.fs-over');
    this.pond = null; this.round = -1; this.sentOver = -1; this.last = performance.now();
    this.lineSent = {}; this.lineT = 0; this.callSent = undefined;
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(this.stage);
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
    window.__pond = this;
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }

  fit() {
    const r = this.stage.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    this.paint.fit(r.width - 8, r.height - 8);
  }

  update(s, players, live = {}) {
    this.s = s; this.players = players;
    if (['intro', 'play'].includes(s.phase) && s.round !== this.round) {
      this.round = s.round;
      const ids = (s.fishers || []).filter((id) => players.some((p) => p.id === id));
      const botIds = {};
      for (const id of ids) if (live[id]?.bot) botIds[id] = live[id].bot;
      this.pond = new Pond({
        players: ids.map((id) => ({ id, name: id === this.me && this.compact ? 'You' : nameOf(players, id), color: colorOf(s, id) })),
        botIds, seconds: s.seconds, on: (t, d) => this.event(t, d), pond: s.roundPond, weather: s.roundWeather, teamOf: s.teamOf,
      });
      this.lineSent = {}; this.callSent = undefined;
    }
    if (s.phase === 'play' && !this.playing) { this.playing = true; if (this.sound) sfx('go'); }
    if (s.phase !== 'play') this.playing = false;
    this.overlay(s, players);
  }

  event(type, d) {
    const mine = d?.id && d.id === this.me;
    if (type === 'catch') {
      this.send('game:catch', { round: this.round, id: d.id, kind: d.kind, pts: d.pts, called: d.called, lb: d.lb });
      if (this.sound) sfx(d.pts >= 50 ? 'win' : 'mine');
      if (mine) navigator.vibrate?.([40, 40, 120]);
    }
    if (!this.sound) return;
    if (type === 'bite') { sfx('pop'); if (mine) navigator.vibrate?.([90, 40, 90]); }
    else if (type === 'snag') { sfx('pop'); if (mine) navigator.vibrate?.(60); }
    else if (type === 'nibble') { sfx('bounce'); if (mine) navigator.vibrate?.(20); }
    else if (type === 'hooked') sfx('hit');
    else if (type === 'snap') { sfx('lose'); if (mine) navigator.vibrate?.(300); }
    else if (type === 'chomp') { sfx('boom'); if (mine) navigator.vibrate?.(400); }
    else if (type === 'call' || type === 'golden') sfx('go');
    else if (type === 'shark') sfx('dead');
    else if (type === 'thunder') sfx('boom');
    else if (type === 'thrash' && mine) navigator.vibrate?.(50);
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const p = this.pond;
    if (p && this.s?.phase === 'play') {
      const inp = this.inputs();
      for (const b of p.bobbers) {
        const i = inp[b.id];
        if (!i) continue;
        if (i.bot && !b.bot) b.bot = { ...({ easy: { react: [0.25, 0.5], miss: 0.3, pump: 4.5, careful: 0.55, patience: 6 }, medium: { react: [0.15, 0.32], miss: 0.14, pump: 6, careful: 0.8, patience: 5 }, hard: { react: [0.08, 0.2], miss: 0.04, pump: 7.5, careful: 0.96, patience: 4 } }[i.bot] || {}), goal: null, wait: 0 };
        else if (!i.bot) p.setInput(b.id, i);
      }
      p.step(dt);
      this.reportLines(dt);
      if (p.over && this.sentOver !== this.round) {
        this.sentOver = this.round;
        this.send('game:over', { round: this.round, standings: p.standings().map((x) => ({ id: x.id, score: x.score, snaps: x.snaps, chomps: x.chomps, junk: x.junk, catches: x.catches.map((c) => ({ kind: c.kind, pts: c.pts, lb: c.lb, called: !!c.called })) })) });
        if (this.sound) sfx('win');
      }
    } else p?.stepFx(dt);
    this.paint.draw(p, now, { me: this.me });
    this.hud();
  }

  /** Tell the phones what's on their line (a few times a second at most). */
  reportLines(dt) {
    this.lineT -= dt;
    if (this.lineT > 0) return;
    this.lineT = 0.2;
    const out = {};
    for (const b of this.pond.bobbers) {
      const f = b.fish && this.pond.fish.find((x) => x.id === b.fish);
      const v = { st: b.st, kind: f?.kind || '', prog: Math.round(b.prog * 20) / 20, ten: Math.round(Math.min(1, b.tension) * 20) / 20, calm: b.calm !== false, score: b.score, ...(this.pond.spec.holes ? { inHole: this.pond.inHole(b.x, b.y) } : {}) };
      const k = JSON.stringify(v);
      if (this.lineSent[b.id] !== k) { this.lineSent[b.id] = k; out[b.id] = v; }
    }
    const call = this.pond.call?.kind || null;
    const p = { round: this.round, lines: out };
    if (call !== this.callSent) { this.callSent = call; p.call = call; }
    if (Object.keys(out).length || 'call' in p) this.send('game:lines', p);
  }

  hud() {
    const s = this.s, p = this.pond;
    let html = '';
    if (p && s?.phase === 'play') {
      const left = p.length - p.t;
      html = `<span class="fs-time ${left < 15 ? 'low' : ''}">${clock(left)}</span>`;
      if (p.call) html += `<span class="fs-call"><img src="${fishImg(p.call.kind)}" onerror="this.remove()" alt="">Catch a ${esc(SPECIES[p.call.kind].name)}! ×3</span>`;
    }
    if (html !== this.topHtml) { this.topHtml = html; this.top.innerHTML = html; }
    const el = this.over.querySelector('.fs-count');
    if (el && s?.phase === 'intro') {
      const n = Math.ceil((s.startAt - Date.now()) / 1000);
      const txt = n > 0 ? String(Math.min(3, n)) : 'Fish!';
      if (el.textContent !== txt) { el.textContent = txt; if (this.sound && n > 0 && n <= 3) sfx('tick'); }
    }
  }

  overlay(s, players) {
    const key = `${s.phase}|${s.round}|${players.length}|${s.teams}|${s.tour}|${s.pond}|${s.weather}|${JSON.stringify(s.standings || '')}|${setupOpen}`;
    if (key === this.overKey) return;
    this.overKey = key;
    let html = '';
    const who = (id) => (id === this.me && this.compact ? 'You' : esc(nameOf(players, id)));
    const stageTxt = s.tour ? `Round ${s.stage + 1} of ${POND_ORDER.length} · ` : '';
    if (s.phase === 'setup') html = this.buttons ? setupHtml(s, this.compact) : '';
    else if (s.phase === 'intro') {
      const sp = PONDS[s.roundPond] || PONDS.lake;
      const legend = Object.keys(sp.fish).map((k) => `<span><img src="${fishImg(k)}" onerror="this.remove()" alt="">${SPECIES[k].pts}</span>`).join('');
      const roster = s.teamOf
        ? TEAMS.map((t, ti) => `<div class="row"><b style="color:${t.color}">${t.name}:</b> ${(s.fishers || []).filter((id) => s.teamOf[id] === ti).map((id) => `<span>${dot(colorOf(s, id))} ${who(id)}</span>`).join('')}</div>`).join('')
        : `<div class="row">${(s.fishers || []).map((id) => `<span>${dot(colorOf(s, id))} ${who(id)}</span>`).join('')}</div>`;
      html = `<div class="fs-banner"><h2>${stageTxt}${esc(sp.name)}</h2><div class="fs-wx">${WX[s.roundWeather] || ''}</div>
        ${this.compact ? '' : roster}
        <div class="fs-count"></div>
        ${this.compact ? '' : `<p>${s.roundPond === 'ice' ? 'Fish through the holes in the ice! ' : ''}Park your bobber near a fish and hold still. Wait for the BITE, then flick your phone up!</p><div class="fs-legend">${legend}</div>`}</div>`;
    } else if (s.phase === 'over') html = resultsHtml(s, players, who, this.buttons, this.compact);
    this.over.innerHTML = html;
    wireSetup(this.over, s, (t, p) => this.send(t, p), () => { this.overKey = ''; this.overlay(s, players); });
    this.over.querySelector('[data-again]')?.addEventListener('click', () => { unlock(); this.send('game:again'); });
    this.over.querySelector('[data-next]')?.addEventListener('click', () => { unlock(); this.send('game:next'); });
  }
}

// ---------------------------------------------------------------- setup and results
let setupOpen = 0;
function setupHtml(s, compact) {
  const opt = (k, v, label, on) => `<button type="button" class="fs-opt ${on ? 'on' : ''}" data-set="${k}" data-v="${v}">${label}</button>`;
  return `<div class="fs-banner fs-setup ${compact ? 'small' : ''}"><h2>🎣 Fishing Frenzy</h2>
    <div class="fs-optrow"><span>Play</span>${opt('teams', '0', 'Everyone for themselves', !s.teams)}${opt('teams', '1', 'Two teams', s.teams)}</div>
    <div class="fs-optrow"><span>Game</span>${opt('tour', '0', 'One pond', !s.tour)}${opt('tour', '1', '🏆 Tournament: 3 ponds', s.tour)}</div>
    ${s.tour ? '<div class="fs-optrow muted"><span>Ponds</span>The Lake → Ice Fishing → Ocean Pier. Points add up.</div>'
      : `<div class="fs-optrow"><span>Pond</span>${POND_ORDER.map((k) => opt('pond', k, PONDS[k].name, s.pond === k)).join('')}</div>`}
    <div class="fs-optrow"><span>Weather</span>${opt('weather', 'random', '🎲 Surprise me', s.weather !== 'clear')}${opt('weather', 'clear', '☀️ Always sunny', s.weather === 'clear')}</div>
    <button class="btn btn-primary btn-big" data-begin>Start fishing</button></div>`;
}
function wireSetup(root, s, send, redraw) {
  root.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => {
    unlock();
    const k = b.dataset.set, v = b.dataset.v;
    send('game:set', { [k]: k === 'teams' || k === 'tour' ? v === '1' : v });
    setupOpen++; redraw?.();
  }));
  root.querySelector('[data-begin]')?.addEventListener('click', () => { unlock(); send('game:begin'); });
}

/** Fun awards from everyone's catches this round. */
function awards(st, who) {
  const out = [];
  const real = (r) => (r.catches || []).filter((c) => !SPECIES[c.kind]?.junk);
  let big = null;
  for (const r of st) for (const c of real(r)) if (!big || c.lb > big.c.lb) big = { r, c };
  if (big) out.push(['🏅 Biggest catch', `${who(big.r.id)}: ${big.c.lb} lb ${esc(SPECIES[big.c.kind].name)}`, big.c.kind]);
  const top = (f, min = 1) => { let b = null; for (const r of st) { const v = f(r); if (v >= min && (!b || v > b.v)) b = { r, v }; } return b; };
  const most = top((r) => real(r).length, 2);
  if (most) out.push(['🎣 Most fish', `${who(most.r.id)}: ${most.v}`]);
  const haul = top((r) => Math.round(real(r).reduce((a, c) => a + c.lb, 0) * 10) / 10, 1);
  if (haul) out.push(['⚖️ Heaviest haul', `${who(haul.r.id)}: ${haul.v} lb`]);
  const junk = top((r) => (r.catches || []).filter((c) => isJunk(c.kind)).length, 1);
  if (junk) out.push(['👢 Junk collector', `${who(junk.r.id)}: ${junk.v} piece${junk.v === 1 ? '' : 's'} of junk`]);
  const snap = top((r) => (r.snaps || 0), 2);
  if (snap) out.push(['💥 Line snapper', `${who(snap.r.id)}: ${snap.v} snapped lines`]);
  const chomp = top((r) => (r.chomps || 0), 1);
  if (chomp) out.push(['🦈 Shark snack', `${who(chomp.r.id)} lost a fish to the shark`]);
  return out.slice(0, 5);
}

function resultsHtml(s, players, who, buttons, compact) {
  const st = s.standings || [];
  const last = !s.tour || s.stage >= POND_ORDER.length - 1;
  const scoreOf = (id) => (s.tour ? s.totals?.[id] || 0 : st.find((r) => r.id === id)?.score || 0);
  const ids = [...(s.fishers || [])].sort((a, b) => scoreOf(b) - scoreOf(a));
  const roundOf = (id) => st.find((r) => r.id === id)?.score || 0;
  let head;
  let teamRows = '';
  if (s.teamOf) {
    const tt = TEAMS.map((t, ti) => ({ ...t, ti, pts: ids.filter((id) => s.teamOf[id] === ti).reduce((a, id) => a + scoreOf(id), 0) })).sort((a, b) => b.pts - a.pts);
    head = tt[0].pts === tt[1].pts ? 'It\'s a tie!' : `${tt[0].name} ${last ? 'wins' : 'leads'}!`;
    teamRows = `<div class="fs-teams">${tt.map((t) => `<div style="--t:${t.color}"><b>${t.name}</b><span>${t.pts}</span></div>`).join('')}</div>`;
  } else {
    const w = ids[0];
    head = `${who(w)} ${last ? (who(w) === 'You' ? 'win' : 'wins') : (who(w) === 'You' ? 'lead' : 'leads')}!`;
  }
  const rows = ids.map((id, i) => {
    const r = st.find((x) => x.id === id) || {};
    const n = (r.catches || []).filter((c) => !SPECIES[c.kind]?.junk).length;
    const best = [...(r.catches || [])].filter((c) => !SPECIES[c.kind]?.junk).sort((a, b) => b.lb - a.lb)[0];
    return `<div class="r ${i === 0 ? 'first' : ''}"><span>${['🥇', '🥈', '🥉'][i] || i + 1}</span>${dot(colorOf(s, id))}
      <span>${who(id)}${s.teamOf ? ` <i style="color:${TEAMS[s.teamOf[id]].color}">●</i>` : ''}<small>${n} fish${best ? ` · biggest <img src="${fishImg(best.kind)}" onerror="this.remove()" alt="">${best.lb} lb` : ''}${s.tour ? ` · this round ${roundOf(id)}` : ''}</small></span>
      <span class="pts">${scoreOf(id)}</span></div>`;
  }).join('');
  const aw = awards(st, who).map(([t, d, k]) => `<div class="aw">${k ? `<img src="${fishImg(k)}" onerror="this.remove()" alt="">` : ''}<b>${t}</b><span>${d}</span></div>`).join('');
  const title = s.tour ? `${last ? '🏆 Tournament over · ' : `Round ${s.stage + 1} of ${POND_ORDER.length} · `}${esc(PONDS[s.roundPond]?.name || '')}` : `🏆 ${esc(PONDS[s.roundPond]?.name || '')}`;
  const btn = !buttons ? '' : last ? '<button class="btn btn-primary btn-big" data-again>New game</button>'
    : `<button class="btn btn-primary btn-big" data-next>Next pond: ${esc(PONDS[POND_ORDER[s.stage + 1]].name)}</button>`;
  return `<div class="fs-banner fs-results ${compact ? 'small' : ''}"><div class="kicker">${title}</div><h2>${head}</h2>${teamRows}
    <div class="fs-cols"><div class="fs-podium">${rows}</div>${aw ? `<div class="fs-awards"><h3>Catch report</h3>${aw}</div>` : ''}</div>${btn}</div>`;
}

// ===================================================================================
// The TV
// ===================================================================================
let tv = null;
export function renderBoard(el, { state: s, players, sendAction, onLive }) {
  if (!tv || !el.contains(tv.root)) {
    tv?.runner.destroy();
    el.innerHTML = '<div class="fs-tv"><div class="fs-hud"></div><div class="fs-arena" style="position:relative;flex:1;min-height:0;display:flex"></div></div>';
    const root = el.querySelector('.fs-tv');
    const live = { all: {} };
    onLive?.((all) => { live.all = all || {}; });
    tv = { root, live, runner: new Runner(root.querySelector('.fs-arena'), { send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => live.all, buttons: true }) };
    const size = () => {
      const top = root.getBoundingClientRect().top + scrollY;
      const page = root.closest('.page');
      const pad = page ? parseFloat(getComputedStyle(page).paddingBottom) || 0 : 0;
      root.style.height = `${Math.max(240, innerHeight - top - pad - 4)}px`;
    };
    size(); addEventListener('resize', size); setTimeout(size, 100);
    root.addEventListener('click', (e) => { if (e.target.closest('[data-mute]')) { setMuted(!isMuted()); unlock(); tv.hudKey = ''; } });
    tv.hudTick = setInterval(() => scoreHud(tv, tv.s, tv.players), 400);
  }
  tv.s = s; tv.players = players;
  tv.runner.update(s, players, tv.live.all);
  scoreHud(tv, s, players);
}

function scoreHud(box, s, players) {
  if (!s) return;
  const pond = box.runner.pond;
  const score = (id) => (pond && s.phase === 'play' ? pond.bobber(id)?.score ?? 0 : s.scores?.[id] || 0);
  const ids = [...(s.fishers || [])].sort((a, b) => score(b) - score(a));
  const top = ids.length && score(ids[0]) > 0 ? ids[0] : '';
  const chip = (id) => `<span class="fs-chip ${id === top ? 'lead' : ''} ${s.teamOf ? 'team' : ''}" ${s.teamOf ? `style="--t:${TEAMS[s.teamOf[id]].color}"` : ''}>${dot(colorOf(s, id))}${esc(nameOf(players, id))} <b>${score(id)}</b></span>`;
  const teams = s.teamOf && s.phase !== 'setup' ? TEAMS.map((t, ti) => `<span class="fs-chip team" style="--t:${t.color};font-weight:800">${t.name} <b>${ids.filter((id) => s.teamOf[id] === ti).reduce((a, id) => a + score(id), 0)}</b></span>`).join('') : '';
  const tour = s.tour && s.phase !== 'setup' ? `<span class="fs-chip">🏆 ${s.stage + 1}/${POND_ORDER.length}</span>` : '';
  const html = `${tour}${teams}${ids.map(chip).join('')}
    <button class="fs-chip fs-mute" data-mute>${isMuted() ? '🔇' : '🔊'}</button>`;
  if (html !== box.hudKey) { box.hudKey = html; box.root.querySelector('.fs-hud').innerHTML = html; }
}

// ===================================================================================
// The rod. Drag anywhere to steer the bobber; flick the phone to hook and reel.
// A Reel button can be turned on for phones that can't feel a flick.
// ===================================================================================
const BTN_KEY = 'felt-fish-reelbtn';
const reelBtnOn = () => { try { return localStorage.getItem(BTN_KEY) === '1'; } catch { return false; } };
const needPerm = () => typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';

function rod(root, surface, push) {
  root.innerHTML = `<div class="fs-status">Drag anywhere to move your bobber.</div>
    <div class="fs-bars" hidden><div class="fs-bar prog"><i></i></div><div class="fs-bar ten"><i></i></div></div>
    <div class="fs-ring"></div><div class="fs-knob"></div>
    <button class="fs-act" data-act hidden>🎣 Hook!</button>`;
  const knob = root.querySelector('.fs-knob'), ring = root.querySelector('.fs-ring'), act = root.querySelector('[data-act]');
  const inp = { mx: 0, my: 0, h: 0 };
  let origin = null, pid = null;
  const send = () => push({ ...inp });
  const skip = (e) => e.target.closest('button, .fs-banner, .fs-msg, .fs-chips, a, input');
  const place = (el, x, y) => { const r = root.getBoundingClientRect(); el.style.left = `${x - r.left}px`; el.style.top = `${y - r.top}px`; };
  const down = (e) => {
    if (pid !== null || skip(e)) return;
    unlock(); e.preventDefault();
    pid = e.pointerId; surface.setPointerCapture?.(e.pointerId);
    origin = { x: e.clientX, y: e.clientY };
    ring.style.display = knob.style.display = 'block';
    place(ring, e.clientX, e.clientY); place(knob, e.clientX, e.clientY);
    root.classList.add('steering');
  };
  // Like a trackpad: the bobber travels as far as your finger does (a swipe across the whole screen
  // crosses the whole pond), then stops, even if you keep your finger down. Holding still used to
  // keep it drifting, which felt stuck on an iPad.
  let last = null, owe = { x: 0, y: 0 }, tick = 0;
  const pxPerUnit = () => Math.max(8, surface.getBoundingClientRect().width / W);
  const step = () => {
    const d = Math.hypot(owe.x, owe.y), u = pxPerUnit();
    if (d < u * 0.08) { owe.x = owe.y = 0; if (inp.mx || inp.my) { inp.mx = inp.my = 0; send(); } clearInterval(tick); tick = 0; return; }
    const k = Math.min(1, d / (u * 0.9));   // slow down for the last bit so it lands where you meant
    inp.mx = owe.x / d * k; inp.my = owe.y / d * k; send();
    const used = Math.min(d, BOBBER_SPEED * k * u * 0.033);
    owe.x -= owe.x / d * used; owe.y -= owe.y / d * used;
  };
  const move = (e) => {
    if (!origin || e.pointerId !== pid) return;
    const x = e.clientX, y = e.clientY;
    if (last) {
      owe.x += x - last.x; owe.y += y - last.y;
      const cap = pxPerUnit() * 8;   // never more than a few seconds of travel queued up
      const d = Math.hypot(owe.x, owe.y); if (d > cap) { owe.x *= cap / d; owe.y *= cap / d; }
      if (!tick) { tick = setInterval(step, 33); step(); }
    }
    last = { x, y };
    place(knob, x, y); place(ring, x, y);
  };
  const end = (e) => {
    if (pid === null || (e && e.pointerId !== undefined && e.pointerId !== pid)) return;
    origin = null; pid = null; last = null;   // whatever travel is left still finishes
    ring.style.display = knob.style.display = 'none'; root.classList.remove('steering'); send();
  };
  surface.addEventListener('pointerdown', (e) => { down(e); if (pid === e.pointerId) last = { x: e.clientX, y: e.clientY }; });
  surface.addEventListener('pointermove', move);
  // Every way a finger can be let go of (some tablets lose the capture, or never send the lift).
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  surface.addEventListener('lostpointercapture', end);
  addEventListener('blur', () => end()); document.addEventListener('visibilitychange', () => end());
  document.addEventListener('fullscreenchange', () => end());
  surface.addEventListener('touchend', (e) => { if (!e.touches.length) end(); });
  const hook = () => { inp.h += 1; send(); act.classList.add('hit'); setTimeout(() => act.classList.remove('hit'), 120); root.classList.add('flicked'); setTimeout(() => root.classList.remove('flicked'), 150); };
  act.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlock(); hook(); navigator.vibrate?.(15); });
  // A quick snap of the phone hooks the fish, and keeps reeling while one is on.
  let lastFlick = 0;
  const motion = (e) => {
    const r = e.rotationRate || {}, a = e.acceleration || {};
    const rot = Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0);
    const acc = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
    const now = performance.now();
    if ((rot > 320 || acc > 16) && now - lastFlick > 240) { lastFlick = now; hook(); }
  };
  addEventListener('devicemotion', motion);
  const key = (e) => { if (e.key === ' ' || e.key === 'Enter') { hook(); e.preventDefault(); } };
  addEventListener('keydown', key);
  return {
    root, act,
    status(line, s, solo) {
      const st = root.querySelector('.fs-status'), bars = root.querySelector('.fs-bars');
      const sp = line?.kind ? SPECIES[line.kind] : null;
      const btn = reelBtnOn();
      let cls = '', txt = 'Drag anywhere to steer. Hold still near a fish.', label = '🎣 Hook!', bcls = '';
      if (s.phase === 'setup') txt = solo ? 'Pick how to play, then tap Start fishing.' : 'Picking the game on the TV…';
      else if (s.phase === 'intro') txt = s.roundPond === 'ice' ? 'Get ready! Fish through the holes in the ice.' : solo ? 'Get ready…' : 'Get ready… watch the TV!';
      else if (s.phase === 'over') txt = solo ? 'Time!' : 'Time! Check the TV.';
      else if (line?.st === 'nibble') { cls = 'nibble'; txt = 'Something\'s nibbling… wait for it!'; }
      else if (line?.st === 'bite') { cls = 'bite'; txt = sp?.junk ? (btn ? 'Snagged something! Hook it!' : 'Snagged something! Flick!') : (btn ? 'BITE! HOOK IT!' : 'BITE! FLICK!'); }
      else if (line?.st === 'reel') {
        cls = `reel ${line.calm ? '' : 'thrash'}`; bcls = `reel ${line.calm ? '' : 'thrash'}`;
        txt = line.calm ? (btn ? 'Reel, reel, reel!' : 'Flick, flick, flick to reel!') : 'It\'s fighting! Stop or the line snaps!';
        label = line.calm ? '🌀 REEL!' : '✋ WAIT!';
      } else if (s.roundPond === 'ice' && line?.inHole === false) txt = 'Move your bobber into a hole in the ice!';
      else if (s.call) txt = `Bonus: catch a ${SPECIES[s.call]?.name || 'fish'} for triple points!`;
      if (st.dataset.k !== cls + txt) { st.dataset.k = cls + txt; st.className = `fs-status ${cls}`; st.textContent = txt; }
      act.hidden = !btn || !['intro', 'play'].includes(s.phase);
      if (act.dataset.k !== bcls + label) { act.dataset.k = bcls + label; act.className = `fs-act ${bcls}`; act.textContent = label; }
      bars.hidden = line?.st !== 'reel';
      if (!bars.hidden) { bars.querySelector('.prog i').style.width = `${(line.prog || 0) * 100}%`; bars.querySelector('.ten i').style.width = `${(line.ten || 0) * 100}%`; }
    },
    stop() { clearInterval(tick); removeEventListener('devicemotion', motion); removeEventListener('keydown', key); removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true); },
  };
}

/** The little settings chips: Reel button on/off, and the iPhone motion permission. */
function chipsHtml() {
  return `<button class="fs-chip fs-set" data-btn>${reelBtnOn() ? '🎣 Reel button: on' : '📳 Reel by flicking'}</button>${needPerm() ? '<button class="fs-chip fs-set" data-perm>Allow motion</button>' : ''}`;
}
function wireChips(box, redraw) {
  box.querySelector('[data-btn]')?.addEventListener('click', () => {
    try { localStorage.setItem(BTN_KEY, reelBtnOn() ? '0' : '1'); } catch { /* private mode */ }
    redraw();
  });
  box.querySelector('[data-perm]')?.addEventListener('click', async (e) => {
    try { const ok = await DeviceMotionEvent.requestPermission(); if (ok === 'granted') e.target.remove(); } catch { /* no motion on this phone */ }
  });
}
const TURN = '<div class="fs-turn"><div>📱↔</div><b>Turn your phone sideways to fish</b></div>';

let phone = null;
export function renderPlayer(el, ctx) {
  if (SOLO_PAGE) return renderSolo(el, ctx);
  const { state: s, me, players, sendAction, setLive } = ctx;
  if (!phone || !el.contains(phone.root)) {
    phone?.rod.stop();
    el.innerHTML = `<div class="fs-phone"><div class="fs-me"></div><div class="fs-ctl"></div><div class="fs-msg" hidden></div>${TURN}</div>`;
    const root = el.querySelector('.fs-phone');
    let lastSend = 0, timer = 0;
    const push = (inp) => {
      clearTimeout(timer);
      const go = () => { lastSend = performance.now(); setLive?.({ ...inp, t: Date.now() }); };
      if (performance.now() - lastSend > 50) go(); else timer = setTimeout(go, 50);
    };
    const size = () => { if (!root.isConnected) return removeEventListener('resize', size); root.style.height = `${Math.max(200, innerHeight - root.getBoundingClientRect().top - scrollY - 8)}px`; };
    size(); addEventListener('resize', size); setTimeout(size, 150);
    const ctl = root.querySelector('.fs-ctl');
    phone = { root, rod: rod(ctl, ctl, push) };
  }
  phone.root.style.setProperty('--me', colorOf(s, me));
  const line = s.lines?.[me];
  const score = line?.score ?? s.scores?.[me] ?? 0;
  const me_ = players.find((p) => p.id === me);
  const team = s.teamOf && s.teamOf[me] !== undefined ? TEAMS[s.teamOf[me]] : null;
  const top = `<span>${dot(colorOf(s, me))} ${esc(colorName(s, me))} · ${esc(me_?.name || '')}${team ? ` · <b style="color:${team.color}">${team.name}</b>` : ''}</span><span class="fs-chips">${chipsHtml()}</span><span class="pts">${score}</span>`;
  if (phone.top !== top) {
    phone.top = top; const t = phone.root.querySelector('.fs-me'); t.innerHTML = top;
    wireChips(t, () => { phone.top = ''; renderPlayer(el, ctx); });
  }
  if (line?.st !== phone.lastSt) {
    if (line?.st === 'bite') navigator.vibrate?.([90, 40, 90]);
    if (line?.st === 'nibble') navigator.vibrate?.(20);
    phone.lastSt = line?.st;
  }
  phone.rod.status(line, s, false);
  const msg = phone.root.querySelector('.fs-msg');
  const last = !s.tour || s.stage >= POND_ORDER.length - 1;
  const again = s.phase === 'over' && me_?.isVip ? (last ? '<button class="btn btn-primary" data-again>New game</button>' : `<button class="btn btn-primary" data-next>Next pond: ${esc(PONDS[POND_ORDER[s.stage + 1]].name)}</button>`) : '';
  const place = s.phase === 'over' ? (() => {
    const tot = (id) => (s.tour ? s.totals?.[id] || 0 : (s.standings || []).find((r) => r.id === id)?.score || 0);
    const ids = [...(s.fishers || [])].sort((a, b) => tot(b) - tot(a));
    const i = ids.indexOf(me);
    const mine = (s.standings || []).find((r) => r.id === me);
    const big = (mine?.catches || []).filter((c) => !SPECIES[c.kind]?.junk).sort((a, b) => b.lb - a.lb)[0];
    return i >= 0 ? `<p style="text-align:center;font-weight:800;margin:.2rem 0">${s.tour && !last ? 'So far you\'re' : 'You came in'} ${['1st 🏆', '2nd', '3rd'][i] || `${i + 1}th`} with ${tot(me)} points.${big ? `<br><small>Biggest catch: ${big.lb} lb ${esc(SPECIES[big.kind].name)}</small>` : ''}</p>` : '';
  })() : '';
  const setup = s.phase === 'setup' ? (me_?.isVip ? setupHtml(s, true) : '<p style="text-align:center;font-weight:800">Picking the game…</p>') : '';
  const mk = place + again + setup;
  if (msg.dataset.k !== mk) {
    msg.dataset.k = mk; msg.innerHTML = mk; msg.hidden = !mk;
    msg.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:again'));
    msg.querySelector('[data-next]')?.addEventListener('click', () => sendAction('game:next'));
    wireSetup(msg, s, sendAction);
  }
}

// Solo: the pond fills the phone, and you steer by dragging anywhere on it.
let solo = null;
function renderSolo(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  if (!solo || !el.contains(solo.root)) {
    solo?.runner.destroy(); solo?.rod.stop();
    el.innerHTML = `<div class="fs-solo"><div class="fs-arena"></div><div class="fs-layer"></div>
      <div class="fs-bar-top"><button class="fs-chip fs-x" data-x>✕</button><div class="fs-hud"></div><span class="fs-chips"></span></div>${TURN}</div>`;
    const root = el.querySelector('.fs-solo');
    const inputs = {};
    const r = rod(root.querySelector('.fs-layer'), root, (inp) => { inputs[me] = inp; });
    const runner = new Runner(root.querySelector('.fs-arena'), { send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => ({ ...(ctx.peek?.() || {}), ...inputs }), me, buttons: true, compact: true });
    solo = { root, runner, rod: r, inputs, round: -1 };
    const chips = root.querySelector('.fs-chips');
    const drawChips = () => { chips.innerHTML = chipsHtml(); wireChips(chips, drawChips); };
    drawChips();
    let ask = 0;
    root.querySelector('[data-x]').onclick = (e) => {
      const q = document.getElementById('quit');
      q?.click();
      if (Date.now() - ask > 2500) { ask = Date.now(); e.target.textContent = 'Tap again to quit'; setTimeout(() => { e.target.textContent = '✕'; }, 2500); }
    };
  }
  solo.root.style.setProperty('--me', colorOf(s, me));
  const live = ctx.peek?.() || {};
  solo.runner.inputs = () => ({ ...live, ...solo.inputs });
  if (s.round !== solo.round && s.phase === 'intro') { solo.round = s.round; delete solo.inputs[me]; }
  solo.runner.update(s, players, live);
  const b = solo.runner.pond?.bobber(me);
  const f = b?.fish && solo.runner.pond.fish.find((x) => x.id === b.fish);
  solo.rod.status(b ? { st: b.st, kind: f?.kind, calm: b.calm !== false, prog: b.prog, ten: b.tension, inHole: solo.runner.pond.inHole(b.x, b.y) } : null, { ...s, call: solo.runner.pond?.call?.kind }, true);
  clearTimeout(solo.tick);
  solo.tick = setTimeout(() => renderSolo(el, ctx), 120);   // keep the rod's status fresh
  const pond = solo.runner.pond;
  const sc = (id) => pond?.bobber(id)?.score ?? 0;
  const hud = (s.fishers || []).slice().sort((a, c) => sc(c) - sc(a)).map((id) => `<span class="fs-chip">${dot(colorOf(s, id))}${id === me ? 'You' : esc(nameOf(players, id))} <b>${sc(id)}</b></span>`).join('');
  const th = s.teamOf ? TEAMS.map((t, ti) => `<span class="fs-chip team" style="--t:${t.color}">${t.name.replace('Team ', '')} <b>${(s.fishers || []).filter((id) => s.teamOf[id] === ti).reduce((a, id) => a + sc(id), 0)}</b></span>`).join('') : '';
  const hud2 = (s.tour ? `<span class="fs-chip">🏆 ${s.stage + 1}/3</span>` : '') + th + hud;
  const h = solo.root.querySelector('.fs-hud');
  if (h.dataset.k !== hud2) { h.dataset.k = hud2; h.innerHTML = hud2; }
}

// Test robots (TV) and solo robots: just say "fish for me" and how well.
export function startBot({ level, setLive }) {
  let lv = level || 'medium';
  const say = () => setLive?.({ bot: lv, t: Date.now() });
  say();
  return { update() {}, stop() {}, setLevel(v) { lv = v; say(); } };
}
