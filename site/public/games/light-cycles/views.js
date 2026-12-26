// Light Cycles: the TV arena, the phone controller, and solo on one phone.
import { Race, COLS, ROWS, COLORS, COLOR_NAMES, BOOST_TIME, BOOST_RECHARGE } from './sim.js';
import { sfx, unlock, isMuted, setMuted } from '../tanks/sound.js';
import { escapeHtml as esc } from '../../js/catalog.js';

const SOLO_PAGE = /solo\.html$/.test(location.pathname);
const colorOf = (s, id) => COLORS[(s.colors?.[id] ?? 0) % COLORS.length];
const colorName = (s, id) => COLOR_NAMES[(s.colors?.[id] ?? 0) % COLOR_NAMES.length];
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || 'Someone';
const dot = (c) => `<span class="lc-dot" style="--c:${c}"></span>`;

function styles() {
  if (document.getElementById('lc-css')) return;
  const st = document.createElement('style');
  st.id = 'lc-css';
  st.textContent = `
  body.in-game .page:has(.lc-tv) { max-width: none; }
  .lc-tv { display: flex; flex-direction: column; gap: .4rem; }
  .lc-hud { display: flex; gap: .5rem; flex-wrap: wrap; justify-content: center; align-items: center; }
  .lc-chip { display: inline-flex; align-items: center; gap: .35rem; background: rgba(0,0,0,.35); padding: .2rem .65rem; border-radius: 99px; font-weight: 700; }
  .lc-chip b { color: var(--gold); letter-spacing: .1em; }
  .lc-chip.out { opacity: .45; text-decoration: line-through; }
  .lc-dot { display: inline-block; width: .85rem; height: .85rem; border-radius: 50%; background: var(--c); box-shadow: 0 0 8px var(--c); }
  .lc-stage { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; }
  .lc-canvas { display: block; border-radius: 10px; box-shadow: 0 0 0 3px #1d3b5c, 0 12px 40px rgba(0,0,0,.5); }
  .lc-over { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: grid; place-items: center; pointer-events: none; }
  .lc-over > * { pointer-events: auto; }
  .lc-banner { background: rgba(6, 14, 30, .88); color: #e8f6ff; border: 2px solid #2ee6ff; border-radius: 18px; padding: 1rem 1.6rem; text-align: center;
    box-shadow: 0 0 30px rgba(46, 230, 255, .35); max-width: 92%; }
  .lc-banner h2 { margin: .1rem 0 .4rem; font: 800 clamp(1.4rem, 4vw, 2.6rem) var(--display); }
  .lc-banner .lc-count { font: 800 clamp(3rem, 10vw, 6rem)/1 var(--display); color: #2ee6ff; text-shadow: 0 0 18px #2ee6ff; }
  .lc-banner .row { display: flex; gap: .5rem 1rem; flex-wrap: wrap; justify-content: center; font-weight: 700; margin: .3rem 0; }
  .lc-mute { position: absolute; top: .4rem; right: .4rem; background: rgba(0,0,0,.4); border: 0; color: #fff; border-radius: 8px; padding: .2rem .45rem; font-size: 1.1rem; }
  /* Phone controller */
  .lc-phone { display: flex; flex-direction: column; gap: .6rem; align-items: center; touch-action: none; user-select: none; -webkit-user-select: none; }
  .lc-me { display: flex; align-items: center; gap: .5rem; font-weight: 800; }
  .lc-me .lc-dot { width: 1.3rem; height: 1.3rem; }
  .lc-msg { min-height: 1.4em; text-align: center; font-weight: 700; }
  .lc-pad { position: relative; width: min(86vw, 320px, calc(100dvh - 330px)); aspect-ratio: 1; touch-action: none; }
  .lc-pad button { position: absolute; width: 36%; height: 36%; border: 0; border-radius: 22px; background: rgba(255,255,255,.1);
    box-shadow: inset 0 0 0 3px var(--me, #2ee6ff); color: var(--me, #2ee6ff); font-size: 2.4rem; touch-action: none; }
  .lc-pad button.on { background: var(--me, #2ee6ff); color: #06101e; }
  .lc-pad [data-d=u] { left: 32%; top: 0; } .lc-pad [data-d=d] { left: 32%; bottom: 0; }
  .lc-pad [data-d=l] { left: 0; top: 32%; } .lc-pad [data-d=r] { right: 0; top: 32%; }
  .lc-boost { width: min(86vw, 320px); padding: .8rem; border-radius: 16px; border: 0; font: 800 1.3rem var(--display); color: #06101e;
    background: linear-gradient(90deg, var(--gold) var(--fill, 100%), rgba(255,255,255,.2) var(--fill, 100%)); touch-action: none; }
  .lc-boost:disabled { color: rgba(255,255,255,.7); }
  /* Solo on one phone */
  .lc-solo { display: flex; flex-direction: column; gap: .5rem; }
  .lc-solo .lc-arena { width: 100%; }
  .lc-solo .lc-stage { flex: 1 1 auto; width: 100%; height: min(62vw, 40dvh); }
  .lc-solo .lc-pad { width: min(72vw, 280px, calc(100dvh - min(62vw, 40dvh) - 13.5rem)); }
  .lc-solo .lc-boost { width: min(76vw, 300px); padding: .6rem; }
  .lc-solo .lc-hud { font-size: .85rem; }
  `;
  document.head.appendChild(st);
}
styles();

