// Felt Karts: the TV race, the phone controller, solo on one phone, and play nearby (no TV).
import { Race, TRACKS, buildTrack, boxSpots, COLORS, COLOR_NAMES, FIELD, LAPS, POINTS } from './sim.js';
import { Arena, Chase, artUrl } from './draw.js';
import { sfx, unlock, isMuted, setMuted } from '../tanks/sound.js';
import { escapeHtml as esc } from '../../js/catalog.js';
import { pickRobots, spriteHtml } from '../../js/people.js';

const SOLO_PAGE = /solo\.html$/.test(location.pathname);
const colorOf = (s, id) => COLORS[(s.colors?.[id] ?? 0) % COLORS.length];
const colorName = (s, id) => COLOR_NAMES[(s.colors?.[id] ?? 0) % COLOR_NAMES.length];
const nameOf = (players, id) => players.find((p) => p.id === id)?.name || 'Someone';
const dot = (c) => `<span class="kt-dot" style="--c:${c}"></span>`;
const ord = (n) => (n ? `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th'}` : '–');
const ITEM_ICON = { boost: `<img src="${artUrl('rocket')}" alt="Rocket">`, oil: `<img src="${artUrl('oil')}" alt="Oil">` };
const trackName = (s) => TRACKS[(s.track ?? 0) % TRACKS.length].name;
const r2 = (v) => Math.round(v * 100) / 100;
// Follow cam: turn with your kart (default) or keep the track north-up. Remembered per phone.
const CAM_KEY = 'kt-cam-north';
const camRotate = () => { try { return localStorage.getItem(CAM_KEY) !== '1'; } catch { return true; } };
const toggleCam = () => { try { localStorage.setItem(CAM_KEY, camRotate() ? '1' : '0'); } catch { /* fine */ } };

function styles() {
  if (document.getElementById('kt-css')) return;
  const st = document.createElement('style');
  st.id = 'kt-css';
  st.textContent = `
  body.in-game .page:has(.kt-tv) { max-width: none; }
  .kt-tv { display: flex; flex-direction: column; gap: .4rem; }
  .kt-hud { display: flex; gap: .5rem; flex-wrap: wrap; justify-content: center; align-items: center; }
  .kt-chip { display: inline-flex; align-items: center; gap: .35rem; background: rgba(0,0,0,.35); padding: .2rem .65rem; border-radius: 99px; font-weight: 700; border: 0; color: inherit; }
  .kt-chip b { color: var(--gold); }
  .kt-dot { display: inline-block; width: .85rem; height: .85rem; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 2px rgba(255,255,255,.7); flex: none; }
  .kt-arena { position: relative; flex: 1; min-height: 0; display: flex; }
  .kt-stage { position: relative; flex: 1; min-height: 0; display: grid; place-items: center; }
  .kt-stage canvas { display: block; border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,.5); }
  .kt-side { position: absolute; left: .4rem; top: .4rem; display: grid; gap: .2rem; background: rgba(0,0,0,.5); border-radius: 12px; padding: .45rem .6rem; font-weight: 700; font-size: clamp(.8rem, 1.6vw, 1.15rem); pointer-events: none; }
  .kt-side:empty { display: none; }
  .kt-pick { display: flex; gap: .7rem; justify-content: center; flex-wrap: wrap; margin-top: .7rem; }
  .kt-stage.chase { display: block; }
  .kt-stage.chase canvas { border-radius: 0; box-shadow: none; }
  .kt-side .lap { color: var(--gold); font-weight: 800; }
  .kt-side .row { display: flex; align-items: center; gap: .4rem; }
  .kt-side .row i { font-style: normal; width: 2.2em; opacity: .85; }
  .kt-over { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
  .kt-over > * { pointer-events: auto; }
  .kt-banner { background: rgba(10, 32, 20, .92); color: #fff; border: 3px solid var(--gold, #f5c542); border-radius: 18px; padding: .9rem 1.4rem; text-align: center; max-width: 92%; max-height: 92%; overflow: hidden; box-shadow: 0 12px 40px rgba(0,0,0,.5); }
  .kt-banner h2 { margin: .1rem 0 .4rem; font: 800 clamp(1.3rem, 3.6vw, 2.5rem) var(--display, system-ui); }
  .kt-banner .sub { opacity: .8; font-weight: 700; }
  .kt-count { font: 800 clamp(2.6rem, 9vw, 5.5rem)/1 var(--display, system-ui); color: var(--gold, #f5c542); min-height: 1em; }
  .kt-grid { display: flex; flex-wrap: wrap; gap: .2rem .8rem; justify-content: center; margin-top: .4rem; }
  .kt-grid figure { margin: 0; display: grid; justify-items: center; font-weight: 700; font-size: .9rem; }
  .kt-table { display: grid; grid-template-columns: auto auto 1fr auto auto; gap: .15rem .7rem; text-align: left; font-weight: 700; align-items: center; margin: .3rem auto 0; }
  .kt-table .pts { color: var(--gold, #f5c542); text-align: right; }
  .kt-table .gain { opacity: .75; text-align: right; }
  .kt-table .me { color: #ffeb3b; }
  /* Phone controller */
  .kt-phone { display: flex; flex-direction: column; gap: .5rem; touch-action: none; user-select: none; -webkit-user-select: none; }
  .kt-me { display: flex; align-items: center; gap: .6rem; font-weight: 800; justify-content: space-between; }
  .kt-me .who { display: flex; align-items: center; gap: .45rem; min-width: 0; }
  .kt-me .who span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .kt-place { font: 800 clamp(1.8rem, 9vw, 3rem)/1 var(--display, system-ui); color: var(--gold, #f5c542); }
  .kt-place small { font-size: .45em; color: #fff; opacity: .8; margin-left: .3em; }
  .kt-msg { text-align: center; font-weight: 700; min-height: 1.3em; }
  .kt-ctl { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-end; touch-action: none; }
  .kt-ctl .grp { display: flex; gap: .7rem; }
  .kt-ctl button { width: var(--b, min(24vw, 110px)); aspect-ratio: 1; border-radius: 50%; border: 3px solid rgba(255,255,255,.35); background: rgba(255,255,255,.12); color: #fff;
    font: 800 clamp(1rem, 5vw, 1.9rem) var(--display, system-ui); touch-action: none; display: grid; place-items: center; padding: 0; line-height: 1.05; }
  .kt-ctl button .ic img { width: 62%; height: auto; display: block; margin: 0 auto; pointer-events: none; }
  .kt-ctl button small { display: block; font-size: .5em; opacity: .85; }
  .kt-ctl button.on { background: var(--me, #f5c542); color: #111; border-color: #fff; }
  .kt-ctl [data-k=i] { border-color: var(--gold, #f5c542); }
  .kt-ctl [data-k=i].has { background: rgba(245,197,66,.3); }
  .kt-ctl.tilting .steer { visibility: hidden; }
  .kt-tilt { align-self: center; background: rgba(0,0,0,.3); border: 0; color: #fff; padding: .45rem .9rem; border-radius: 99px; font-weight: 700; }
  .kt-tilt.on { background: var(--gold, #f5c542); color: #111; }
  /* Solo and nearby: the race on top, buttons under it (sideways: buttons over the corners). */
  .kt-solo { position: relative; display: flex; flex-direction: column; gap: .35rem; touch-action: none; user-select: none; -webkit-user-select: none; }
  .kt-solo .kt-bar { display: flex; align-items: center; gap: .6rem; font-weight: 800; }
  .kt-solo .kt-bar .grow { flex: 1; }
  .kt-solo .kt-bar button { background: rgba(0,0,0,.35); border: 0; color: #fff; border-radius: 8px; padding: .25rem .55rem; font-size: 1rem; }
  .kt-solo .kt-ctl { --b: min(21vw, 92px, 12dvh); }
  @media (orientation: landscape) {
    .kt-solo .kt-ctl { position: absolute; left: .3rem; right: .3rem; bottom: .3rem; pointer-events: none; --b: min(15vw, 17dvh, 100px); }
    .kt-solo .kt-ctl button { pointer-events: auto; background: rgba(0,0,0,.28); }
    .kt-solo .kt-tilt { position: absolute; bottom: .3rem; left: 50%; transform: translateX(-50%); }
    .kt-solo .kt-place { font-size: 1.5rem; }
  }
  `;
  document.head.appendChild(st);
}
styles();

