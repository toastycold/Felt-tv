// Light Cycles: everyone rides at once, leaving a wall of light behind them. Hit a wall, anyone's
// trail (your own too) and you're out. Last rider left wins the round.
// The race runs on the TV (or on your phone in solo) so it never waits on the internet.
export const COLS = 64, ROWS = 40;
export const COLORS = ['#2ee6ff', '#ff9a1f', '#ff3fd2', '#6dff4a', '#ffe23d', '#a77dff', '#ff5c5c', '#f2f2f2'];
export const COLOR_NAMES = ['Cyan', 'Orange', 'Pink', 'Green', 'Yellow', 'Purple', 'Red', 'White'];
const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const OPP = { u: 'd', d: 'u', l: 'r', r: 'l' };
const LEFT = { u: 'l', l: 'd', d: 'r', r: 'u' }, RIGHT = { u: 'r', r: 'd', d: 'l', l: 'u' };
export const BOOST_TIME = 0.9, BOOST_RECHARGE = 4, BOOST_SPEED = 1.75;

// How the robots ride: how far they look ahead, and how often they mess up.
const BOT = {
  easy: { look: 40, slip: 0.06, chase: 0 },
  medium: { look: 160, slip: 0.015, chase: 0.3 },
  hard: { look: 500, slip: 0, chase: 0.7 },
};

export class Race {
  constructor({ players, botIds = {}, on = () => {} }) {
    this.on = on;
    this.grid = new Uint8Array(COLS * ROWS);     // 0 empty, else rider index + 1
    this.seq = new Uint32Array(COLS * ROWS);     // when each cell was laid (per rider), to draw trails as lines
    this.t = 0;
    this.over = null;
    this.overAt = 0;
    const n = players.length;
    this.cycles = players.map((p, i) => {
      const s = startSpot(i, n);
      const c = { id: p.id, name: p.name, color: p.color, i, x: s.x, y: s.y, dir: s.dir, want: s.dir, alive: true,
        acc: 0, boostLeft: 0, charge: BOOST_RECHARGE, boostSeen: 0, bot: botIds[p.id] ? BOT[botIds[p.id]] || BOT.medium : null, diedAt: 0 };
      this.grid[s.y * COLS + s.x] = i + 1;
      c.laid = 1; this.seq[s.y * COLS + s.x] = 1;
      return c;
    });
    this.fx = [];   // crash bursts
  }

  /** From a phone: { d: 'u'|'d'|'l'|'r', b: boost presses so far }. */
  setInput(id, inp) {
    const c = this.cycles.find((x) => x.id === id);
    if (!c || !c.alive || !inp) return;
    if (inp.d && DIRS[inp.d] && inp.d !== OPP[c.dir]) c.want = inp.d;
    if ((inp.b | 0) > c.boostSeen) { c.boostSeen = inp.b | 0; this.boost(c); }
  }

  boost(c) {
    if (c.charge < BOOST_RECHARGE || c.boostLeft > 0) return;
    c.boostLeft = BOOST_TIME; c.charge = 0;
    this.on('boost', c);
  }

  speed() { return Math.min(17, 9.5 + this.t * 0.18); }   // cells a second, faster as the round goes on

  /** Were these two cells laid one right after the other (so they're part of the same line)? */
  linked(a, b) { return Math.abs(this.seq[a] - this.seq[b]) === 1; }

  free(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && !this.grid[y * COLS + x]; }

