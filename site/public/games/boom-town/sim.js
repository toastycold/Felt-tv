// Boom Town: the arena itself. Runs on the TV (or the hosting phone, or your phone in solo),
// so moving never waits on the internet. Phones only send which arrow is held and bomb taps.
// Everything lives on a grid; players glide from tile to tile.

export const COLS = 15, ROWS = 11;
export const FUSE = 2.4;            // seconds until a bomb goes off
const FLAME_TIME = 0.55;
const START_SPEED = 3.6, SPEED_STEP = 0.55, MAX_SPEED = 6.4;   // tiles per second
const SHRINK_AT = 75;               // seconds into a round when the walls start closing in
const SHRINK_EVERY = 0.32;

export const COLORS = ['#3a7bd5', '#e0413a', '#f39c34', '#7ac943', '#2ec4d6', '#f06bb6', '#f2c230', '#9b6bd6'];
export const COLOR_NAMES = ['Blue', 'Red', 'Orange', 'Lime', 'Cyan', 'Pink', 'Gold', 'Violet'];

// What can hide in a crate.
export const POWERS = {
  bomb: { icon: '💣', name: 'Extra bomb' },
  fire: { icon: '🔥', name: 'Bigger blast' },
  speed: { icon: '👟', name: 'Faster feet' },
  kick: { icon: '🥾', name: 'Kick bombs' },
  shield: { icon: '🛡', name: 'One free hit' },
};
const POWER_BAG = ['bomb', 'bomb', 'bomb', 'fire', 'fire', 'fire', 'speed', 'speed', 'kick', 'shield'];

const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const rnd = (a, b) => a + Math.random() * (b - a);
const key = (x, y) => y * COLS + x;

// Corners where people start, in join order (the far corners first, so 2 players face off).
const STARTS = [[1, 1], [COLS - 2, ROWS - 2], [COLS - 2, 1], [1, ROWS - 2], [7, 1], [7, ROWS - 2], [1, 5], [COLS - 2, 5]];

// Robot skill.
const LEVELS = {
  easy: { think: 0.7, aggro: 0.2, greedy: 0.4, slip: 0.2 },
  medium: { think: 0.26, aggro: 0.55, greedy: 0.8, slip: 0.04 },
  hard: { think: 0.08, aggro: 0.9, greedy: 1, slip: 0 },
};

/**
 * One round on a fresh arena.
 * opts: { players: [{ id, name, color, person, team }], botIds: { id: level }, teams: bool }
 * opts.on(type, data): 'bomb', 'boom', 'dead', 'power', 'kick', 'shield', 'shrink', 'over'
 */
export class Round {
  constructor(opts) {
    this.opts = opts;
    this.on = opts.on || (() => {});
    this.t = 0;
    this.grid = new Array(COLS * ROWS).fill(0);   // 0 floor, 1 crate, 2 wall
    this.powers = {};                              // tile -> power hidden in a crate, or lying on the floor
    this.loose = {};                               // tile -> power lying on the floor, ready to grab
    this.bombs = [];
    this.flames = [];                              // { x, y, t, dir }
    this.fx = [];
    this.over = null;
    this.inputs = {};
    this.uid = 0;
    this.shrink = null;
    this.build();
    this.people = opts.players.map((p, i) => {
      const [x, y] = STARTS[i % STARTS.length];
      const bot = opts.botIds?.[p.id];
      return {
        ...p, i, x, y, tx: x, ty: y, fx: x, fy: y, dir: 'd', face: 'd', moving: false, alive: true,
        bombs: 1, fire: 2, speed: START_SPEED, kick: false, shield: 0, hitT: -9, diedAt: 0,
        bot: bot ? { ...(LEVELS[bot] || LEVELS.medium), next: rnd(0.2, 0.6), plan: null } : null,
        team: opts.teams ? p.team : p.id, step: 0,
      };
    });
  }