// ===================================================================================
// A race seen from another phone ("play nearby"): rebuilt from snapshots the hosting phone sends.
// ===================================================================================
class Mirror {
  /** me + input(): your own kart moves the moment you steer, then gets nudged to where the TV says it is. */
  constructor({ me = null, input = null } = {}) { this.v = null; this.map = {}; this.me = me; this.input = input; this.lastAt = 0; }
  apply(snap, lag = 0.12) {
    if (!snap) return;
    // Snapshots come two ways (direct line and Firebase): skip ones older than what we have.
    if (snap.r === this.round && snap.at && snap.at <= this.lastAt) return;
    this.lastAt = snap.at || 0; this.lag = lag; this.rxAt = performance.now();
    if (!this.v || snap.tr !== this.trIdx || snap.r !== this.round) {
      this.trIdx = snap.tr; this.round = snap.r;
      const tr = buildTrack(TRACKS[snap.tr % TRACKS.length]);
      this.v = { tr, karts: [], boxes: boxSpots(tr).map(([x, y]) => ({ x, y, t: 0 })), slicks: [] };
      this.map = {};
    }
    const v = this.v;
    v.karts = (snap.k || []).map(([id, name, person, color, x, y, a, boost, dc, laps, pos, item, done, spin, sv]) => {
      let k = this.map[id];
      if (!k) k = this.map[id] = { id, x, y, a, v: sv || 0 };
      Object.assign(k, { name, person, color, tx: x, ty: y, ta: a, sv: sv || 0, boost, dc, laps, pos, item, done: !!done, spin: !!spin });
      return k;
    });
    v.slicks = (snap.sl || []).map(([x, y]) => ({ x, y }));
    [...(snap.bx || '')].forEach((c, i) => { if (v.boxes[i]) v.boxes[i].t = c === '1' ? 0 : 1; });
  }
  view(dt) {
    if (!this.v) return null;
    const f = Math.min(1, dt * 14);
    for (const k of this.v.karts) {
      if (k.id === this.me && !k.spin && this.input) { this.predict(k, dt); continue; }
      k.x += (k.tx - k.x) * f; k.y += (k.ty - k.y) * f;
      let d = k.ta - k.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      k.a += d * f;
    }
    return this.v;
  }
  predict(k, dt) {
    const inp = this.input() || {};
    const steer = Math.max(-1, Math.min(1, Number(inp.s) || 0));
    k.v += (k.sv - k.v) * Math.min(1, dt * 5);
    if (!k.done) k.a += steer * 2.5 * (inp.d ? 1.45 : 1) * Math.min(1, k.v / 110) * dt;
    k.x += Math.cos(k.a) * k.v * dt; k.y += Math.sin(k.a) * k.v * dt;
    // Where the TV's kart is by now (its snapshot is a little old), and drift toward that.
    const lag = (this.lag || 0.1) + (performance.now() - (this.rxAt || 0)) / 1000;
    const ex = k.tx + Math.cos(k.ta) * k.sv * lag, ey = k.ty + Math.sin(k.ta) * k.sv * lag;
    if (Math.hypot(ex - k.x, ey - k.y) > 70) { k.x = ex; k.y = ey; k.a = k.ta; return; }
    const p = Math.min(1, dt * 3);
    k.x += (ex - k.x) * p; k.y += (ey - k.y) * p;
    let d = k.ta - k.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    k.a += d * Math.min(1, dt * 2.5);
  }
}