// ===================================================================================
// The arena, shared by the TV and solo.
// ===================================================================================
class Runner {
  constructor(root, { send, inputs, me = null, sound = true, buttons = false }) {
    this.root = root; this.send = send; this.inputs = inputs; this.me = me; this.sound = sound; this.buttons = buttons;
    root.innerHTML = '<div class="lc-stage"><canvas class="lc-canvas"></canvas><div class="lc-over"></div></div>';
    this.stage = root.querySelector('.lc-stage');
    this.canvas = root.querySelector('canvas');
    this.g = this.canvas.getContext('2d');
    this.over = root.querySelector('.lc-over');
    this.race = null; this.round = -1; this.sent = -1; this.last = performance.now();
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(this.stage);
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
    window.__cycles = this;
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }

  fit() {
    const r = this.stage.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    this.cell = Math.max(2, Math.floor(Math.min(r.width / COLS, r.height / ROWS)));
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = this.cell * COLS, h = this.cell * ROWS;
    this.canvas.width = w * dpr; this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`; this.canvas.style.height = `${h}px`;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw(performance.now());
  }

  update(s, players, live = {}) {
    this.s = s; this.players = players;
    if (['intro', 'play', 'result'].includes(s.phase) && s.round !== this.round) {
      this.round = s.round;
      const ids = (s.riders || []).filter((id) => players.some((p) => p.id === id));
      const botIds = {};
      for (const id of ids) if (live[id]?.bot) botIds[id] = live[id].bot;
      this.race = new Race({
        players: ids.map((id) => ({ id, name: nameOf(players, id), color: colorOf(s, id) })),
        botIds, on: (t, d) => this.event(t, d),
      });
      this.seen = {};
    }
    if (s.phase === 'play' && !this.playing) { this.playing = true; if (this.sound) sfx('go'); }
    if (s.phase !== 'play') this.playing = false;
    this.overlay(s, players);
  }

  event(type, d) {
    if (!this.sound) return;
    if (type === 'crash') { sfx('boom'); if (d.id === this.me) navigator.vibrate?.(250); }
    else if (type === 'boost') sfx('rocket');
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const r = this.race;
    if (r && this.s?.phase === 'play') {
      const inp = this.inputs();
      for (const c of r.cycles) {
        const i = inp[c.id];
        if (!i) continue;
        // Test robots and solo robots say "drive me"; the arena's brain does the rest.
        if (i.bot && !c.bot) c.bot = { easy: { look: 40, slip: 0.06, chase: 0 }, medium: { look: 160, slip: 0.015, chase: 0.3 }, hard: { look: 500, slip: 0, chase: 0.7 } }[i.bot] || null;
        else r.setInput(c.id, i);
      }
      r.step(dt);
      if (r.over && r.t - r.overAt > 1.2 && this.sent !== this.round) {
        this.sent = this.round;
        this.send('game:result', { round: this.round, winner: r.over.winner });
        if (this.sound) sfx('win');
      }
    } else r?.stepFx(dt);
    this.draw(now);
    this.countdown();
  }

  draw(now) {
    const g = this.g, c = this.cell, r = this.race;
    if (!c) return;
    const W = c * COLS, H = c * ROWS;
    g.fillStyle = '#06101e'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(46, 230, 255, .07)'; g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x <= COLS; x += 4) { g.moveTo(x * c + .5, 0); g.lineTo(x * c + .5, H); }
    for (let y = 0; y <= ROWS; y += 4) { g.moveTo(0, y * c + .5); g.lineTo(W, y * c + .5); }
    g.stroke();
    if (!r) return;
    // Trails: a soft wide glow, then a bright core.
    const grid = r.grid;
    for (const cy of r.cycles) {
      const k = cy.i + 1;
      const dead = !cy.alive && r.t - cy.diedAt > 0;
      const fade = dead ? Math.max(0.25, 1 - (r.t - cy.diedAt) * 0.8) : 1;
      g.globalAlpha = 0.22 * fade; g.fillStyle = cy.color;
      for (let i = 0; i < grid.length; i++) if (grid[i] === k) g.fillRect((i % COLS) * c, ((i / COLS) | 0) * c, c, c);
      // The bright core, joined up between neighboring cells of the same trail so it reads as a line.
      g.globalAlpha = fade;
      const a = c * 0.3, w = c * 0.4;
      for (let i = 0; i < grid.length; i++) {
        if (grid[i] !== k) continue;
        const x = (i % COLS) * c, y = ((i / COLS) | 0) * c;
        g.fillRect(x + a, y + a, w, w);
        if (i % COLS < COLS - 1 && grid[i + 1] === k && r.linked(i, i + 1)) g.fillRect(x + a, y + a, c, w);
        if (i + COLS < grid.length && grid[i + COLS] === k && r.linked(i, i + COLS)) g.fillRect(x + a, y + a, w, c);
      }
    }
    g.globalAlpha = 1;
    // Heads.
    for (const cy of r.cycles) {
      if (!cy.alive) continue;
      g.save();
      g.shadowColor = cy.color; g.shadowBlur = c * (cy.boostLeft > 0 ? 3 : 1.6);
      g.fillStyle = '#fff';
      g.fillRect(cy.x * c - c * 0.1, cy.y * c - c * 0.1, c * 1.2, c * 1.2);
      g.restore();
      if (this.me === cy.id && this.s?.phase !== 'play') {
        g.strokeStyle = cy.color; g.lineWidth = 2;
        g.beginPath(); g.arc(cy.x * c + c / 2, cy.y * c + c / 2, c * (2.5 + Math.sin(now / 150)), 0, Math.PI * 2); g.stroke();
      }
    }
    // Crash bursts.
    for (const f of r.fx) {
      const k = f.t / 1.2;
      g.strokeStyle = f.color; g.globalAlpha = 1 - k; g.lineWidth = Math.max(2, c * 0.4);
      g.beginPath(); g.arc(f.x * c + c / 2, f.y * c + c / 2, c * (1 + k * 6), 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
    }
  }

  countdown() {
    const el = this.over.querySelector('.lc-count');
    if (!el || this.s?.phase !== 'intro') return;
    const n = Math.ceil((this.s.startAt - Date.now()) / 1000);
    const txt = n > 0 ? String(Math.min(3, n)) : 'GO!';
    if (el.textContent !== txt) { el.textContent = txt; if (this.sound && n > 0 && n <= 3) sfx('tick'); }
  }

  overlay(s, players) {
    const key = `${s.phase}|${s.round}|${JSON.stringify(s.wins)}|${s.champ}|${players.length}`;
    if (key === this.overKey) return;
    this.overKey = key;
    const need = Math.floor((s.bestOf || 5) / 2) + 1;
    const standings = `<div class="row">${(s.riders || []).map((id) => `<span>${dot(colorOf(s, id))} ${esc(nameOf(players, id))} ${'★'.repeat(s.wins?.[id] || 0)}</span>`).join('')}</div>`;
    let html = '';
    if (s.phase === 'intro') {
      const mine = this.me ? `<p>You're ${dot(colorOf(s, this.me))} <b>${esc(colorName(s, this.me))}</b></p>` : '';
      html = `<div class="lc-banner"><div>Round ${s.round} · first to ${need}</div>${mine}<div class="lc-count"></div>${standings}</div>`;
    } else if (s.phase === 'result') {
      const w = s.result?.winner;
      html = `<div class="lc-banner"><h2>${w ? `${dot(colorOf(s, w))} ${esc(nameOf(players, w))} wins the round!` : 'Everybody crashed!'}</h2>${standings}</div>`;
    } else if (s.phase === 'over') {
      html = `<div class="lc-banner"><h2>🏆 ${dot(colorOf(s, s.champ))} ${esc(nameOf(players, s.champ))} wins!</h2>${standings}
        ${this.buttons ? '<button class="btn btn-primary btn-big" data-again>Play again</button>' : ''}</div>`;
    }
    this.over.innerHTML = html;
    this.over.querySelector('[data-again]')?.addEventListener('click', () => { unlock(); this.send('game:again'); });
  }
}

