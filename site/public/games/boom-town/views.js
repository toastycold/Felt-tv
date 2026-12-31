// Boom Town: the TV arena, the phone controller (a d-pad and a bomb button), solo on one phone,
// and nearby play (the hosting phone runs the arena and sends it to the others).
import { Round, COLS, ROWS, COLORS, COLOR_NAMES, POWERS, FUSE } from './sim.js';
import { sfx, unlock, isMuted, setMuted } from '../tanks/sound.js';
import { escapeHtml as esc } from '../../js/catalog.js';

const SOLO_PAGE = /solo\.html$/.test(location.pathname);
const TEAM_COLORS = ['#3a7bd5', '#e0413a'], TEAM_NAMES = ['Blue team', 'Red team'];
const colorOf = (s, id) => (s.mode === 'teams' && s.teams?.[id] !== undefined ? TEAM_COLORS[s.teams[id]] : COLORS[(s.colors?.[id] ?? 0) % COLORS.length]);
const colorName = (s, id) => (s.mode === 'teams' && s.teams?.[id] !== undefined ? TEAM_NAMES[s.teams[id]] : COLOR_NAMES[(s.colors?.[id] ?? 0) % COLOR_NAMES.length]);
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || 'Someone';
const dot = (c) => `<span class="bt-dot" style="--c:${c}"></span>`;
const winnerName = (s, players, w) => (w?.startsWith?.('t') && s.mode === 'teams' ? TEAM_NAMES[+w.slice(1)] : nameOf(players, w));
const winnerColor = (s, w) => (w?.startsWith?.('t') && s.mode === 'teams' ? TEAM_COLORS[+w.slice(1)] : colorOf(s, w));

// ---------------------------------------------------------------------------------
// Pictures: Tanks' wood and cork blocks and floor, Tanks' poof frames, and everyone's character sheet.
// A character's own bomber sheet (people-bomber/<id>.webp) is used when there is one.
// ---------------------------------------------------------------------------------
const img = {};
const load = (name, src) => {
  if (img[name] !== undefined) return img[name];
  img[name] = null;
  const i = new Image();
  i.onload = () => { img[name] = i; };
  i.src = src;
  return null;
};
['floor.jpg', 'block-wood.png', 'block-cork.png', 'boom-0.png', 'boom-1.png', 'boom-2.png', 'boom-3.png', 'boom-4.png', 'boom-5.png']
  .forEach((f) => load(f, new URL(`../tanks/art/${f}`, import.meta.url).href));
const pid = (person) => String(person || '').trim().toLowerCase();
const sheet = (person) => (pid(person) ? load(`p:${pid(person)}`, new URL(`../../people/${pid(person)}.webp`, import.meta.url).href) : null);
// Only characters listed in people-bomber/index.json have a bomber sheet (no guessing, no 404s).
let bomberList = new Set();
fetch(new URL('../../people-bomber/index.json', import.meta.url)).then((r) => (r.ok ? r.json() : [])).then((l) => { bomberList = new Set(l); }).catch(() => {});
const bomberSheet = (person) => (bomberList.has(pid(person)) ? load(`b:${pid(person)}`, new URL(`../../people-bomber/${pid(person)}.webp`, import.meta.url).href) : null);