function snapshot(r, s) {
  return {
    r: s.round, tr: s.track, at: Date.now(),
    k: r.karts.map((k) => [k.id, k.name, k.person || '', k.color, r2(k.x), r2(k.y), r2(k.a), k.boost > 0 ? 1 : 0, r2(k.dc), k.laps, k.pos || 0, k.item || '', k.done ? 1 : 0, k.spin > 0 ? 1 : 0, Math.round(k.v)]),
    sl: r.slicks.map((x) => [r2(x.x), r2(x.y)]),
    bx: r.boxes.map((b) => (b.t > 0 ? 0 : 1)).join(''),
  };
}

// ===================================================================================
// The race on a screen: the TV, the hosting phone, or your phone in solo.
// ===================================================================================
class Runner {
  constructor(root, { send, inputs, me = null, sound = true, buttons = false, rotate = false, source = null, broadcast = null, hud = null, compact = false, onMe = null, chase = false, solo = false }) {
    Object.assign(this, { root, send, inputs, me, sound, buttons, rotate, source, broadcast, hud, compact, onMe, chase, solo });
    root.innerHTML = `<div class="kt-stage${chase ? ' chase' : ''}"><canvas></canvas><div class="kt-side"></div><div class="kt-over"></div></div>`;
    this.stage = root.querySelector('.kt-stage');
    this.side = root.querySelector('.kt-side');
    this.over = root.querySelector('.kt-over');
    this.arena = chase ? new Chase(root.querySelector('canvas')) : new Arena(root.querySelector('canvas'));
    this.race = null; this.round = -1; this.sent = -1; this.last = performance.now(); this.lastSnap = 0; this.lastHud = 0;
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(this.stage);
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }

  fit() {
    const r = this.stage.getBoundingClientRect();
    this.arena.fit(r.width, r.height, this.rotate);
  }

  update(s, players, live = {}) {
    this.s = s; this.players = players;
    if (!this.source && ['intro', 'play', 'result'].includes(s.phase) && s.round !== this.round) this.newRace(s, players, live);
    if (s.phase === 'play' && !this.playing) { this.playing = true; if (this.sound) sfx('go'); }
    if (s.phase !== 'play') this.playing = false;
    this.overlay(s, players);
  }

  newRace(s, players, live) {
    this.round = s.round;
    const ids = (s.racers || []).filter((id) => players.some((p) => p.id === id));
    const racers = ids.map((id) => {
      const p = players.find((x) => x.id === id);
      return { id, name: p?.name || 'Racer', person: p?.person || '', color: colorOf(s, id), bot: live[id]?.bot || null };
    });
    // A small field gets robot karts to race against (they score no cup points).
    if (racers.length < FIELD) {
      const used = new Set(racers.map((r) => r.color));
      const free = COLORS.filter((c) => !used.has(c));
      pickRobots(FIELD - racers.length, racers.map((r) => r.name)).forEach((rb, i) => {
        racers.push({ id: `cpu${i}`, name: rb.name, person: rb.person, color: free[i % free.length], cpu: true });
      });
    }
    this.race = new Race({ track: s.track, racers, on: (t, d) => this.event(t, d) });
    this.race.standings().forEach((k, i) => { k.pos = i + 1; });
    this.arena.forget();
    this.sideKey = '';
  }

