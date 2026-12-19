// Tanks: the battle itself. Runs wherever the arena is drawn (the TV, or your phone in story mode),
// so moving and shooting never wait on the internet. Phones only send their sticks.
// World units are tiles: the arena is 30 x 16 tiles inside a wall.

export const COLS = 30, ROWS = 16;
export const R = 0.4;                // tank radius
const SHELL_R = 0.09;

// Player colors, in join order.
export const PLAYER_COLORS = ['#3a7bd5', '#e0413a', '#f39c34', '#7ac943', '#2ec4d6', '#f06bb6', '#f2c230', '#9b6bd6'];
export const PLAYER_COLOR_NAMES = ['Blue', 'Red', 'Orange', 'Lime', 'Cyan', 'Pink', 'Gold', 'Violet'];

// Enemy tanks, Wii Tanks style: each color plays differently.
export const KINDS = {
  player: { color: '#3a7bd5', speed: 2.6, shells: 5, shellSpeed: 5.2, bounces: 1, reload: 0.15, mines: 2 },
  brown:  { name: 'Brown',  color: '#9a6b3e', speed: 0,   shells: 1, shellSpeed: 3.4, bounces: 1, reload: 2.4, turn: 1.0, noise: 0.22, sweep: 0,  think: 0.4 },
  ash:    { name: 'Ash',    color: '#9aa0a6', speed: 1.0, shells: 1, shellSpeed: 4.4, bounces: 1, reload: 1.7, turn: 1.8, noise: 0.14, sweep: 0,  think: 0.3 },
  teal:   { name: 'Teal',   color: '#1f9e93', speed: 0.9, shells: 1, shellSpeed: 8.6, bounces: 0, reload: 2.4, turn: 2.0, noise: 0.06, rocket: true, think: 0.3 },
  yellow: { name: 'Yellow', color: '#e8c33a', speed: 2.1, shells: 1, shellSpeed: 4.4, bounces: 1, reload: 1.8, turn: 2.0, noise: 0.18, mines: 4, mineEvery: 4, think: 0.3 },
  pink:   { name: 'Pink',   color: '#f06aa0', speed: 1.1, shells: 3, shellSpeed: 4.6, bounces: 1, reload: 0.45, turn: 2.6, noise: 0.12, think: 0.2 },
  green:  { name: 'Green',  color: '#3aa655', speed: 0,   shells: 2, shellSpeed: 8.4, bounces: 2, reload: 1.6, turn: 3.0, noise: 0.02, rocket: true, sweep: 1, think: 0.15 },
  violet: { name: 'Violet', color: '#8e5bd6', speed: 2.0, shells: 5, shellSpeed: 4.8, bounces: 1, reload: 0.55, turn: 2.6, noise: 0.1, mines: 2, mineEvery: 6, dodge: 0.38, sweep: 1, think: 0.18 },
  white:  { name: 'White',  color: '#f4f4f0', speed: 1.6, shells: 5, shellSpeed: 4.8, bounces: 1, reload: 0.6, turn: 2.6, noise: 0.08, mines: 2, mineEvery: 7, invisible: true, sweep: 1, think: 0.18 },
  black:  { name: 'Black',  color: '#55555f', speed: 2.8, shells: 3, shellSpeed: 8.8, bounces: 0, reload: 0.7, turn: 3.4, noise: 0.05, rocket: true, mines: 2, mineEvery: 8, dodge: 0.5, think: 0.12 },
  // Story 2: the mine layers.
  copper: { name: 'Copper', color: '#c77b3c', speed: 1.5, shells: 1, shellSpeed: 4.2, bounces: 1, reload: 2.6, turn: 1.8, noise: 0.2, mines: 14, mineEvery: 2.6, mineCap: 4, think: 0.3 },
  rust:   { name: 'Rust',   color: '#8a3b2b', speed: 2.7, shells: 2, shellSpeed: 5.0, bounces: 1, reload: 1.1, turn: 2.4, noise: 0.12, mines: 8, mineEvery: 2.8, mineCap: 3, dodge: 0.3, think: 0.2 },
  baroness: { name: 'Baroness Boom', color: '#c2304a', speed: 1.4, shells: 4, shellSpeed: 4.8, bounces: 2, reload: 0.75, turn: 2.4, noise: 0.06, hp: 10, heavy: true, mines: 99, mineEvery: 3, mineCap: 6, ring: 7, sweep: 1, think: 0.15, r: 0.6 },
  boss:   { name: 'Iron Baron', color: '#f2c94c', speed: 1.1, shells: 6, shellSpeed: 5.0, bounces: 1, reload: 0.5, turn: 2.2, noise: 0.06, hp: 6, heavy: true, twin: true, mines: 3, mineEvery: 6, sweep: 1, think: 0.15, r: 0.55 },
};
// Tank styles people pick in team story mode (no two players the same). Each is the player tank
// with a few things changed. A shell slot comes back when that shell is done, as always.
export const LOADOUTS = {
  classic:  { name: 'Classic',  icon: '🛡', blurb: 'Normal speed · 5 shells · 1 bounce' },
  rocket:   { name: 'Rocket',   icon: '🚀', blurb: '1 fast rocket at a time · bounces twice', shells: 1, shellSpeed: 8.6, bounces: 2, rocket: true, speed: 2.4 },
  scout:    { name: 'Scout',    icon: '💨', blurb: 'Much faster · 3 shells', speed: 3.7, shells: 3 },
  ricochet: { name: 'Ricochet', icon: '🔁', blurb: '3 shells · bounce 3 times', shells: 3, bounces: 3, shellSpeed: 4.6, speed: 2.4 },
  heavy:    { name: 'Heavy',    icon: '🪨', blurb: 'Slower · 4 shells · takes 2 hits', speed: 1.9, shells: 4, hp: 2 },
  sapper:   { name: 'Sapper',   icon: '💣', blurb: '3 shells · 4 mines down at once', shells: 3, mineCap: 4 },
  twin:     { name: 'Twin',     icon: '⏸', blurb: 'Fires 2 shells side by side · 3 pairs', shells: 6, twin: true, speed: 2.4 },
  sniper:   { name: 'Sniper',   icon: '🎯', blurb: '2 very fast shells · 1 bounce', shells: 2, shellSpeed: 9.2, speed: 2.4 },
};
export const LOADOUT_ORDER = ['classic', 'rocket', 'scout', 'ricochet', 'heavy', 'sapper', 'twin', 'sniper'];
const specOf = (key) => ({ ...KINDS.player, ...(LOADOUTS[key] || {}) });