function styles() {
  if (document.getElementById('bt-css')) return;
  const st = document.createElement('style');
  st.id = 'bt-css';
  st.textContent = `
  body.in-game .page:has(.bt-tv) { max-width: none; }
  .bt-tv { display: flex; flex-direction: column; gap: .4rem; width: 100%; }
  .bt-hud { display: flex; gap: .45rem .9rem; flex-wrap: wrap; justify-content: center; align-items: center; min-height: 2rem; }
  .bt-chip { display: inline-flex; align-items: center; gap: .35rem; background: rgba(0,0,0,.3); padding: .2rem .65rem; border-radius: 99px; font-weight: 700; white-space: nowrap; }
  .bt-chip b { color: var(--gold); letter-spacing: .08em; }
  .bt-dot { display: inline-block; width: .9rem; height: .9rem; border-radius: 50%; background: var(--c); box-shadow: inset 0 -2px 0 rgba(0,0,0,.25), 0 0 0 2px rgba(0,0,0,.25); flex: none; }
  .bt-arena { position: relative; flex: 1; min-height: 0; display: flex; }
  .bt-stage { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; }
  .bt-canvas { display: block; border-radius: 8px; box-shadow: 0 10px 30px rgba(0,0,0,.35); }
  .bt-over { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; z-index: 5; }
  .bt-over > * { pointer-events: auto; }
  .bt-banner { background: rgba(247,240,220,.96); color: var(--ink); border-radius: 18px; padding: 1rem 1.8rem 1.2rem; text-align: center; max-width: 92%;
    box-shadow: 0 12px 40px rgba(0,0,0,.4); animation: bt-pop .35s cubic-bezier(.2,1.4,.4,1); }
  .bt-banner h2 { margin: .1rem 0 .4rem; font-size: clamp(1.3rem, 4vw, 2.6rem); display: flex; gap: .5rem; align-items: center; justify-content: center; flex-wrap: wrap; }
  .bt-banner .row { display: flex; gap: .3rem 1rem; flex-wrap: wrap; justify-content: center; font-weight: 700; margin: .3rem 0; }
  .bt-banner .bt-count { font: 800 clamp(2.2rem, 7vw, 4.5rem)/1 var(--display); color: #d35400; min-height: 1em; margin-top: .2rem; }
  .bt-banner .btn-ghost { color: var(--ink); border-color: rgba(0,0,0,.25); }
  .bt-banner .muted { color: var(--ink-soft); font-size: .92rem; margin: .3rem 0 0; }
  .bt-choose { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; margin: .5rem 0; }
  .bt-giveup { position: absolute; left: 50%; bottom: 6%; transform: translateX(-50%); z-index: 6; background: rgba(247,240,220,.95); color: var(--ink); font-weight: 800; }
  .bt-giveup[hidden] { display: none; }
  @keyframes bt-pop { from { transform: scale(.6); opacity: 0; } }

  /* Phones: a d-pad on the left, the bomb on the right. */
  .bt-pad { position: relative; aspect-ratio: 1; width: var(--pad, 200px); touch-action: none; user-select: none; -webkit-user-select: none; }
  .bt-pad button { position: absolute; width: 36%; height: 36%; border: 0; border-radius: 18px; background: rgba(255,255,255,.12);
    box-shadow: inset 0 0 0 3px rgba(255,255,255,.28), 0 4px 0 rgba(0,0,0,.25); color: #fff; font-size: calc(var(--pad, 200px) * .14); touch-action: none; padding: 0; }
  .bt-pad button.on { background: var(--me, #3a7bd5); box-shadow: inset 0 0 0 3px #fff; transform: translateY(2px); }
  .bt-pad [data-d=u] { left: 32%; top: 0; } .bt-pad [data-d=d] { left: 32%; bottom: 0; }
  .bt-pad [data-d=l] { left: 0; top: 32%; } .bt-pad [data-d=r] { right: 0; top: 32%; }
  .bt-pad::after { content: ''; position: absolute; left: 36%; top: 36%; width: 28%; height: 28%; border-radius: 50%; background: rgba(0,0,0,.18); }
  .bt-bomb { width: var(--bomb, 120px); height: var(--bomb, 120px); border-radius: 50%; border: 0; background: radial-gradient(circle at 35% 30%, #5b5b66, #1e1e24 70%);
    color: #fff; font: 800 1rem var(--display); box-shadow: inset 0 -6px 0 rgba(0,0,0,.4), 0 6px 14px rgba(0,0,0,.35), 0 0 0 4px var(--me, #3a7bd5); touch-action: none; }
  .bt-bomb span { display: block; font-size: calc(var(--bomb, 120px) * .32); line-height: 1.1; }
  .bt-bomb:active, .bt-bomb.on { transform: scale(.93); }
  .bt-phone, .bt-solo { position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
  }
  .bt-solo { z-index: 70; }
  .bt-phone, .bt-solo { background: var(--felt); user-select: none; -webkit-user-select: none; touch-action: none; }
  .bt-phone { top: 2.9rem; display: grid; grid-template-rows: auto auto 1fr; padding: .4rem .8rem calc(.6rem + env(safe-area-inset-bottom)); }
  .bt-me { display: flex; align-items: center; gap: .55rem; padding: .45rem .8rem; border-radius: 14px; background: rgba(0,0,0,.2); border-left: 6px solid var(--me, #3a7bd5); font-weight: 800; }
  .bt-me small { display: block; font-weight: 600; opacity: .75; }
  .bt-me .bt-stat { margin-left: auto; color: var(--gold); }
  .bt-msg { text-align: center; min-height: 1.4rem; margin: .4rem 0; font-weight: 700; }
  .bt-msg .btn { margin: .2rem; }
  .bt-ctl { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0 .4rem; --pad: min(52vw, 46dvh, 300px); --bomb: min(30vw, 28dvh, 170px); }
  @media (orientation: landscape) { .bt-ctl { --pad: min(40vw, 62dvh, 300px); --bomb: min(24vw, 42dvh, 170px); padding: 0 2rem; } }
  /* Solo and nearby: the arena in the middle, thumbs either side. */
  .bt-solo { top: 0; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-rows: auto minmax(0, 1fr); grid-template-areas: "bar bar bar" "pad arena bomb";
    --pad: min(30vw, 44dvh, 230px); --bomb: min(18vw, 30dvh, 140px); }
  .bt-solo .bt-arena { grid-area: arena; }
  .bt-solo .bt-padbox { grid-area: pad; align-self: end; padding: 0 .5rem 1rem 1rem; }
  .bt-solo .bt-bombbox { grid-area: bomb; align-self: end; padding: 0 1.2rem 1.4rem .5rem; }
  .bt-solo-bar { grid-area: bar; display: flex; align-items: center; gap: .4rem .8rem; padding: .35rem .7rem 0; font-weight: 700; font-size: .85rem; flex-wrap: wrap; }
  .bt-solo-bar.room { padding-left: 6.2rem; }
  .bt-solo-bar button { background: rgba(0,0,0,.3); border: 0; color: #fff; border-radius: 10px; font: 700 .85rem var(--body); padding: .25rem .6rem; }
  .bt-solo-bar .bt-mute { margin-left: auto; font-size: 1rem; }
  .bt-solo .bt-banner { padding: .6rem 1rem .8rem; border-radius: 14px; }
  .bt-solo .bt-banner h2 { font-size: 1.25rem; }
  .bt-solo .bt-banner .bt-count { font-size: 2.2rem; }
  .bt-solo .bt-choose .btn { font-size: .95rem; padding: .45rem .8rem; }
  @media (orientation: portrait) {
    .bt-solo { grid-template-columns: 1fr 1fr; grid-template-rows: auto minmax(0, 1fr) auto; grid-template-areas: "bar bar" "arena arena" "pad bomb";
      --pad: min(48vw, 30dvh, 240px); --bomb: min(30vw, 20dvh, 150px); }
    .bt-solo .bt-padbox { justify-self: start; padding-bottom: 1.2rem; }
    .bt-solo .bt-bombbox { justify-self: end; align-self: center; }
  }
  `;
  document.head.appendChild(st);
}
styles();

// ===================================================================================
// The arena: runs (or mirrors) a round and draws it.
// ===================================================================================
export class Runner {
  constructor(root, { send, inputs, me = null, sound = true, buttons = false, source = null, broadcast = null, hidden = null }) {
    Object.assign(this, { root, send, inputs, me, sound, buttons, source, broadcast, hidden });
    root.innerHTML = '<div class="bt-stage"><canvas class="bt-canvas"></canvas><div class="bt-over"></div><button class="btn bt-giveup" hidden></button></div>';
    this.stage = root.querySelector('.bt-stage');
    this.canvas = root.querySelector('canvas');
    this.g = this.canvas.getContext('2d');
    this.over = root.querySelector('.bt-over');
    this.giveup = root.querySelector('.bt-giveup');
    this.giveup.addEventListener('click', () => { unlock(); this.round_?.surrender?.(); this.giveup.hidden = true; });
    this.round_ = null; this.roundNo = -1; this.sent = -1; this.last = performance.now();
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(this.stage);
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
    window.__boom = this;
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }

  fit() {
    const r = this.stage.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    this.T = Math.max(8, Math.floor(Math.min(r.width / COLS, r.height / (ROWS + 0.4))));
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = this.T * COLS, h = Math.round(this.T * (ROWS + 0.4));
    this.canvas.width = w * dpr; this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`; this.canvas.style.height = `${h}px`;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.floor = null;
  }

  update(s, players, live = {}) {
    this.s = s; this.players = players;
    if (!this.source && ['intro', 'play', 'result'].includes(s.phase) && s.round !== this.roundNo) {
      this.roundNo = s.round;
      const ids = (s.fighters || []).filter((id) => players.some((p) => p.id === id));
      const botIds = {};
      for (const id of ids) if (live[id]?.bot) botIds[id] = live[id].bot;
      this.round_ = new Round({
        players: ids.map((id) => ({ id, name: nameOf(players, id), color: colorOf(s, id), person: players.find((p) => p.id === id)?.person || '', team: s.teams?.[id] ?? 0 })),
        botIds, teams: s.mode === 'teams', on: (t, d) => this.event(t, d),
      });
      this.floor = null;
    }
    if (s.phase === 'play' && !this.playing) { this.playing = true; if (this.sound) sfx('go'); }
    if (s.phase !== 'play') this.playing = false;
    this.overlay(s, players);
  }

  event(type, d) {
    const bc = this.broadcast;
    if (bc) {
      const snd = { bomb: 'mine', boom: 'boom', dead: 'dead', power: 'bounce', kick: 'pop', shield: 'hit', shrink: 'tick' }[type];
      if (snd) bc.note(['s', snd]);
    }
    if (!this.sound) return;
    if (type === 'bomb') sfx('mine');
    else if (type === 'boom') sfx('boom');
    else if (type === 'dead') { sfx('dead'); if (d.id === this.me) navigator.vibrate?.(250); }
    else if (type === 'power') { sfx('bounce'); if (d.id === this.me) navigator.vibrate?.(20); }
    else if (type === 'kick') sfx('pop');
    else if (type === 'shield') sfx('hit');
    else if (type === 'shrink') sfx('tick');
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.source) {
      const m = this.source(dt);
      if (m && m !== this.round_) { this.round_ = m; this.floor = null; }
    }
    const r = this.round_;
    if (r && !this.source) {
      if (this.s?.phase === 'play') {
        const inp = this.inputs();
        for (const p of r.people) {
          const i = inp[p.id];
          if (!i) continue;
          if (i.bot && !p.bot) p.bot = { ...{ easy: { think: 0.7, aggro: 0.2, greedy: 0.4, slip: 0.2 }, medium: { think: 0.26, aggro: 0.55, greedy: 0.8, slip: 0.04 }, hard: { think: 0.08, aggro: 0.9, greedy: 1, slip: 0 } }[i.bot], next: 0.3 };
          else if (!i.bot) r.setInput(p.id, i);
        }
        r.step(dt);
        if (r.over && r.t - r.overAt > 1.4 && this.sent !== this.roundNo) {
          this.sent = this.roundNo;
          this.send('game:result', { round: this.roundNo, winner: r.over.winner, team: r.over.winner ? r.over.team : null });
          if (this.sound) sfx('win');
        }
      } else r.stepFx(dt);
      this.broadcast?.frame(r, this.roundNo, now);
    }
    if (r?.surrender) this.checkGiveup(r, now);
    if (!this.hidden?.()) this.draw(now);
    this.countdown();
  }

  checkGiveup(r, now) {
    if (this.gaveT && now - this.gaveT < 300) return;
    this.gaveT = now;
    const me = this.me && r.people.find((p) => p.id === this.me);
    const alive = r.people.filter((p) => p.alive);
    const show = this.s?.phase === 'play' && !r.over && (me ? !me.alive && alive.length > 1 && new Set(alive.map((p) => p.team)).size > 1 : r.peopleOut?.());
    if (show === !this.giveup.hidden) return;
    this.giveup.hidden = !show;
    this.giveup.textContent = '⏭ Skip to the next round';
  }

  // ---------- drawing ----------
  bakeFloor() {
    const T = this.T, dpr = Math.min(2, devicePixelRatio || 1);
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    const f = c.getContext('2d');
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = T * COLS, H = T * (ROWS + 0.4);
    if (img['floor.jpg']) {
      const fl = img['floor.jpg'], k = Math.max(W / fl.width, H / fl.height);
      f.drawImage(fl, (W - fl.width * k) / 2, (H - fl.height * k) / 2, fl.width * k, fl.height * k);
    } else { f.fillStyle = '#e2b77c'; f.fillRect(0, 0, W, H); }
    // A faint checker so the grid reads.
    f.fillStyle = 'rgba(120,70,20,.06)';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2) f.fillRect(x * T, y * T + 0.4 * T, T, T);
    this.floor = c;
    this.floorFor = this.round_;
  }

  draw(now) {
    const g = this.g, T = this.T, r = this.round_;
    if (!T) return;
    if (!this.floor || this.floorFor !== r) this.bakeFloor();
    const dpr = Math.min(2, devicePixelRatio || 1);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.floor, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!r) return;
    const top = 0.4 * T;   // room above the top row so the blocks' height shows
    const lift = T * 0.18;
    const X = (x) => x * T, Y = (y) => y * T + top;
    // Things are drawn row by row, top to bottom, so taller things in front overlap the ones behind.
    for (let y = 0; y < ROWS; y++) {
      // Floor items in this row
      for (let x = 0; x < COLS; x++) {
        const k = y * COLS + x;
        const pw = r.loose[k];
        if (pw) {
          const bob = Math.sin(now / 220 + k) * T * 0.05;
          g.fillStyle = 'rgba(60,30,10,.25)'; g.beginPath(); g.ellipse(X(x) + T / 2, Y(y) + T * 0.82, T * 0.3, T * 0.1, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#fff6df'; roundRect(g, X(x) + T * 0.16, Y(y) + T * 0.1 + bob, T * 0.68, T * 0.68, T * 0.14); g.fill();
          g.strokeStyle = '#8a5a2b'; g.lineWidth = Math.max(1, T * 0.05); g.stroke();
          g.font = `${Math.round(T * 0.46)}px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(POWERS[pw]?.icon || '?', X(x) + T / 2, Y(y) + T * 0.46 + bob);
        }
      }
      // Flames in this row
      for (const f of r.flames) if (f.y === y) this.drawFlame(f, X(f.x), Y(f.y), T);
      // Bombs in this row
      for (const b of r.bombs) if (Math.round(b.fy) === y) this.drawBomb(b, X(b.fx), Y(b.fy), T, now);
      // Blocks in this row (walls and crates stand up a little)
      for (let x = 0; x < COLS; x++) {
        const v = r.grid[y * COLS + x];
        if (!v) continue;
        const px = X(x), py = Y(y) - lift;
        g.fillStyle = 'rgba(60,30,10,.22)'; g.fillRect(px + T * 0.06, Y(y) + T * 0.08, T, T);
        g.fillStyle = v === 2 ? '#5a3a22' : '#a8794a'; g.fillRect(px, py + T * 0.5, T, T * 0.5 + lift);
        const art = img[v === 2 ? 'block-wood.png' : 'block-cork.png'];
        if (art) g.drawImage(art, px, py, T, T);
        else { g.fillStyle = v === 2 ? '#7b5232' : '#d4a86a'; g.fillRect(px, py, T, T); }
      }
      // People standing in this row
      for (const p of r.people) if (Math.round(p.fy + 0.001) === y) this.drawPerson(p, X(p.fx), Y(p.fy), T, now, r);
    }
    // Effects on top
    for (const f of r.fx) {
      const x = X(f.x) + T / 2, y = Y(f.y) + T / 2;
      if (f.type === 'boom') {
        const life = f.t / 0.9, fr = img[`boom-${Math.min(5, Math.floor(life * 6))}.png`];
        const s = T * f.size * (1 + life * 0.6);
        if (fr) g.drawImage(fr, x - s / 2, y - s / 2 - T * 0.2, s, s);
      } else if (f.type === 'crumbs') {
        g.fillStyle = `rgba(200,150,90,${1 - f.t / 0.6})`;
        for (let i = 0; i < 9; i++) { const a = i * 0.7; g.fillRect(x + Math.cos(a) * T * f.t * 2, y + Math.sin(a) * T * f.t * 2 - T * f.t, T * 0.12, T * 0.12); }
      } else if (f.type === 'grab') {
        g.globalAlpha = 1 - f.t / 0.8;
        g.font = `${Math.round(T * 0.6)}px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(f.icon, x, y - T * (0.6 + f.t * 1.2));
        g.globalAlpha = 1;
      } else if (f.type === 'puff') {
        g.fillStyle = `rgba(240,235,225,${0.8 - f.t * 2})`; g.beginPath(); g.arc(x, y, T * (0.25 + f.t), 0, Math.PI * 2); g.fill();
      } else if (f.type === 'slam') {
        g.fillStyle = `rgba(120,90,60,${0.6 - f.t * 1.7})`; g.beginPath(); g.arc(x, y, T * (0.5 + f.t * 2), 0, Math.PI * 2); g.fill();
      }
    }
    // The closing-in warning
    if (r.shrink && r.shrink.i < r.shrink.order.length && Math.floor(now / 300) % 2 === 0) {
      g.strokeStyle = 'rgba(220,40,30,.7)'; g.lineWidth = T * 0.12;
      g.strokeRect(T * 0.06, T * 0.06 + top, T * COLS - T * 0.12, T * ROWS - T * 0.12);
    }
  }

  drawBomb(b, x, y, T, now) {
    const g = this.g;
    const left = FUSE - b.t;
    const pulse = 1 + Math.sin(now / (left < 0.8 ? 40 : 110)) * (left < 0.8 ? 0.1 : 0.05);
    const cx = x + T / 2, cy = y + T * 0.56, rad = T * 0.33 * pulse;
    g.fillStyle = 'rgba(40,20,5,.3)'; g.beginPath(); g.ellipse(cx, y + T * 0.86, T * 0.3, T * 0.1, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createRadialGradient(cx - rad * 0.35, cy - rad * 0.35, rad * 0.1, cx, cy, rad);
    gr.addColorStop(0, left < 0.6 ? '#ff7b5a' : '#6a6a78'); gr.addColorStop(1, '#16161c');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#0c0c10'; g.lineWidth = Math.max(1, T * 0.05); g.stroke();
    // Cap and fuse with a spark
    g.fillStyle = '#3a3a44'; g.fillRect(cx - T * 0.08, cy - rad - T * 0.06, T * 0.16, T * 0.1);
    g.strokeStyle = '#a0784a'; g.lineWidth = Math.max(1, T * 0.05);
    g.beginPath(); g.moveTo(cx, cy - rad - T * 0.04); g.quadraticCurveTo(cx + T * 0.12, cy - rad - T * 0.22, cx + T * 0.2, cy - rad - T * 0.16); g.stroke();
    const sx = cx + T * 0.2, sy = cy - rad - T * 0.16;
    g.fillStyle = Math.floor(now / 60) % 2 ? '#fff3a0' : '#ffb03a';
    g.beginPath(); g.arc(sx, sy, T * (0.06 + Math.random() * 0.04), 0, Math.PI * 2); g.fill();
  }

  drawFlame(f, x, y, T) {
    const g = this.g, life = f.t / 0.55, a = life < 0.15 ? life / 0.15 : 1 - Math.max(0, life - 0.6) / 0.4;
    g.save(); g.globalAlpha = Math.max(0, a);
    const w = T * (0.8 - life * 0.2);
    const cx = x + T / 2, cy = y + T / 2;
    const horiz = f.dir.startsWith('l') || f.dir.startsWith('r');
    const end = f.dir.endsWith('end');
    for (const [col, k] of [['#e8541e', 1], ['#ffb02e', 0.66], ['#fff4c2', 0.32]]) {
      g.fillStyle = col;
      const ww = w * k;
      if (f.dir === 'c') { g.beginPath(); g.arc(cx, cy, ww * 0.62, 0, Math.PI * 2); g.fill(); continue; }
      // The arm covers the whole tile, with a rounded tip at the end of the blast.
      let x0 = x, x1 = x + T, y0 = y, y1 = y + T;
      if (end) { if (f.dir[0] === 'l') x0 = x + T * 0.15; if (f.dir[0] === 'r') x1 = x + T * 0.85; if (f.dir[0] === 'u') y0 = y + T * 0.15; if (f.dir[0] === 'd') y1 = y + T * 0.85; }
      if (horiz) roundRect(g, x0, cy - ww / 2, x1 - x0, ww, end ? ww / 2 : 0);
      else roundRect(g, cx - ww / 2, y0, ww, y1 - y0, end ? ww / 2 : 0);
      g.fill();
    }
    g.restore();
  }

  drawPerson(p, x, y, T, now, r) {
    const g = this.g;
    const dead = !p.alive;
    const since = dead ? r.t - p.diedAt : 0;
    if (dead && since > 1.6) return;
    const cx = x + T / 2, feet = y + T * 0.9;
    // Colored ring at the feet so you can tell who's who.
    g.fillStyle = 'rgba(40,20,5,.28)'; g.beginPath(); g.ellipse(cx, feet, T * 0.36, T * 0.13, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = p.color; g.lineWidth = Math.max(2, T * 0.08); g.beginPath(); g.ellipse(cx, feet, T * 0.36, T * 0.13, 0, 0, Math.PI * 2); g.stroke();
    const flicker = r.t - p.hitT < 1.2 && !dead && Math.floor(now / 70) % 2 === 0;
    g.save();
    if (dead) g.globalAlpha = Math.max(0, 1 - since / 1.6);
    else if (flicker) g.globalAlpha = 0.45;
    const H = T * 1.55;   // characters stand a bit taller than a tile
    const bs = bomberSheet(p.person), cs = sheet(p.person);
    const frame = p.moving ? Math.floor(now / 120) % 4 : 0;
    const flip = p.face === 'l';
    if (bs) {
      // Bomber sheet: 4x4 cells. Rows: 0 walking toward you, 1 walking away, 2 walking right, 3 [drop bomb, drop bomb, blown up, victory].
      const cw = bs.width / 4, ch = bs.height / 4;
      let row = { d: 0, u: 1, l: 2, r: 2 }[p.face] ?? 0, col = frame;
      if (dead) { row = 3; col = 2; } else if (r.over && r.over.alive?.includes(p.id)) { row = 3; col = 3; }
      else if (p.dropT && r.t - p.dropT < 0.3) { row = 3; col = 0; }
      g.translate(cx, feet); if (flip && row === 2) g.scale(-1, 1);
      g.drawImage(bs, col * cw, row * ch, cw, ch, -H / 2, -H, H, H);
    } else if (cs) {
      // Their usual character sheet until the bomber one is made: idle frames as a walk, plus a little hop.
      const cell = cs.width / 4;
      const row = dead ? 3 : r.over && r.over.alive?.includes(p.id) ? 2 : 0;
      const col = dead ? Math.min(3, Math.floor(since * 6)) : row === 2 ? Math.floor(now / 140) % 4 : frame;
      const hop = p.moving ? Math.abs(Math.sin(now / 90)) * T * 0.12 : 0;
      g.translate(cx, feet - hop); if (flip) g.scale(-1, 1);
      g.drawImage(cs, col * cell, row * cell, cell, cell, -H / 2, -H, H, H);
    } else {
      // No character art: a colored round buddy with their initial.
      const hop = p.moving ? Math.abs(Math.sin(now / 90)) * T * 0.12 : 0;
      g.fillStyle = p.color; g.beginPath(); g.arc(cx, feet - T * 0.45 - hop, T * 0.36, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = Math.max(1, T * 0.05); g.stroke();
      g.fillStyle = '#fff'; g.font = `800 ${Math.round(T * 0.4)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText((p.name || '?')[0].toUpperCase(), cx, feet - T * 0.45 - hop);
    }
    g.restore();
    // Shield bubble
    if (p.alive && p.shield) {
      g.strokeStyle = `rgba(120,200,255,${0.6 + Math.sin(now / 150) * 0.2})`; g.lineWidth = Math.max(2, T * 0.06);
      g.beginPath(); g.ellipse(cx, feet - T * 0.65, T * 0.55, T * 0.75, 0, 0, Math.PI * 2); g.stroke();
    }
    if (this.me === p.id && p.alive && this.s?.phase === 'intro') {
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(cx, feet - T * 0.5, T * (1 + Math.sin(now / 150) * 0.15), 0, Math.PI * 2); g.stroke();
    }
  }

  countdown() {
    const el = this.over.querySelector('.bt-count');
    if (!el || this.s?.phase !== 'intro') return;
    const n = Math.ceil((this.s.startAt - Date.now()) / 1000);
    const txt = n > 0 ? String(Math.min(3, n)) : 'GO!';
    if (el.textContent !== txt) { el.textContent = txt; if (this.sound && n > 0 && n <= 3) sfx('tick'); }
  }

  overlay(s, players) {
    const key = `${s.phase}|${s.round}|${s.mode}|${JSON.stringify(s.wins)}|${s.champ}|${players.length}|${this.buttons}`;
    if (key === this.overKey) return;
    this.overKey = key;
    const need = Math.floor((s.bestOf || 5) / 2) + 1;
    const ids = s.fighters || [];
    const standings = s.mode === 'teams'
      ? `<div class="row">${[0, 1].map((t) => `<span>${dot(TEAM_COLORS[t])} ${TEAM_NAMES[t]}: ${ids.filter((id) => s.teams?.[id] === t).map((id) => esc(nameOf(players, id))).join(', ')} ${'★'.repeat(s.wins?.[`t${t}`] || 0)}</span>`).join('')}</div>`
      : `<div class="row">${ids.map((id) => `<span>${dot(colorOf(s, id))} ${esc(nameOf(players, id))} ${'★'.repeat(s.wins?.[id] || 0)}</span>`).join('')}</div>`;
    let html = '';
    if (s.phase === 'choose') {
      const teamsOk = players.length >= 2;
      html = `<div class="bt-banner"><h2>💣 Boom Town</h2>${this.buttons ? `<div class="bt-choose">
          <button class="btn btn-primary btn-big" data-mode="ffa" data-n="5">Everyone for themselves</button>
          ${teamsOk ? '<button class="btn btn-ghost btn-big" data-mode="teams" data-n="5">Teams</button>' : ''}</div>
          <p class="muted">Blow up crates for power-ups and catch everyone else in your blasts. Last one standing wins the round; first to ${need} wins.</p>`
        : '<p>The host is picking…</p>'}</div>`;
    } else if (s.phase === 'intro') {
      const mine = this.me ? `<p>You're ${dot(colorOf(s, this.me))} <b>${esc(colorName(s, this.me))}</b></p>` : '';
      html = `<div class="bt-banner"><div>Round ${s.round} · first to ${need}</div>${mine}${standings}<div class="bt-count"></div></div>`;
    } else if (s.phase === 'result') {
      const w = s.result?.winner;
      html = `<div class="bt-banner"><h2>${w ? `${dot(winnerColor(s, w))} ${esc(winnerName(s, players, w))} wins the round!` : 'Nobody made it!'}</h2>${standings}</div>`;
    } else if (s.phase === 'over') {
      html = `<div class="bt-banner"><h2>🏆 ${dot(winnerColor(s, s.champ))} ${esc(winnerName(s, players, s.champ))} wins!</h2>${standings}
        ${this.buttons ? '<button class="btn btn-primary btn-big" data-again>Play again</button>' : ''}</div>`;
    }
    this.over.innerHTML = html;
    this.over.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { unlock(); this.send('game:mode', { mode: b.dataset.mode, n: +b.dataset.n }); }));
    this.over.querySelector('[data-again]')?.addEventListener('click', () => { unlock(); this.send('game:again'); });
    this.over.querySelector('.btn-primary')?.focus?.({ preventScroll: true });
  }
}