// ===================================================================================
// The TV
// ===================================================================================
let tv = null;
export function renderBoard(el, { state: s, players, sendAction, onLive }) {
  if (!tv || !el.contains(tv.root)) {
    tv?.runner.destroy();
    el.innerHTML = '<div class="lc-tv"><div class="lc-hud"></div><div class="lc-arena" style="position:relative;flex:1;min-height:0;display:flex"></div></div>';
    const root = el.querySelector('.lc-tv');
    const live = { all: {} };
    onLive?.((all) => { live.all = all || {}; });
    tv = { root, live, runner: new Runner(root.querySelector('.lc-arena'), { send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => live.all, buttons: true }) };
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
  const hudKey = JSON.stringify([s.phase, s.round, s.wins, players.map((p) => p.id + p.name), isMuted()]);
  if (hudKey !== tv.hudKey) {
    tv.hudKey = hudKey;
    const need = Math.floor((s.bestOf || 5) / 2) + 1;
    tv.root.querySelector('.lc-hud').innerHTML = `${(s.riders || []).map((id) => `<span class="lc-chip">${dot(colorOf(s, id))}${esc(nameOf(players, id))} <b>${'★'.repeat(s.wins?.[id] || 0)}</b></span>`).join('')}
      <span class="lc-chip">First to ${need}</span><button class="lc-chip" data-mute style="border:0;color:inherit">${isMuted() ? '🔇' : '🔊'}</button>`;
  }
}

// ===================================================================================
// The phone: a big d-pad (tap or swipe) and a boost button.
// ===================================================================================
function controls(root, push) {
  root.innerHTML = `<div class="lc-pad">${['u', 'l', 'r', 'd'].map((d) => `<button data-d="${d}" aria-label="${{ u: 'Up', d: 'Down', l: 'Left', r: 'Right' }[d]}">${{ u: '▲', d: '▼', l: '◀', r: '▶' }[d]}</button>`).join('')}</div>
    <button class="lc-boost" data-boost>⚡ Boost</button>`;
  const pad = root.querySelector('.lc-pad');
  const boostBtn = root.querySelector('[data-boost]');
  const inp = { d: '', b: 0 };
  let start = null, readyAt = 0;
  const setDir = (d) => {
    if (!d || d === inp.d) return;
    inp.d = d; push({ ...inp });
    pad.querySelectorAll('[data-d]').forEach((b) => b.classList.toggle('on', b.dataset.d === d));
    navigator.vibrate?.(12);
  };
  // Tap a button, or swipe anywhere on the pad.
  pad.addEventListener('pointerdown', (e) => {
    unlock();
    e.preventDefault();
    start = { x: e.clientX, y: e.clientY };
    const b = e.target.closest('[data-d]');
    if (b) setDir(b.dataset.d);
  });
  pad.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) < 22) return;
    setDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'));
    start = { x: e.clientX, y: e.clientY };
  });
  addEventListener('pointerup', () => { start = null; });
  boostBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); unlock();
    if (performance.now() < readyAt) return;
    inp.b += 1; push({ ...inp });
    readyAt = performance.now() + (BOOST_TIME + BOOST_RECHARGE) * 1000;
    navigator.vibrate?.(30);
  });
  // Arrow keys and space work too (handy on a laptop).
  const key = (e) => {
    const d = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r' }[e.key];
    if (d) { setDir(d); e.preventDefault(); }
    if (e.key === ' ') { boostBtn.dispatchEvent(new PointerEvent('pointerdown')); e.preventDefault(); }
  };
  addEventListener('keydown', key);
  const tick = setInterval(() => {
    const left = readyAt - performance.now();
    boostBtn.disabled = left > 0;
    boostBtn.style.setProperty('--fill', `${left > 0 ? Math.round(100 * (1 - left / ((BOOST_TIME + BOOST_RECHARGE) * 1000))) : 100}%`);
  }, 120);
  return {
    reset() { inp.d = ''; pad.querySelectorAll('[data-d]').forEach((b) => b.classList.remove('on')); readyAt = 0; },
    stop() { clearInterval(tick); removeEventListener('keydown', key); },
  };
}

