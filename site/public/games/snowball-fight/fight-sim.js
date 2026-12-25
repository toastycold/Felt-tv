// Snowball Fight on the TV: one snowy field, two teams. The TV runs everything here; phones only send
// where their glove is, when it's pressed, and their flicks.
//   Drag along the snow to roll a ball (it grows). Drop a ball on another to stack it.
//   Five balls stacked pack down into a wall. Flick to throw (in the fight).
//   Everyone has one secret head snowman. Only those score; the ones you build are decoys.

export const W = 1600, H = 900;
export const MID = W / 2;
export const TEAMS = [{ name: 'Blue', color: '#4a90e2', dark: '#2a5f9e' }, { name: 'Red', color: '#e2574a', dark: '#9e352a' }];
export const SCARVES = ['#e84a5f', '#2a9d8f', '#f4a261', '#7b5ea7', '#3a86ff', '#ffbe0b', '#43aa8b', '#ff6fb5'];
const HATS = ['top', 'beanie', 'cap', 'bowler', 'none'];
const CELL = 8, N = Math.ceil(W / CELL) + 1;
const G = 1500, MAX_R = 42, MIN_R = 9;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;

export class Field {
  /**
   * opts: { mode: 'snowday'|'knock'|'fort', players: [{ id, name, team, scarf, robot? level? }], on(type, data) }
   */
  constructor({ mode = 'knock', players = [], on = () => {} }) {
    this.mode = mode; this.on = on;
    this.t = 0; this.fighting = mode !== 'snowday' ? false : true;
    this.land = new Float32Array(N); this.depth = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = i * CELL;
      this.land[i] = H * 0.84 + Math.sin(x / 210 + 0.6) * 9 + Math.sin(x / 83) * 3 - Math.exp(-(((x - MID) / 40) ** 2)) * 14;
      this.depth[i] = 16 + Math.sin(x / 57) * 2;
    }
    this.balls = []; this.walls = []; this.bits = []; this.trails = {}; this.nid = 1;
    this.flakes = Array.from({ length: 140 }, () => ({ x: rnd(W), y: rnd(H), z: rnd(1, 0.35), p: rnd(6.3) }));
    this.hands = {};
    this.heads = {};   // player id -> { alive, root, back (respawn timer), safe (protection timer), hopTo }
    for (const p of players) {
      this.hands[p.id] = { ...p, x: this.homeX(p.team), y: H * 0.5, down: false, ball: 0, fl: 0, hop: 0, vx: 0, vy: 0, px: 0, py: 0, brain: p.robot ? { level: p.level || 'medium', plan: null, wait: rnd(1.5, 0.3) } : null };
      if (mode !== 'snowday') { this.heads[p.id] = { alive: true, root: 0, back: 0, safe: 0, hopTo: null }; this.spawnHead(p.id, true); }
    }
  }

  // ---------------------------------------------------------------- geometry
  side(team) { return this.mode === 'snowday' ? [30, W - 30] : team === 0 ? [30, MID - 26] : [MID + 26, W - 30]; }
  homeX(team) { const [a, b] = this.side(team); return (a + b) / 2; }
  at(arr, x) { const f = clamp(x / CELL, 0, N - 1.001), i = f | 0; return lerp(arr[i], arr[i + 1], f - i); }
  surf(x) { return this.at(this.land, x) - this.at(this.depth, x); }
  snowAt(x) { return this.at(this.depth, x); }
  dig(x, r, amt) {   // take snow from under a rolling ball; returns how much it got
    let got = 0;
    for (let i = Math.max(0, Math.ceil((x - r) / CELL)); i <= Math.min(N - 1, (x + r) / CELL); i++) {
      const d = Math.min(this.depth[i], amt); this.depth[i] -= d; got += d;
    }
    return got;
  }
  drop(x, r, amt) {   // pile snow back on the ground (a poof, a broken wall)
    for (let i = Math.max(0, Math.ceil((x - r) / CELL)); i <= Math.min(N - 1, (x + r) / CELL); i++) {
      const e = 1 - ((i * CELL - x) / r) ** 2;
      if (e > 0) this.depth[i] = Math.min(60, this.depth[i] + amt * e);
    }
  }

  // ---------------------------------------------------------------- balls and stacks
  ball(x, y, r, o = {}) { const b = { id: this.nid++, x, y, vx: 0, vy: 0, r, on: 0, a: rnd(6.3), sq: 0, ...o }; this.balls.push(b); return b; }
  get(id) { return id ? this.balls.find((b) => b.id === id) : null; }
  above(b) { return this.balls.find((o) => o.on === b.id); }
  root(b) { let q; while (b && b.on && (q = this.get(b.on))) b = q; return b; }
  top(b) { let q; while (b && (q = this.above(b))) b = q; return b; }
  stack(b) { const out = []; let q = this.root(b); while (q) { out.push(q); q = this.above(q); } return out; }

  spawnHead(pid, first = false) {
    const h = this.hands[pid], head = this.heads[pid];
    const [a, b] = this.side(h.team);
    // Somewhere on your side not on top of a wall.
    let x = rnd(b - 60, a + 60);
    for (let k = 0; k < 20; k++) { if (!this.walls.some((w) => Math.abs(w.x - x) < w.w / 2 + 50) && !this.roots().some((r) => Math.abs(r.x - x) < 70)) break; x = rnd(b - 60, a + 60); }
    const look = { hat: pick(HATS), scarf: h.scarf };
    const g = this.surf(x);
    const r1 = this.ball(x, g - 34, 34, { team: h.team, real: pid, look });
    const r2 = this.ball(x, g - 34 - 50, 27, { on: r1.id, team: h.team, look });
    const r3 = this.ball(x, g - 34 - 90, 21, { on: r2.id, team: h.team, look });
    head.root = r1.id; head.alive = true; head.safe = first ? 0 : 3; head.hopTo = null;
    void r3;
  }
  roots() { return this.balls.filter((b) => !b.on && !b.thrown && !b.held); }

  poof(b, n = 8) {
    for (let i = 0; i < n; i++) this.bits.push({ x: b.x + rnd(b.r, -b.r) * 0.7, y: b.y + rnd(b.r, -b.r) * 0.7, vx: rnd(160, -160), vy: -rnd(260, 40), r: rnd(4.5, 1.5), life: 1 });
    this.balls = this.balls.filter((o) => o !== b);
    for (const o of this.balls) if (o.on === b.id) { o.on = 0; o.vy = -60; }
    for (const h of Object.values(this.hands)) if (h.ball === b.id) h.ball = 0;
  }

  /** Five in a stack packs down into a wall. */
  checkWall(b) {
    const st = this.stack(b);
    if (st.length < 5) return;
    const x = st[0].x, wd = Math.max(...st.map((q) => q.r)) * 1.7 + 8, hgt = st.reduce((a, q) => a + q.r * 1.55, 0);
    for (const q of st) this.balls = this.balls.filter((o) => o !== q);
    const hp = st.reduce((a, q) => a + q.r, 0) * 1.2;
    this.walls.push({ id: this.nid++, x, w: Math.min(110, wd), h: Math.min(260, hgt), hp, max: hp, team: st[0].team, shake: 0 });
    this.on('wall', { x });
  }

  // ---------------------------------------------------------------- input
  /** Read one player's phone: { x, y, down, fl: { n, vx, vy }, hop }. */
  input(pid, live, dt) {
    const h = this.hands[pid];
    if (!h || h.brain) return;
    if (live && typeof live.x === 'number') {
      const [a, b] = this.side(h.team);
      const nx = clamp(live.x, a, b), ny = clamp(live.y, 40, this.surf(nx) + 6);
      h.vx = (nx - h.x) / Math.max(dt, 0.016); h.vy = (ny - h.y) / Math.max(dt, 0.016);
      h.x = nx; h.y = ny;
      const fl = live.fl && live.fl.n !== h.fl ? live.fl : null;
      if (fl) h.fl = fl.n;
      this.press(h, !!live.down, fl);
      if (live.hop && live.hop.n !== h.hop) { h.hop = live.hop.n; this.hopTo(pid, clamp(live.hop.x, a, b)); }
    }
  }

  press(h, down, fl) {
    const held = this.get(h.ball);
    if (down && !h.down) {
      // Grab a loose ball or the top of a stack on your side (not a head snowman), else start rolling a new one.
      let best = null, bd = 1e9;
      for (const b of this.balls) {
        if (b.thrown || b.held) continue;
        const r = this.root(b);
        if (r.real) continue;
        if (this.above(b)) continue;
        const d = Math.hypot(b.x - h.x, b.y - h.y);
        if (d < b.r + 22 && d < bd) { best = b; bd = d; }
      }
      if (best) { best.on = 0; best.held = h.id; h.ball = best.id; best.by = h.id; best.team = h.team; }
      else if (h.y > this.surf(h.x) - 46 && this.snowAt(h.x) > 3) {
        const b = this.ball(h.x, this.surf(h.x) - MIN_R, MIN_R, { held: h.id, by: h.id, team: h.team });
        this.dig(h.x, 10, 2);
        h.ball = b.id;
      }
    }
    if (!down && h.down && held) {
      held.held = 0; h.ball = 0;
      const sp = fl ? Math.hypot(fl.vx, fl.vy) : 0;
      if (fl && sp > 700 && this.fighting) this.throwBall(h, held, fl.vx, fl.vy);
      else { held.vx = clamp(h.vx * 0.3, -400, 400); held.vy = clamp(h.vy * 0.3, -400, 300); }
    }
    h.down = down;
  }

  throwBall(h, b, vx, vy) {
    // Small balls fly fast; big ones are slow but hit hard.
    const k = 1 / (0.75 + b.r / 55), sp = Math.hypot(vx, vy), max = 1650 * k, s = Math.min(1, max / sp) * k;
    b.vx = vx * s; b.vy = vy * s; b.thrown = h.id; b.team = h.team; b.on = 0;
    this.trails[h.id] = { pts: [], col: TEAMS[h.team].color, live: true, b: b.id };
    this.on('throw', { id: h.id });
  }

  hopTo(pid, x) {
    const head = this.heads[pid];
    if (head?.alive) head.hopTo = x;
  }

  // ---------------------------------------------------------------- update
  step(dt, lives = {}) {
    this.t += dt;
    for (const pid of Object.keys(this.hands)) {
      const h = this.hands[pid];
      if (h.brain) this.think(h, dt); else this.input(pid, lives[pid], dt);
    }
    for (const [pid, head] of Object.entries(this.heads)) {
      if (head.safe > 0) head.safe -= dt;
      if (!head.alive && this.mode === 'knock' && head.back > 0 && (head.back -= dt) <= 0) this.spawnHead(pid);
      const r = this.get(head.root);
      if (head.alive && r && head.hopTo != null) {
        const d = head.hopTo - r.x;
        if (Math.abs(d) < 6) head.hopTo = null;
        else {
          // Little hops; walls stop it.
          const nx = r.x + Math.sign(d) * 70 * dt;
          if (this.walls.some((w) => Math.abs(w.x - nx) < w.w / 2 + r.r)) head.hopTo = null;
          else { r.x = nx; r.hop = (r.hop || 0) + dt * 6; }
        }
      }
    }
    for (const b of [...this.balls].sort((p, q) => q.y - p.y)) this.moveBall(b, dt);
    this.collide();
    for (const w of this.walls) w.shake = Math.max(0, w.shake - dt * 4);
    for (const p of this.bits) { p.vy += G * 0.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > this.surf(p.x)) { p.life = 0; this.drop(p.x, 10, p.r * 0.08); } p.life -= dt * 0.6; }
    this.bits = this.bits.filter((p) => p.life > 0);
    for (const f of this.flakes) { f.p += dt; f.x += (Math.sin(f.p * 0.7) * 12) * f.z * dt; f.y += (20 + f.z * 34) * dt; if (f.y > this.surf(f.x)) { f.y = -5; f.x = rnd(W); } }
    // Slowly refill bare snow, so nobody runs out of ammo.
    for (let i = 0; i < N; i++) if (this.depth[i] < 10) this.depth[i] += dt * 1.4;
    for (let k = 0; k < 2; k++) for (let i = 1; i < N - 1; i++) this.depth[i] += ((this.depth[i - 1] + this.depth[i + 1]) / 2 - this.depth[i]) * Math.min(0.3, dt * 2);
  }

  moveBall(b, dt) {
    b.sq *= Math.exp(-8 * dt);
    if (b.held) {
      const h = this.hands[b.held];
      if (!h) { b.held = 0; return; }
      const floor = this.surf(h.x) - b.r;
      const gx = h.x, gy = Math.min(h.y, floor);
      const dx = gx - b.x;
      b.x += (gx - b.x) * Math.min(1, dt * 18); b.y += (gy - b.y) * Math.min(1, dt * 18);
      // Rolling along the snow grows it.
      if (b.y >= floor - 6 && Math.abs(dx) > 0.5 && b.r < MAX_R) {
        const got = this.dig(b.x, Math.max(8, b.r * 0.6), Math.min(1.2, Math.abs(dx) * 0.05));
        b.r = Math.min(MAX_R, Math.sqrt(b.r * b.r + got * 7));
        b.a += dx / b.r;
      }
      return;
    }
    if (b.on) {
      const o = this.get(b.on);
      if (!o) { b.on = 0; return; }
      const hop = Math.abs(Math.sin(this.root(b).hop || 0)) * 6;
      b.x += (o.x - b.x) * Math.min(1, dt * 22);
      b.y += (o.y - (o.r + b.r) * 0.82 - hop - b.y) * Math.min(1, dt * 22);
      return;
    }
    b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.thrown) {
      const tr = this.trails[b.thrown];
      if (tr && tr.b === b.id) tr.pts.push([b.x, b.y]);
      if (b.x < -60 || b.x > W + 60) { this.balls = this.balls.filter((o) => o !== b); return; }
      if (b.y + b.r * 0.6 > this.surf(b.x)) { this.drop(b.x, b.r * 1.4, b.r * 0.18); this.poof(b, 7); this.on('splat', {}); return; }
      return;
    }
    const f = this.surf(b.x) - b.r * 0.92;
    if (b.y > f) {
      if (b.vy > 250) b.sq = Math.min(0.25, b.vy / 3000);
      b.y = f; b.vy = b.vy > 300 ? -b.vy * 0.15 : 0;
      b.vx *= Math.exp(-4 * dt);
      const sl = (this.surf(b.x + b.r) - this.surf(b.x - b.r)) / (2 * b.r);
      if (Math.abs(sl) > 0.12) b.vx += clamp(sl, -0.8, 0.8) * 400 * dt;
    }
    // Landing on another ball: stack.
    if (b.vy >= 0) {
      for (const o of this.balls) {
        if (o === b || o.held || o.thrown || this.above(o) || this.root(o) === b) continue;
        if (Math.abs(o.x - b.x) < o.r * 0.85 && b.y < o.y && o.y - b.y < (o.r + b.r) * 0.9) {
          b.on = o.id; b.vx = b.vy = 0;
          const r = this.root(o);
          if (!r.real) { b.look = { hat: pick(HATS), scarf: this.hands[b.by]?.scarf || pick(SCARVES) }; for (const q of this.stack(b)) q.look = b.look; }
          if (r.real && this.stack(b).length > 3) { b.on = 0; b.vy = -100; b.vx = 120 * (Math.random() < 0.5 ? -1 : 1); break; }
          this.on('stack', {});
          this.checkWall(b);
          break;
        }
      }
    }
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.3; } else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.3; }
  }

  collide() {
    // Thrown snowballs hit things.
    for (const b of this.balls.filter((q) => q.thrown)) {
      if (!this.balls.includes(b)) continue;
      const w = this.walls.find((q) => Math.abs(b.x - q.x) < q.w / 2 + b.r * 0.6 && b.y > this.surf(q.x) - q.h - b.r * 0.5);
      if (w) {
        if (w.team !== b.team || this.mode === 'snowday') { w.hp -= b.r * (this.mode === 'snowday' ? 0.5 : 1); w.shake = 1; this.on('thud', { x: w.x }); }
        this.poof(b, 9);
        if (w.hp <= 0) this.breakWall(w);
        continue;
      }
      let hit = null;
      for (const o of this.balls) {
        if (o === b || o.thrown || o.held) continue;
        if (Math.hypot(o.x - b.x, o.y - b.y) < (o.r + b.r) * 0.92) { hit = o; break; }
      }
      if (!hit) continue;
      const r = this.root(hit);
      if (r.team === b.team && this.mode !== 'snowday') { this.poof(b, 6); continue; }   // friendly snow does nothing
      this.poof(b, 8);
      if (r.real) {
        const head = this.heads[r.real];
        if (head && head.safe > 0) { this.on('blocked', {}); continue; }
        this.knockdown(r.real, b.thrown);
      } else {
        const t = this.top(hit);
        this.drop(t.x, t.r * 1.3, t.r * 0.2);
        this.poof(t, 10);
        this.on('hit', {});
      }
    }
    // Walls are solid; loose balls and snowmen don't overlap.
    const roots = this.balls.filter((q) => !q.on && !q.thrown && !q.held);
    for (const b of roots) for (const w of this.walls) {
      const lim = w.w / 2 + b.r * 0.9;
      if (Math.abs(b.x - w.x) < lim && b.y > this.surf(w.x) - w.h) { b.x = w.x + Math.sign(b.x - w.x || 1) * lim; b.vx = 0; }
    }
    for (let i = 0; i < roots.length; i++) for (let j = i + 1; j < roots.length; j++) {
      const a = roots[i], c = roots[j], d = c.x - a.x, m = (a.r + c.r) * 0.9;
      if (Math.abs(d) < m && Math.abs(a.y - c.y) < m) {
        const push = (m - Math.abs(d)) * 0.5 * Math.sign(d || 1);
        const ma = a.real ? 3 : 1, mc = c.real ? 3 : 1;
        a.x -= push * mc / (ma + mc) * 2; c.x += push * ma / (ma + mc) * 2;
      }
    }
  }

  breakWall(w) {
    this.walls = this.walls.filter((q) => q !== w);
    this.drop(w.x, w.w, w.max * 0.08);
    for (let i = 0; i < 18; i++) this.bits.push({ x: w.x + rnd(w.w / 2, -w.w / 2), y: this.surf(w.x) - rnd(w.h), vx: rnd(220, -220), vy: -rnd(320, 60), r: rnd(6, 2), life: 1 });
    this.on('wallbreak', { x: w.x });
  }

  knockdown(pid, by) {
    const head = this.heads[pid];
    const r = this.get(head.root);
    if (r) for (const q of this.stack(r).reverse()) { this.drop(q.x, q.r * 1.3, q.r * 0.15); this.poof(q, 12); }
    head.alive = false; head.root = 0; head.back = 4;
    const victim = this.hands[pid], shooter = this.hands[by];
    this.on('ko', { victim: pid, by, team: shooter ? shooter.team : 1 - victim.team });
    if (this.mode === 'fort') {
      const left = Object.entries(this.heads).filter(([id, hd]) => hd.alive && this.hands[id].team === victim.team).length;
      if (!left) this.on('wipe', { loser: victim.team });
    }
  }

  standing(team) { return Object.entries(this.heads).filter(([id, hd]) => hd.alive && this.hands[id].team === team).length; }

  // ---------------------------------------------------------------- robots
  think(h, dt) {
    const br = h.brain;
    const [a, b] = this.side(h.team);
    const toward = (x, y, sp = 520) => {
      const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy);
      if (d < 6) return true;
      const k = Math.min(1, (sp * dt) / d);
      h.vx = dx * k / dt; h.vy = dy * k / dt;
      h.x += dx * k; h.y += dy * k;
      return false;
    };
    if (br.wait > 0) { br.wait -= dt; return; }
    const lv = br.level;
    const front = h.team === 0 ? b - 70 : a + 70;
    if (!br.plan) {
      const wantWall = !this.fighting || Math.random() < (lv === 'hard' ? 0.25 : 0.35);
      const x0 = clamp(h.team === 0 ? rnd(a + 260, a + 30) : rnd(b - 30, b - 260), a + 20, b - 20);
      br.plan = { kind: wantWall ? 'wall' : 'ammo', x0, size: wantWall ? rnd(34, 26) : rnd(18, 12), dir: h.team === 0 ? 1 : -1, stage: 'go' };
      // Robots hop now and then (if they have a snowman).
      if (this.heads[h.id]?.alive && Math.random() < 0.15) this.hopTo(h.id, rnd(b - 50, a + 50));
    }
    const p = br.plan;
    const ball = this.get(h.ball);
    if (p.stage === 'go') { if (toward(p.x0, this.surf(p.x0) - 12)) { this.press(h, true); p.stage = 'roll'; } return; }
    if (p.stage === 'roll') {
      if (!ball) { br.plan = null; br.wait = 0.4; this.press(h, false); return; }
      const nx = clamp(h.x + p.dir * 240 * dt, a + 15, b - 15);
      if (Math.abs(nx - (a + 15)) < 1 || Math.abs(nx - (b - 15)) < 1) p.dir *= -1;
      h.vx = (nx - h.x) / dt; h.x = nx; h.y = this.surf(nx) - ball.r;
      if (ball.r >= p.size) p.stage = p.kind === 'wall' ? 'carry' : this.fighting ? 'aim' : 'carry';
      return;
    }
    if (p.stage === 'carry') {
      if (!ball) { br.plan = null; return; }
      // Drop it on the stack nearest the front (or start one there).
      const tgt = this.roots().filter((r) => !r.real && Math.abs(r.x - front) < 140 && this.stack(r).length < 5).sort((m, n) => Math.abs(m.x - front) - Math.abs(n.x - front))[0];
      const tx = tgt ? tgt.x : front + rnd(40, -40);
      const ty = tgt ? this.top(tgt).y - this.top(tgt).r - ball.r - 30 : this.surf(tx) - ball.r - 40;
      if (toward(tx, ty, 360)) { this.press(h, false); br.plan = null; br.wait = rnd(1.2, 0.3); }
      return;
    }
    if (p.stage === 'aim') {
      if (!ball) { br.plan = null; return; }
      if (!this.fighting) { p.stage = 'carry'; return; }
      // Lift up, then throw at a random snowman on the other side (it can't tell which one is real either).
      if (!toward(h.team === 0 ? a + 120 : b - 120, this.surf(h.x) - 170, 360)) return;
      const targets = this.balls.filter((q) => !q.on && !q.thrown && !q.held && q.team !== h.team && (this.above(q) || q.real)).concat([]);
      const wallT = this.walls.filter((w) => w.team !== h.team);
      let tx, ty;
      if (targets.length && (Math.random() < 0.8 || !wallT.length)) { const t = this.top(pick(targets)); tx = t.x; ty = t.y; }
      else if (wallT.length) { const w = pick(wallT); tx = w.x; ty = this.surf(w.x) - w.h * 0.5; }
      else { tx = h.team === 0 ? rnd(W - 80, MID + 80) : rnd(MID - 80, 80); ty = this.surf(tx) - 40; }
      const err = lv === 'easy' ? 90 : lv === 'hard' ? 22 : 50;
      tx += rnd(err, -err);
      const k = 1 / (0.75 + ball.r / 55);
      const T = clamp(Math.abs(tx - h.x) / (900 * k), 0.45, 1.6);
      const vx = (tx - h.x) / T, vy = (ty - h.y - 0.5 * G * T * T) / T;
      // throwBall scales by size; undo that here so the shot lands where aimed.
      const s = Math.min(1, (1650 * k) / Math.hypot(vx, vy)) * k;
      this.press(h, false, null);
      if (this.balls.includes(ball)) this.throwBall(h, ball, vx / s, vy / s);
      br.plan = null; br.wait = lv === 'easy' ? rnd(2.5, 1.2) : lv === 'hard' ? rnd(0.9, 0.3) : rnd(1.6, 0.6);
    }
  }

  /** What the phones see: a rough map, refreshed a few times a second. */
  snapshot() {
    const R = (v) => Math.round(v);
    return {
      balls: this.balls.filter((b) => !b.thrown).map((b) => [R(b.x), R(b.y), R(b.r)]),
      walls: this.walls.map((w) => [R(w.x), R(w.w), R(w.h), w.team]),
      heads: Object.fromEntries(Object.entries(this.heads).map(([id, hd]) => { const r = this.get(hd.root); return [id, hd.alive && r ? [R(r.x), R(this.top(r).y), hd.safe > 0 ? 1 : 0] : null]; })),
      ground: Array.from({ length: 41 }, (_, i) => R(this.surf(i * (W / 40)))),
    };
  }
}