function roundRect(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// ===================================================================================
// Nearby: the hosting phone packs the round about 15 times a second; the other phones redraw it.
// ===================================================================================
class Broadcaster {
  constructor(write) { this.write = write; this.seq = 0; this.log = []; this.last = 0; }
  note(ev) { this.log.push([++this.seq, ...ev]); if (this.log.length > 40) this.log.splice(0, this.log.length - 40); }
  frame(r, round, now) {
    if (!r || now - this.last < 66) return;
    this.last = now;
    const r2 = (v) => Math.round(v * 100) / 100;
    this.write({
      r: round, t: r2(r.t), g: r.grid.join(''),
      pl: r.people.map((p) => [p.id, p.name, p.color, p.person || '', r2(p.fx), r2(p.fy), p.face, p.moving ? 1 : 0, p.alive ? 1 : 0, p.shield, r2(r.t - p.hitT), r2(p.alive ? 0 : r.t - p.diedAt), p.team]),
      b: r.bombs.map((b) => [r2(b.fx), r2(b.fy), r2(b.t)]),
      f: r.flames.map((f) => [f.x, f.y, f.dir, r2(f.t)]),
      lo: r.loose, fx: r.fx.filter((f) => f.t < 0.1).map((f) => [f.type, f.x, f.y, f.size || 0, f.icon || '']),
      sh: r.shrink ? [r.shrink.i, r.shrink.order.length] : null,
      ov: r.over ? r.over.alive : null,
      ev: this.log.slice(-20),
    });
  }
}

class Mirror {
  constructor(sound) { this.sound = sound; this.r = null; this.seen = 0; this.round = -1; }
  apply(snap) {
    if (!snap) return;
    if (snap.r !== this.round || !this.r) {
      this.round = snap.r;
      this.r = { t: 0, grid: [], people: [], bombs: [], flames: [], loose: {}, fx: [], over: null, mirror: true };
      this.seen = Math.max(0, ...(snap.ev || []).map((e) => e[0]));
      this.map = {};
    }
    const r = this.r;
    r.t = snap.t;
    r.grid = [...(snap.g || '')].map(Number);
    r.people = (snap.pl || []).map(([id, name, color, person, x, y, face, moving, alive, shield, hitAgo, deadAgo, team]) => {
      const p = this.map[id] ||= { id, fx: x, fy: y };
      Object.assign(p, { name, color, person, tx: x, ty: y, face, moving: !!moving, alive: !!alive, shield, hitT: r.t - hitAgo, diedAt: r.t - deadAgo, team });
      return p;
    });
    r.bombs = (snap.b || []).map(([fx, fy, t]) => ({ fx, fy, t }));
    r.flames = (snap.f || []).map(([x, y, dir, t]) => ({ x, y, dir, t }));
    r.loose = snap.lo || {};
    for (const [type, x, y, size, icon] of snap.fx || []) if (!r.fx.some((f) => f.type === type && f.x === x && f.y === y && f.t < 0.3)) r.fx.push({ type, x, y, size, icon, t: 0 });
    r.shrink = snap.sh ? { i: snap.sh[0], order: { length: snap.sh[1] } } : null;
    r.over = snap.ov ? { alive: snap.ov } : null;
    for (const ev of snap.ev || []) { if (ev[0] <= this.seen) continue; this.seen = ev[0]; if (ev[1] === 's') this.sound?.(ev[2]); }
  }
  view(dt) {
    const r = this.r;
    if (!r) return null;
    const k = Math.min(1, dt * 16);
    for (const p of r.people) { p.fx += (p.tx - p.fx) * k; p.fy += (p.ty - p.fy) * k; }
    for (const f of r.fx) f.t += dt;
    r.fx = r.fx.filter((f) => f.t < 0.9);
    return r;
  }
}

// ===================================================================================
// The TV
// ===================================================================================
let tv = null;
export function renderBoard(el, { state: s, players, sendAction, onLive }) {
  if (!tv || !el.contains(tv.root)) {
    tv?.runner.destroy();
    el.innerHTML = '<div class="bt-tv"><div class="bt-hud"></div><div class="bt-arena"></div></div>';
    const root = el.querySelector('.bt-tv');
    const live = { all: {} };
    onLive?.((all) => { live.all = all || {}; });
    const qs = new URLSearchParams(location.search);
    let broadcast = null;
    if (qs.has('phone') && qs.get('room')) {
      let writer = null;
      import('../../js/firebase.js').then((f) => { writer = (snap) => f.set(f.ref(f.db, `rooms/${qs.get('room')}/media/arena`), snap).catch(() => {}); });
      broadcast = new Broadcaster((snap) => writer?.(snap));
    }
    tv = { root, live, runner: new Runner(root.querySelector('.bt-arena'), {
      send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => live.all, buttons: true, broadcast,
      hidden: broadcast ? () => document.body.classList.contains('show-me') : null,
    }) };
    window.__boomBoard = tv.runner;
    const size = () => {
      const top = root.getBoundingClientRect().top + scrollY;
      const page = root.closest('.page');
      const pad = page ? parseFloat(getComputedStyle(page).paddingBottom) || 0 : 0;
      root.style.height = `${Math.max(240, innerHeight - top - pad - 4)}px`;
    };
    size(); addEventListener('resize', size); setTimeout(size, 100);
    root.addEventListener('click', (e) => { if (e.target.closest('[data-mute]')) { setMuted(!isMuted()); unlock(); tv.hudKey = ''; renderBoard(el, { state: s, players, sendAction, onLive }); } });
  }
  tv.runner.update(s, players, tv.live.all);
  const hudKey = JSON.stringify([s.phase, s.mode, s.wins, s.teams, players.map((p) => p.id + p.name), isMuted()]);
  if (hudKey !== tv.hudKey) {
    tv.hudKey = hudKey;
    const ids = s.fighters?.length ? s.fighters : players.map((p) => p.id);
    const chips = s.mode === 'teams'
      ? [0, 1].map((t) => `<span class="bt-chip">${dot(TEAM_COLORS[t])}${TEAM_NAMES[t]} <b>${'★'.repeat(s.wins?.[`t${t}`] || 0)}</b></span>`).join('')
      : ids.map((id) => `<span class="bt-chip">${dot(colorOf(s, id))}${esc(nameOf(players, id))} <b>${'★'.repeat(s.wins?.[id] || 0)}</b></span>`).join('');
    tv.root.querySelector('.bt-hud').innerHTML = `${chips}<span class="bt-chip">First to ${Math.floor((s.bestOf || 5) / 2) + 1}</span><button class="bt-chip" data-mute style="border:0;color:inherit">${isMuted() ? '🔇' : '🔊'}</button>`;
  }
}

// ===================================================================================
// Phones: hold an arrow to walk (slide your thumb to change direction), tap the bomb to drop one.
// ===================================================================================
function controls(padBox, bombBox, push) {
  padBox.innerHTML = `<div class="bt-pad">${['u', 'l', 'r', 'd'].map((d) => `<button data-d="${d}" aria-label="${{ u: 'Up', d: 'Down', l: 'Left', r: 'Right' }[d]}">${{ u: '▲', d: '▼', l: '◀', r: '▶' }[d]}</button>`).join('')}</div>`;
  bombBox.innerHTML = '<button class="bt-bomb" aria-label="Drop a bomb"><span>💣</span>Bomb</button>';
  const pad = padBox.querySelector('.bt-pad'), bomb = bombBox.querySelector('.bt-bomb');
  const inp = { d: '', b: 0 };
  let padTouch = null;
  const show = () => pad.querySelectorAll('[data-d]').forEach((b) => b.classList.toggle('on', b.dataset.d === inp.d));
  const setDir = (d) => { if (d === inp.d) return; inp.d = d; show(); push({ ...inp }); if (d) navigator.vibrate?.(8); };
  // Which arrow a point is over: the pad is split into 4 triangles, so sliding your thumb works anywhere on it.
  const dirAt = (x, y) => {
    const r = pad.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.1) return inp.d;   // the middle keeps whatever you had
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
  };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); padTouch = e.pointerId; pad.setPointerCapture(e.pointerId); setDir(dirAt(e.clientX, e.clientY)); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padTouch) setDir(dirAt(e.clientX, e.clientY)); });
  const lift = (e) => { if (e.pointerId === padTouch) { padTouch = null; setDir(''); } };
  pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  bomb.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); inp.b += 1; push({ ...inp }, true); navigator.vibrate?.(25); bomb.classList.add('on'); setTimeout(() => bomb.classList.remove('on'), 120); });
  // Keyboard: arrows or WASD to walk, space to drop a bomb.
  const held = [];
  const KEYS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r' };
  const kd = (e) => {
    if (e.key === ' ') { if (!e.repeat) { inp.b += 1; push({ ...inp }, true); } e.preventDefault(); return; }
    const d = KEYS[e.key]; if (!d) return;
    e.preventDefault(); if (!held.includes(d)) held.push(d); setDir(held[held.length - 1]);
  };
  const ku = (e) => { const d = KEYS[e.key]; if (!d) return; const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); setDir(held[held.length - 1] || ''); };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  return { inp, reset() { inp.d = ''; show(); }, stop() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
}