let phone = null;
export function renderPlayer(el, ctx) {
  if (SOLO_PAGE) return renderSolo(el, ctx);
  const { state: s, me, players, sendAction, setLive } = ctx;
  if (!phone || !el.contains(phone.root)) {
    phone?.pad.stop();
    el.innerHTML = '<div class="lc-phone"><div class="lc-me"></div><div class="lc-msg"></div><div class="lc-ctl" style="display:flex;flex-direction:column;gap:.7rem;align-items:center"></div></div>';
    const root = el.querySelector('.lc-phone');
    let lastSend = 0, timer = 0;
    const push = (inp) => {
      clearTimeout(timer);
      const go = () => { lastSend = performance.now(); setLive?.({ ...inp, t: Date.now() }); };
      if (performance.now() - lastSend > 40) go(); else timer = setTimeout(go, 40);
    };
    phone = { root, pad: controls(root.querySelector('.lc-ctl'), push), round: -1 };
  }
  const c = colorOf(s, me);
  phone.root.style.setProperty('--me', c);
  if (s.round !== phone.round && s.phase === 'intro') { phone.round = s.round; phone.pad.reset(); }
  const me_ = players.find((p) => p.id === me);
  const top = `${dot(c)}<span>${esc(colorName(s, me))} · ${esc(me_?.name || '')}</span><span style="color:var(--gold)">${'★'.repeat(s.wins?.[me] || 0) || '☆'}</span>`;
  if (phone.top !== top) { phone.top = top; phone.root.querySelector('.lc-me').innerHTML = top; }
  const need = Math.floor((s.bestOf || 5) / 2) + 1;
  const msg = s.phase === 'intro' ? 'Get ready… watch the TV!'
    : s.phase === 'play' ? 'Steer! Don\'t hit any walls or trails.'
    : s.phase === 'result' ? (s.result?.winner === me ? 'You won the round! 🎉' : `${esc(nameOf(players, s.result?.winner))} won the round`)
    : s.phase === 'over' ? (s.champ === me ? '🏆 You win!' : `${esc(nameOf(players, s.champ))} wins (first to ${need})`) : '';
  const msgEl = phone.root.querySelector('.lc-msg');
  const again = s.phase === 'over' && me_?.isVip ? '<br><button class="btn btn-primary" data-again style="margin-top:.4rem">Play again</button>' : '';
  if (msgEl.dataset.k !== msg + again) {
    msgEl.dataset.k = msg + again; msgEl.innerHTML = msg + again;
    msgEl.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:again'));
  }
}