  event(type, d) {
    const mine = d.id === this.me;
    if (mine) navigator.vibrate?.({ item: 20, spin: 200, boost: 30, finish: [60, 40, 120] }[type] || 0);
    if (!this.sound) return;
    if (type === 'item' && (mine || !this.me)) sfx('pop');
    else if (type === 'boost') sfx('rocket');
    else if (type === 'spin') sfx('hit');
    else if (type === 'drop') sfx('mine');
    else if (type === 'lap' && mine) sfx('bounce');
    else if (type === 'finish') sfx(mine || (!this.me && d.place === 1) ? 'win' : 'tick');
  }

  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const s = this.s || {};
    const r = this.race;
    if (!this.source && r && s.round === this.round) {
      if (s.phase === 'play') {
        const inp = this.inputs() || {};
        for (const k of r.karts) {
          if (k.cpu) continue;
          const i = inp[k.id];
          if (!i) continue;
          if (i.bot) { if (!k.bot) k.bot = i.bot; }
          else r.setInput(k.id, i);
        }
        r.step(dt);
        if (r.over && r.t - r.over.at > 1.5 && this.sent !== this.round) {
          this.sent = this.round;
          const places = {};
          for (const k of r.karts) if (!k.cpu) places[k.id] = k.place;
          this.send('game:result', { round: this.round, places });
        }
      } else if (s.phase !== 'intro') r.stepIdle(dt);
      r.standings().forEach((k, i) => { k.pos = k.done ? k.place : i + 1; });
      if (this.broadcast && now - this.lastSnap > 48) { this.lastSnap = now; this.broadcast(snapshot(r, s), now); }
      if (this.hud && now - this.lastHud > 250) {
        this.lastHud = now;
        const k = {};
        for (const x of r.karts) if (!x.cpu) k[x.id] = [x.pos, Math.min(LAPS, x.laps + 1), x.item || '', x.done ? 1 : 0];
        this.hud({ r: this.round, k });
      }
    }
    const view = this.source ? this.source(dt) : (s.round === this.round ? r : null);
    this.arena.draw(view, { me: this.me, labels: s.phase === 'intro', now, rotate: camRotate() });
    this.countdown();
    this.standings(view);
    if (this.onMe && view && this.me && s.phase === 'play') {
      const k = view.karts.find((x) => x.id === this.me);
      if (k) {
        const key = `${s.round}|${k.pos}|${k.laps}|${k.item}|${k.done}|${view.karts.length}`;
        if (key !== this.meKey) { this.meKey = key; this.onMe({ pos: k.pos, lap: Math.min(LAPS, k.laps + 1), item: k.item || '', done: !!k.done, n: view.karts.length }); }
      }
    }
  }

  standings(view) {
    if (this.compact || !view || !['play', 'result', 'intro'].includes(this.s?.phase)) { if (this.side.innerHTML) this.side.innerHTML = ''; this.sideKey = ''; return; }
    const ks = [...view.karts].sort((a, b) => (a.pos || 99) - (b.pos || 99));
    const lead = Math.min(LAPS, Math.max(...ks.map((k) => k.laps)) + 1);
    const key = `${lead}|${ks.map((k) => k.id + (k.done ? '!' : '')).join(',')}`;
    if (key === this.sideKey) return;
    this.sideKey = key;
    this.side.innerHTML = `<div class="lap">Lap ${lead}/${LAPS}</div>${ks.map((k, i) => `<div class="row"><i>${ord(k.pos || i + 1)}</i>${dot(k.color)}<span>${esc(k.name)}${k.done ? ' 🏁' : ''}</span></div>`).join('')}`;
  }

  countdown() {
    const el = this.over.querySelector('.kt-count');
    if (!el || this.s?.phase !== 'intro') return;
    const n = Math.ceil((this.s.startAt - Date.now()) / 1000);
    const txt = n > 3 ? '' : n > 0 ? String(n) : 'GO!';
    if (el.textContent !== txt) { el.textContent = txt; if (this.sound && n > 0 && n <= 3) sfx('tick'); }
  }

  overlay(s, players) {
    const key = `${s.phase}|${s.round}|${JSON.stringify(s.points)}|${s.champ}|${players.map((p) => p.id + p.name).join()}|${this.buttons}`;
    if (key === this.overKey) return;
    this.overKey = key;
    const me = this.me;
    const pts = (id) => s.points?.[id] || 0;
    const table = (ids, gain) => `<div class="kt-table">${ids.map((id, i) => `
      <span>${gain ? ord(s.last?.places?.[id]) : ord(i + 1)}</span>${dot(colorOf(s, id))}<span class="${id === me ? 'me' : ''}">${esc(id === me && this.compact ? 'You' : nameOf(players, id))}</span>
      <span class="gain">${gain ? `+${POINTS[(s.last?.places?.[id] || 99) - 1] || 0}` : ''}</span><span class="pts">${pts(id)}</span>`).join('')}</div>`;
    const byPoints = (ids) => [...ids].sort((a, b) => pts(b) - pts(a));
    let html = '';
    if (s.phase === 'choose') {
      const [a, b] = this.solo ? ['🗺️ Whole track', '🎥 Follow cam'] : ['📺 Race on the TV', '📱 Race on phones'];
      const sub = this.solo ? 'See the whole track, or a close-up that follows your kart.' : 'Everyone watches the TV, or each phone follows its own kart up close.';
      html = `<div class="kt-banner"><h2>How do you want to race?</h2><div class="sub">${sub}</div>
        ${this.buttons ? `<div class="kt-pick"><button class="btn btn-primary btn-big" data-view="tv">${a}</button><button class="btn btn-primary btn-big" data-view="phones">${b}</button></div>` : '<div class="sub" style="margin-top:.5rem">Waiting for a pick…</div>'}</div>`;
    } else if (s.phase === 'intro') {
      const ids = (s.racers || []).filter((id) => players.some((p) => p.id === id));
      const grid = this.compact ? '' : `<div class="kt-grid">${ids.map((id) => { const p = players.find((x) => x.id === id);
        return `<figure>${spriteHtml(p?.person, 'waving', 64) || dot(colorOf(s, id))}<figcaption>${dot(colorOf(s, id))} ${esc(p?.name || '')}</figcaption></figure>`; }).join('')}</div>`;
      html = `<div class="kt-banner"><div class="sub">Race ${s.round} of ${s.races} · ${LAPS} laps</div><h2>${esc(trackName(s))}</h2>
        ${me ? `<div>You're the ${dot(colorOf(s, me))} <b>${esc(colorName(s, me))}</b> kart</div>` : ''}<div class="kt-count"></div>${grid}</div>`;
    } else if (s.phase === 'result') {
      const ids = Object.keys(s.last?.places || {}).sort((a, b) => s.last.places[a] - s.last.places[b]);
      html = `<div class="kt-banner"><h2>Race ${s.round} results</h2>${table(ids, true)}<div class="sub" style="margin-top:.4rem">Next: race ${s.round + 1} of ${s.races}</div></div>`;
    } else if (s.phase === 'over') {
      const ids = byPoints(Object.keys(s.points || {}).filter((id) => players.some((p) => p.id === id)));
      const champ = players.find((p) => p.id === s.champ);
      html = `<div class="kt-banner">${this.compact ? '' : spriteHtml(champ?.person, 'cheering', 96)}<h2>🏆 ${s.champ === me ? 'You win' : `${esc(champ?.name || 'Someone')} wins`} the Felt Cup!</h2>${table(ids, false)}
        ${this.buttons ? '<button class="btn btn-primary btn-big" data-again style="margin-top:.6rem">Race again</button>' : ''}</div>`;
    }
    this.over.innerHTML = html;
    this.over.querySelector('[data-again]')?.addEventListener('click', () => { unlock(); this.send('game:again'); });
    this.over.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { unlock(); this.send('game:view', { view: b.dataset.view }); }));
  }
}