const sender = (setLive) => {
  let last = 0, timer = 0;
  return (inp, now) => {
    clearTimeout(timer);
    const go = () => { last = performance.now(); setLive?.({ ...inp, t: Date.now() }); };
    if (now || performance.now() - last > 40) go(); else timer = setTimeout(go, 40);
  };
};

let phone = null;
export function renderPlayer(el, ctx) {
  if (SOLO_PAGE) return renderSolo(el, ctx);
  if (ctx.peek) return renderNearby(el, ctx);
  const { state: s, me, players, sendAction, setLive } = ctx;
  if (!phone || !el.contains(phone.root)) {
    phone?.pad.stop();
    el.innerHTML = '<div class="bt-phone"><div class="bt-me"></div><div class="bt-msg"></div><div class="bt-ctl"><div class="bt-padbox"></div><div class="bt-bombbox"></div></div></div>';
    const root = el.querySelector('.bt-phone');
    phone = { root, pad: controls(root.querySelector('.bt-padbox'), root.querySelector('.bt-bombbox'), sender(setLive)), round: -1 };
  }
  const c = colorOf(s, me);
  phone.root.style.setProperty('--me', c);
  if (s.round !== phone.round && s.phase === 'intro') { phone.round = s.round; phone.pad.reset(); }
  const p = players.find((x) => x.id === me);
  const vip = !!p?.isVip;
  const wins = s.mode === 'teams' ? s.wins?.[`t${s.teams?.[me]}`] : s.wins?.[me];
  const top = `${dot(c)}<span>${esc(colorName(s, me))}<small>${esc(p?.name || '')}</small></span><span class="bt-stat">${'★'.repeat(wins || 0) || '☆'}</span>`;
  if (phone.top !== top) { phone.top = top; phone.root.querySelector('.bt-me').innerHTML = top; }
  let msg = '';
  if (s.phase === 'choose') msg = vip ? `<button class="btn btn-primary" data-mode="ffa">Everyone for themselves</button>${players.length >= 2 ? '<button class="btn btn-ghost" data-mode="teams">Teams</button>' : ''}` : 'The host is picking…';
  else if (s.phase === 'intro') msg = 'Get ready… watch the TV!';
  else if (s.phase === 'play') msg = 'Hold an arrow to walk · 💣 drops a bomb';
  else if (s.phase === 'result') msg = s.result?.winner ? `${esc(winnerName(s, players, s.result.winner))} won the round` : 'Nobody made it!';
  else if (s.phase === 'over') msg = `🏆 ${esc(winnerName(s, players, s.champ))} wins!${vip ? '<br><button class="btn btn-primary" data-again>Play again</button>' : ''}`;
  const m = phone.root.querySelector('.bt-msg');
  if (m.dataset.k !== msg) {
    m.dataset.k = msg; m.innerHTML = msg;
    m.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => sendAction('game:mode', { mode: b.dataset.mode, n: 5 })));
    m.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:again'));
  }
}

