// Felt Karts: the race itself. Runs on the TV (or the hosting phone, or your phone in solo).
// Plain math, no drawing, so it can be tested on its own.

export const W = 1000, H = 620;      // every track fits in this box
export const HW = 46;                // half the road's width
export const LAPS = 3;
export const COLORS = ['#e53935', '#1e88e5', '#fdd835', '#8e24aa', '#43a047', '#fb8c00', '#00acc1', '#ec407a'];
export const COLOR_NAMES = ['Red', 'Blue', 'Yellow', 'Purple', 'Green', 'Orange', 'Teal', 'Pink'];
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
export const FIELD = 4;              // fewer racers than this: robot karts fill the grid

const SEG = 22;
const BASE_V = 255;                  // top speed on the road (world units a second)

// Each track: a loop of control points (smoothed into a curve) and where the item boxes sit.
export const TRACKS = [
  { name: 'Kitchen Table Loop', pts: [[150, 330], [150, 170], [290, 90], [470, 130], [560, 250], [690, 200], [840, 110], [930, 240], [890, 420], [730, 510], [560, 470], [430, 530], [270, 520], [165, 450]], boxes: [0.27, 0.56, 0.82] },
  { name: 'Card Shark Curves', pts: [[115, 400], [115, 165], [250, 90], [400, 150], [480, 300], [600, 330], [700, 200], [820, 100], [910, 190], [890, 370], [760, 440], [790, 535], [560, 545], [380, 480], [250, 535]], boxes: [0.2, 0.5, 0.78] },
  { name: 'Dice Canyon', pts: [[105, 500], [100, 280], [180, 100], [340, 95], [400, 240], [500, 320], [600, 230], [660, 100], [830, 95], [910, 230], [850, 375], [905, 505], [740, 545], [520, 500], [330, 545]], boxes: [0.24, 0.52, 0.8] },
];