  build() {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1 || (x % 2 === 0 && y % 2 === 0)) this.grid[key(x, y)] = 2;
    }
    // Keep each start corner open (the start tile and its two neighbours), then fill most of the rest with crates.
    const keepOpen = new Set();
    for (const [sx, sy] of STARTS) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
      // Only the two arms that point into the arena.
      const x = sx + dx, y = sy + dy;
      if (Math.abs(dx) === 2 || Math.abs(dy) === 2) continue;
      keepOpen.add(key(x, y));
    }
    const bag = [];
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      const k = key(x, y);
      if (this.grid[k] || keepOpen.has(k)) continue;
      if (Math.random() < 0.72) { this.grid[k] = 1; bag.push(k); }
    }
    // About a third of the crates hide something.
    for (const k of bag) if (Math.random() < 0.34) this.powers[k] = POWER_BAG[Math.floor(Math.random() * POWER_BAG.length)];
  }

  cell(x, y) { return x < 0 || y < 0 || x >= COLS || y >= ROWS ? 2 : this.grid[key(x, y)]; }
  bombAt(x, y) { return this.bombs.find((b) => b.x === x && b.y === y); }
  blocked(x, y, p) {
    if (this.cell(x, y)) return true;
    const b = this.bombAt(x, y);
    // You can walk off a bomb you're standing on, but not onto another one.
    return !!b && !(p && Math.round(p.fx) === x && Math.round(p.fy) === y);
  }

  /** inp: { d: 'u'|'d'|'l'|'r'|'' (held arrow), b: bomb taps so far } */
  setInput(id, inp) { this.inputs[id] = inp || {}; }

  step(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    if (this.over) { this.stepFx(dt); return; }
    for (const p of this.people) if (p.alive) {
      if (p.bot) this.brain(p, dt);
      else this.drive(p);
      this.move(p, dt);
    }
    this.stepBombs(dt);
    this.stepFlames(dt);
    this.stepShrink(dt);
    this.stepFx(dt);
    this.checkOver();
  }

  // ---------- people ----------
  drive(p) {
    const inp = this.inputs[p.id] || {};
    p.want = inp.d || '';
    const b = inp.b | 0;
    if (p.bSeen === undefined) p.bSeen = b;
    if (b > p.bSeen) { p.bSeen = b; this.dropBomb(p); }
  }

  /** Glide toward the target tile; at a tile, pick the next one from the held arrow. */
  move(p, dt) {
    let left = p.speed * dt;
    while (left > 0) {
      if (!p.moving) {
        const d = p.want;
        if (!d) break;
        p.face = d;
        const [dx, dy] = DIRS[d];
        const nx = p.x + dx, ny = p.y + dy;
        const bomb = this.bombAt(nx, ny);
        if (bomb && p.kick && !bomb.slide) { bomb.slide = d; this.on('kick', {}); }
        if (this.blocked(nx, ny, null)) break;
        p.tx = nx; p.ty = ny; p.dir = d; p.moving = true;
      }
      // Turning around halfway is allowed (it feels better than finishing the step).
      if (p.want && p.want !== p.dir && DIRS[p.want][0] === -DIRS[p.dir][0] && DIRS[p.want][1] === -DIRS[p.dir][1]) {
        [p.x, p.tx] = [p.tx, p.x]; [p.y, p.ty] = [p.ty, p.y]; p.dir = p.want; p.face = p.want;
      }
      const dist = Math.abs(p.tx - p.fx) + Math.abs(p.ty - p.fy);
      if (dist <= left) {
        p.fx = p.tx; p.fy = p.ty; p.x = p.tx; p.y = p.ty; p.moving = false; left -= dist;
        p.step += 1;
        this.arrive(p);
        if (!p.alive) break;
      } else {
        const [dx, dy] = DIRS[p.dir];
        p.fx += dx * left; p.fy += dy * left; left = 0;
      }
    }
  }

  arrive(p) {
    const k = key(p.x, p.y);
    if (this.grid[k] === 2) { p.shield = 0; p.hitT = -9; this.hurt(p, null); return; }   // walked into a closing wall
    const pw = this.loose[k];
    if (pw) {
      delete this.loose[k];
      if (pw === 'bomb') p.bombs = Math.min(8, p.bombs + 1);
      else if (pw === 'fire') p.fire = Math.min(9, p.fire + 1);
      else if (pw === 'speed') p.speed = Math.min(MAX_SPEED, p.speed + SPEED_STEP);
      else if (pw === 'kick') p.kick = true;
      else if (pw === 'shield') p.shield = 1;
      this.fx.push({ type: 'grab', x: p.x, y: p.y, t: 0, icon: POWERS[pw].icon });
      this.on('power', { id: p.id, power: pw });
    }
    if (this.flames.some((f) => f.x === p.x && f.y === p.y)) this.hurt(p, null);
  }

  /** The tile someone counts as standing on (whichever they're mostly over). */
  tileOf(p) { return [Math.round(p.fx), Math.round(p.fy)]; }

  dropBomb(p) {
    if (!p.alive) return false;
    const [x, y] = this.tileOf(p);
    if (this.bombAt(x, y) || this.cell(x, y)) return false;
    if (this.bombs.filter((b) => b.owner === p.id).length >= p.bombs) return false;
    this.bombs.push({ id: this.uid++, x, y, fx: x, fy: y, t: 0, owner: p.id, team: p.team, fire: p.fire, slide: null });
    p.dropT = this.t;
    this.on('bomb', { id: p.id });
    return true;
  }

  // ---------- bombs and flames ----------
  stepBombs(dt) {
    for (const b of [...this.bombs]) {
      b.t += dt;
      if (b.slide) {
        // A kicked bomb slides until something is in the way.
        const [dx, dy] = DIRS[b.slide];
        const sp = 9 * dt;
        const nx = b.fx + dx * sp, ny = b.fy + dy * sp;
        const ax = Math.round(nx + dx * 0.5), ay = Math.round(ny + dy * 0.5);
        const busy = this.cell(ax, ay) || this.bombs.some((o) => o !== b && o.x === ax && o.y === ay)
          || this.people.some((p) => p.alive && Math.round(p.fx) === ax && Math.round(p.fy) === ay && (ax !== b.x || ay !== b.y));
        if (busy && (ax !== b.x || ay !== b.y)) { b.fx = b.x; b.fy = b.y; b.slide = null; }
        else { b.fx = nx; b.fy = ny; b.x = Math.round(b.fx); b.y = Math.round(b.fy); }
      }
      if (b.t >= FUSE) this.explode(b);
    }
  }

  explode(b) {
    if (b.gone) return;
    b.gone = true;
    this.bombs = this.bombs.filter((o) => o !== b);
    b.x = Math.round(b.fx); b.y = Math.round(b.fy);
    this.flame(b.x, b.y, 'c', b);
    for (const d of Object.keys(DIRS)) {
      const [dx, dy] = DIRS[d];
      for (let i = 1; i <= b.fire; i++) {
        const x = b.x + dx * i, y = b.y + dy * i;
        const c = this.cell(x, y);
        if (c === 2) break;
        if (c === 1) { this.breakCrate(x, y); this.flame(x, y, d + 'end', b); break; }
        this.flame(x, y, i === b.fire ? d + 'end' : d, b);
        const other = this.bombAt(x, y);
        if (other) { this.explode(other); break; }
      }
    }
    this.fx.push({ type: 'boom', x: b.x, y: b.y, t: 0, size: 1.6 });
    this.on('boom', { x: b.x, y: b.y });
  }

  flame(x, y, dir, b) {
    this.flames.push({ x, y, t: 0, dir, owner: b.owner, team: b.team });
    const k = key(x, y);
    if (this.loose[k]) { delete this.loose[k]; this.fx.push({ type: 'puff', x, y, t: 0 }); }   // power-ups burn up
    for (const p of this.people) if (p.alive && Math.round(p.fx) === x && Math.round(p.fy) === y) this.hurt(p, b);
  }

  breakCrate(x, y) {
    const k = key(x, y);
    this.grid[k] = 0;
    this.gridChanged = true;
    this.fx.push({ type: 'crumbs', x, y, t: 0 });
    if (this.powers[k]) { this.loose[k] = this.powers[k]; delete this.powers[k]; this.reveal = true; }
  }

  stepFlames(dt) {
    for (const f of this.flames) {
      f.t += dt;
      // Walking into a burning tile still counts.
      for (const p of this.people) if (p.alive && Math.round(p.fx) === f.x && Math.round(p.fy) === f.y) this.hurt(p, f);
    }
    this.flames = this.flames.filter((f) => f.t < FLAME_TIME);
  }

  hurt(p, by) {
    if (!p.alive || this.t - p.hitT < 1.2) return;
    // Teammates' bombs don't hurt you in a team game (your own still do).
    if (by && this.opts.teams && by.team === p.team && by.owner !== p.id) return;
    if (p.shield) { p.shield = 0; p.hitT = this.t; this.on('shield', { id: p.id }); return; }
    p.alive = false; p.diedAt = this.t; p.hitT = this.t;
    p.killer = by?.owner || '';
    this.fx.push({ type: 'boom', x: p.fx, y: p.fy, t: 0, size: 1.3 });
    this.on('dead', { id: p.id, by: p.killer });
  }

  // After a while the arena closes in from the outside, one block at a time, round and round.
  stepShrink(dt) {
    if (this.t < SHRINK_AT) return;
    if (!this.shrink) {
      this.shrink = { order: spiral(), i: 0, wait: 0 };
      this.on('shrink', {});
    }
    const s = this.shrink;
    if (s.i >= s.order.length) { for (const p of this.people) if (p.alive) { p.shield = 0; p.hitT = -9; this.hurt(p, null); } return; }
    s.wait -= dt;
    while (s.wait <= 0 && s.i < s.order.length) {
      s.wait += SHRINK_EVERY;
      const [x, y] = s.order[s.i++];
      const k = key(x, y);
      if (this.grid[k] === 2) continue;
      this.grid[k] = 2; this.gridChanged = true;
      delete this.loose[k]; delete this.powers[k];
      const b = this.bombAt(x, y); if (b) { b.gone = true; this.bombs = this.bombs.filter((o) => o !== b); }
      this.fx.push({ type: 'slam', x, y, t: 0 });
      for (const p of this.people) if (p.alive && (Math.round(p.fx) === x && Math.round(p.fy) === y)) { p.shield = 0; p.hitT = -9; this.hurt(p, null); }
      break;
    }
  }

  stepFx(dt) {
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter((f) => f.t < ({ boom: 0.9, puff: 0.4, crumbs: 0.6, grab: 0.8, slam: 0.35 }[f.type] || 0.6));
  }

  checkOver() {
    const live = this.people.filter((p) => p.alive);
    const teams = new Set(live.map((p) => p.team));
    if (teams.size > 1) return;
    // A short grace moment: two people caught in the same blast both go out (a draw).
    if (!this.endAt) { this.endAt = this.t; return; }
    if (this.t - this.endAt < 0.4) return;
    this.over = { winner: live[0]?.id || '', team: live[0]?.team || '', alive: live.map((p) => p.id) };
    this.overAt = this.t;
    this.on('over', this.over);
  }

  /** Give up waiting: only robots are left. */
  surrender() { if (!this.over) { this.over = { winner: '', team: '', alive: [] }; this.overAt = this.t; this.on('over', this.over); } }
  peopleOut() { return !this.over && !this.people.some((p) => p.alive && !p.bot) && this.people.some((p) => p.alive); }

  // ---------- robots ----------
  /** Seconds until each tile is hit by a blast (Infinity = safe), counting chain reactions. */
  danger(extra) {
    const t = new Array(COLS * ROWS).fill(Infinity);
    const bombs = [...this.bombs.map((b) => ({ x: Math.round(b.fx), y: Math.round(b.fy), fire: b.fire, left: FUSE - b.t })), ...(extra ? [extra] : [])];
    // Chain reactions: a bomb in another's path goes off with it.
    let changed = true;
    while (changed) {
      changed = false;
      for (const a of bombs) for (const b of bombs) {
        if (a === b || b.left <= a.left) continue;
        if (this.inBlast(a, b.x, b.y)) { b.left = a.left; changed = true; }
      }
    }
    for (const b of bombs) {
      t[key(b.x, b.y)] = Math.min(t[key(b.x, b.y)], b.left);
      for (const [dx, dy] of Object.values(DIRS)) for (let i = 1; i <= b.fire; i++) {
        const x = b.x + dx * i, y = b.y + dy * i, c = this.cell(x, y);
        if (c === 2) break;
        t[key(x, y)] = Math.min(t[key(x, y)], b.left);
        if (c === 1) break;
      }
    }
    for (const f of this.flames) t[key(f.x, f.y)] = 0;
    if (this.shrink) for (let i = this.shrink.i; i < Math.min(this.shrink.order.length, this.shrink.i + 6); i++) { const [x, y] = this.shrink.order[i]; t[key(x, y)] = 0; }
    return t;
  }

  inBlast(b, x, y) {
    if (b.x === x && b.y === y) return true;
    if (b.x !== x && b.y !== y) return false;
    const dx = Math.sign(x - b.x), dy = Math.sign(y - b.y), n = Math.abs(x - b.x) + Math.abs(y - b.y);
    if (n > b.fire) return false;
    for (let i = 1; i < n; i++) if (this.cell(b.x + dx * i, b.y + dy * i)) return false;
    return true;
  }

  /** Walkable tiles from (x, y) with how many steps away, avoiding tiles that will be burning when we'd get there. */
  reach(p, from, danger) {
    const dist = new Map([[key(from[0], from[1]), 0]]);
    const prev = new Map();
    const q = [from];
    const stepTime = 1 / p.speed;
    while (q.length) {
      const [x, y] = q.shift();
      const d = dist.get(key(x, y));
      for (const [dir, [dx, dy]] of Object.entries(DIRS)) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (dist.has(k) || this.cell(nx, ny) || this.bombAt(nx, ny)) continue;
        const arriveAt = (d + 1) * stepTime;
        // Don't be on a tile while it's burning (with a little room either side).
        if (danger[k] < arriveAt + stepTime + 0.3 && danger[k] > arriveAt - FLAME_TIME - stepTime - 0.3) continue;
        dist.set(k, d + 1); prev.set(k, [x, y, dir]); q.push([nx, ny]);
      }
    }
    return { dist, prev };
  }

  firstStep(prev, from, to) {
    let k = key(to[0], to[1]), step = null, guard = 0;
    while (prev.has(k) && guard++ < 400) {
      const [px, py, dir] = prev.get(k);
      step = dir;
      if (px === from[0] && py === from[1]) return step;
      k = key(px, py);
    }
    return step;
  }

  brain(p, dt) {
    const B = p.bot;
    B.next -= dt;
    if (p.moving) return;
    const here = [p.x, p.y];
    const danger = this.danger();
    const unsafe = danger[key(p.x, p.y)] < Infinity;
    // Robots react a beat late (less late on hard): they wait a moment before each new decision.
    if (!unsafe && B.next > 0) { p.want = ''; return; }
    B.next = B.think * rnd(0.3, 0.8);
    const { dist, prev } = this.reach(p, here, danger);
    // 1. In a blast's path: get to the nearest safe tile.
    if (unsafe) {
      let best = null, bd = Infinity;
      for (const [k, d] of dist) if (danger[k] === Infinity && d < bd) { bd = d; best = [k % COLS, Math.floor(k / COLS)]; }
      this.go(p, best ? this.firstStep(prev, here, best) : this.anySafeStep(p));
      return;
    }
    // 2. Next to a crate, or lined up with someone: drop a bomb if there's a way out.
    const foes = this.people.filter((o) => o.alive && o.team !== p.team);
    const nearCrate = Object.values(DIRS).some(([dx, dy]) => this.cell(p.x + dx, p.y + dy) === 1);
    const foeInLine = foes.some((o) => this.inBlast({ x: p.x, y: p.y, fire: p.fire }, Math.round(o.fx), Math.round(o.fy)) && Math.abs(o.fx - p.x) + Math.abs(o.fy - p.y) <= p.fire + (B.aggro > 0.7 ? 1 : 0));
    const mine = this.bombs.filter((b) => b.owner === p.id).length;
    if ((nearCrate || (foeInLine && Math.random() < B.aggro)) && mine < p.bombs && Math.random() > B.slip) {
      const after = this.danger({ x: p.x, y: p.y, fire: p.fire, left: FUSE });
      const r2 = this.reach(p, here, after);
      let escape = null, ed = Infinity;
      for (const [k, d] of r2.dist) if (after[k] === Infinity && d < ed && d > 0) { ed = d; escape = [k % COLS, Math.floor(k / COLS)]; }
      if (escape && ed / p.speed < FUSE - 0.5) {
        this.dropBomb(p);
        this.go(p, this.firstStep(r2.prev, here, escape));
        return;
      }
    }
    // 3. Grab a power-up close by, else head for crates and people.
    let target = null, td = Infinity;
    for (const [k, d] of dist) {
      if (danger[k] < Infinity) continue;
      let score = Infinity;
      if (this.loose[k]) score = d * (1.4 - B.greedy);
      else if (Object.values(DIRS).some(([dx, dy]) => this.cell(k % COLS + dx, Math.floor(k / COLS) + dy) === 1)) score = d + 2;
      for (const o of foes) {
        const od = Math.abs(o.x - k % COLS) + Math.abs(o.y - Math.floor(k / COLS));
        if (od <= 1) score = Math.min(score, d + 3 - B.aggro * 2);
      }
      if (score < td) { td = score; target = [k % COLS, Math.floor(k / COLS)]; }
    }
    if (target && (target[0] !== p.x || target[1] !== p.y)) this.go(p, this.firstStep(prev, here, target));
    else this.go(p, Math.random() < 0.3 ? this.anySafeStep(p, danger) : '');
  }

  go(p, dir) { p.want = dir || ''; }

  anySafeStep(p, danger = this.danger()) {
    const opts = Object.entries(DIRS).filter(([, [dx, dy]]) => !this.blocked(p.x + dx, p.y + dy, null) && danger[key(p.x + dx, p.y + dy)] === Infinity);
    return opts.length ? opts[Math.floor(Math.random() * opts.length)][0] : '';
  }
}

function spiral() {
  const out = [];
  let x0 = 1, y0 = 1, x1 = COLS - 2, y1 = ROWS - 2;
  while (x0 <= x1 && y0 <= y1) {
    for (let x = x0; x <= x1; x++) out.push([x, y0]);
    for (let y = y0 + 1; y <= y1; y++) out.push([x1, y]);
    if (y0 < y1) for (let x = x1 - 1; x >= x0; x--) out.push([x, y1]);
    if (x0 < x1) for (let y = y1 - 1; y > y0; y--) out.push([x0, y]);
    x0++; y0++; x1--; y1--;
  }
  return out;
}