function wireQuit(root, leave) {
  const b = root.querySelector('[data-quit]');
  let at = 0;
  b.onclick = () => {
    if (Date.now() - at < 2500) { leave(); return; }
    at = Date.now(); b.textContent = 'Tap again to leave';
    setTimeout(() => { b.textContent = '✕'; }, 2500);
  };
}

function soloShell(el, quit = true) {
  // The solo page has its own ✕ and ? floating top-left, so solo leaves room for them instead of adding another ✕.
  el.innerHTML = `<div class="bt-solo"><div class="bt-solo-bar${quit ? '' : ' room'}">${quit ? '<button data-quit>✕</button>' : ''}<span class="bt-stat"></span><button class="bt-mute" data-mute></button></div>
    <div class="bt-arena"></div><div class="bt-padbox"></div><div class="bt-bombbox"></div></div>`;
  const root = el.querySelector('.bt-solo');
  const mute = root.querySelector('[data-mute]');
  const showMute = () => { mute.textContent = isMuted() ? '🔇' : '🔊'; };
  mute.onclick = () => { setMuted(!isMuted()); unlock(); showMute(); };
  showMute();
  return root;
}

function statLine(s, me, players) {
  if (s.phase === 'choose') return 'Boom Town';
  const need = Math.floor((s.bestOf || 5) / 2) + 1;
  if (s.mode === 'teams') return `${[0, 1].map((t) => `${dot(TEAM_COLORS[t])} ${'★'.repeat(s.wins?.[`t${t}`] || 0) || '–'}`).join(' ')} · first to ${need}`;
  return `${(s.fighters || []).map((id) => `${dot(colorOf(s, id))} ${esc(id === me ? 'You' : nameOf(players, id))} ${'★'.repeat(s.wins?.[id] || 0)}`).join(' &nbsp;')} · first to ${need}`;
}