let solo = null;
function renderSolo(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  if (!solo || !el.contains(solo.root)) {
    solo?.runner.destroy(); solo?.pad.stop();
    el.innerHTML = '<div class="lc-solo"><div class="lc-hud"></div><div class="lc-arena" style="position:relative;display:flex"></div><div class="lc-ctl" style="display:flex;flex-direction:column;gap:.5rem;align-items:center"></div></div>';
    const root = el.querySelector('.lc-solo');
    const inputs = {};
    const pad = controls(root.querySelector('.lc-ctl'), (inp) => { inputs[me] = inp; });
    const runner = new Runner(root.querySelector('.lc-arena'), { send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => ({ ...(ctx.peek?.() || {}), ...inputs }), me, buttons: true });
    solo = { root, runner, pad, inputs, round: -1 };
  }
  solo.root.style.setProperty('--me', colorOf(s, me));
  // Robots tell the arena how hard to ride through the "live" channel.
  const live = ctx.peek?.() || {};
  solo.runner.inputs = () => ({ ...live, ...solo.inputs });
  if (s.round !== solo.round && s.phase === 'intro') { solo.round = s.round; solo.pad.reset(); delete solo.inputs[me]; }
  solo.runner.update(s, players, live);
  const hud = `${(s.riders || []).map((id) => `<span class="lc-chip">${dot(colorOf(s, id))}${esc(id === me ? 'You' : nameOf(players, id))} <b>${'★'.repeat(s.wins?.[id] || 0)}</b></span>`).join('')}`;
  const h = solo.root.querySelector('.lc-hud');
  if (h.dataset.k !== hud) { h.dataset.k = hud; h.innerHTML = hud; }
}

// Test robots (TV) and solo robots: just say "drive me" and how well.
export function startBot({ level, setLive }) {
  let lv = level || 'medium';
  const say = () => setLive?.({ bot: lv, t: Date.now() });
  say();
  return { update() {}, stop() {}, setLevel(v) { lv = v; say(); } };
}