// ==================================================================== drawing
export class Painter {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.k = 1; }
  fit(w, h) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const k = Math.min(w / W, h / H);
    this.c.style.width = `${W * k}px`; this.c.style.height = `${H * k}px`;
    this.c.width = Math.round(W * k * dpr); this.c.height = Math.round(H * k * dpr);
    this.k = k * dpr;
  }

  draw(f, { names = {}, me = null } = {}) {
    const g = this.g;
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0b1020'); sky.addColorStop(1, '#1d2740');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 40; i++) { const x = (i * 397) % W, y = (i * 211) % (H * 0.5); g.fillRect(x, y, 2, 2); }
    // Team flags at each end.
    if (f.mode !== 'snowday') for (const t of [0, 1]) {
      const x = t === 0 ? 40 : W - 40, gy = f.surf(x);
      g.strokeStyle = '#aab'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, gy); g.lineTo(x, gy - 120); g.stroke();
      g.fillStyle = TEAMS[t].color; g.beginPath(); g.moveTo(x, gy - 120); g.lineTo(x + (t === 0 ? 60 : -60), gy - 104); g.lineTo(x, gy - 88); g.fill();
    }
    // Ground and snow.
    g.fillStyle = '#3b404b'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += CELL) g.lineTo(x, f.at(f.land, x));
    g.lineTo(W, H); g.fill();
    g.fillStyle = '#e8eef6'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += CELL) g.lineTo(x, f.surf(x));
    for (let x = W; x >= 0; x -= CELL) g.lineTo(x, f.at(f.land, x) + 4);
    g.fill();
    if (f.mode !== 'snowday') { g.strokeStyle = 'rgba(255,255,255,.25)'; g.setLineDash([10, 12]); g.lineWidth = 3; g.beginPath(); g.moveTo(MID, f.surf(MID)); g.lineTo(MID, f.surf(MID) - 300); g.stroke(); g.setLineDash([]); }
    // Last throw trails.
    for (const tr of Object.values(f.trails)) {
      g.fillStyle = tr.col; g.globalAlpha = 0.35;
      tr.pts.forEach(([x, y], i) => { if (i % 3 === 0) { g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); } });
      g.globalAlpha = 1;
    }
    // Walls.
    for (const w of f.walls) {
      const gy = f.surf(w.x), sx = Math.sin(f.t * 60) * 3 * w.shake;
      g.save(); g.translate(w.x + sx, gy);
      g.fillStyle = '#dbe5f0'; this.round(-w.w / 2, -w.h, w.w, w.h + 6, 12); g.fill();
      g.strokeStyle = 'rgba(80,100,130,.35)'; g.lineWidth = 2;
      for (let y = -w.h + 26; y < 0; y += 26) { g.beginPath(); g.moveTo(-w.w / 2 + 4, y); g.lineTo(w.w / 2 - 4, y); g.stroke(); }
      g.fillStyle = TEAMS[w.team]?.color || '#888'; g.globalAlpha = 0.5; g.fillRect(-w.w / 2 + 6, -w.h + 6, w.w - 12, 5); g.globalAlpha = 1;
      // Cracks as it wears down.
      const dmg = 1 - w.hp / w.max;
      if (dmg > 0.25) { g.strokeStyle = 'rgba(60,70,90,.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-w.w * 0.2, -w.h); g.lineTo(0, -w.h * 0.6); g.lineTo(-w.w * 0.15, -w.h * 0.3); if (dmg > 0.6) { g.moveTo(w.w * 0.25, -w.h * 0.8); g.lineTo(w.w * 0.05, -w.h * 0.45); g.lineTo(w.w * 0.2, -w.h * 0.1); } g.stroke(); }
      g.restore();
    }
    // Balls (bottom up so heads sit on top).
    const order = [...f.balls].sort((a, b) => b.y - a.y);
    for (const b of order) this.ballDraw(f, b);
    for (const b of order) if (!f.above(b) && f.root(b) !== b && f.stack(b).length >= 3) this.face(f, b);
    for (const [pid, hd] of Object.entries(f.heads)) {
      const r = f.get(hd.root);
      if (r && hd.safe > 0) { g.strokeStyle = `rgba(160,220,255,${0.4 + 0.3 * Math.sin(f.t * 10)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(r.x, r.y - 50, 50, 110, 0, 0, 6.3); g.stroke(); }
      void pid;
    }
    // Poof bits and falling snow.
    g.fillStyle = '#f3f7fc';
    for (const p of f.bits) { g.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.75)';
    for (const fl of f.flakes) { g.beginPath(); g.arc(fl.x, fl.y, fl.z * 2.2, 0, 6.3); g.fill(); }
    // Gloves.
    for (const h of Object.values(f.hands)) {
      const col = TEAMS[h.team]?.color || '#fff';
      g.save(); g.translate(h.x, h.y);
      g.fillStyle = h.down ? col : 'rgba(0,0,0,.25)'; g.strokeStyle = col; g.lineWidth = 4;
      g.beginPath(); g.arc(0, 0, 13, 0, 6.3); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '700 18px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(names[h.id] || '', 0, -22);
      g.restore();
    }
    void me;
  }

  round(x, y, w, h, r) { const g = this.g; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  ballDraw(f, b) {
    const g = this.g;
    g.save(); g.translate(b.x, b.y); g.scale(1 + b.sq, 1 - b.sq);
    g.fillStyle = '#f4f7fb'; g.beginPath(); g.arc(0, 0, b.r, 0, 6.3); g.fill();
    g.fillStyle = 'rgba(150,170,200,.35)'; g.beginPath(); g.arc(b.r * 0.18, b.r * 0.22, b.r * 0.86, 0, 6.3); g.arc(0, 0, b.r, 0, 6.3, true); g.fill();
    g.strokeStyle = 'rgba(90,110,140,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, b.r, 0, 6.3); g.stroke();
    if (b.thrown) { g.strokeStyle = TEAMS[b.team]?.color || '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, b.r + 2, 0, 6.3); g.stroke(); }
    if (b.held) { g.strokeStyle = TEAMS[b.team]?.color || '#fff'; g.globalAlpha = 0.7; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.arc(0, 0, b.r + 4, 0, 6.3); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    g.restore();
  }

  face(f, b) {
    const g = this.g, r = b.r, look = b.look || {}, under = f.get(b.on);
    g.save(); g.translate(b.x, b.y);
    // Scarf where the head meets the body.
    g.fillStyle = look.scarf || '#e84a5f';
    g.beginPath(); g.ellipse(0, r * 0.82, r * 0.95, r * 0.24, 0, 0, 6.3); g.fill();
    g.fillRect(r * 0.35, r * 0.8, r * 0.28, r * 0.85);
    // Eyes and a carrot nose.
    g.fillStyle = '#20242c';
    for (const d of [-1, 1]) { g.beginPath(); g.arc(d * r * 0.3, -r * 0.15, r * 0.1, 0, 6.3); g.fill(); }
    g.fillStyle = '#f08a2b'; g.beginPath(); g.moveTo(0, -r * 0.02); g.lineTo(r * 0.75, r * 0.1); g.lineTo(0, r * 0.18); g.fill();
    // Hat.
    g.fillStyle = '#23262e';
    if (look.hat === 'top') { g.fillRect(-r * 0.75, -r * 0.92, r * 1.5, r * 0.16); g.fillRect(-r * 0.48, -r * 1.7, r * 0.96, r * 0.82); }
    else if (look.hat === 'beanie') { g.fillStyle = look.scarf || '#e84a5f'; g.beginPath(); g.arc(0, -r * 0.62, r * 0.78, Math.PI, 0); g.fill(); g.beginPath(); g.arc(0, -r * 1.42, r * 0.2, 0, 6.3); g.fill(); }
    else if (look.hat === 'cap') { g.fillStyle = '#3a6ea5'; g.beginPath(); g.arc(0, -r * 0.65, r * 0.72, Math.PI, 0); g.fill(); g.fillRect(0, -r * 0.7, r * 1.05, r * 0.14); }
    else if (look.hat === 'bowler') { g.beginPath(); g.ellipse(0, -r * 0.84, r * 0.9, r * 0.15, 0, 0, 6.3); g.fill(); g.beginPath(); g.arc(0, -r * 0.88, r * 0.55, Math.PI, 0); g.fill(); }
    g.restore();
    // Stick arms on the middle ball.
    if (under) {
      g.strokeStyle = '#8a6a4c'; g.lineWidth = 4; g.lineCap = 'round';
      for (const d of [-1, 1]) { g.beginPath(); g.moveTo(under.x + d * under.r * 0.8, under.y - under.r * 0.1); g.lineTo(under.x + d * under.r * 1.6, under.y - under.r * 0.6); g.stroke(); }
    }
  }
}
