// The snow from the solo Snowball Fight (snow.html), for many hands at once on one TV field.
// Same physics and look: drag through the snow to roll a ball (it scoops snow and grows), drop it on
// another to stack, stacked balls wake up as snowmen with scarves and hats, fling to throw, double-tap
// to topple. The fight adds two sides, secret head snowmen, walls (five in a stack) and knockdowns.
//
// makeWorld() is the simulation (runs on the TV). makeArt() draws a world, or a phone's copy of it
// rebuilt from snapshots (viewFromSnap), exactly the way snow.html draws.

export const W = 1600, H = 900, MID = W / 2, BASE = H * 0.8;
export const TEAMS = [{ name: 'Blue', color: '#4a7fd0', dark: '#2c5590' }, { name: 'Red', color: '#d6453d', dark: '#8f2a24' }];
export const SCARF = [['#2fa39a', '#d5f2ec'], ['#e0b13a', '#7a4f12'], ['#8a5bc0', '#e6d6fa'], ['#4c9a55', '#f1f5dc'], ['#e07fa5', '#fff0f5'], ['#4a7fd0', '#ffd977'], ['#d6453d', '#ffe3d6']];
export const SCARVES = SCARF.map((s) => s[0]);
const TEAM_SCARF = [5, 6];
const HATS = ['bobble', 'bowler', 'flaps', 'beret', 'sleepy', 'muffs', 'bucket'], TALL = { bobble: 1.62, bowler: 1.38, flaps: 1.42, beret: 1.3, sleepy: 1.4, muffs: 1.12, bucket: 1.36 };
const TINT = [['#4f8fd6', '#b9d6f5'], ['#3f8f86', '#cdeee6'], ['#b0578c', '#f6d3e6'], ['#d9a836', '#fff0c2'], ['#6d64c4', '#dcd8fb'], ['#8a6a4d', '#ead9c4']];
const TAU = Math.PI * 2, CELL = 4, START = 11, DEEP = 13, MAXR = 54, N = Math.ceil(W / CELL) + 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (k, dt) => 1 - Math.exp(-k * dt), rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const soft = (q) => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
// Each ball's lumpy outline comes from its id, so a phone can draw the same shape without being told.
export function lumpsFor(id) { let s = (id * 9301 + 49297) % 233280 || 1; return Array.from({ length: 11 }, (_, i) => { s = (s * 16807) % 2147483647; return (i % 2 ? 1.03 : 0.97) + ((s / 2147483647) * 0.26 - 0.13); }); }
const landAt = (x) => BASE + Math.sin(x / 170 + 0.6) * 7 + Math.sin(x / 71) * 2.2;

/**
 * opts: { mode: 'snowday'|'knock'|'fort', players: [{ id, name, team, robot?, level? }], on(type, data) }
 */