// ===================================================================================
// The TV (or the hosting phone, which also sends the race to the other phones)
// ===================================================================================
let tv = null;
export function renderBoard(el, { state: s, players, sendAction, onLive, sendLive }) {
  if (!tv || !el.contains(tv.root)) {
    tv?.runner.destroy();
    el.innerHTML = '<div class="kt-tv"><div class="kt-hud"></div><div class="kt-arena"></div></div>';
    const root = el.querySelector('.kt-tv');
    const live = { all: {} };
    onLive?.((all) => { live.all = all || {}; });
    const qs = new URLSearchParams(location.search);
    const room = qs.get('room');
    // Phones learn their place, lap and item from a little scoreboard the TV keeps up to date.
    // Hosting from a phone (no TV): send the whole race instead, so the other phones can draw it.
    let write = null, lastHud = '', lastFb = 0;
    if (room) import('../../js/firebase.js').then((f) => { write = (path, v) => f.set(f.ref(f.db, `rooms/${room}/media/${path}`), v).catch(() => {}); });
    const nearby = qs.has('phone');
    tv = {
      root, live,
      runner: new Runner(root.querySelector('.kt-arena'), {
        send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => live.all, buttons: true,
        // The whole race for phones to draw: play nearby, or the follow cam (straight down each phone's
        // direct line when there is one, and through Firebase a bit less often for everyone else).
        broadcast: (snap, now) => {
          if (nearby) { if (now - lastFb > 64) { lastFb = now; write?.('karena', snap); } return; }
          if (tv.runner.s?.view !== 'phones') return;
          sendLive?.({ kt: snap });
          if (now - lastFb > 100) { lastFb = now; write?.('karena', snap); }
        },
        hud: nearby ? null : (h) => { const j = JSON.stringify(h); if (j !== lastHud) { lastHud = j; write?.('khud', h); } },
      }),
    };
    window.__kartsBoard = tv.runner;
    const size = () => {
      const top = root.getBoundingClientRect().top + scrollY;
      const page = root.closest('.page');
      const pad = page ? parseFloat(getComputedStyle(page).paddingBottom) || 0 : 0;
      root.style.height = `${Math.max(240, innerHeight - top - pad - 4)}px`;
    };
    size(); addEventListener('resize', size); setTimeout(size, 100);
    root.addEventListener('click', (e) => { if (e.target.closest('[data-mute]')) { setMuted(!isMuted()); unlock(); tv.hudKey = ''; renderBoard(el, { state: s, players, sendAction, onLive, sendLive }); } });
  }
  tv.runner.update(s, players, tv.live.all);
  const hudKey = JSON.stringify([s.phase, s.round, s.points, players.map((p) => p.id + p.name), isMuted()]);
  if (hudKey !== tv.hudKey) {
    tv.hudKey = hudKey;
    const ids = (s.racers || []).filter((id) => players.some((p) => p.id === id));
    tv.root.querySelector('.kt-hud').innerHTML = `<span class="kt-chip">🏁 Felt Cup · race ${Math.max(1, s.round)} of ${s.races}</span>
      ${ids.map((id) => `<span class="kt-chip">${dot(colorOf(s, id))}${esc(nameOf(players, id))} <b>${s.points?.[id] || 0}</b></span>`).join('')}
      <button class="kt-chip" data-mute>${isMuted() ? '🔇' : '🔊'}</button>`;
  }
}