let solo = null;
function renderSolo(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  if (!solo || !el.contains(solo.root)) {
    solo?.runner.destroy(); solo?.pad.stop();
    const root = soloShell(el, false);
    const inputs = {};
    const pad = controls(root.querySelector('.bt-padbox'), root.querySelector('.bt-bombbox'), (inp) => { inputs[me] = { ...inp }; });
    const runner = new Runner(root.querySelector('.bt-arena'), { send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => ({ ...(ctx.peek?.() || {}), ...inputs }), me, buttons: true });
    solo = { root, runner, pad, inputs, round: -1 };
  }
  solo.root.style.setProperty('--me', colorOf(s, me));
  const live = ctx.peek?.() || {};
  solo.runner.inputs = () => ({ ...live, ...solo.inputs });
  if (s.round !== solo.round && s.phase === 'intro') { solo.round = s.round; solo.pad.reset(); delete solo.inputs[me]; }
  solo.runner.update(s, players, live);
  const st = solo.root.querySelector('.bt-stat'), line = statLine(s, me, players);
  if (st.innerHTML !== line) st.innerHTML = line;
}

let near = null;
function renderNearby(el, { state: s, me, players, sendAction, setLive }) {
  if (!near || !el.contains(near.root)) {
    near?.runner.destroy(); near?.pad.stop(); near?.off?.();
    const root = soloShell(el);
    let host = null;
    try { host = window.parent !== window && window.parent.__boomBoard ? window.parent : null; } catch { host = null; }
    const mirror = new Mirror((n) => sfx(n));
    const box = { off: null };
    if (!host) {
      let code = new URLSearchParams(location.search).get('code');
      try { code ||= JSON.parse(localStorage.getItem('tt-room') || '{}').code; } catch { /* none */ }
      import('../../js/firebase.js').then((f) => { box.off = f.onValue(f.ref(f.db, `rooms/${(code || '').toUpperCase()}/media/arena`), (snap) => mirror.apply(snap.val())); });
    }
    const source = host ? () => host.__boomBoard?.round_ || null : (dt) => mirror.view(dt);
    const pad = controls(root.querySelector('.bt-padbox'), root.querySelector('.bt-bombbox'), sender(setLive));
    const runner = new Runner(root.querySelector('.bt-arena'), { send: (t, p) => sendAction(t, p), inputs: () => ({}), me, source, sound: !!host });
    wireQuit(root, () => {
      if (host) { try { host.document.querySelector('#end')?.click(); host.document.querySelector('#end-yes')?.click(); } catch { /* fine */ } }
      else { localStorage.removeItem('tt-room'); location.replace('index.html'); }
    });
    near = { root, runner, pad, off: () => box.off?.() };
  }
  near.root.style.setProperty('--me', colorOf(s, me));
  near.runner.buttons = !!players.find((x) => x.id === me)?.isVip;
  near.runner.update(s, players, {});
  const st = near.root.querySelector('.bt-stat'), line = statLine(s, me, players);
  if (st.innerHTML !== line) st.innerHTML = line;
}

// Test robots on the TV and robots in solo: they just say "drive me" and how well.
export function startBot({ level, setLive }) {
  let lv = level || 'medium';
  const say = () => setLive?.({ bot: lv, t: Date.now() });
  say();
  return { update() {}, stop() {}, setLevel(v) { lv = v; say(); } };
}