export function makeWorld({ mode = 'snowday', players = [], on = () => {} } = {}) {
  const fight = mode !== 'snowday';
  const land = new Float32Array(N), depth = new Float32Array(N), extra = new Float32Array(N);
  for (let i = 0; i < N; i++) { land[i] = landAt(i * CELL); depth[i] = START + Math.sin(i * CELL / 47) * 1.2; }
  let balls = [], bits = [], slumps = [], gear = [], walls = [], nid = 1, time = 0, throwing = !fight;
  const few = 120, flakes = Array.from({ length: few * 5 }, () => ({ x: rnd(W), y: rnd(H), z: rnd(1, 0.35), p: rnd(TAU), vx: 0, vy: 0 }));
  const at = (a, x) => { x = clamp(x / CELL, 0, N - 1.001); const i = x | 0; return lerp(a[i], a[i + 1], x - i); };
  const surf = (x) => at(land, x) - at(depth, x) - at(extra, x);
  const each = (x, r, f) => { for (let i = Math.max(0, Math.ceil((x - r) / CELL)); i <= Math.min(N - 1, (x + r) / CELL); i++) f(i, 1 - ((i * CELL - x) / r) ** 2); };
  function scoop(x, r, floor) { let got = 0; each(x, r, (i, e) => { const d = Math.max(0, depth[i] - floor) * Math.min(1, e * 1.4) * 0.5; depth[i] -= d; got += d * CELL; }); return got; }
  function settle(dt) {
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N - 1; i++) {
      const d = (land[i] - depth[i]) - (land[i + 1] - depth[i + 1]), lim = CELL * 0.8;
      if (Math.abs(d) > lim) { const m = (Math.abs(d) - lim) * 0.24; if (d < 0) { const give = Math.min(m, depth[i]); depth[i] -= give; depth[i + 1] += give; } else { const give = Math.min(m, depth[i + 1]); depth[i + 1] -= give; depth[i] += give; } }
    }
    const k = Math.min(0.2, dt * 0.9);
    // Snow keeps falling back in, a little faster than alone, so nobody runs out of ammo.
    for (let i = 1; i < N - 1; i++) { depth[i] += ((depth[i - 1] + depth[i + 1]) / 2 - depth[i]) * k; if (depth[i] < DEEP) depth[i] += (fight ? 0.5 : 0.16) * dt; }
  }

  // ---------------------------------------------------------------- hands (one per player)
  const hands = {};
  const side = (team) => (!fight ? [0, W] : team === 0 ? [0, MID - 18] : [MID + 18, W]);
  for (const p of players) hands[p.id] = { id: p.id, name: p.name, team: p.team, x: (side(p.team)[0] + side(p.team)[1]) / 2, y: BASE - 120, vx: 0, vy: 0, down: false, n: 0, fl: 0, hold: null, tap: { t: 0, id: 0 }, brain: p.robot ? { level: p.level || 'medium', plan: null, wait: rnd(1.6, 0.4) } : null };

  // ---------------------------------------------------------------- snowballs
  const make = (x, y, r, o = {}) => ({ id: nid, x, y, vx: 0, vy: 0, r, a: rnd(TAU), on: 0, sq: 0, sv: 0, face: 0, fv: 0, look: 0, up: 0, doze: 0, mind: null, hop: 0, lump: lumpsFor(nid++), team: -1, ...o });
  const get = (id) => balls.find((b) => b.id === id), above = (b) => balls.find((o) => o.on === b.id);
  const root = (b) => { let q; while (b.on && (q = get(b.on))) b = q; return b; }, top = (b) => { let q; while ((q = above(b))) b = q; return b; };
  const size = (b) => { let n = 1; b = root(b); while ((b = above(b))) n++; return n; };
  const stackOf = (b) => { const out = []; let q = root(b); while (q) { out.push(q); q = above(q); } return out; };
  const heldBy = (b) => Object.values(hands).find((h) => h.hold && h.hold.b === b);
  const heldRoots = () => new Set(Object.values(hands).filter((h) => h.hold?.b && balls.includes(h.hold.b)).map((h) => root(h.hold.b)));
  const crumbs = (x, y, n, p) => { for (let i = 0; i < n; i++) bits.push({ x: x + rnd(9, -9), y: y + rnd(9, -9), vx: rnd(p, -p), vy: rnd(p * 0.2, -p), r: rnd(4.4, 1.4), a: rnd(TAU) }); };
  function outfit(b) {
    if (b.fit) return b.fit;
    const worn = balls.filter((o) => o.fit), rare = (n, k) => { const u = Array(n).fill(0); for (const o of worn) u[o.fit[k]]++; const m = Math.min(...u), c = u.flatMap((v, i) => (v === m ? [i] : [])); return c[Math.random() * c.length | 0]; };
    const team = root(b).team;
    return (b.fit = [rare(HATS.length, 0), rare(TINT.length, 1), fight && team >= 0 ? TEAM_SCARF[team] : rare(SCARF.length - 2, 2)]);
  }
  function mound(arr, m, t) {
    const R = m.R * lerp(0.48, 1, 1 - (1 - clamp(t / 0.85, 0, 1)) ** 3), Hh = m.A * soft(t / 0.36) / R;
    for (let i = Math.max(0, Math.ceil((m.x - R) / CELL)); i <= Math.min(N - 1, (m.x + R) / CELL); i++) arr[i] += Hh * Math.cos((i * CELL - m.x) / R * Math.PI / 2) ** 2;
  }
  function slump(list) {
    const man = list.length > 1, head = [...list].reverse().find((b) => b.fit && b.face > 0.3);
    let A = 0, x = 0, vx = 0; for (const b of list) { const q = b.r * b.r * Math.PI * 0.85; A += q; x += b.x * q; vx += b.vx * q; }
    x = x / A + clamp(vx / A, -500, 500) * 0.05;
    slumps.push({ x, A, R: Math.sqrt(A / 0.5), t: 0, vx: clamp(vx / A, -500, 500), parts: list.map((b) => ({ ...b, y0: b.y, x0: b.x, vx: 0 })) });
    const drop = (t, x, y, o) => gear.push({ t, x, y, vx: rnd(26, -26), vy: -rnd(110, 50), a: 0, va: rnd(1.6, -1.6), rest: 0, sink: 0, ...o });
    if (head) {
      const h = head, k = h.r;
      drop('nose', h.x + h.look * k * 0.3, h.y - h.up * k * 0.17, { s: k, d: Math.sign(h.look) || 1, big: k * 0.3, vy: 45 });
      drop('scarf', h.x, h.y + k * 0.74, { s: k, col: h.fit[2], big: k * 0.5, vy: -20 });
      if (list.indexOf(h) > 1) drop('hat', h.x, h.y - k * 0.6, { s: k, kind: h.fit[0], col: h.fit[1], big: k * 1.1, vy: -150, va: rnd(0.9, -0.9) });
      const m = list[list.indexOf(h) - 1];
      if (m) for (const d of [-1, 1]) drop('arm', m.x + d * m.r * 0.82, m.y - m.r * 0.12, { s: m.r, d, vx: d * rnd(60, 25), big: m.r * 0.3, va: d * rnd(3, 1) });
    }
    for (const b of list) for (let i = 0, n = man ? 6 : 9; i < n; i++) { const d = i % 2 ? 1 : -1; bits.push({ x: b.x + d * b.r * rnd(0.95, 0.5), y: b.y + b.r * rnd(0.5, -0.6), vx: d * rnd(150, 35) + vx / A * 0.4, vy: -rnd(215, 40), r: rnd(1) ** 2 * 4 + 1.4, a: rnd(TAU) }); }
    balls = balls.filter((o) => !list.includes(o));
    for (const o of balls) if (o.on && list.some((b) => b.id === o.on)) { o.on = 0; o.vx = 0; }
    for (const h of Object.values(hands)) if (h.hold?.b && list.includes(h.hold.b)) h.hold = null;
  }
  const poof = (b) => slump([b]);
  function topple(b) { slump(stackOf(b)); }
  function moveSlumps(dt) {
    extra.fill(0);
    for (const m of slumps) {
      m.t += dt; m.x += m.vx * dt * Math.exp(-m.t * 7) * 0.6;
      if (m.t >= 0.85) { mound(depth, m, 1); m.done = 1; } else mound(extra, m, m.t);
      const e = clamp(m.t / 0.42, 0, 1) ** 1.7;
      for (const b of m.parts) { const g = at(land, b.x0) - at(depth, b.x0); b.x = lerp(b.x0, m.x, e * 0.5); b.y = lerp(b.y0, Math.max(b.y0, g + b.r * 0.35), e); b.wide = 1 + 0.3 * e; b.fade = clamp(1 - m.t / 0.16, 0, 1); }
    }
    slumps = slumps.filter((m) => !m.done);
    for (const g of gear) {
      g.vy += (g.rest ? 0 : 820) * dt;
      if (!g.rest) { g.x += g.vx * dt; g.y += g.vy * dt; g.a += g.va * dt; if (g.vy > 0 && g.y >= surf(g.x)) g.rest = 0.001; }
      else { g.rest += dt; g.a *= Math.exp(-5 * dt); if (g.rest > (g.t === 'hat' ? 1.6 : 0.25)) g.sink += (g.t === 'hat' ? 30 : 60) * dt; g.y += (surf(g.x) + g.sink - g.y) * ease(18, dt); }
    }
    gear = gear.filter((g) => g.sink < g.big * 1.5 + 6);
  }

  // ---------------------------------------------------------------- the fight: walls, head snowmen, knockdowns
  const heads = {};   // player id -> { alive, root, back, safe }
  function makeWall(list) {
    const x = list[0].x, r = Math.max(...list.map((q) => q.r));
    const hgt = Math.min(250, list.reduce((a, q) => a + q.r * 1.6, 0)), hp = list.reduce((a, q) => a + q.r, 0) * 1.3;
    for (const q of list) crumbs(q.x, q.y, 4, 80);
    balls = balls.filter((o) => !list.includes(o));
    for (const h of Object.values(hands)) if (h.hold?.b && list.includes(h.hold.b)) h.hold = null;
    walls.push({ id: nid++, x, w: clamp(r * 1.9, 56, 104), h: hgt, hp, max: hp, team: list[0].team, shake: 0, seed: Math.random() * 1000 });
    on('wall', { x });
  }
  function breakWall(wl) {
    walls = walls.filter((q) => q !== wl);
    slumps.push({ x: wl.x, A: wl.w * wl.h * 0.55, R: Math.sqrt(wl.w * wl.h * 0.55 / 0.5), t: 0, vx: 0, parts: [] });
    for (let i = 0; i < 22; i++) bits.push({ x: wl.x + rnd(wl.w / 2, -wl.w / 2), y: surf(wl.x) - rnd(wl.h), vx: rnd(240, -240), vy: -rnd(320, 60), r: rnd(6, 2), a: rnd(TAU) });
    on('wallbreak', { x: wl.x });
  }
  function spawnHead(pid, first) {
    const h = hands[pid], head = heads[pid], [a, b] = side(h.team);
    const lo = a + 80, hi = b - 80;
    let x = rnd(hi, lo);
    for (let k = 0; k < 30; k++) {
      if (!walls.some((wl) => Math.abs(wl.x - x) < wl.w / 2 + 60) && !balls.some((q) => !q.on && Math.abs(q.x - x) < q.r + 60)) break;
      x = rnd(hi, lo);
    }
    const g = surf(x), r1 = 40 + rnd(4), r2 = 31 + rnd(3), r3 = 24 + rnd(3);
    const team = h.team, fit = [Math.random() * HATS.length | 0, Math.random() * TINT.length | 0, TEAM_SCARF[team]];
    const b1 = make(x, g - r1, r1, { team, real: pid }); balls.push(b1);
    const b2 = make(x, b1.y - (r1 + r2) * 0.8, r2, { team, on: b1.id }); balls.push(b2);
    const b3 = make(x, b2.y - (r2 + r3) * 0.8, r3, { team, on: b2.id, fit, face: first ? 1 : 0 }); balls.push(b3);
    b3.hop = 1;
    Object.assign(head, { alive: true, root: b1.id, back: 0, safe: first ? 0 : 3 });
    if (!first) crumbs(x, g - 40, 14, 160);
  }
  function knockdown(pid, by) {
    const head = heads[pid], r = get(head.root);
    if (r) topple(r);
    Object.assign(head, { alive: false, root: 0, back: 4 });
    const victim = hands[pid], shooter = hands[by];
    on('ko', { victim: pid, by, team: shooter ? shooter.team : 1 - victim.team });
    if (mode === 'fort' && !standing(victim.team)) on('wipe', { loser: victim.team });
  }
  const standing = (team) => Object.entries(heads).filter(([id, hd]) => hd.alive && hands[id].team === team).length;
  const realOf = (b) => { const r = root(b); return r.real && heads[r.real]?.root === r.id ? r.real : null; };
  if (fight) for (const p of players) { heads[p.id] = { alive: true, root: 0, back: 0, safe: 0 }; spawnHead(p.id, true); }

  // ---------------------------------------------------------------- moving
  function join(b, o) {
    b.thrown = 0; if (o.on && o.fit) b.fit = o.fit; b.on = o.id; b.team = root(o).team;
    b.vx = b.vy = 0; o.sv -= 5; b.sv -= 4; crumbs((b.x + o.x) / 2, o.y - o.r, 6, 70);
    on('stack', { x: b.x });
    const n = size(b);
    if (n > 4) { if (fight && !realOf(b)) makeWall(stackOf(b)); else topple(b); }
    else top(b).hop = 1;
  }
  function gaze(b, dt) {
    if (star.see > 0) { b.mind = null; return { x: star.x, y: star.y }; }
    // Something flying this way gets watched.
    let fly = null, fd = 520;
    for (const q of balls) if (q.thrown) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < fd) { fd = d; fly = q; } }
    if (fly) { b.mind = null; return { x: fly.x, y: fly.y }; }
    let m = b.mind;
    if (!m || (m.t -= dt) < 0) {
      const near = men().filter((o) => o !== b).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x)).slice(0, 2), k = Math.random();
      if (near.length && k < 0.6) { const o = near[Math.random() * near.length | 0]; m = { k: 'pal', id: o.id, t: rnd(4, 2) }; }
      else if (fight && k < 0.85) { const t = root(b).team; m = { k: 'idle', t: rnd(3, 1.5), x: t === 0 ? b.x + 300 : b.x - 300, y: b.y - b.r * rnd(1.5, -0.2) }; }
      else m = { k: 'idle', t: rnd(4, 1.8), x: b.x + rnd(150, -150), y: b.y - b.r * rnd(1.8, -0.4) };
      b.mind = m;
    }
    if (m.k === 'pal') { const o = get(m.id); if (o && o.on && !above(o)) return { x: o.x, y: o.y - o.r * 0.4, lazy: 1 }; b.mind = null; }
    return { x: m.x ?? b.x, y: m.y ?? b.y, lazy: 1 };
  }
  const men = () => balls.filter((b) => b.on && !above(b) && !heldRoots().has(root(b)));
  function moveBall(b, dt) {
    b.sv += (-b.sq * 300 - b.sv * 17) * dt; b.sq += b.sv * dt; b.hop = Math.max(0, b.hop - dt * 1.7);
    const man = !above(b) && b.on ? 1 : 0; b.fv += ((man - b.face) * 190 - b.fv * 17) * dt; b.face += b.fv * dt;
    const g = man ? gaze(b, dt) : null, gk = ease(g && g.lazy ? 2.6 : 6, dt);
    b.look += ((g ? clamp((g.x - b.x) / 130, -1, 1) : 0) - b.look) * gk; b.up += ((g ? clamp((b.y - b.r * 0.4 - g.y) / (b.r * 3.2), -0.45, 1) : 0) - b.up) * gk;
    if (b.on) {
      const o = get(b.on); if (!o) { b.on = 0; return; }
      const k = ease(24, dt), t = top(b), breath = Math.sin(time * 1.8 + o.id) * 0.7, jump = Math.sin(t.hop * Math.PI) * 5;
      b.x += (o.x + Math.sin(time * 0.9 + o.id) * 0.8 - o.vx * 0.012 - b.x) * k; b.y += (o.y - (o.r + b.r) * 0.8 - breath - jump - b.y) * k; return;
    }
    const stacked = !!above(b), hand = heldBy(b), hold = hand?.hold, floor = surf(b.x) + Math.min(b.r * 0.14, 4) - b.r;
    if (hold) {   // follows the finger on a soft spring; near the snow it rolls
      const [lo, hi] = side(hand.team);
      const gx = clamp(hand.x - hold.dx, lo + b.r * 0.6, hi - b.r * 0.6), want = hand.y - hold.dy, low = want > floor - (hold.fresh ? 46 : 16), gy = low ? floor : Math.min(want, floor);
      b.vx += ((gx - b.x) * 520 - b.vx * 40) * dt; b.vy += ((gy - b.y) * 520 - b.vy * 40) * dt;
      if (!low && hold.fresh && b.r > 14) hold.fresh = 0;
    } else { b.vy += 1500 * dt; if (stacked) b.vx *= Math.exp(-9 * dt); else if (b.ground && Math.abs(gust()) > 0.9 && b.r < 26) b.vx += gust() * 1400 / b.r * dt; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.thrown && (b.x < -40 || b.x > W + 40)) { balls = balls.filter((o) => o !== b); return; }
    const f = surf(b.x) + Math.min(b.r * 0.14, 4) - b.r; b.ground = b.y >= f - 2.5;
    if (b.y > f) {
      const hit = b.vy;
      if (b.thrown && !hold && !stacked) { poof(b); on('splat', { x: b.x }); return; }   // a thrown ball mushes where it lands
      if (!hold && hit > 1050 && !stacked) { poof(b); return; }
      if (hit > 170 && !hold) { b.sv -= clamp(hit / 75, 2, 9); crumbs(b.x, b.y + b.r, 5, 60); }
      b.y = lerp(b.y, f, b.y - f > 5 ? 1 : 0.5); b.vy = !hold && hit > 260 ? -hit * 0.16 : Math.min(0, b.vy);
    }
    if (b.ground && !stacked) {
      const sl = (surf(b.x + b.r) - surf(b.x - b.r)) / (2 * b.r);
      if (!hold) { if (Math.abs(sl) > 0.13) b.vx += clamp(sl, -0.8, 0.8) * 560 * dt; b.vx *= Math.exp(-(Math.abs(b.vx) < 22 ? 8 : 2.3) * dt); }
      if (Math.abs(b.vx) > 7 && b.r < MAXR) { const got = scoop(b.x + Math.sign(b.vx) * b.r * 0.3, Math.max(9, b.r * 0.75), 1.2); b.r = Math.min(MAXR, Math.sqrt(b.r * b.r + got * 1.05 / Math.PI)); }
    }
    if (!stacked) b.a += (b.ground ? b.vx / b.r : b.vx / b.r * 0.25) * dt;
    if (!b.thrown) keepIn(b);
  }
  // The screen edges are walls, and so are the fort walls (for anything that isn't flying).
  function keepIn(b) {
    const lo = b.r * 0.6, hi = W - b.r * 0.6;
    if (b.x < lo) { b.x = lo; if (b.vx < 0) b.vx *= -0.35; } else if (b.x > hi) { b.x = hi; if (b.vx > 0) b.vx *= -0.35; }
    for (const wl of walls) {
      const lim = wl.w / 2 + b.r * 0.9;
      if (Math.abs(b.x - wl.x) < lim && b.y + b.r > surf(wl.x) - wl.h) {
        if (b.y + b.r * 0.5 < surf(wl.x) - wl.h) { b.y = surf(wl.x) - wl.h - b.r; b.vy = Math.min(0, b.vy); }   // resting on top of a wall
        else { b.x = wl.x + Math.sign(b.x - wl.x || 1) * lim; b.vx = 0; }
      }
    }
  }
  function hitWall(b) {
    // Your own team's throws sail over (and through) your own walls.
    const wl = walls.find((q) => (!fight || q.team !== b.team) && Math.abs(b.x - q.x) < q.w / 2 + b.r * 0.7 && b.y + b.r * 0.4 > surf(q.x) - q.h);
    if (!wl) return false;
    { wl.hp -= b.r * (fight ? 1 : 0.5); wl.shake = 1; on('thud', { x: wl.x }); }
    poof(b);
    if (wl.hp <= 0) breakWall(wl);
    return true;
  }
  function touch() {
    const held = heldRoots();
    for (const a of [...balls]) for (const b of [...balls]) {
      if (a.id >= b.id) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) > a.r + b.r + 10 || Math.abs(dy) > a.r + b.r + 10) continue;   // far apart: skip the rest
      if (!balls.includes(a) || !balls.includes(b) || root(a) === root(b)) continue;
      const d = Math.hypot(dx, dy) || 0.01, th = a.thrown && !a.on ? a : b.thrown && !b.on ? b : null, m = (a.r + b.r) * 0.96 + (th ? 7 : 0);
      if (d >= m) continue;
      const ha = held.has(root(a)), hb = held.has(root(b)), hi = dy > 0 ? a : b, lo = dy > 0 ? b : a, hiHeld = dy > 0 ? ha : hb, loHeld = dy > 0 ? hb : ha;
      if (th && !ha && !hb) {
        const o = th === a ? b : a, man = size(o) > 1, enemy = fight && th.team >= 0 && root(o).team >= 0 && root(o).team !== th.team;
        if (enemy) {
          const pid = realOf(o);
          if (pid) {
            if (heads[pid].safe > 0) { o.sv -= 6; poof(th); on('blocked', { x: o.x }); continue; }
            poof(th); knockdown(pid, th.by); continue;
          }
          // A decoy loses its head; a loose ball gets knocked about.
          poof(th);
          if (man) { const t = top(o); t.on = 0; t.vx = Math.sign(th.vx || 1) * 160; t.vy = -260; t.thrown = 0; on('hit', { x: o.x }); }
          else { o.sv -= 5; root(o).vx += th.vx * 0.25; }
          continue;
        }
        if (!above(o) && (man || th.y < o.y - o.r * 0.35) && !realOf(o) && size(o) < (fight ? 5 : 9)) { join(th, o); continue; }   // caught by the top: it becomes the head
        o.sv -= 5; if (!man) root(o).vx += th.vx * 0.2; poof(th); continue;
      }
      if (Math.abs(dy) > m * 0.45) {   // one is over the other
        if (hiHeld || loHeld) continue;
        if (!hi.on && !above(lo) && hi.vy >= 0 && !hi.thrown && !realOf(lo) && Math.abs(dx) < lo.r * 0.95) { join(hi, lo); continue; }
      }
      const ra = root(a), rb = root(b), fast = Math.hypot(ra.vx - rb.vx, ra.vy - rb.vy);
      if (fast > 900 && !ha && !hb && !realOf(a) && !realOf(b)) { const q = Math.abs(ra.vx) > Math.abs(rb.vx) ? ra : rb, o = q === ra ? b : a; if (o.on) { o.on = 0; o.vx = q.vx * 0.25; o.vy = -190; } else root(o).vx += q.vx * 0.2; poof(q); continue; }
      if ((ha && !ra.ground) || (hb && !rb.ground)) continue;
      const nx = dx / d, ov = m - d, heavy = (q, h) => (h ? 1e6 : realOf(q) ? 1e5 : root(q).r * root(q).r * size(q)), ma = heavy(a, ha), mb = heavy(b, hb), fa = mb / (ma + mb), s = Math.sign(nx || 1);
      ra.x -= s * ov * fa * 0.35; rb.x += s * ov * (1 - fa) * 0.35;
      { const ax = ra.x; keepIn(ra); if (ra.x !== ax && !hb) rb.x += ra.x - ax; const bx = rb.x; keepIn(rb); if (rb.x !== bx && !ha) ra.x += rb.x - bx; }
      const rel = (rb.vx - ra.vx) * s; if (rel < 0) { const j = -rel * 1.25; ra.vx -= s * j * fa; rb.vx += s * j * (1 - fa); }
    }
  }

  // ---------------------------------------------------------------- weather and a shooting star
  const sky = { snow: 0, wind: 0, toSnow: 0, toWind: 0, left: 0, next: rnd(40, 15) }, star = { l: 0, see: 0, next: rnd(60, 25), x: 0, y: 0, vx: 0, vy: 0 };
  function weather() { const k = Math.random() < 0.45 ? 'snow' : Math.random() < 0.75 ? 'wind' : 'both', d = Math.random() < 0.5 ? -1 : 1; sky.left = rnd(50, 30); sky.toSnow = k !== 'wind' ? 1 : 0; sky.toWind = k !== 'snow' ? d * rnd(1.5, 1) : 0; }
  function shoot() { const d = Math.random() < 0.5 ? -1 : 1; star.l = 1; star.see = 2.2; star.x = d > 0 ? W * rnd(0.25, 0.02) : W * rnd(0.98, 0.75); star.y = H * rnd(0.2, 0.07); star.vx = d * W * 0.42; star.vy = H * rnd(0.1, 0.05); star.next = rnd(150, 70); }
  const gust = () => sky.wind * (0.66 + 0.34 * Math.sin(time * 0.8) + 0.18 * Math.sin(time * 2.3) + 0.22 * Math.max(0, Math.sin(time * 0.37)) ** 6);
  function moveSky(dt) {
    if (sky.left > 0) { if ((sky.left -= dt) <= 0) { sky.toSnow = sky.toWind = 0; sky.next = rnd(90, 40); } } else if ((sky.next -= dt) < 0) weather();
    sky.snow += (sky.toSnow - sky.snow) * ease(0.35, dt); sky.wind += (sky.toWind - sky.wind) * ease(0.5, dt);
    star.see -= dt; if (star.l > 0) { star.l -= dt / 1.7; star.x += star.vx * dt; star.y += star.vy * dt; } else if ((star.next -= dt) < 0) shoot();
  }

  // ---------------------------------------------------------------- hands: press, drag, let go (like a finger in snow.html)
  const pick = (h, x, y, m) => balls.filter((b) => Math.hypot(b.x - x, b.y - y) < Math.max(b.r + m, m * 2) && !b.thrown && !realOf(b) && !heldBy(b) && (!fight || root(b).team === h.team || root(b).team < 0))
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  function press(h) {
    const x = h.x, y = h.y, b = pick(h, x, y, 16);
    if (b) {
      const now = time;
      if (h.tap.id === b.id && now - h.tap.t < 0.36) { topple(b); h.tap.id = 0; h.hold = { none: 1 }; return; }
      h.tap = { t: now, id: b.id }; b.thrown = 0;
      h.hold = { b, dx: x - b.x, dy: y - b.y, sx: x, sy: y, wait: 1 };
    } else h.hold = { seed: y > surf(x) - 40, sx: x };
  }
  function drag(h) {
    const hold = h.hold; if (!hold || hold.none) return;
    const x = h.x, y = h.y;
    if (hold.wait && Math.hypot(x - hold.sx, y - hold.sy) > 5) {
      hold.wait = 0; const o = hold.b;
      if (o.on) { const under = get(o.on); o.on = 0; if (under) { under.sv += 3; if (String(o.fit) === String(under.fit)) o.fit = undefined; } }
    }
    if (!hold.b && hold.seed && Math.abs(x - hold.sx) > 7) { const r = 5, b = make(x, surf(x) - r, r, { team: fight ? h.team : -1, by: h.id }); balls.push(b); h.hold = { b, dx: 0, dy: 0, fresh: 1 }; on('roll', { id: h.id }); }
  }
  function release(h, fl) {
    const hold = h.hold; h.hold = null;
    const b = hold?.b; if (!b || hold.wait || !balls.includes(b)) return;
    if (fl && Math.hypot(fl.vx, fl.vy) > 250) { b.vx = fl.vx; b.vy = fl.vy; }
    b.vx = clamp(b.vx, -1150, 1150); b.vy = clamp(b.vy, -1200, 700);
    const fast = !above(b) && b.y + b.r < surf(b.x) - 12 && Math.hypot(b.vx, b.vy) > 300;
    if (fast && throwing) { b.thrown = 1; b.by = h.id; b.team = fight ? h.team : -1; on('throw', { id: h.id }); }
    else if (fast) { b.vx *= 0.25; b.vy = Math.max(b.vy * 0.25, -200); }   // still building: no throwing yet
    else b.thrown = 0;
  }
  /** One player's phone: { x, y, down, fl: { n, vx, vy } } in field coordinates. */
  function input(pid, live) {
    const h = hands[pid]; if (!h || h.brain || !live || typeof live.x !== 'number') return;
    const [lo, hi] = side(h.team);
    h.x = clamp(live.x, lo, hi); h.y = clamp(live.y, 20, H - 20);
    const fl = live.fl && live.fl.n !== h.fl ? live.fl : null;
    if (fl) h.fl = fl.n;
    if (live.down && !h.down) press(h);
    if (live.down) drag(h);
    if (!live.down && h.down) release(h, fl);
    h.down = !!live.down;
  }

  // ---------------------------------------------------------------- robots (they use a hand like everyone else)
  function think(h, dt) {
    const br = h.brain, [lo, hi] = side(h.team), dir = h.team === 0 ? 1 : -1, front = h.team === 0 ? hi - 90 : lo + 90;
    const toward = (x, y, sp) => { const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); if (d < 8) return true; const k = Math.min(1, sp * dt / d); h.x += dx * k; h.y += dy * k; return false; };
    const ball = h.hold?.b && balls.includes(h.hold.b) ? h.hold.b : null;
    if (br.wait > 0) { br.wait -= dt; return; }
    const lv = br.level;
    if (!br.plan) {
      const wantWall = !throwing || Math.random() < (lv === 'hard' ? 0.2 : 0.3);
      const x0 = clamp(h.team === 0 ? rnd(lo + 320, lo + 40) : rnd(hi - 40, hi - 320), lo + 30, hi - 30);
      br.plan = { kind: wantWall ? 'build' : 'ammo', x0, size: wantWall ? rnd(38, 26) : rnd(20, 13), dir, stage: 'go' };
    }
    const p = br.plan;
    if (p.stage === 'go') { if (toward(p.x0, surf(p.x0) - 8, 600)) { h.down = true; press(h); p.stage = 'seed'; p.t = 0; } return; }
    if (p.stage === 'seed' || p.stage === 'roll') {
      p.t += dt;
      const nx = clamp(h.x + p.dir * 210 * dt, lo + 20, hi - 20);
      if (nx <= lo + 21 || nx >= hi - 21) p.dir *= -1;
      h.x = nx; h.y = surf(nx) - (ball ? ball.r : 0) + 4;
      drag(h);
      if (ball) p.stage = 'roll';
      if (p.t > 6 || (p.stage === 'seed' && p.t > 1.5)) { release(h); h.down = false; br.plan = null; br.wait = 0.5; return; }
      if (ball && ball.r >= p.size) p.stage = p.kind === 'build' || !throwing ? 'carry' : 'aim';
      return;
    }
    if (!ball) { h.down = false; br.plan = null; return; }
    p.t2 = (p.t2 || 0) + dt;
    if (p.t2 > 6) { h.down = false; release(h); br.plan = null; br.wait = 0.4; return; }   // stuck: let go and think again
    if (p.stage === 'carry') {
      // Drop it on the stack nearest the front (never on a head snowman), or start one there.
      const roots = balls.filter((q) => !q.on && !q.thrown && q !== ball && root(q) !== root(ball) && !realOf(q) && (q.team === h.team || q.team < 0) && Math.abs(q.x - front) < 180 && size(q) < 5);
      const tgt = roots.sort((m, n) => Math.abs(m.x - front) - Math.abs(n.x - front))[0];
      if (p.tx == null || tgt) p.tx = clamp(tgt ? tgt.x : front + rnd(50, -50), lo + ball.r + 4, hi - ball.r - 4);
      const tx = p.tx, tt = tgt && Math.abs(tgt.x - tx) < 12 ? top(tgt) : null;
      const ty = tt ? tt.y - tt.r - ball.r - 26 : surf(tx) - ball.r - 30;
      if (toward(tx, ty, 380) && Math.abs(ball.x - tx) < 12) { h.down = false; release(h); br.plan = null; br.wait = rnd(1.1, 0.3); }
      return;
    }
    if (p.stage === 'aim') {
      if (!throwing) { p.stage = 'carry'; return; }
      const ax = clamp(h.x + dir * 30, lo + 60, hi - 60), ay = surf(ax) - 150;
      if (!toward(ax, ay, 420) || Math.abs(ball.y - ay) > 25) return;
      // Pick a snowman on the other side (robots can't tell which one is real either), or a wall.
      const foes = balls.filter((q) => !q.on && !q.thrown && root(q).team !== h.team && root(q).team >= 0 && (above(q) || realOf(q)));
      const wallT = walls.filter((q) => q.team !== h.team);
      let tx, ty;
      if (foes.length && (Math.random() < 0.8 || !wallT.length)) { const t = top(foes[Math.random() * foes.length | 0]); tx = t.x; ty = t.y; }
      else if (wallT.length) { const q = wallT[Math.random() * wallT.length | 0]; tx = q.x; ty = surf(q.x) - q.h * 0.6; }
      else { tx = h.team === 0 ? rnd(W - 80, MID + 80) : rnd(MID - 80, 80); ty = surf(tx) - 40; }
      const err = lv === 'easy' ? 110 : lv === 'hard' ? 26 : 60;
      tx += rnd(err, -err);
      const T = clamp(Math.abs(tx - ball.x) / 850, 0.55, 1.45);
      const vx = (tx - ball.x) / T, vy = (ty - ball.y - 0.5 * 1500 * T * T) / T;
      h.down = false; release(h, { vx, vy });
      br.plan = null; br.wait = lv === 'easy' ? rnd(2.6, 1.3) : lv === 'hard' ? rnd(1, 0.35) : rnd(1.7, 0.7);
    }
  }

  // ---------------------------------------------------------------- one step
  function step(dt, lives = {}) {
    time += dt;
    for (const pid in hands) { const h = hands[pid]; if (h.brain) think(h, dt); else input(pid, lives[pid]); }
    for (const [pid, hd] of Object.entries(heads)) {
      if (hd.safe > 0) hd.safe -= dt;
      if (!hd.alive && mode === 'knock' && hd.back > 0 && (hd.back -= dt) <= 0) spawnHead(pid, false);
      if (hd.alive && !get(hd.root)) { hd.alive = false; hd.back = 4; }
    }
    moveSky(dt); moveSlumps(dt);
    for (const b of [...balls].sort((p, q) => q.y - p.y)) if (balls.includes(b)) moveBall(b, dt);
    for (const b of balls.filter((q) => q.thrown)) if (balls.includes(b)) hitWall(b);
    touch();
    for (const wl of walls) wl.shake = Math.max(0, wl.shake - dt * 4);
    for (const p of bits) { p.vy += 720 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.vx * 0.05 * dt; if (p.y > surf(p.x)) { p.dead = 1; each(p.x, 7, (i, e) => (depth[i] += p.r * 0.12 * e)); } }
    bits = bits.filter((p) => !p.dead);
    const blow = gust() * 135, kf = ease(1.6, dt);
    for (let i = 0, n = sky.snow > 0.02 ? flakes.length : few; i < n; i++) {
      const f = flakes[i]; f.p += dt; f.vx += (Math.sin(f.p * 0.7) * 9 * f.z + blow * (0.35 + f.z * 0.65) - f.vx) * kf; f.vy += (18 + f.z * 30 + sky.snow * 42 - f.vy) * kf; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.x < -9) f.x += W + 18; if (f.x > W + 9) f.x -= W + 18;
      if (f.y > surf(f.x)) { const lay = i < few ? 1 : sky.snow; each(f.x, 9, (j, e) => { if (depth[j] < DEEP * 2) depth[j] += 0.3 * f.z * e * lay; }); f.y = -6; f.x = rnd(W); }
    }
  }
  function advance(dt, lives) { const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) step(dt / n, lives); settle(dt); }

  /** What the phones need to draw the field (sent many times a second): small and rounded. */
  function snapshot(full) {
    const R = (v) => Math.round(v);
    const snap = {
      t: Math.round(time * 1000),
      b: balls.map((b) => [b.id, R(b.x), R(b.y), Math.round(b.r * 10) / 10, Math.round(b.a * 100) / 100, b.on, b.fit ? b.fit[0] * 100 + b.fit[1] * 10 + b.fit[2] : -1, b.thrown ? 1 : 0, Math.round(b.look * 10) / 10]),
      w: walls.map((q) => [q.id, R(q.x), R(q.w), R(q.h), q.team, Math.round(q.hp / q.max * 10) / 10, Math.round(q.seed)]),
      h: Object.fromEntries(Object.values(hands).filter((h) => !h.brain).map((h) => [h.id, [R(h.x), R(h.y), h.hold?.b?.id || 0]])),
      k: Object.fromEntries(Object.entries(heads).map(([id, hd]) => [id, hd.alive ? [hd.root, hd.safe > 0 ? 1 : 0] : null])),
      wi: Math.round(gust() * 100) / 100, sn: Math.round(sky.snow * 100) / 100,
    };
    if (full) snap.g = Array.from({ length: 81 }, (_, i) => Math.round(at(depth, i * 20) + at(extra, i * 20)));
    return snap;
  }

  return {
    W, H, N, CELL, mode, hands, heads, side, surf, at, land, depth, extra, few, flakes, sky, star, gust, standing, realOf, outfit, above, top, size, root, get, step: advance, snapshot,
    get balls() { return balls; }, get bits() { return bits; }, get slumps() { return slumps; }, get gear() { return gear; }, get walls() { return walls; }, get time() { return time; },
    get throwing() { return throwing; }, set throwing(v) { throwing = v; },
  };
}