// ===================================================================================
// The phone controller: steer, drift, item. Buttons, or tilt the phone like a wheel.
// ===================================================================================
function controls(box, push) {
  box.innerHTML = `<div class="kt-ctl">
      <div class="grp steer"><button data-k="l" aria-label="Steer left">◀</button><button data-k="r" aria-label="Steer right">▶</button></div>
      <div class="grp"><button data-k="d">Drift<small>hold</small></button><button data-k="i"><span class="ic">–</span><small>item</small></button></div>
    </div>
    <button class="kt-tilt" type="button">📱 Tilt to steer: off</button>`;
  const ctl = box.querySelector('.kt-ctl');
  const tiltBtn = box.querySelector('.kt-tilt');
  const inp = { s: 0, d: 0, i: 0 };
  const held = { l: 0, r: 0 };
  let tilt = false, tiltS = 0;
  const steer = () => { inp.s = tilt ? tiltS : held.r - held.l; };
  const send = (force) => { steer(); push({ ...inp }, force); };
  ctl.querySelectorAll('[data-k]').forEach((b) => {
    const k = b.dataset.k;
    const down = (e) => {
      e.preventDefault(); unlock();
      try { b.setPointerCapture(e.pointerId); } catch { /* fine */ }
      b.classList.add('on');
      if (k === 'l' || k === 'r') held[k] = 1;
      else if (k === 'd') inp.d = 1;
      else { inp.i += 1; navigator.vibrate?.(25); }
      send(true);
    };
    const up = (e) => {
      e.preventDefault();
      b.classList.remove('on');
      if (k === 'l' || k === 'r') held[k] = 0;
      else if (k === 'd') inp.d = 0;
      else return;
      send(true);
    };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  // Tilt: hold the phone sideways like a steering wheel.
  const orient = (e) => {
    const ang = screen.orientation?.angle ?? window.orientation ?? 0;
    let v = ang === 90 ? e.beta : (ang === 270 || ang === -90) ? -e.beta : e.gamma;
    v = Number(v) || 0;
    const dead = 4, full = 28;
    const s = Math.abs(v) < dead ? 0 : Math.max(-1, Math.min(1, (v - Math.sign(v) * dead) / (full - dead)));
    if (Math.abs(s - tiltS) > 0.04 || (s === 0 && tiltS !== 0)) { tiltS = s; send(false); }
  };
  tiltBtn.addEventListener('click', async () => {
    unlock();
    if (!tilt) {
      try { if (typeof DeviceOrientationEvent?.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch { return; }
      addEventListener('deviceorientation', orient);
    } else removeEventListener('deviceorientation', orient);
    tilt = !tilt; tiltS = 0;
    tiltBtn.classList.toggle('on', tilt);
    tiltBtn.textContent = `📱 Tilt to steer: ${tilt ? 'on' : 'off'}`;
    ctl.classList.toggle('tilting', tilt);
    send(true);
  });
  // Keyboard (handy on a laptop): arrows or A/D steer, space or shift drifts, E or Enter uses the item.
  const keys = new Set();
  const kd = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'a', 'd', ' ', 'shift', 'e', 'enter'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === 'e' || k === 'enter') inp.i += 1;
    keyState(); send(true);
  };
  const ku = (e) => { keys.delete(e.key.toLowerCase()); keyState(); send(true); };
  const keyState = () => {
    const on = (k) => !!ctl.querySelector(`[data-k=${k}].on`);
    held.l = keys.has('arrowleft') || keys.has('a') || on('l') ? 1 : 0;
    held.r = keys.has('arrowright') || keys.has('d') || on('r') ? 1 : 0;
    inp.d = keys.has(' ') || keys.has('shift') || on('d') ? 1 : 0;
  };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const itemBtn = ctl.querySelector('[data-k=i]');
  return {
    inp,
    setItem(item) { const ic = itemBtn.querySelector('.ic'); const h = ITEM_ICON[item] || '–'; if (ic.innerHTML !== h) ic.innerHTML = h; itemBtn.classList.toggle('has', !!item); },
    reset() { held.l = held.r = 0; inp.d = 0; ctl.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); send(true); },
    stop() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('deviceorientation', orient); },
  };
}

/** Sends at most every 40ms, except presses that matter right away. */
function throttled(setLive) {
  let last = 0, timer = 0, pending = null;
  return (inp, now) => {
    pending = inp;
    clearTimeout(timer);
    const go = () => { last = performance.now(); setLive?.({ ...pending, t: Date.now() }); };
    if (now || performance.now() - last > 40) go(); else timer = setTimeout(go, 40);
  };
}

function roomCode() {
  let code = new URLSearchParams(location.search).get('code');
  try { code ||= JSON.parse(localStorage.getItem('tt-room') || '{}').code; } catch { /* none */ }
  return (code || '').toUpperCase();
}

