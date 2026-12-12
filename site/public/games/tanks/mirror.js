// Tanks without a TV ("play nearby"): the hosting phone runs the battle and sends a small
// picture of it about 15 times a second; the other phones redraw it from that.
import { KINDS, R, COLS, ROWS } from './sim.js';

const r2 = (v) => Math.round(v * 100) / 100;

/** On the hosting phone: remembers what happened (booms, marks, sounds) and packs snapshots. */
export class Broadcaster {
  constructor(write) {
    this.write = write;
    this.seq = 0;
    this.log = [];
    this.last = 0;
  }
  note(ev) { this.log.push([++this.seq, ...ev]); if (this.log.length > 60) this.log.splice(0, this.log.length - 60); }
  frame(b, round, phase, now) {
    if (!b || now - this.last < 66) return;
    this.last = now;
    this.write({
      r: round, ph: phase, t: r2(b.t), mode: b.mode,
      g: b.grid.join(''),
      tk: b.tanks.map((t) => [t.id, t.kind, t.color, t.name || '', r2(t.x), r2(t.y), r2(t.hull), r2(t.tur), t.alive ? 1 : 0, r2(Math.max(-1, t.seen)), t.hp, r2(Math.min(9, b.t - t.hitT)), t.loadout || '']),
      sh: b.shells.map((s) => [r2(s.x), r2(s.y), r2(s.vx), r2(s.vy), s.rocket ? 1 : 0]),
      mi: b.mines.map((m) => [r2(m.x), r2(m.y), r2(m.age), m.fuse]),
      ev: this.log.slice(-30),
      at: Date.now(),
    });
  }
}

/** On the other phones: a battle-shaped object the arena drawer understands. */
export class Mirror {
  constructor({ sound } = {}) { this.sound = sound; this.b = null; this.seen = 0; this.round = -1; }

  apply(snap) {
    if (!snap) return;
    if (snap.r !== this.round || !this.b) {
      this.round = snap.r;
      this.b = { t: 0, mode: snap.mode, grid: [], tanks: [], shells: [], mines: [], fx: [], decals: [], over: null, mirror: true };
      this.seen = Math.max(0, ...(snap.ev || []).map((e) => e[0]));   // old news from before this phone joined
      this.tmap = {};
    }
    const b = this.b;
    const grid = [...(snap.g || '')].map(Number);
    if (b.grid.length && grid.some((v, i) => v !== b.grid[i])) b.gridChanged = true;
    b.grid = grid.length === COLS * ROWS ? grid : b.grid;
    b.t = snap.t; b.mode = snap.mode;
    this.recv = performance.now();
    // Tanks: keep the same objects so they glide toward where they are now.
    const next = [];
    for (const [id, kind, color, name, x, y, hull, tur, alive, seen, hp, hitAgo, loadout] of snap.tk || []) {
      let t = this.tmap[id];
      if (!t) { t = this.tmap[id] = { id, kind, color, name, x, y, hull, tur, r: KINDS[kind]?.r || R, tread: 0 }; }
      Object.assign(t, { tx: x, ty: y, thull: hull, ttur: tur, alive: !!alive, seen, hp, hitT: b.t - hitAgo, loadout: loadout || '' });
      next.push(t);
    }
    b.tanks = next;
    this.shells = (snap.sh || []).map(([x, y, vx, vy, rocket]) => ({ x, y, vx, vy, rocket: !!rocket, trail: [] }));
    b.mines = (snap.mi || []).map(([x, y, age, fuse]) => ({ x, y, age, fuse }));
    for (const ev of snap.ev || []) {
      if (ev[0] <= this.seen) continue;
      this.seen = ev[0];
      const [, kind, a1, a2, a3, a4] = ev;
      if (kind === 'd') b.decals.push({ type: a1, x: a2, y: a3, ...(a4 || {}) });
      else if (kind === 'b') { b.fx.push({ type: 'boom', x: a1, y: a2, size: a3, t: 0 }); for (let i = 0; i < 10; i++) b.fx.push({ type: 'debris', x: a1, y: a2, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, spin: (Math.random() - 0.5) * 20, t: 0, color: a4 || '#777' }); }
      else if (kind === 's') this.sound?.(a1);
      else if (kind === 'p') b.fx.push({ type: 'puff', x: a1, y: a2, t: 0 });
    }
  }

  /** Move things along between snapshots. */
  view(dt) {
    const b = this.b;
    if (!b) return null;
    const k = Math.min(1, dt * 14);
    for (const t of b.tanks) {
      const ox = t.x, oy = t.y;
      t.x += (t.tx - t.x) * k; t.y += (t.ty - t.y) * k;
      t.hull += angle(t.hull, t.thull) * k; t.tur += angle(t.tur, t.ttur) * k;
      t.tread += Math.hypot(t.x - ox, t.y - oy);
      if (t.alive && t.tread > 0.32) { t.tread = 0; b.decals.push({ type: 'tread', x: t.x, y: t.y, a: t.hull, w: t.r }); }
    }
    // Shells keep flying in a straight line until the next snapshot says otherwise.
    const ago = Math.min(0.12, (performance.now() - (this.recv || 0)) / 1000);
    b.shells = (this.shells || []).map((s) => {
      const x = s.x + s.vx * ago, y = s.y + s.vy * ago;
      return { ...s, x, y, trail: [[x - s.vx * 0.05, y - s.vy * 0.05]] };
    });
    for (const f of b.fx) { f.t += dt; if (f.type === 'debris') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.9; f.vy *= 0.9; } }
    b.fx = b.fx.filter((f) => f.t < ({ boom: 0.9, puff: 0.35, debris: 0.8 }[f.type] || 0.5));
    return b;
  }
}

function angle(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