/** The smooth centerline of a track: an array of [x, y], plus handy lookups. */
export function buildTrack(def) {
  const c = def.pts, path = [];
  for (let i = 0; i < c.length; i++) {
    const p0 = c[(i - 1 + c.length) % c.length], p1 = c[i], p2 = c[(i + 1) % c.length], p3 = c[(i + 2) % c.length];
    for (let s = 0; s < SEG; s++) {
      const t = s / SEG, t2 = t * t, t3 = t2 * t;
      const f = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      path.push([f(0), f(1)]);
    }
  }
  const N = path.length;
  const tangent = (i) => { const a = path[(i - 1 + N) % N], b = path[(i + 1) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const side = (i, o) => { const a = tangent(i) + Math.PI / 2; return [path[i][0] + Math.cos(a) * o, path[i][1] + Math.sin(a) * o]; };
  return { def, path, N, tangent, side };
}

/** Where the item boxes sit: rows of three across the road. */
export function boxSpots(tr) {
  const out = [];
  for (const f of tr.def.boxes) { const i = Math.floor(tr.N * f); for (const o of [-26, 0, 26]) out.push(tr.side(i, o)); }
  return out;
}

const BOT = {
  easy: { spd: 0.84, look: 7, wob: 0.55, item: 0.25, drift: false },
  medium: { spd: 0.92, look: 9, wob: 0.28, item: 0.45, drift: false },
  hard: { spd: 0.985, look: 11, wob: 0.1, item: 0.9, drift: true },
};

const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

export class Race {
  /**
   * racers: [{ id, name, person, color, bot: null | 'easy' | 'medium' | 'hard', cpu: bool }]
   * on(type, data): 'item' | 'boost' | 'spin' | 'lap' | 'finish' | 'box', for sounds and buzzes.
   */
  constructor({ track = 0, racers, on = () => {} }) {
    this.tr = buildTrack(TRACKS[track % TRACKS.length]);
    this.on = on;
    this.t = 0;
    this.finished = [];
    this.over = null;
    const { N, path, tangent } = this.tr;
    const a0 = tangent(0);
    this.karts = racers.map((r, n) => {
      const back = 34 + Math.floor(n / 2) * 36, sideOff = (n % 2 ? 1 : -1) * 20;
      return {
        ...r,
        x: path[0][0] - Math.cos(a0) * back + Math.cos(a0 + Math.PI / 2) * sideOff,
        y: path[0][1] - Math.sin(a0) * back + Math.sin(a0 + Math.PI / 2) * sideOff,
        a: a0, v: 0, idx: (N - 2 - Math.floor(back / 10) + N) % N, laps: 0, half: false, started: false,
        off: false, boost: 0, spin: 0, dc: 0, item: null, lastI: undefined,
        inp: { s: 0, d: 0 }, lane: (Math.random() - 0.5) * 40, done: false, place: 0, finishT: 0,
      };
    });
    this.boxes = boxSpots(this.tr).map(([x, y]) => ({ x, y, t: 0 }));
    this.slicks = [];
  }

  kart(id) { return this.karts.find((k) => k.id === id); }

  /** inp: { s: steer -1..1, d: drift 0/1, i: item presses so far (a counter, so a lost message can't eat a press) } */
  setInput(id, inp) {
    const k = this.kart(id);
    if (!k || !inp) return;
    k.inp.s = Math.max(-1, Math.min(1, Number(inp.s) || 0));
    k.inp.d = inp.d ? 1 : 0;
    const i = Number(inp.i) || 0;
    if (k.lastI === undefined) k.lastI = i;
    else if (i > k.lastI) { k.lastI = i; this.useItem(k); }
  }

  progress(k) {
    if (k.done) return 1e9 - k.place;
    return k.started ? k.laps * this.tr.N + k.idx : k.idx - this.tr.N;
  }

  standings() { return [...this.karts].sort((a, b) => this.progress(b) - this.progress(a)); }

  useItem(k) {
    if (!k.item || k.done) return;
    if (k.item === 'boost') { k.boost = 1.3; this.on('boost', { id: k.id }); }
    else { this.slicks.push({ x: k.x - Math.cos(k.a) * 26, y: k.y - Math.sin(k.a) * 26, arm: 0.4, life: 16 }); this.on('drop', { id: k.id }); }
    k.item = null;
  }

  nearest(k) {
    const { N, path } = this.tr;
    let best = k.idx, bd = 1e12;
    for (let o = -12; o <= 30; o++) {
      const j = (k.idx + o + N) % N, dx = path[j][0] - k.x, dy = path[j][1] - k.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = j; }
    }
    return [best, Math.sqrt(bd)];
  }

  step(dt) {
    if (dt <= 0) return;
    this.t += dt;
    const { N, path, tangent } = this.tr;
    for (const b of this.boxes) if (b.t > 0) b.t -= dt;
    for (const s of this.slicks) { s.arm -= dt; s.life -= dt; }
    this.slicks = this.slicks.filter((s) => s.life > 0);
    const order = this.standings();
    const humans = this.karts.filter((k) => !k.bot && !k.cpu && !k.done);
    const leadHuman = humans.length ? Math.max(...humans.map((k) => this.progress(k))) : null;

    for (const k of this.karts) {
      // Robots: aim a little way down the road, in their own lane.
      if (k.bot || k.cpu) {
        const B = BOT[k.bot] || BOT.medium;
        const look = (k.idx + B.look + (k.v > 200 ? 2 : 0)) % N;
        const [tx, ty] = this.tr.side(look, k.lane);
        const d = angDiff(k.a, Math.atan2(ty - k.y, tx - k.x));
        k.inp.s = Math.max(-1, Math.min(1, d * 2.2 + (Math.random() - 0.5) * B.wob * 0.4));
        const bend = Math.abs(angDiff(tangent(k.idx), tangent((k.idx + 14) % N)));
        k.inp.d = B.drift && bend > 0.5 ? 1 : 0;
        if (Math.random() < dt * 0.3) k.lane = (Math.random() - 0.5) * 44;
        if (k.item && Math.random() < dt * B.item) this.useItem(k);
      }
      // Robots ease off when far ahead of the people and push when far behind, so races stay close.
      let rubber = 1;
      if ((k.bot || k.cpu) && leadHuman !== null) {
        const gap = this.progress(k) - leadHuman;
        if (gap > N * 0.3) rubber = 0.93; else if (gap < -N * 0.3) rubber = 1.05;
      }
      const B = BOT[k.bot] || (k.cpu ? BOT.medium : null);
      const top = BASE_V * (B ? B.spd : 1) * rubber;

      if (k.spin > 0) { k.spin -= dt; k.a += 11 * dt; k.v *= Math.pow(0.15, dt); }
      else {
        const maxV = top * (k.boost > 0 ? 1.55 : 1) * (k.off ? 0.48 : 1) * (k.done ? 0.55 : 1);
        k.v += (maxV - k.v) * Math.min(1, dt * (k.v < maxV ? 1.4 : 3.5));
        const drift = k.inp.d && !k.done;
        k.a += k.inp.s * 2.5 * (drift ? 1.45 : 1) * Math.min(1, k.v / 110) * dt;
        if (drift && Math.abs(k.inp.s) > 0.25 && k.v > 140 && !k.off) k.dc += dt;
        else { if (k.dc > 0.7) { k.boost = Math.max(k.boost, k.dc > 1.5 ? 1.0 : 0.6); this.on('boost', { id: k.id, drift: true }); } k.dc = 0; }
      }
      k.boost -= dt;
      k.x = Math.max(10, Math.min(W - 10, k.x + Math.cos(k.a) * k.v * dt));
      k.y = Math.max(10, Math.min(H - 10, k.y + Math.sin(k.a) * k.v * dt));
      const prev = k.idx, [ni, dist] = this.nearest(k);
      k.idx = ni; k.off = dist > HW;
      if (!k.started && ni < N / 2) k.started = true;
      if (ni > N * 0.4 && ni < N * 0.6) k.half = true;
      if (k.started && prev > N * 0.8 && ni < N * 0.2 && k.half) {
        k.laps++; k.half = false;
        if (k.laps >= LAPS && !k.done) {
          k.done = true; k.finishT = this.t; k.place = this.finished.length + 1; k.dc = 0;
          this.finished.push(k.id);
          this.on('finish', { id: k.id, place: k.place });
        } else this.on('lap', { id: k.id, lap: k.laps + 1 });
      }
      // Item boxes: further back in the pack, better odds of a boost.
      if (!k.item && !k.done) for (const b of this.boxes) {
        if (b.t <= 0 && Math.hypot(b.x - k.x, b.y - k.y) < 18) {
          b.t = 3;
          const behind = order.indexOf(k) / Math.max(1, order.length - 1);
          k.item = Math.random() < 0.35 + 0.45 * behind ? 'boost' : 'oil';
          this.on('item', { id: k.id, item: k.item });
          break;
        }
      }
      for (const s of this.slicks) {
        if (s.arm <= 0 && k.spin <= 0 && Math.hypot(s.x - k.x, s.y - k.y) < 16) { k.spin = 0.9; s.life = 0; this.on('spin', { id: k.id }); }
      }
    }
    // Bumping.
    const ks = this.karts;
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < 20 && d > 0) { const p = (20 - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; }
    }
    void path;
    // The race ends when every person is home, or 12 seconds after the first kart finishes.
    if (!this.over) {
      const people = this.karts.filter((k) => !k.bot && !k.cpu);
      const firstAt = this.finished.length ? this.kart(this.finished[0]).finishT : null;
      const allHome = people.length ? people.every((k) => k.done) : this.karts.every((k) => k.done);
      if (this.karts.every((k) => k.done) || allHome || (firstAt !== null && this.t - firstAt > 12)) {
        for (const k of this.standings()) if (!k.done) { k.done = true; k.place = this.finished.length + 1; this.finished.push(k.id); }
        this.over = { order: [...this.finished], at: this.t };
      }
    }
  }

  /** Finished? Keep the karts rolling slowly so the screen doesn't freeze. */
  stepIdle(dt) {
    for (const k of this.karts) {
      if (k.spin > 0) { k.spin -= dt; k.a += 11 * dt; }
      k.v *= Math.pow(0.4, dt);
      k.x = Math.max(10, Math.min(W - 10, k.x + Math.cos(k.a) * k.v * dt));
      k.y = Math.max(10, Math.min(H - 10, k.y + Math.sin(k.a) * k.v * dt));
    }
  }
}