let phone = null;
export function renderPlayer(el, ctx) {
  if (SOLO_PAGE) return renderSolo(el, ctx);
  if (ctx.peek) return renderNearby(el, ctx);   // no TV: the race is on every phone
  if (ctx.state.view === 'phones' && !['lobby', 'choose'].includes(ctx.state.phase)) return renderChasePhone(el, ctx);
  const { state: s, me, players, sendAction, setLive } = ctx;
  if (!phone || !el.contains(phone.root)) {
    phone?.pad.stop(); phone?.off?.();
    cp?.runner.destroy(); cp?.pad.stop(); cp?.off?.(); cp = null;
    el.innerHTML = '<div class="kt-phone"><div class="kt-me"></div><div class="kt-msg"></div><div class="kt-pad"></div></div>';
    const root = el.querySelector('.kt-phone');
    phone = { root, pad: controls(root.querySelector('.kt-pad'), throttled(setLive)), round: -1, hud: null };
    const code = roomCode();
    if (code) import('../../js/firebase.js').then((f) => {
      phone.off = f.onValue(f.ref(f.db, `rooms/${code}/media/khud`), (snap) => { phone.hud = snap.val(); renderPlayer(el, phone.ctx); });
    });
  }
  phone.ctx = ctx;
  const c = colorOf(s, me);
  phone.root.style.setProperty('--me', c);
  if (s.round !== phone.round && s.phase === 'intro') { phone.round = s.round; phone.pad.reset(); }
  const h = phone.hud?.r === s.round ? phone.hud.k?.[me] : null;
  const [pos, lap, item, done] = h || [0, 1, '', 0];
  phone.pad.setItem(s.phase === 'play' ? item : '');
  const meP = players.find((p) => p.id === me);
  const racing = s.phase === 'play' && h;
  const top = `<span class="who">${dot(c)}<span>${esc(meP?.name || '')} · ${s.points?.[me] || 0} pts</span></span>
    ${racing ? `<span class="kt-place">${ord(pos)}<small>${done ? 'finished!' : `lap ${lap}/${LAPS}`}</small></span>` : ''}`;
  if (phone.top !== top) { phone.top = top; phone.root.querySelector('.kt-me').innerHTML = top; }
  const vip = players.find((p) => p.isVip);
  const pick = s.phase === 'choose' && meP?.isVip
    ? '<div class="kt-pick"><button class="btn btn-primary" data-view="tv">📺 Race on the TV</button><button class="btn btn-primary" data-view="phones">📱 Race on phones</button></div>' : '';
  const msg = s.phase === 'choose' ? (meP?.isVip ? 'How do you want to race?' : `Waiting for ${esc(vip?.name || 'the host')} to pick TV or phones…`)
    : s.phase === 'intro' ? `Race ${s.round} of ${s.races}: ${esc(trackName(s))}. Watch the TV!`
    : s.phase === 'play' ? (done ? 'You finished! 🏁' : '')
    : s.phase === 'result' ? `You came ${ord(s.last?.places?.[me])} (+${POINTS[(s.last?.places?.[me] || 99) - 1] || 0} pts)`
    : s.phase === 'over' ? (s.champ === me ? '🏆 You win the Felt Cup!' : `${esc(nameOf(players, s.champ))} wins the Felt Cup`) : '';
  const again = s.phase === 'over' && meP?.isVip ? '<br><button class="btn btn-primary" data-again style="margin-top:.4rem">Race again</button>' : '';
  const m = phone.root.querySelector('.kt-msg');
  if (m.dataset.k !== msg + again + pick) {
    m.dataset.k = msg + again + pick; m.innerHTML = msg + again + pick;
    m.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:again'));
    m.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { unlock(); sendAction('game:view', { view: b.dataset.view }); }));
  }
}

// ===================================================================================
// Solo on one phone, and play nearby: the race on top, buttons underneath.
// ===================================================================================
function phoneScreen(el, { runnerOpts, pad }) {
  const cam = runnerOpts.chase ? '<button data-cam aria-label="Camera">🧭</button>' : '';
  el.innerHTML = `<div class="kt-solo"><div class="kt-bar"><span class="kt-stat grow"></span>${cam}<button data-mute></button></div>
    <div class="kt-arena"></div><div class="kt-pad"></div></div>`;
  const root = el.querySelector('.kt-solo');
  const stat = root.querySelector('.kt-stat');
  let padApi = null;
  const runner = new Runner(root.querySelector('.kt-arena'), {
    ...runnerOpts, rotate: true, compact: true,
    onMe: (k) => { stat.innerHTML = `<span class="kt-place">${ord(k.pos)}<small>of ${k.n} · ${k.done ? 'finished!' : `lap ${k.lap}/${LAPS}`}</small></span>`; padApi?.setItem(k.item); },
  });
  padApi = controls(root.querySelector('.kt-pad'), pad);
  const mute = root.querySelector('[data-mute]');
  const showMute = () => { mute.textContent = isMuted() ? '🔇' : '🔊'; };
  mute.onclick = () => { setMuted(!isMuted()); unlock(); showMute(); };
  showMute();
  const camBtn = root.querySelector('[data-cam]');
  if (camBtn) {
    const showCam = () => { camBtn.title = camRotate() ? 'Camera turns with your kart' : 'Track stays north-up'; camBtn.style.opacity = camRotate() ? '1' : '.55'; };
    camBtn.onclick = () => { toggleCam(); showCam(); };
    showCam();
  }
  const size = () => {
    const top = root.getBoundingClientRect().top + scrollY;
    root.style.height = `${Math.max(260, innerHeight - top - 6)}px`;
  };
  size(); addEventListener('resize', size); setTimeout(size, 100);
  return { root, runner, pad: padApi, stat, round: -1 };
}