/** A phone's copy of the field, rebuilt from snapshots (positions are eased between them). */
export function makeView() {
  const land = new Float32Array(N), depth = new Float32Array(N), extra = new Float32Array(N);
  for (let i = 0; i < N; i++) { land[i] = landAt(i * CELL); depth[i] = START; }
  const few = 70, flakes = Array.from({ length: few * 4 }, () => ({ x: rnd(W), y: rnd(H), z: rnd(1, 0.35), p: rnd(TAU), vx: 0, vy: 0 }));
  let balls = [], walls = [], bits = [], byId = new Map(), time = 0, wind = 0, snow = 0, target = new Float32Array(N), heads = {}, hands = {};
  const at = (a, x) => { x = clamp(x / CELL, 0, N - 1.001); const i = x | 0; return lerp(a[i], a[i + 1], x - i); };
  const surf = (x) => at(land, x) - at(depth, x);
  const get = (id) => byId.get(id), above = (b) => balls.find((o) => o.on === b.id);
  const root = (b) => { let q; while (b.on && (q = get(b.on))) b = q; return b; }, top = (b) => { let q; while ((q = above(b))) b = q; return b; };
  const size = (b) => { let n = 1; b = root(b); while ((b = above(b))) n++; return n; };
  function apply(s) {
    if (s.g) for (let i = 0; i < N; i++) { const x = i * CELL / 20, k = Math.min(79, x | 0); target[i] = lerp(s.g[k], s.g[k + 1], x - k); }
    const next = new Map();
    for (const [id, x, y, r, a, on, fit, th, look] of s.b) {
      const o = byId.get(id) || { id, x, y, r, a, sq: 0, face: 0, look: 0, up: 0, doze: 0, hop: 0, lump: lumpsFor(id), dx: 0, dy: 0 };
      Object.assign(o, { tx: x, ty: y, r, ta: a, on, th, tlook: look, fit: fit >= 0 ? [Math.floor(fit / 100), Math.floor(fit / 10) % 10, fit % 10] : undefined });
      if (!byId.has(id)) { o.x = x; o.y = y; o.a = a; }
      next.set(id, o);
    }
    // Balls that vanished went poof.
    for (const [id, o] of byId) if (!next.has(id)) for (let i = 0; i < 7; i++) bits.push({ x: o.x + rnd(o.r, -o.r) * 0.6, y: o.y + rnd(o.r, -o.r) * 0.6, vx: rnd(150, -150), vy: -rnd(220, 40), r: rnd(4, 1.4), a: rnd(TAU) });
    byId = next; balls = [...next.values()];
    walls = (s.w || []).map(([id, x, w, h, team, hp, seed]) => ({ id, x, w, h, team, hp, max: 1, seed, shake: 0 }));
    heads = s.k || {}; hands = s.h || {}; wind = s.wi || 0; snow = s.sn || 0;
  }
  function step(dt) {
    time += dt;
    const k = ease(14, dt);
    for (let i = 0; i < N; i++) depth[i] += (target[i] - depth[i]) * ease(6, dt);
    for (const b of balls) {
      b.x += (b.tx - b.x) * (b.th ? ease(25, dt) : k); b.y += (b.ty - b.y) * (b.th ? ease(25, dt) : k); b.a += (b.ta - b.a) * k; b.look += (b.tlook - b.look) * k;
      const man = b.on && !above(b) ? 1 : 0; b.face += (man - b.face) * ease(8, dt);
    }
    for (const p of bits) { p.vy += 720 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > surf(p.x)) p.dead = 1; }
    bits = bits.filter((p) => !p.dead);
    const kf = ease(1.6, dt);
    for (let i = 0, n = snow > 0.02 ? flakes.length : few; i < n; i++) {
      const f = flakes[i]; f.p += dt; f.vx += (Math.sin(f.p * 0.7) * 9 * f.z + wind * 135 * (0.35 + f.z * 0.65) - f.vx) * kf; f.vy += (18 + f.z * 30 + snow * 42 - f.vy) * kf; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.x < -9) f.x += W + 18; if (f.x > W + 9) f.x -= W + 18; if (f.y > surf(f.x)) { f.y = -6; f.x = rnd(W); }
    }
  }
  return {
    W, H, N, CELL, apply, step, surf, at, land, depth, extra, few, flakes, above, top, size, root, get, outfit: (b) => b.fit || [0, 0, 0],
    gust: () => wind, sky: { get snow() { return snow; } }, star: { l: 0 }, slumps: [], gear: [],
    get balls() { return balls; }, get bits() { return bits; }, get walls() { return walls; }, get time() { return time; }, get heads() { return heads; }, get hands() { return hands; },
  };
}