  step(dt) {
    if (this.over) { this.t += dt; this.stepFx(dt); return; }
    // When only robots are left, hurry up.
    const people = this.cycles.filter((c) => !c.bot);
    if (people.length && people.every((c) => !c.alive)) dt *= 3;
    this.t += dt;
    const base = this.speed();
    for (const c of this.cycles) {
      if (!c.alive) continue;
      if (c.boostLeft > 0) c.boostLeft -= dt; else c.charge = Math.min(BOOST_RECHARGE, c.charge + dt);
      c.acc += dt * base * (c.boostLeft > 0 ? BOOST_SPEED : 1);
    }
    // Move one cell at a time, everyone in turn, so nobody jumps through a trail.
    for (;;) {
      const ready = this.cycles.filter((c) => c.alive && c.acc >= 1);
      if (!ready.length) break;
      // Shuffle the order so nobody always wins a head-on.
      for (let i = ready.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ready[i], ready[j]] = [ready[j], ready[i]]; }
      for (const c of ready) {
        c.acc -= 1;
        if (c.bot) this.think(c);
        if (c.want !== OPP[c.dir]) c.dir = c.want;
        const [dx, dy] = DIRS[c.dir];
        const nx = c.x + dx, ny = c.y + dy;
        if (!this.free(nx, ny)) { this.crash(c); continue; }
        c.x = nx; c.y = ny;
        this.grid[ny * COLS + nx] = c.i + 1;
        this.seq[ny * COLS + nx] = ++c.laid;
      }
    }
    const alive = this.cycles.filter((c) => c.alive);
    if (this.cycles.length > 1 ? alive.length <= 1 : alive.length === 0) {
      this.over = { winner: alive[0]?.id || '' };
      this.overAt = this.t;
      this.on('over', this.over);
    }
    this.stepFx(dt);
  }

  stepFx(dt) {
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter((f) => f.t < 1.2);
  }

  crash(c) {
    c.alive = false;
    c.diedAt = this.t;
    this.fx.push({ x: c.x, y: c.y, color: c.color, t: 0 });
    this.on('crash', c);
  }

  /** Open cells reachable from (x, y), up to a limit. */
  room(x, y, limit) {
    if (!this.free(x, y)) return 0;
    const seen = new Uint8Array(COLS * ROWS);
    const q = [y * COLS + x];
    seen[q[0]] = 1;
    let n = 0;
    while (q.length && n < limit) {
      const k = q.pop(); n++;
      const cx = k % COLS, cy = (k / COLS) | 0;
      for (const [dx, dy] of Object.values(DIRS)) {
        const ax = cx + dx, ay = cy + dy;
        if (!this.free(ax, ay)) continue;
        const kk = ay * COLS + ax;
        if (!seen[kk]) { seen[kk] = 1; q.push(kk); }
      }
    }
    return n;
  }

  /** A robot picks straight, left or right: the way with the most room, sometimes cutting someone off. */
  think(c) {
    const b = c.bot;
    if (Math.random() < b.slip) { const opts = [LEFT[c.dir], RIGHT[c.dir], c.dir]; c.want = opts[Math.floor(Math.random() * 3)]; return; }
    const foe = this.cycles.filter((o) => o.alive && o !== c).sort((p, q) => (Math.abs(p.x - c.x) + Math.abs(p.y - c.y)) - (Math.abs(q.x - c.x) + Math.abs(q.y - c.y)))[0];
    let best = c.dir, bestScore = -Infinity;
    for (const d of [c.dir, LEFT[c.dir], RIGHT[c.dir]]) {
      const [dx, dy] = DIRS[d];
      const nx = c.x + dx, ny = c.y + dy;
      if (!this.free(nx, ny)) continue;
      let score = this.room(nx, ny, b.look);
      if (d === c.dir) score += 2;   // don't wiggle for nothing
      if (foe && b.chase && score >= b.look * 0.9) {
        // Plenty of room either way: head for the space in front of the nearest rider.
        const [fx, fy] = DIRS[foe.dir];
        const tx = foe.x + fx * 6, ty = foe.y + fy * 6;
        score -= b.chase * (Math.abs(tx - nx) + Math.abs(ty - ny));
      }
      score += Math.random() * 1.5;
      if (score > bestScore) { bestScore = score; best = d; }
    }
    c.want = best;
    if (b.chase > 0.5 && c.charge >= BOOST_RECHARGE && foe && Math.abs(foe.x - c.x) + Math.abs(foe.y - c.y) < 12 && Math.random() < 0.05) this.boost(c);
  }
}

/** Starting spots: around the edge of the arena, facing in, spread out evenly. */
function startSpot(i, n) {
  const spots = [
    { x: 6, y: Math.floor(ROWS / 2), dir: 'r' }, { x: COLS - 7, y: Math.floor(ROWS / 2), dir: 'l' },
    { x: Math.floor(COLS / 2), y: 4, dir: 'd' }, { x: Math.floor(COLS / 2), y: ROWS - 5, dir: 'u' },
    { x: 6, y: 6, dir: 'r' }, { x: COLS - 7, y: ROWS - 7, dir: 'l' },
    { x: COLS - 7, y: 6, dir: 'd' }, { x: 6, y: ROWS - 7, dir: 'u' },
  ];
  if (n === 3) return [spots[0], spots[1], spots[2]][i];
  return spots[i % spots.length];
}