const CHAIN_DELAY = 0.14;
const CRATER_R = 0.42;   // matches the dark middle of the crater drawing (size 2.4 x 0.36 / 2)   // seconds between mines in a chain reaction
const LETTER = { b: 'brown', a: 'ash', t: 'teal', y: 'yellow', p: 'pink', g: 'green', v: 'violet', w: 'white', k: 'black', X: 'boss', o: 'copper', r: 'rust', Z: 'baroness' };
// How strong robot players are in a battle.
const BOT_LEVEL = {
  easy:   { turn: 1.8, noise: 0.2,  reload: 1.0, sweep: 0, think: 0.35, dodge: false },
  medium: { turn: 2.2, noise: 0.15, reload: 0.8, sweep: 1, think: 0.27, dodge: 0.3 },
  hard:   { turn: 3.6, noise: 0.03, reload: 0.35, sweep: 1, think: 0.12, dodge: 0.65 },
};

const rnd = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/**
 * One battle on one map.
 * opts: { rows, mode: 'battle'|'campaign', players: [{id, name, color}], botIds: {id: level}, friendlyFire }
 * Events go to opts.on(type, data): 'shot', 'bounce', 'boom', 'dead', 'mine', 'over'.
 */
export class Battle {
  constructor(opts) {
    this.opts = opts;
    this.mode = opts.mode;
    this.on = opts.on || (() => {});
    this.t = 0;
    this.grid = [];
    this.tanks = [];
    this.shells = [];
    this.mines = [];
    this.craters = [];   // round holes left by mines: tanks can't drive through them
    this.fx = [];        // explosions, puffs, sparks (drawing only)
    this.decals = [];    // new scorch / tread / X marks for the floor layer to bake in
    this.over = null;
    this.inputs = {};
    this.uid = 0;
    const spawns = {};
    const enemies = [];
    opts.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      this.grid[y * COLS + x] = ch === '#' ? 2 : ch === 'c' ? 1 : 0;
      if (/[1-8]/.test(ch)) spawns[ch] = { x: x + 0.5, y: y + 0.5 };
      else if (LETTER[ch]) enemies.push({ kind: LETTER[ch], x: x + 0.5, y: y + 0.5 });
      // A mine already on the field: it goes off when any tank drives over it, or when it's shot.
      else if (ch === 'm') this.mines.push({ id: this.uid++, x: x + 0.5, y: y + 0.5, owner: 'field', team: 'field', age: 1, fuse: 9999, field: true });
    }));
    // Players: missing spawn points go on open floor next to the ones the map has.
    // Keep tanks at least ~2 cells apart so they don't start on top of each other.
    // In battles, everyone gets a random starting spot each round (from the corners first, then the rest),
    // so you don't start next to the same people every time.
    let slots = opts.players.map((_, i) => String(i + 1));
    if (this.mode !== 'campaign') {
      const pool = Object.keys(spawns).sort().slice(0, opts.players.length <= 4 ? 4 : 8);
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      if (pool.length >= opts.players.length) slots = pool.slice(0, opts.players.length);
    }
    const used = slots.map((k) => spawns[k]).filter(Boolean);
    opts.players.forEach((p, i) => {
      let s = spawns[slots[i]];
      if (!s) { s = this.freeNear(spawns['1'] || { x: 2.5, y: 7.5 }, used); used.push(s); }
      const bot = opts.botIds?.[p.id];
      const spec = specOf(p.loadout);   // Classic unless they picked another tank style
      const t = this.makeTank({
        id: p.id, name: p.name, team: this.mode === 'campaign' ? 'p' : p.id, human: !bot, spec, loadout: p.loadout || 'classic',
        bot: bot ? { ...spec, ...BOT_LEVEL[bot] || BOT_LEVEL.medium, speed: spec.speed, mines: 2, mineEvery: 9 } : null,
        kind: 'player', color: p.color, x: s.x, y: s.y, ang: this.mode === 'campaign' ? 0 : Math.atan2(ROWS / 2 - s.y, COLS / 2 - s.x),
      });
      t.hp = spec.hp || 1;
      this.tanks.push(t);
    });
    for (const e of enemies) {
      this.tanks.push(this.makeTank({ id: `e${this.uid++}`, name: KINDS[e.kind].name, team: 'e', kind: e.kind, color: KINDS[e.kind].color, x: e.x, y: e.y, ang: Math.PI, bot: KINDS[e.kind] }));
    }
    this.startCount = this.tanks.filter((t) => t.team === 'e').length;
  }

  makeTank(o) {
    const k = KINDS[o.kind];
    return {
      ...o, alive: true, hp: k.hp || 1, r: k.r || R, hull: o.ang, tur: o.ang, aim: o.ang,
      cool: rnd(0.6, 1.4), mineCool: rnd(2, 5), minesLeft: (o.bot?.mines ?? k.mines) || 0,
      think: rnd(0, 0.3), goal: null, goalT: 0, stuck: 0, tread: 0, seen: 3, hitT: -9,
      lastFire: 0, lastMine: 0, kills: 0, vx: 0, vy: 0,
    };
  }

  /** The closest open floor to s that's at least 2 cells from every tank already placed. */
  freeNear(s, used) {
    for (const gap of [2, 1.5, 1]) {
      for (let r = 1; r < 7; r++) {
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const x = Math.floor(s.x) + dx, y = Math.floor(s.y) + dy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || this.solid(x, y)) continue;
          const c = { x: x + 0.5, y: y + 0.5 };
          if (used.every((u) => Math.hypot(u.x - c.x, u.y - c.y) >= gap)) return c;
        }
      }
    }
    return s;
  }

  // ---------- grid ----------
  cell(x, y) { return x < 0 || y < 0 || x >= COLS || y >= ROWS ? 2 : this.grid[y * COLS + x]; }
  solid(x, y) { return this.cell(x, y) > 0; }
  solidAt(px, py) { return this.solid(Math.floor(px), Math.floor(py)); }
  // Shells fly over mine craters (3); only walls (2) and cork (1) stop them.
  shellAt(px, py) { const v = this.cell(Math.floor(px), Math.floor(py)); return v === 1 || v === 2; }

  // ---------- inputs ----------
  /** sticks: { mx, my } move (-1..1), { ax, ay } aim, fire / mine: counters that go up by one per press */
  setInput(id, inp) { this.inputs[id] = inp || {}; }

  // ---------- main step ----------
  step(dt) {
    if (this.over) { this.t += Math.min(dt, 0.05); this.stepFx(dt); return; }   // keep the clock going so the result gets sent
    dt = Math.min(dt, 0.05);
    this.t += dt;
    for (const t of this.tanks) if (t.alive) {
      if (t.human) this.drive(t, dt); else this.brain(t, dt);
      t.cool -= dt; t.mineCool -= dt; t.seen -= dt;
    }
    this.separate();
    this.stepShells(dt);
    this.stepMines(dt);
    this.stepFx(dt);
    this.checkOver();
  }

  // A person's tank: follow the sticks.
  drive(t, dt) {
    const inp = this.inputs[t.id] || {};
    let mx = +inp.mx || 0, my = +inp.my || 0;
    const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    const sp = (t.spec || KINDS.player).speed;
    if (m > 0.15) this.move(t, mx * sp, my * sp, dt);
    if (Math.hypot(+inp.ax || 0, +inp.ay || 0) > 0.2) t.aim = Math.atan2(inp.ay, inp.ax);
    // The turret swings fast but not instantly, so it reads as a turret.
    t.tur += Math.max(-12 * dt, Math.min(12 * dt, angDiff(t.tur, t.aim)));
    const fire = inp.fire | 0, mine = inp.mine | 0;
    if (t.fireSeen === undefined) { t.fireSeen = fire; t.mineSeen = mine; }
    if (fire > t.fireSeen) { t.fireSeen = fire; t.tur = t.aim; this.fire(t, t.spec || KINDS.player); }
    if (mine > t.mineSeen) { t.mineSeen = mine; this.layMine(t); }
  }

  move(t, vx, vy, dt) {
    if (Math.hypot(vx, vy) < 0.01) { t.vx = t.vy = 0; return; }
    // The body turns to face where it drives (either end can lead, like a real tank).
    const want = Math.atan2(vy, vx);
    let d = angDiff(t.hull, want);
    if (Math.abs(d) > Math.PI / 2) d = angDiff(t.hull, want + Math.PI);
    t.hull += Math.max(-9 * dt, Math.min(9 * dt, d));
    const sx = t.x, sy = t.y;
    t.x += vx * dt; this.pushOut(t, 'x');
    t.y += vy * dt; this.pushOut(t, 'y');
    t.vx = (t.x - sx) / dt; t.vy = (t.y - sy) / dt;
    t.tread += Math.hypot(t.x - sx, t.y - sy);
    // Tread marks (even invisible tanks leave them: that's how you find them).
    if (t.tread > 0.32) { t.tread = 0; this.decals.push({ type: 'tread', x: t.x, y: t.y, a: t.hull, w: t.r }); }
  }

  /** Keep a round tank out of square blocks. */
  pushOut(t, axis) {
    const r = t.r;
    const x0 = Math.floor(t.x - r), x1 = Math.floor(t.x + r), y0 = Math.floor(t.y - r), y1 = Math.floor(t.y + r);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!this.solid(x, y)) continue;
      const cx = Math.max(x, Math.min(t.x, x + 1)), cy = Math.max(y, Math.min(t.y, y + 1));
      const dx = t.x - cx, dy = t.y - cy, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d > 1e-6) { t.x = cx + dx / d * r; t.y = cy + dy / d * r; }
      else if (axis === 'x') t.x = t.x < x + 0.5 ? x - r : x + 1 + r;
      else t.y = t.y < y + 0.5 ? y - r : y + 1 + r;
    }
    // Mine craters: round holes.
    for (const c of this.craters) {
      const dx = t.x - c.x, dy = t.y - c.y, d = Math.hypot(dx, dy), min = c.r + r * 0.85;
      if (d >= min) continue;
      if (d > 1e-6) { t.x = c.x + dx / d * min; t.y = c.y + dy / d * min; } else t.x = c.x + min;
    }
  }

  separate() {
    const live = this.tanks.filter((t) => t.alive);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
      if (d >= min || d < 1e-6) continue;
      const push = (min - d) / 2, nx = dx / d, ny = dy / d;
      const am = KINDS[a.kind].speed === 0 ? 0 : 1, bm = KINDS[b.kind].speed === 0 ? 0 : 1;   // turrets that never move stay put
      const tot = am + bm || 1;
      a.x -= nx * push * 2 * am / tot; a.y -= ny * push * 2 * am / tot;
      b.x += nx * push * 2 * bm / tot; b.y += ny * push * 2 * bm / tot;
      this.pushOut(a, 'x'); this.pushOut(b, 'x');
    }
  }

  // ---------- shooting ----------
  ownShells(t) { return this.shells.filter((s) => s.owner === t.id).length; }

  fire(t, k) {
    if (t.cool > 0 && !t.human) return false;
    const max = k.shells;
    if (this.ownShells(t) >= max) return false;
    if (t.human && this.t - t.lastFire < k.reload) return false;
    const shots = k.twin ? [-0.18, 0.18] : [0];
    let fired = false;
    for (const off of shots) {
      const a = t.tur;
      const len = t.r + 0.32;
      const px = -Math.sin(a) * off, py = Math.cos(a) * off;
      let x = t.x + Math.cos(a) * len + px, y = t.y + Math.sin(a) * len + py;
      // Barrel poking into a wall: the shell pops right there (Wii Tanks does the same).
      if (this.shellAt(x, y)) { this.fx.push({ type: 'puff', x, y, t: 0 }); this.on('bounce', { x, y }); fired = true; continue; }
      this.shells.push({ id: this.uid++, x, y, vx: Math.cos(a) * k.shellSpeed, vy: Math.sin(a) * k.shellSpeed, bounces: k.bounces, owner: t.id, team: t.team, rocket: !!k.rocket, age: 0, trail: [] });
      fired = true;
    }
    if (fired) {
      t.cool = k.reload * (t.human ? 1 : rnd(0.85, 1.3));
      t.lastFire = this.t;
      t.seen = Math.max(t.seen, 0.6);
      t.kick = 1;
      this.fx.push({ type: 'flash', x: t.x + Math.cos(t.tur) * (t.r + 0.4), y: t.y + Math.sin(t.tur) * (t.r + 0.4), a: t.tur, t: 0 });
      this.on('shot', { rocket: !!k.rocket, id: t.id });
    }
    return fired;
  }

  layMine(t) {
    if (t.minesLeft <= 0 || this.t - t.lastMine < 0.6) return;
    if (this.mines.filter((m) => m.owner === t.id).length >= ((t.human ? t.spec?.mineCap : KINDS[t.kind]?.mineCap) || 2)) return;
    // Robots never drop a mine right beside another one (the chain reaction would get them).
    if (!t.human && this.mines.some((m) => Math.hypot(m.x - t.x, m.y - t.y) < 2)) return;
    t.minesLeft -= t.human ? 0 : 1;   // people get two mines down at a time, forever
    t.lastMine = this.t;
    this.mines.push({ id: this.uid++, x: t.x, y: t.y, owner: t.id, team: t.team, age: 0, fuse: 9 });
    this.on('mine', { id: t.id });
  }

  stepShells(dt) {
    const dead = new Set();
    for (const s of this.shells) {
      s.age += dt;
      s.trail.push([s.x, s.y]); if (s.trail.length > (s.rocket ? 9 : 5)) s.trail.shift();
      const speed = Math.hypot(s.vx, s.vy);
      const n = Math.max(1, Math.ceil(speed * dt / 0.06));
      for (let i = 0; i < n && !dead.has(s.id); i++) {
        const sdt = dt / n;
        // x then y, so we know which side of a block it hit.
        let nx = s.x + s.vx * sdt, hit = false;
        if (this.shellAt(nx, s.y)) { s.vx = -s.vx; hit = true; nx = s.x; }
        s.x = nx;
        let ny = s.y + s.vy * sdt;
        if (this.shellAt(s.x, ny)) { s.vy = -s.vy; hit = true; ny = s.y; }
        s.y = ny;
        if (hit) {
          if (s.bounces <= 0) { dead.add(s.id); this.fx.push({ type: 'puff', x: s.x, y: s.y, t: 0 }); this.on('pop', s); break; }
          s.bounces--; s.bounced = true;
          this.fx.push({ type: 'spark', x: s.x, y: s.y, t: 0 });
          this.on('bounce', s);
        }
        // Tanks
        for (const t of this.tanks) {
          if (!t.alive) continue;
          if (t.id === s.owner && !s.bounced && s.age < 0.25) continue;
          if (Math.hypot(t.x - s.x, t.y - s.y) < t.r + SHELL_R) {
            dead.add(s.id);
            // Teammates can't shoot each other (people or enemy tanks). Your own shell can still get you.
            if (t.team === s.team && t.id !== s.owner && !this.opts.friendlyFire) { this.fx.push({ type: 'puff', x: s.x, y: s.y, t: 0 }); break; }
            this.damage(t, s.owner);
            break;
          }
        }
        // Mines
        for (const m of this.mines) if (!m.gone && Math.hypot(m.x - s.x, m.y - s.y) < 0.3) { dead.add(s.id); this.blowMine(m); }
      }
    }
    // Shells that meet cancel out.
    for (let i = 0; i < this.shells.length; i++) for (let j = i + 1; j < this.shells.length; j++) {
      const a = this.shells[i], b = this.shells[j];
      if (dead.has(a.id) || dead.has(b.id)) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) < SHELL_R * 2.6) {
        dead.add(a.id); dead.add(b.id);
        this.fx.push({ type: 'puff', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, t: 0, big: true });
        this.on('pop', a);
      }
    }
    this.shells = this.shells.filter((s) => !dead.has(s.id));
  }

  damage(t, by) {
    t.hp -= 1;
    t.hitT = this.t;
    t.seen = 2;
    if (t.hp > 0) {
      this.fx.push({ type: 'boom', x: t.x, y: t.y, t: 0, size: 0.8 }); this.on('hit', { id: t.id, x: t.x, y: t.y });
      if (KINDS[t.kind]?.ring) { t.lastMine = -9; this.layMine(t); }   // Baroness Boom drops a mine where she was hit
      return;
    }
    t.alive = false;
    const killer = this.tanks.find((x) => x.id === by);
    if (killer && killer.id !== t.id && killer.team !== t.team) killer.kills++;
    this.fx.push({ type: 'boom', x: t.x, y: t.y, t: 0, size: KINDS[t.kind].heavy ? 2.4 : 1.6 });
    for (let i = 0; i < 14; i++) this.fx.push({ type: 'debris', x: t.x, y: t.y, vx: rnd(-4, 4), vy: rnd(-4, 4), spin: rnd(-10, 10), t: 0, color: t.color });
    this.decals.push({ type: 'scorch', x: t.x, y: t.y, size: t.r * 3.2 });
    this.decals.push({ type: 'x', x: t.x, y: t.y, color: t.color });
    this.on('dead', { id: t.id, by, kind: t.kind, team: t.team, x: t.x, y: t.y, color: t.color });
  }

  stepMines(dt) {
    for (const m of this.mines) {
      if (m.gone) continue;
      m.age += dt;
      if (m.chain !== undefined && (m.chain -= dt) <= 0) { this.blowMine(m); continue; }
      if (m.age > m.fuse) { this.blowMine(m); continue; }
      if (m.age < 1) continue;   // a moment to drive away first
      for (const t of this.tanks) {
        if (!t.alive) continue;
        if (t.id === m.owner && (m.age < 3 || !t.human)) continue;   // robots never set off their own mines by driving
        if (Math.hypot(t.x - m.x, t.y - m.y) < 0.9) { this.blowMine(m); break; }
      }
    }
    this.mines = this.mines.filter((m) => !m.gone);
  }

  blowMine(m) {
    if (m.gone) return;
    m.gone = true;
    const RAD = 1.75;
    this.fx.push({ type: 'boom', x: m.x, y: m.y, t: 0, size: 2.8 });
    this.decals.push({ type: 'crater', x: m.x, y: m.y, size: 2.4 });
    this.on('boom', { x: m.x, y: m.y, big: true });
    for (let y = Math.floor(m.y - RAD); y <= Math.floor(m.y + RAD); y++) for (let x = Math.floor(m.x - RAD); x <= Math.floor(m.x + RAD); x++) {
      if (this.cell(x, y) !== 1) continue;
      if (Math.hypot(x + 0.5 - m.x, y + 0.5 - m.y) > RAD + 0.3) continue;
      this.grid[y * COLS + x] = 0;
      this.fx.push({ type: 'crumbs', x: x + 0.5, y: y + 0.5, t: 0 });
      this.decals.push({ type: 'crumbs', x: x + 0.5, y: y + 0.5 });
      this.gridChanged = true;
    }
    for (const t of this.tanks) if (t.alive && Math.hypot(t.x - m.x, t.y - m.y) < RAD + t.r * 0.5) this.damage(t, m.owner);
    // The dug-out middle of the crater (exactly where it's drawn) can't be driven through; shells fly over it.
    if (!this.solidAt(m.x, m.y)) this.craters.push({ x: m.x, y: m.y, r: CRATER_R });
    this.shells = this.shells.filter((s) => Math.hypot(s.x - m.x, s.y - m.y) > RAD);
    // Nearby mines go off one after another, a beat apart, so a chain reaction ripples down the line.
    for (const o of this.mines) if (!o.gone && o.chain === undefined && Math.hypot(o.x - m.x, o.y - m.y) < RAD) o.chain = CHAIN_DELAY;
  }

  stepFx(dt) {
    for (const f of this.fx) {
      f.t += dt;
      if (f.type === 'debris') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.9; f.vy *= 0.9; }
    }
    this.fx = this.fx.filter((f) => f.t < ({ boom: 0.9, puff: 0.35, spark: 0.2, flash: 0.1, debris: 0.8, crumbs: 0.6 }[f.type] || 0.5));
    for (const t of this.tanks) if (t.kick) t.kick = Math.max(0, t.kick - dt * 8);
  }

  checkOver() {
    const live = this.tanks.filter((t) => t.alive);
    if (this.mode === 'campaign') {
      const players = live.filter((t) => t.team === 'p');
      if (!players.length) this.finish({ cleared: false });
      else if (!live.some((t) => t.team === 'e')) this.finish({ cleared: true });
    } else {
      const teams = new Set(live.map((t) => t.team));
      if (teams.size <= 1) this.finish({ winner: live[0]?.id || '' });
    }
  }

  /** Give up: people are out and robots are stuck in an endless duel. */
  surrender() {
    if (this.over) return;
    this.finish(this.mode === 'campaign' ? { cleared: false, surrendered: true } : { winner: '', surrendered: true });
  }

  /** True when no person is still driving (only robots left fighting). */
  peopleOut() {
    const live = this.tanks.filter((t) => t.alive);
    return !this.over && !live.some((t) => t.human) && live.some((t) => t.kind === 'player');
  }

  finish(res) {
    if (this.over) return;
    this.overAt = this.t;
    this.over = { ...res, kills: Object.fromEntries(this.tanks.filter((t) => t.kind === 'player').map((t) => [t.id, t.kills])) };
    // Shells and mines left on the table fizzle out.
    this.on('over', this.over);
  }

  // ---------- robots ----------
  /** Trace a shell's path from (x, y) at angle a, with bounces. Returns the first tank it would hit. */
  trace(x, y, a, bounces, speed, self, maxLen = 34) {
    let vx = Math.cos(a), vy = Math.sin(a), b = bounces, len = 0, bounced = false;
    const step = 0.14;
    const path = [];
    while (len < maxLen) {
      let nx = x + vx * step;
      if (this.shellAt(nx, y)) { vx = -vx; nx = x; if (b-- <= 0) return { hit: null, len, path }; bounced = true; path.push([x, y]); }
      x = nx;
      let ny = y + vy * step;
      if (this.shellAt(x, ny)) { vy = -vy; ny = y; if (b-- <= 0) return { hit: null, len, path }; bounced = true; path.push([x, y]); }
      y = ny;
      len += step;
      for (const t of this.tanks) {
        if (!t.alive) continue;
        if (t.id === self && !bounced && len < 1) continue;
        if (KINDS[t.kind].invisible && t.seen <= 0 && t.team !== this.tanks.find((q) => q.id === self)?.team) continue;
        if (Math.hypot(t.x - x, t.y - y) < t.r + 0.06) return { hit: t, len, path, bounced };
      }
      // Don't shoot your own mines.
      for (const m of this.mines) if (Math.hypot(m.x - x, m.y - y) < 0.3) return { hit: { mine: m }, len, path };
    }
    return { hit: null, len, path };
  }

  isFoe(me, t) { return t && t.alive !== undefined && t.team !== me.team; }

  brain(t, dt) {
    const k = t.bot;
    // Turret
    t.tur += Math.max(-k.turn * dt, Math.min(k.turn * dt, angDiff(t.tur, t.aim)));
    t.think -= dt;
    if (t.think <= 0) {
      t.think = k.think * rnd(0.7, 1.3);
      this.plan(t, k);
    }
    // Fire when the turret is on a good line right now.
    if (t.cool <= 0 && this.ownShells(t) < k.shells) {
      const tr = this.trace(t.x, t.y, t.tur, k.bounces, k.shellSpeed, t.id);
      if (tr.hit && !tr.hit.mine && this.isFoe(t, tr.hit) && (!KINDS[tr.hit.kind]?.invisible || tr.hit.seen > 0)) this.fire(t, k);
      else if (tr.hit && !tr.hit.mine && tr.hit.team === t.team) t.cool = 0.1;   // would hit a friend: hold
    }
    // Mines
    if (t.minesLeft > 0 && t.mineCool <= 0 && (k.speed || 0) > 0) {
      t.mineCool = (k.mineEvery || 6) * rnd(0.7, 1.4);
      const nearCork = this.near(t.x, t.y, 1.8, 1);
      const foeNear = this.tanks.some((o) => o.alive && o.team !== t.team && Math.hypot(o.x - t.x, o.y - t.y) < 4);
      if (nearCork || foeNear || Math.random() < 0.4) { this.layMine(t); t.goal = null; t.flee = 1.4; }
    }
    // Baroness Boom: every so often, a ring of mines around herself.
    if (k.ring) {
      t.ringCool = (t.ringCool ?? 4) - dt;
      if (t.ringCool <= 0) { t.ringCool = k.ring * rnd(0.8, 1.2); this.mineRing(t); }
    }
    // Moving
    if ((k.speed || 0) > 0) this.wander(t, k, dt);
  }

  mineRing(t) {
    const n = 6, rad = 2.3, off = rnd(0, Math.PI);
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2, x = t.x + Math.cos(a) * rad, y = t.y + Math.sin(a) * rad;
      if (this.solidAt(x, y) || x < 0.5 || y < 0.5 || x > COLS - 0.5 || y > ROWS - 0.5) continue;
      if (this.tanks.some((o) => o.alive && o.team !== t.team && Math.hypot(o.x - x, o.y - y) < 1.2)) continue;   // never right on top of you
      this.mines.push({ id: this.uid++, x, y, owner: t.id, team: t.team, age: 0, fuse: 7 + rnd(0, 2) });
    }
    this.fx.push({ type: 'puff', x: t.x, y: t.y, t: 0, big: true });
    this.on('mine', { id: t.id });
  }

  near(x, y, r, cell) {
    for (let yy = Math.floor(y - r); yy <= Math.floor(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.floor(x + r); xx++) if (this.cell(xx, yy) === cell) return true;
    return false;
  }

  plan(t, k) {
    const foes = this.tanks.filter((o) => o.alive && o.team !== t.team && (!KINDS[o.kind].invisible || o.seen > 0));
    if (!foes.length) { t.aim += rnd(-0.6, 0.6); return; }
    // Candidate angles: straight at each foe, plus (for clever tanks) a ring for bank shots.
    const cands = foes.map((f) => Math.atan2(f.y - t.y, f.x - t.x));
    if (k.bounces > 0 && (k.sweep || Math.random() < 0.35)) for (let i = 0; i < 40; i++) cands.push(t.tur + (i / 40) * Math.PI * 2);
    let best = null, bestCost = Infinity;
    for (const a of cands) {
      const tr = this.trace(t.x, t.y, a, k.bounces, k.shellSpeed, t.id);
      if (!tr.hit || tr.hit.mine || !this.isFoe(t, tr.hit)) continue;
      const cost = Math.abs(angDiff(t.tur, a)) + tr.len * 0.02;
      if (cost < bestCost) { bestCost = cost; best = a; }
    }
    if (best !== null) t.aim = best + rnd(-k.noise, k.noise);
    else {
      // Nothing lines up: drift the turret toward the nearest foe, a little wobbly.
      const f = foes.reduce((a, b) => (Math.hypot(a.x - t.x, a.y - t.y) < Math.hypot(b.x - t.x, b.y - t.y) ? a : b));
      t.aim = Math.atan2(f.y - t.y, f.x - t.x) + rnd(-0.5, 0.5);
    }
  }

  wander(t, k, dt) {
    let vx = 0, vy = 0;
    // Dodge: a shell heading our way gets priority.
    if (k.dodge) {
      t.noticed ||= {};
      for (const s of this.shells) {
        if (s.team === t.team && !s.bounced) continue;
        // Each tank gets one chance to notice each shell; good dodgers notice more often.
        if (t.noticed[s.id] === undefined) t.noticed[s.id] = Math.random() < (k.dodge === true ? 0.5 : k.dodge);
        if (!t.noticed[s.id]) continue;
        const rx = t.x - s.x, ry = t.y - s.y, sp = Math.hypot(s.vx, s.vy);
        const along = (rx * s.vx + ry * s.vy) / sp;
        if (along < 0 || along > 3.2) continue;
        const px = rx - s.vx / sp * along, py = ry - s.vy / sp * along;
        const miss = Math.hypot(px, py);
        if (miss < 0.85) { const d = miss > 0.01 ? miss : 1; vx += (miss > 0.01 ? px / d : -s.vy / sp) * 1.2; vy += (miss > 0.01 ? py / d : s.vx / sp) * 1.2; }
      }
    }
    // Stay away from mines.
    for (const m of this.mines) {
      const dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy);
      const keep = m.age > m.fuse - 3 ? 3.2 : 2.4;   // give a mine that's about to go off more room
      if (d < keep && d > 0.01) { vx += dx / d * (keep - d) * 1.5; vy += dy / d * (keep - d) * 1.5; }
      else if (d <= 0.01) { vx -= Math.cos(t.hull) * 2.4; vy -= Math.sin(t.hull) * 2.4; }   // sitting right on it: back off
    }
    if (t.flee > 0) t.flee -= dt;
    // Roam between open spots, keeping some distance from foes.
    t.goalT -= dt;
    if (!t.goal || t.goalT <= 0 || Math.hypot(t.goal.x - t.x, t.goal.y - t.y) < 0.3 || t.stuck > 0.8) {
      t.goal = this.pickGoal(t); t.goalT = rnd(1.5, 3.5); t.stuck = 0;
    }
    if (t.goal) {
      const dx = t.goal.x - t.x, dy = t.goal.y - t.y, d = Math.hypot(dx, dy) || 1;
      vx += dx / d; vy += dy / d;
    }
    const m = Math.hypot(vx, vy);
    if (m > 0.05) {
      const sp = k.speed * (t.flee > 0 ? 1.2 : 1);
      const bx = t.x, by = t.y;
      this.move(t, vx / m * sp, vy / m * sp, dt);
      if (Math.hypot(t.x - bx, t.y - by) < sp * dt * 0.3) t.stuck += dt; else t.stuck = 0;
    }
  }

  pickGoal(t) {
    const foes = this.tanks.filter((o) => o.alive && o.team !== t.team);
    for (let i = 0; i < 24; i++) {
      const x = Math.floor(t.x + rnd(-4, 4)), y = Math.floor(t.y + rnd(-4, 4));
      if (this.solid(x, y)) continue;
      const gx = x + 0.5, gy = y + 0.5;
      if (!this.clearLine(t.x, t.y, gx, gy)) continue;
      if (this.mines.some((m) => Math.hypot(m.x - gx, m.y - gy) < 2)) continue;
      if (this.craters.some((c) => Math.hypot(c.x - gx, c.y - gy) < 1.2)) continue;
      const close = foes.some((f) => Math.hypot(f.x - gx, f.y - gy) < 2.5);
      if (close && Math.random() < 0.8) continue;
      return { x: gx, y: gy };
    }
    return null;
  }

  clearLine(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.2);
    for (let i = 1; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      for (const [ox, oy] of [[0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]) if (this.solidAt(x + ox, y + oy)) return false;
    }
    return true;
  }

  /** Mission intro list: how many of each enemy. */
  roster() {
    const c = {};
    for (const t of this.tanks) if (t.team === 'e') c[t.kind] = (c[t.kind] || 0) + 1;
    return c;
  }
}

export function enemyCounts(rows) {
  const c = {};
  for (const r of rows) for (const ch of r) if (LETTER[ch]) c[LETTER[ch]] = (c[LETTER[ch]] || 0) + 1;
  return c;
}