// ==================================================================== drawing, exactly like snow.html
export function makeArt(canvas) {
  const c = canvas.getContext('2d');
  let v = null;
  const time = () => v.time, gust = () => v.gust();
  const oval = (x, y, a, b = a, r = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU); };
  // Snow grain: one small seamless tile of dimples, specks and glints, drawn once and reused everywhere.
  const grain = (() => {
    const T = 180, k = document.createElement('canvas'); k.width = k.height = T * 2; const g = k.getContext('2d'); g.scale(2, 2); let sd = 7;
    const R = (a = 1, b = 0) => { sd = (sd * 16807) % 2147483647; return b + sd / 2147483647 * (a - b); };
    const all = (f) => { for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
    g.lineCap = 'round';
    for (let i = 0; i < 30; i++) { const x = R(T), y = R(T), q = R(3, 1.4), a = R(1.2, 0.1), u = R(0.42, 0.18); all(() => { g.strokeStyle = `rgba(158,175,203,${u})`; g.lineWidth = q * 0.3; g.beginPath(); g.arc(x, y, q, a, a + 1.7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x, y, q * 0.8, a + 3.3, a + 4.5); g.stroke(); }); }
    for (let i = 0; i < 760; i++) { const x = R(T), y = R(T), q = R(0.8, 0.3), u = R(0.55, 0.18), w = R() < 0.45; all(() => { g.fillStyle = w ? '#fff' : `rgba(140,158,190,${u})`; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }); }
    const p = c.createPattern(k, 'repeat'); try { p.setTransform(new DOMMatrix().scale(0.5)); } catch { /* older browsers: full-size grain */ } return p;
  })();
  function outline(b) {
    const n = b.lump.length, p = b.lump.map((l, i) => [Math.cos(b.a + i / n * TAU) * b.r * l, Math.sin(b.a + i / n * TAU) * b.r * l]); c.beginPath();
    for (let i = 0; i <= n; i++) { const a = p[i % n], q = p[(i + 1) % n], mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2; i ? c.quadraticCurveTo(a[0], a[1], mx, my) : c.moveTo(mx, my); }
  }
  const frost = (b) => { c.save(); c.rotate(b.a); c.translate(b.id * 37 % 180, b.id * 61 % 180); c.fillStyle = grain; c.fillRect(-180 - b.r * 1.2, -180 - b.r * 1.2, 360 + b.r * 2.4, 360 + b.r * 2.4); c.restore(); };
  function drawScarf(s, [a, z], f, sway, ph = 0) {
    const wind = Math.abs(gust()), n = 9, shade = 'rgba(20,24,50,.2)', lit = 'rgba(255,255,255,.2)', t = time();
    c.save(); c.translate(0, s * 0.74); c.scale(f, f); c.lineCap = 'round'; c.lineJoin = 'round';
    const tail = (x, len, rot, p) => {
      const L = [], R = [], M = [], bend = []; let px = x, py = s * 0.08;
      for (let i = 0; i <= n; i++) {
        const tt = i / n, q = t * (2 + wind * 4) - tt * 5.2 + p, an = rot * (0.55 + tt * 0.6) + Math.sin(q) * (0.2 + wind * 0.34) * tt + Math.sin(tt * 5 + p) * 0.13, wd = s * (0.135 + 0.03 * tt + 0.012 * Math.sin(tt * 9 + p));
        if (i) { px -= Math.sin(an) * len / n; py += Math.cos(an) * len / n; }
        const nx = Math.cos(an) * wd, ny = Math.sin(an) * wd; L.push([px - nx, py - ny]); R.push([px + nx, py + ny]); M.push([px, py, an]); bend.push(Math.cos(q));
      }
      const strip = (u, vv) => { c.beginPath(); for (let i = u; i <= vv; i++) c.lineTo(...L[i]); for (let i = vv; i >= u; i--) c.lineTo(...R[i]); c.closePath(); c.fill(); };
      const [ex, ey, ea] = M[n]; c.strokeStyle = a; c.lineWidth = s * 0.045; c.beginPath();
      for (const q of [-0.12, -0.04, 0.04, 0.12]) { const fx = ex + Math.cos(ea) * q * s, fy = ey + Math.sin(ea) * q * s, g = ea + Math.sin(t * 3 + q * 20 + p) * 0.2; c.moveTo(fx, fy); c.lineTo(fx - Math.sin(g) * s * 0.12, fy + Math.cos(g) * s * 0.12); }
      c.stroke(); c.fillStyle = a; strip(0, n); c.fillStyle = z; strip(3, 4); strip(6, 7);
      for (let i = 0; i < n; i++) { const k = bend[i]; c.fillStyle = k > 0 ? `rgba(20,24,50,${0.2 * k})` : `rgba(255,255,255,${-0.13 * k})`; strip(i, i + 1); }
      c.strokeStyle = lit; c.lineWidth = Math.max(0.6, s * 0.018); c.beginPath();
      for (const u of [0.3, 0.7]) for (let i = 0; i <= n; i++) { const X = lerp(L[i][0], R[i][0], u), Y = lerp(L[i][1], R[i][1], u); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
      c.stroke();
    };
    tail(-s * 0.27, s * 0.56, -0.2 + sway * 1.3, ph + 1.4); tail(-s * 0.42, s * 0.72, 0.2 + sway, ph);
    const y = (u, o) => s * (0.12 * (1 - u * u) - 0.05 + o) + Math.sin(u * 7 + ph) * s * 0.018 + Math.sin(t * 1.4 + u * 4 + ph) * s * 0.008;
    const edge = (o, rev) => { for (let i = 0; i <= 12; i++) { const u = (rev ? 12 - i : i) / 6 - 1; c.lineTo(u * s * 0.7, y(u, o * (1 - 0.25 * u ** 4))); } };
    const band = (p, q) => { c.beginPath(); edge(p); edge(q, 1); c.closePath(); c.fill(); };
    c.fillStyle = a; c.strokeStyle = a; c.lineWidth = s * 0.05; band(-0.13, 0.15); c.stroke(); c.fillStyle = z; band(-0.02, 0.055); c.fillStyle = shade; band(0.09, 0.15);
    c.strokeStyle = shade; c.lineWidth = Math.max(0.8, s * 0.03); c.beginPath();
    for (const u of [-0.62, -0.12, 0.24, 0.6]) { c.moveTo(u * s * 0.7, y(u, -0.1)); c.quadraticCurveTo((u + 0.1) * s * 0.7, y(u, 0.02), (u + 0.04) * s * 0.7, y(u, 0.12)); }
    c.stroke(); c.fillStyle = a; c.beginPath();
    for (let i = 0; i <= 10; i++) { const q = i / 10 * TAU, k = 0.19 + 0.018 * Math.sin(q * 3 + ph); c.lineTo(-s * 0.37 + Math.cos(q) * s * k, s * 0.07 + Math.sin(q) * s * k * 0.92); }
    c.fill(); c.strokeStyle = shade; c.beginPath(); c.arc(-s * 0.33, s * 0.07, s * 0.1, 1.9, 4.4); c.stroke(); c.restore();
  }
  function drawHat(s, kind, [a, z], f) {
    const box = (x, y, Ww, Hh, q) => { c.beginPath(); c.roundRect(x * s, y * s, Ww * s, Hh * s, q * s); c.fill(); }, dome = (Ww, Hh) => { c.beginPath(); c.moveTo(-s * Ww, 0); c.bezierCurveTo(-s * Ww * 0.95, -s * Hh, s * Ww * 0.95, -s * Hh, s * Ww, 0); c.fill(); };
    c.save(); c.translate(0, -s * 0.6); c.scale(f, f); c.fillStyle = a;
    if (kind === 'bobble') { dome(0.74, 1.02); c.fillStyle = z; box(-0.82, -0.13, 1.64, 0.27, 0.13); oval(0, -s * 0.83, s * 0.19); c.fill(); }
    if (kind === 'bowler') { dome(0.62, 0.98); box(-0.95, -0.1, 1.9, 0.18, 0.09); c.fillStyle = z; box(-0.61, -0.24, 1.22, 0.15, 0.02); }
    if (kind === 'flaps') { for (const d of [-1, 1]) { c.beginPath(); c.roundRect(d * s * 0.95 - s * 0.17, -s * 0.05, s * 0.34, s * 0.72, s * 0.16); c.fill(); } dome(0.96, 1.02); c.fillStyle = z; box(-0.6, -0.42, 1.2, 0.42, 0.14); }
    if (kind === 'beret') { c.save(); c.rotate(-0.14); oval(-s * 0.12, -s * 0.2, s * 0.86, s * 0.31); c.fill(); box(-0.17, -0.62, 0.1, 0.2, 0.04); c.fillStyle = z; box(-0.62, -0.03, 1.2, 0.13, 0.06); c.restore(); }
    if (kind === 'sleepy') { c.beginPath(); c.moveTo(-s * 0.74, 0); c.bezierCurveTo(-s * 0.6, -s * 1.05, s * 0.5, -s * 1.15, s * 1.12, -s * 0.12); c.bezierCurveTo(s * 0.85, -s * 0.45, s * 0.72, -s * 0.35, s * 0.74, 0); c.fill(); c.fillStyle = z; box(-0.82, -0.12, 1.64, 0.25, 0.12); oval(s * 1.13, -s * 0.05, s * 0.17); c.fill(); }
    if (kind === 'muffs') { c.strokeStyle = z; c.lineWidth = s * 0.12; c.lineCap = 'round'; c.beginPath(); c.arc(0, s * 0.5, s * 1.02, Math.PI * 1.02, -Math.PI * 0.02); c.stroke(); for (const d of [-1, 1]) { oval(d * s * 0.98, s * 0.52, s * 0.25, s * 0.32); c.fill(); } }
    if (kind === 'bucket') { c.beginPath(); c.moveTo(-s * 0.62, 0); c.lineTo(-s * 0.46, -s * 0.7); c.quadraticCurveTo(0, -s * 0.8, s * 0.46, -s * 0.7); c.lineTo(s * 0.62, 0); c.fill(); c.beginPath(); c.moveTo(-s * 0.6, -s * 0.12); c.lineTo(s * 0.6, -s * 0.12); c.quadraticCurveTo(s * 0.98, s * 0.1, s * 0.94, s * 0.17); c.quadraticCurveTo(0, -s * 0.02, -s * 0.94, s * 0.17); c.quadraticCurveTo(-s * 0.98, s * 0.1, -s * 0.6, -s * 0.12); c.fill(); c.fillStyle = z; box(-0.6, -0.27, 1.2, 0.13, 0.02); }
    c.restore();
  }
  function drawBall(b, o) {
    const t = time(), s = b.r;
    c.save(); c.translate(b.x, b.y + b.r); c.scale(1 - (b.sq || 0) * 0.09, 1 + (b.sq || 0) * 0.09); c.translate(0, -b.r);
    if (o.flash) c.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 10));
    const up = v.above(b), arms = (b.on || up) ? up && v.top(b).on === b.id : false, tp = arms ? v.top(b) : null;
    if (tp && tp.face > 0.02) {
      c.strokeStyle = '#9a7a5c'; c.lineCap = 'round'; c.lineWidth = Math.max(1.6, s * 0.08);
      for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.translate(s * 0.82, -s * 0.12); c.rotate(-0.35 + Math.sin(t * 1.6 + d) * 0.05 + Math.sin(t * 6 + d) * 0.07 * Math.abs(gust()) - Math.sin((tp.hop || 0) * Math.PI * 3) * 0.45); c.scale(tp.face, tp.face); c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(s * 0.72, 0); c.moveTo(s * 0.45, 0); c.lineTo(s * 0.68, -s * 0.22); c.stroke(); c.restore(); }
    }
    outline(b); c.fillStyle = '#eaeff5'; c.fill(); c.save(); c.clip(); frost(b); c.strokeStyle = '#ccd3de'; c.lineWidth = s * 0.34; c.beginPath(); c.arc(-s * 0.2, -s * 0.24, s * 1.22, 0, TAU); c.stroke(); c.restore();
    if (tp && tp.face > 0.02) { c.fillStyle = '#3a4150'; for (const y of [-0.22, 0.2]) { oval((b.look || 0) * s * 0.12, y * s, s * 0.07 * tp.face); c.fill(); } }
    if (b.face > 0.02) {
      const f = clamp(b.face, 0, 1.2), look = b.look || 0, lx = look * s * 0.3, shut = (t + b.id * 1.7) % 4.1 < 0.13, upv = b.up || 0;
      c.save(); c.translate(lx, -upv * s * 0.17);
      c.fillStyle = c.strokeStyle = '#262b35'; c.lineCap = 'round';
      for (const d of [-1, 1]) { oval(d * s * 0.27, -s * 0.14, s * 0.085 * f, s * 0.11 * f * (shut ? 0.12 : 1 - (b.doze || 0) * 0.88)); c.fill(); }
      const nx = look * s * 0.72 * f, ny = s * (0.2 + (1 - Math.abs(look)) * 0.16 - upv * (upv > 0 ? lerp(0.72, 0.34, Math.abs(look)) : 0.3)) * f, q = s * 0.17 * f, oy = s * (0.06 + Math.max(0, upv) * 0.16), a = Math.atan2(ny - oy, nx), px = Math.sin(a) * q, py = Math.cos(a) * q;
      c.fillStyle = '#f0a24a'; oval(0, oy, q); c.fill(); c.beginPath(); c.moveTo(-px, oy + py); c.quadraticCurveTo(nx * 0.6 - px * 0.6, ny * 0.6 + oy * 0.4 + py * 0.6, nx, ny); c.quadraticCurveTo(nx * 0.6 + px * 0.6, ny * 0.6 + oy * 0.4 - py * 0.6, px, oy - py); c.fill();
      c.restore();
      const fit = v.outfit(b);
      drawScarf(s, SCARF[fit[2]] || SCARF[0], f, Math.sin(t * 1.3 + b.id) * 0.06 - look * 0.05 - gust() * 0.75 + Math.sin(t * 5 + b.id) * 0.08 * Math.abs(gust()), b.id * 2.1);
      if (v.size(b) > 2) drawHat(s, HATS[fit[0]] || HATS[0], TINT[fit[1]] || TINT[0], f);
    }
    c.restore();
  }
  function drawFall() {
    const t = time();
    for (const m of v.slumps) if (m.t < 0.6) for (const b of m.parts) {
      c.save(); c.translate(b.x, b.y); c.scale(b.wide || 1, 1 / Math.sqrt(b.wide || 1)); outline(b); c.fillStyle = '#eaeff5'; c.fill(); c.save(); c.clip(); frost(b); c.restore();
      if (b.fade > 0) {
        outline(b); c.globalAlpha = b.fade; c.save(); c.clip(); c.strokeStyle = '#ccd3de'; c.lineWidth = b.r * 0.34; c.beginPath(); c.arc(-b.r * 0.2, -b.r * 0.24, b.r * 1.22, 0, TAU); c.stroke(); c.restore();
        if (b.face > 0.3) { c.fillStyle = '#262b35'; for (const d of [-1, 1]) { oval(b.look * b.r * 0.3 + d * b.r * 0.27, -b.r * (0.14 + b.up * 0.17), b.r * 0.085, b.r * 0.11); c.fill(); } }
      }
      c.restore();
    }
    for (const g of v.gear) {
      const k = g.s; c.save(); c.translate(g.x, g.y); c.rotate(g.a);
      if (g.t === 'hat') { c.translate(0, k * 0.6); drawHat(k, HATS[g.kind], TINT[g.col], 1); }
      if (g.t === 'scarf') { c.translate(0, -k * 0.74); drawScarf(k, SCARF[g.col] || SCARF[0], 1, 0); }
      if (g.t === 'nose') { c.fillStyle = '#f0a24a'; c.beginPath(); c.moveTo(0, -k * 0.17); c.quadraticCurveTo(g.d * k * 0.4, -k * 0.1, g.d * k * 0.72, k * 0.05); c.quadraticCurveTo(g.d * k * 0.4, k * 0.15, 0, k * 0.17); c.arc(0, 0, k * 0.17, Math.PI / 2, -Math.PI / 2, g.d < 0); c.fill(); }
      if (g.t === 'arm') { c.scale(g.d, 1); c.rotate(-0.35); c.strokeStyle = '#9a7a5c'; c.lineCap = 'round'; c.lineWidth = Math.max(1.6, k * 0.08); c.beginPath(); c.moveTo(-k * 0.1, 0); c.lineTo(k * 0.72, 0); c.moveTo(k * 0.45, 0); c.lineTo(k * 0.68, -k * 0.22); c.stroke(); }
      c.restore();
    }
    void t;
  }
  function drawWall(wl) {
    const g = v.surf(wl.x), sh = wl.shake ? Math.sin(time() * 60) * wl.shake * 3 : 0, x = wl.x - wl.w / 2 + sh, y = g - wl.h;
    c.save();
    c.beginPath(); c.roundRect(x, y, wl.w, wl.h + 6, [wl.w * 0.32, wl.w * 0.32, 4, 4]); c.fillStyle = '#e4eaf2'; c.fill();
    c.save(); c.clip(); c.translate(wl.seed % 180, 0); c.fillStyle = grain; c.fillRect(x - 200, y - 200, wl.w + 400, wl.h + 400); c.restore();
    // Packed rows of snow, and a team stripe so everyone can tell whose it is.
    c.strokeStyle = 'rgba(160,176,200,.55)'; c.lineWidth = 2;
    for (let yy = y + 30; yy < g - 8; yy += 30) { c.beginPath(); c.moveTo(x + 6, yy); c.quadraticCurveTo(wl.x, yy + 5, x + wl.w - 6, yy); c.stroke(); }
    c.fillStyle = TEAMS[wl.team]?.color || '#888'; c.globalAlpha = 0.8; c.fillRect(x + 4, y + 10, wl.w - 8, 5); c.globalAlpha = 1;
    // Cracks as it wears down.
    const hurt = 1 - wl.hp / (wl.max || 1);
    if (hurt > 0.25) {
      c.strokeStyle = 'rgba(90,104,130,.75)'; c.lineWidth = 2; c.beginPath();
      let s = wl.seed;
      const R = () => { s = (s * 16807 + 7) % 2147483647; return s / 2147483647; };
      for (let k = 0; k < 1 + hurt * 5; k++) { let cx = x + R() * wl.w, cy = y + R() * wl.h; c.moveTo(cx, cy); for (let j = 0; j < 3; j++) { cx += (R() - 0.5) * 26; cy += R() * 22; c.lineTo(cx, cy); } }
      c.stroke();
    }
    c.restore();
  }
  function drawGround(x0, x1) {
    const N0 = Math.max(0, Math.floor(x0 / CELL) - 1), N1 = Math.min(v.N - 1, Math.ceil(x1 / CELL) + 1), L = v.land, D = v.depth, E = v.extra;
    c.fillStyle = '#eaeff5'; c.beginPath(); c.moveTo(N0 * CELL, H); for (let i = N0; i <= N1; i++) c.lineTo(i * CELL, L[i] - D[i] - E[i]); c.lineTo(N1 * CELL, H); c.fill();
    c.fillStyle = '#ccd3de'; c.beginPath(); for (let i = N0; i <= N1; i++) c.lineTo(i * CELL, L[i] - (D[i] + E[i]) * 0.3); for (let i = N1; i >= N0; i--) c.lineTo(i * CELL, L[i] + 2); c.fill();
    c.fillStyle = grain; c.beginPath(); for (let i = N0; i <= N1; i++) c.lineTo(i * CELL, L[i] - D[i] - E[i]); for (let i = N1; i >= N0; i--) c.lineTo(i * CELL, L[i]); c.fill();
    c.fillStyle = '#3b3d42'; c.beginPath(); c.moveTo(N0 * CELL, H); for (let i = N0; i <= N1; i++) c.lineTo(i * CELL, L[i]); c.lineTo(N1 * CELL + CELL, H); c.fill();
  }
  /**
   * Draw the field. opts: { view: [x0, y0, x1, y1] (what part of the field fills the canvas),
   *   mine: player id whose real head snowman gets a star, gloves: { id: { x, y, color, me } }, fight: bool, names }
   */
  function draw(world, opts = {}) {
    v = world;
    const [x0, y0, x1, y1] = opts.view || [0, 0, W, H];
    const cw = canvas.width, ch = canvas.height, k = Math.min(cw / (x1 - x0), ch / (y1 - y0));
    const ox = (cw - (x1 - x0) * k) / 2, oy = (ch - (y1 - y0) * k) / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, cw, ch);
    c.setTransform(k, 0, 0, k, ox - x0 * k, oy - y0 * k);
    const t = v.time, star = v.star;
    if (star.l > 0) {
      const f = Math.min(1, star.l * 3, (1 - star.l) * 6), n = Math.hypot(star.vx, star.vy) || 1, L = 170, tx = star.x - star.vx / n * L, ty = star.y - star.vy / n * L, q = c.createLinearGradient(tx, ty, star.x, star.y);
      q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, `rgba(255,250,225,${0.95 * f})`); c.strokeStyle = q; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(star.x, star.y); c.stroke(); c.fillStyle = `rgba(255,250,225,${f})`; oval(star.x, star.y, 2.6); c.fill();
    }
    // The middle line between the forts: a faint fence of footprints in the sky.
    if (opts.fight) { c.strokeStyle = 'rgba(255,255,255,.08)'; c.setLineDash([6, 14]); c.lineWidth = 3; c.beginPath(); c.moveTo(MID, 60); c.lineTo(MID, v.surf(MID) - 6); c.stroke(); c.setLineDash([]); }
    const snow = v.sky.snow;
    c.fillStyle = '#fff';
    for (let i = 0; i < v.flakes.length; i++) { const f = v.flakes[i], onv = i < v.few ? 1 : snow; if (onv < 0.02) continue; c.globalAlpha = (0.25 + f.z * 0.6) * onv; oval(f.x, f.y, f.z * 1.9 * (i < v.few ? 1 : 1 + 0.35 * snow)); c.fill(); }
    c.globalAlpha = 1;
    if (snow > 0.05) { c.fillStyle = `rgba(232,240,250,${(0.08 + 0.14 * Math.min(1, Math.abs(gust()))) * snow})`; c.fillRect(x0, y0, x1 - x0, y1 - y0); }
    drawFall();
    drawGround(x0, x1);
    for (const wl of v.walls) drawWall(wl);
    // Team flags at the far ends.
    if (opts.fight) for (const tm of [0, 1]) {
      const x = tm === 0 ? 26 : W - 26, gy = v.surf(x);
      c.strokeStyle = '#9aa0aa'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy - 130); c.stroke();
      c.fillStyle = TEAMS[tm].color; c.beginPath(); c.moveTo(x, gy - 130); c.quadraticCurveTo(x + (tm === 0 ? 30 : -30), gy - 126 + Math.sin(t * 3) * 4, x + (tm === 0 ? 62 : -62), gy - 116); c.lineTo(x, gy - 98); c.fill();
    }
    const flash = new Set(opts.flash || []);
    const chain = (b) => { while (b) { drawBall(b, { flash: flash.has(v.root(b).id) }); b = v.above(b); } };
    for (const b of v.balls) if (!b.on) chain(b);
    c.fillStyle = '#eaeff5';
    for (const p of v.bits) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.beginPath(); c.roundRect(-p.r, -p.r * 0.8, p.r * 2, p.r * 1.6, p.r * 0.6); c.fill(); c.restore(); }
    // Your own head snowman: a gold star over it (only on your phone).
    if (opts.mineRoot) {
      const r = v.get(opts.mineRoot);
      if (r) { const tp = v.top(r); c.save(); c.translate(tp.x, tp.y - tp.r * (v.size(r) > 2 ? 2.1 : 1.5) - 8 + Math.sin(t * 3) * 3); c.fillStyle = '#ffd34d'; c.strokeStyle = '#7a5a00'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 7 : 16; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); c.restore(); }
    }
    // Gloves: where each player's finger is.
    for (const gl of opts.gloves || []) {
      c.save(); c.translate(gl.x, gl.y);
      c.globalAlpha = gl.me ? 0.9 : 0.6; c.fillStyle = gl.color; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2;
      c.beginPath(); c.roundRect(-11, -9, 22, 20, 9); c.fill(); c.stroke(); c.beginPath(); c.roundRect(-17, -2, 9, 12, 4); c.fill(); c.stroke();
      if (gl.name) { c.globalAlpha = 1; c.font = '700 15px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(gl.name, 0, -16); }
      c.restore();
    }
    return { k, ox: ox - x0 * k, oy: oy - y0 * k };
  }
  return { draw };
}