let solo = null;
function renderSolo(el, ctx) {
  const { state: s, me, players, sendAction } = ctx;
  const chase = s.view === 'phones';
  if (!solo || !el.contains(solo.root) || solo.chase !== chase) {
    solo?.runner.destroy(); solo?.pad.stop();
    const inputs = {};
    solo = phoneScreen(el, {
      runnerOpts: { send: (t, p) => setTimeout(() => sendAction(t, p), 0), inputs: () => ({ ...(ctx.peek?.() || {}), ...inputs }), me, buttons: true, chase, solo: true },
      pad: (inp) => { inputs[me] = inp; },
    });
    solo.inputs = inputs; solo.chase = chase;
  }
  solo.root.style.setProperty('--me', colorOf(s, me));
  const live = ctx.peek?.() || {};   // robots say how well to drive through the "live" channel
  solo.runner.inputs = () => ({ ...live, ...solo.inputs });
  if (s.round !== solo.round && s.phase === 'intro') { solo.round = s.round; solo.pad.reset(); }
  if (s.phase !== 'play') solo.stat.innerHTML = `<span>🏁 Race ${Math.max(1, s.round)} of ${s.races} · ${s.points?.[me] || 0} pts</span>`;
  solo.runner.update(s, players, live);
}

// Racing on phones with a TV: the TV runs the race and streams it here; this phone follows its own kart.
let cp = null;
function renderChasePhone(el, { state: s, me, players, sendAction, setLive, onTvLive }) {
  if (!cp || !el.contains(cp.root)) {
    cp?.runner.destroy(); cp?.pad.stop(); cp?.off?.();
    phone?.pad.stop(); phone?.off?.(); phone = null;
    let cur = {};
    const mirror = new Mirror({ me, input: () => cur });
    const offs = [onTvLive?.((m) => { if (m?.kt) mirror.apply(m.kt, 0.03); })];
    const code = roomCode();
    if (code) import('../../js/firebase.js').then((f) => { offs.push(f.onValue(f.ref(f.db, `rooms/${code}/media/karena`), (snap) => mirror.apply(snap.val(), 0.12))); });
    const push = throttled(setLive);
    cp = phoneScreen(el, {
      runnerOpts: { send: (t, p) => sendAction(t, p), inputs: () => ({}), me, source: (dt) => mirror.view(dt), sound: false, chase: true },
      pad: (inp, now) => { cur = inp; push(inp, now); },
    });
    cp.off = () => offs.forEach((f) => f?.());
  }
  cp.runner.buttons = !!players.find((x) => x.id === me)?.isVip;
  cp.root.style.setProperty('--me', colorOf(s, me));
  if (s.round !== cp.round && s.phase === 'intro') { cp.round = s.round; cp.pad.reset(); }
  if (s.phase !== 'play') cp.stat.innerHTML = `<span>🏁 Race ${Math.max(1, s.round)} of ${s.races} · ${s.points?.[me] || 0} pts</span>`;
  cp.runner.update(s, players, {});
}

let near = null;
function renderNearby(el, { state: s, me, players, sendAction, setLive }) {
  const chase = s.view === 'phones';
  if (!near || !el.contains(near.root) || near.chase !== chase) {
    near?.runner.destroy(); near?.pad.stop(); near?.off?.();
    // The hosting phone's own controller sits inside the host page, so it can look at the race directly.
    let host = null;
    try { host = window.parent !== window && window.parent.__kartsBoard ? window.parent : null; } catch { host = null; }
    let cur = {};
    const mirror = new Mirror(chase ? { me, input: () => cur } : {});
    let off = null;
    if (!host) {
      const code = roomCode();
      import('../../js/firebase.js').then((f) => { off = f.onValue(f.ref(f.db, `rooms/${code}/media/karena`), (snap) => mirror.apply(snap.val())); });
    }
    const source = host ? () => { const b = host.__kartsBoard; return b && b.s?.round === b.round ? b.race : null; } : (dt) => mirror.view(dt);
    const push = throttled(setLive);
    near = phoneScreen(el, {
      runnerOpts: { send: (t, p) => sendAction(t, p), inputs: () => ({}), me, source, sound: !!host, chase },
      pad: (inp, now) => { cur = inp; push(inp, now); },
    });
    near.off = () => off?.(); near.chase = chase;
  }
  const p = players.find((x) => x.id === me);
  near.runner.buttons = !!p?.isVip;
  near.root.style.setProperty('--me', colorOf(s, me));
  if (s.round !== near.round && s.phase === 'intro') { near.round = s.round; near.pad.reset(); }
  if (s.phase !== 'play') near.stat.innerHTML = `<span>🏁 Race ${Math.max(1, s.round)} of ${s.races} · ${s.points?.[me] || 0} pts</span>`;
  near.runner.update(s, players, {});
}

// Test robots (TV) and solo robots: just say "drive me" and how well.
export function startBot({ level, setLive }) {
  let lv = level || 'medium';
  const say = () => setLive?.({ bot: lv, t: Date.now() });
  say();
  return { update() {}, stop() {}, setLevel(v) { lv = v; say(); } };
}
