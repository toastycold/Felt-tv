// Felt Karts: the race itself. Runs on the TV (or the hosting phone, or your phone in solo).
// Plain math, no drawing, so it can be tested on its own.
//
// Three kinds of game run here:
//   race   - 3 laps around a track, with items, boost pads, ramps, a spinner and a dirt shortcut
//   time   - time trial: same track, no other karts in your way, 3 rockets, best lap counts
//   battle - balloon battle on an open table: items pop balloons, last kart with balloons wins

export const W = 2400, H = 1500;     // every track and battle arena fits on this table
export const HW = 46;                // half the road's width
export const LAPS = 3;
export const BALLOONS = 3;
export const BATTLE_SECS = 150;
export const COLORS = ['#e53935', '#1e88e5', '#fdd835', '#8e24aa', '#43a047', '#fb8c00', '#00acc1', '#ec407a'];
export const COLOR_NAMES = ['Red', 'Blue', 'Yellow', 'Purple', 'Green', 'Orange', 'Teal', 'Pink'];
export const TEAM_COLORS = ['#e53935', '#1e88e5'];
export const TEAM_NAMES = ['Red team', 'Blue team'];
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
export const FIELD = 4;              // fewer racers than this: robot karts fill the grid

const SEG = 22;
const BASE_V = 255;                  // top speed on the road (world units a second)
const FELT = 0.48, DIRT = 0.47;      // speed off the road; a shortcut only pays off with a rocket
const DIE_V = 430;

// Each track: a loop of control points (smoothed into a curve; square: right-angle corners, rounded
// off), where it starts, where the item boxes sit (fractions of a lap), boost pads [fraction, sideways
// offset], jump ramps, spinners [fraction, side] and a dirt shortcut [from index, to index] that's
// about twice as short as the road around.
export const TRACKS = [
  { name: 'Kitchen Table Circuit', pts: [[200, 1250], [200, 800], [200, 350], [330, 180], [560, 170], [700, 330], [700, 600], [820, 760], [1000, 760], [1100, 600], [1100, 300], [1240, 170], [1500, 170], [1900, 170], [2180, 220], [2240, 450], [2100, 600], [1800, 650], [1650, 800], [1800, 950], [2150, 1000], [2240, 1200], [2100, 1330], [1600, 1330], [1100, 1330], [600, 1330], [330, 1330]],
    boxes: [0.13, 0.32, 0.5, 0.74, 0.9], pads: [[0.06, 0], [0.42, -16], [0.82, 14]], ramps: [0.27, 0.93], spinners: [[0.47, 1]], shortcut: [494, 578] },
  { name: 'Card Shark Curves', pts: [[250, 1300], [150, 1000], [250, 750], [500, 700], [600, 500], [450, 300], [600, 140], [900, 180], [1000, 400], [950, 650], [1100, 850], [1350, 800], [1400, 550], [1350, 300], [1550, 140], [1850, 180], [1900, 420], [1750, 620], [1900, 820], [2200, 850], [2250, 1100], [2050, 1330], [1700, 1250], [1450, 1350], [1150, 1250], [850, 1350], [550, 1250]],
    boxes: [0.1, 0.25, 0.5, 0.66, 0.85], pads: [[0.2, 0], [0.62, 14], [0.92, 0]], ramps: [0.55], spinners: [[0.78, -1]], shortcut: [250, 358] },
  { name: 'Dice Canyon', pts: [[300, 1300], [150, 1050], [300, 850], [200, 600], [180, 300], [400, 150], [700, 250], [800, 500], [1000, 620], [1200, 500], [1250, 250], [1500, 150], [1800, 200], [2000, 150], [2250, 300], [2200, 600], [1950, 650], [1750, 550], [1550, 650], [1600, 900], [1900, 950], [2200, 1000], [2250, 1250], [2000, 1350], [1650, 1250], [1300, 1350], [1000, 1150], [700, 1050], [550, 1300]],
    boxes: [0.12, 0.3, 0.45, 0.7, 0.88], pads: [[0.06, 0], [0.38, 0], [0.8, -14]], ramps: [0.22, 0.95], spinners: [[0.6, 1]], shortcut: [506, 590] },
  { name: 'Boardwalk Boulevard', square: true, start: 0.04, pts: [[150, 1350], [150, 150], [700, 150], [700, 600], [1000, 600], [1000, 150], [1700, 150], [1700, 500], [1400, 500], [1400, 800], [2250, 800], [2250, 1350], [1700, 1350], [1700, 1100], [1100, 1100], [1100, 1350]],
    boxes: [0.08, 0.3, 0.58, 0.72, 0.9], pads: [[0.15, 0], [0.62, 0], [0.82, 0]], ramps: [0.37, 0.98], spinners: [[0.12, 1], [0.68, -1]], shortcut: [418, 494] },
  { name: 'Rainbow Felt', square: true, theme: 'rainbow', start: 0.1, pts: [[150, 150], [2250, 150], [2250, 1350], [1650, 1350], [1650, 550], [1350, 550], [1350, 1350], [800, 1350], [800, 550], [500, 550], [500, 1350], [150, 1350]],
    boxes: [0.05, 0.25, 0.52, 0.68, 0.88], pads: [[0.12, 0], [0.35, 0], [0.6, 0], [0.95, 0]], ramps: [0.2, 0.78], spinners: [[0.31, 1], [0.92, -1]], shortcut: [426, 506] },
];

// Balloon battle arenas: the floor is the whole table; walls are rows of giant dice [x, y, w, h].
export const ARENAS = [
  { name: 'Battle Table', wall: 'wall-domino',
    walls: [[0, 0, 500, 300], [1900, 0, 500, 300], [0, 1200, 500, 300], [1900, 1200, 500, 300], [500, 0, 500, 120], [1400, 0, 500, 120], [500, 1380, 500, 120], [1400, 1380, 500, 120],
      [0, 300, 140, 350], [0, 850, 140, 350], [2260, 300, 140, 350], [2260, 850, 140, 350],
      [600, 400, 450, 40], [600, 400, 40, 250], [760, 560, 290, 40], [760, 560, 40, 90],
      [1350, 400, 450, 40], [1760, 400, 40, 250], [1350, 560, 290, 40], [1600, 560, 40, 90],
      [600, 1060, 450, 40], [600, 850, 40, 250], [760, 900, 290, 40], [760, 850, 40, 90],
      [1350, 1060, 450, 40], [1760, 850, 40, 250], [1350, 900, 290, 40], [1600, 850, 40, 90]],
    boxes: [[1200, 150], [1200, 1350], [80, 750], [2320, 750], [880, 480], [1520, 480], [880, 1020], [1520, 1020], [1200, 750], [400, 450], [2000, 450], [400, 1050], [2000, 1050], [1200, 450], [1200, 1050], [880, 750], [1520, 750], [700, 750], [1700, 750], [300, 750], [2100, 750]],
    spawns: [[1200, 250], [1200, 1250], [250, 750], [2150, 750], [700, 300], [1700, 300], [700, 1200], [1700, 1200]] },
  { name: 'Four Forts', wall: 'wall-plank',
    walls: [[250, 200, 750, 40], [250, 200, 40, 450], [250, 610, 500, 40], [960, 200, 40, 250],
      [1400, 200, 750, 40], [2110, 200, 40, 450], [1650, 610, 500, 40], [1400, 200, 40, 250],
      [250, 1260, 750, 40], [250, 850, 40, 450], [250, 850, 500, 40], [960, 1050, 40, 250],
      [1400, 1260, 750, 40], [2110, 850, 40, 450], [1650, 850, 500, 40], [1400, 1050, 40, 250],
      [1130, 680, 140, 140]],
    boxes: [[620, 420], [1780, 420], [620, 1080], [1780, 1080], [1200, 560], [1200, 940], [1050, 750], [1350, 750], [100, 750], [2300, 750], [1200, 100], [1200, 1400], [450, 420], [1950, 1080], [450, 1080], [1950, 420], [100, 100], [2300, 100], [100, 1400], [2300, 1400]],
    spawns: [[620, 430], [1780, 430], [620, 1070], [1780, 1070], [1200, 300], [1200, 1200], [100, 750], [2300, 750]] },
  { name: 'Dirt Bowl', circle: [1200, 750, 680], wall: 'wall-chips',
    walls: [[870, 420, 80, 80], [1450, 420, 80, 80], [870, 1000, 80, 80], [1450, 1000, 80, 80]],
    boxes: [[1200, 750], [1200, 300], [1200, 1200], [750, 750], [1650, 750], [1200, 520], [1200, 980], [850, 300], [1550, 300], [850, 1200], [1550, 1200], [1050, 600], [1350, 900], [1050, 900], [1350, 600]],
    spawns: [[1200, 150], [1200, 1350], [600, 750], [1800, 750], [780, 330], [1620, 330], [780, 1170], [1620, 1170]] },
];

const STEP = 9;   // the centerline is resampled to a point every 9 units
/** The smooth centerline of a track: an array of [x, y], plus handy lookups. */
export function buildTrack(def) {
  let c = def.pts;
  if (def.square) {
    // Right-angle corners: replace each with a few points so the curve rounds it off cleanly.
    const out = [];
    for (let i = 0; i < c.length; i++) {
      const p = c[i], a = c[(i - 1 + c.length) % c.length], b = c[(i + 1) % c.length];
      const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const ra = Math.min(90, da / 2.2), rb = Math.min(90, db / 2.2);
      const ax = (a[0] - p[0]) / da, ay = (a[1] - p[1]) / da, bx = (b[0] - p[0]) / db, by = (b[1] - p[1]) / db;
      out.push([p[0] + ax * ra * 1.6, p[1] + ay * ra * 1.6], [p[0] + ax * ra * 0.75, p[1] + ay * ra * 0.75],
        [p[0] + (ax * ra + bx * rb) * 0.3, p[1] + (ay * ra + by * rb) * 0.3],
        [p[0] + bx * rb * 0.75, p[1] + by * rb * 0.75], [p[0] + bx * rb * 1.6, p[1] + by * rb * 1.6]);
    }
    c = out;
  }
  const raw = [];
  for (let i = 0; i < c.length; i++) {
    const p0 = c[(i - 1 + c.length) % c.length], p1 = c[i], p2 = c[(i + 1) % c.length], p3 = c[(i + 2) % c.length];
    for (let s = 0; s < SEG; s++) {
      const t = s / SEG, t2 = t * t, t3 = t2 * t;
      const f = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      raw.push([f(0), f(1)]);
    }
  }
  // Even spacing, so "10 points ahead" means the same distance everywhere.
  let path = [raw[0]], carry = 0;
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i], b = raw[(i + 1) % raw.length];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let pos = STEP - carry;
    while (pos <= seg) { path.push([a[0] + (b[0] - a[0]) * pos / seg, a[1] + (b[1] - a[1]) * pos / seg]); pos += STEP; }
    carry = seg - (pos - STEP);
  }
  if (Math.hypot(path.at(-1)[0] - path[0][0], path.at(-1)[1] - path[0][1]) < STEP * 0.5) path.pop();
  const k0 = Math.floor((def.start || 0) * path.length);
  path = path.slice(k0).concat(path.slice(0, k0));
  const N = path.length;
  const tangent = (i) => { const a = path[((i - 2) % N + N) % N], b = path[(i + 2) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const side = (i, o) => { i = ((Math.round(i) % N) + N) % N; const a = tangent(i) + Math.PI / 2; return [path[i][0] + Math.cos(a) * o, path[i][1] + Math.sin(a) * o]; };
  const tr = { def, path, N, tangent, side, theme: def.theme || '' };
  tr.pads = (def.pads || []).map(([f, o]) => { const i = Math.floor(N * f); const [x, y] = side(i, o); return { x, y, a: tangent(i) }; });
  tr.ramps = (def.ramps || []).map((f) => { const i = Math.floor(N * f); return { x: path[i][0], y: path[i][1], a: tangent(i) }; });
  tr.spinners = (def.spinners || []).map(([f, sd]) => { const i = Math.floor(N * f); const [x, y] = side(i, sd * (HW + 8)); return { x, y, len: HW * 2 - 6, ph: f * 7 }; });
  tr.spinner = tr.spinners[0] || null;
  if (def.shortcut) { const [i, j] = def.shortcut; tr.shortcut = { i, j, a: path[i], b: path[j] }; }
  return tr;
}

const inWall = (walls, x, y, pad) => walls.some((w) => x > w.x - pad && x < w.x + w.w + pad && y > w.y - pad && y < w.y + w.h + pad);
const sees = (walls, ax, ay, bx, by, pad = 22) => {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 20);
  for (let i = 1; i < n; i++) if (inWall(walls, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, pad)) return false;
  return true;
};
const arenaCache = {};
/** A battle arena, shaped like a track so drawing code can share, with a little road map for the robots. */
export function buildArena(i = 0) {
  if (arenaCache[i]) return arenaCache[i];
  const def = ARENAS[((i % ARENAS.length) + ARENAS.length) % ARENAS.length];
  const walls = def.walls.map(([x, y, w, h]) => ({ x, y, w, h }));
  // Waypoints every 150 units that aren't in a wall, joined when they can see each other.
  const nav = [];
  const circle = def.circle ? { x: def.circle[0], y: def.circle[1], r: def.circle[2] } : null;
  for (let y = 75; y < H; y += 150) for (let x = 75; x < W; x += 150) if (!inWall(walls, x, y, 40) && (!circle || Math.hypot(x - circle.x, y - circle.y) < circle.r - 50)) nav.push({ x, y, to: [] });
  for (let a = 0; a < nav.length; a++) for (let b = a + 1; b < nav.length; b++) {
    const A = nav[a], B = nav[b], d = Math.hypot(A.x - B.x, A.y - B.y);
    if (d < 230 && sees(walls, A.x, A.y, B.x, B.y, 30)) { A.to.push([b, d]); B.to.push([a, d]); }
  }
  return (arenaCache[i] = { battle: true, def, index: i, path: [], N: 0, pads: [], ramps: [], spinners: [], spinner: null, shortcut: null, walls, nav, circle });
}
export const sight = (tr, ax, ay, bx, by) => sees(tr.walls, ax, ay, bx, by);

/** Robots in battle: the next waypoint toward a target when there's a wall in the way. */
function route(tr, from, to) {
  if (sees(tr.walls, from.x, from.y, to.x, to.y)) return to;
  const near = (p) => { let bi = -1, bd = 1e9; tr.nav.forEach((n, i) => { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bd && sees(tr.walls, p.x, p.y, n.x, n.y)) { bd = d; bi = i; } }); return bi; };
  const s = near(from), g = near(to);
  if (s < 0 || g < 0) return to;
  const dist = new Array(tr.nav.length).fill(Infinity), prev = new Array(tr.nav.length).fill(-1), done = new Set();
  dist[s] = 0;
  for (;;) {
    let u = -1, ud = Infinity;
    for (let i = 0; i < dist.length; i++) if (!done.has(i) && dist[i] < ud) { ud = dist[i]; u = i; }
    if (u < 0 || u === g) break;
    done.add(u);
    for (const [v, w] of tr.nav[u].to) if (ud + w < dist[v]) { dist[v] = ud + w; prev[v] = u; }
  }
  let step = g;
  while (prev[step] >= 0 && prev[step] !== s) step = prev[step];
  // Skip ahead to the furthest waypoint already in sight.
  let pick = tr.nav[step];
  for (let v = g; v >= 0 && v !== s; v = prev[v]) if (sees(tr.walls, from.x, from.y, tr.nav[v].x, tr.nav[v].y)) { pick = tr.nav[v]; break; }
  return pick;
}

/** Where the item boxes sit: rows of three across the road (or scattered around the battle table). */
export function boxSpots(tr) {
  if (tr.battle) return tr.def.boxes.map((p) => [...p]);
  const out = [];
  for (const f of tr.def.boxes) { const i = Math.floor(tr.N * f); for (const o of [-26, 0, 26]) out.push(tr.side(i, o)); }
  return out;
}

/** Where the spinner's arm points at race time t. */
export const spinnerAngle = (t, ph = 0) => t * 1.3 + ph;

const BOT = {
  easy: { spd: 0.84, look: 7, wob: 0.55, item: 0.25, drift: false, start: 0.15 },
  medium: { spd: 0.92, look: 9, wob: 0.28, item: 0.45, drift: false, start: 0.35 },
  hard: { spd: 0.985, look: 11, wob: 0.1, item: 0.9, drift: true, start: 0.6 },
};

const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t];
};
function pickWeighted(table) {
  let sum = 0; for (const [, w] of table) sum += w;
  let r = Math.random() * sum;
  for (const [it, w] of table) { r -= w; if (r <= 0) return it; }
  return table[0][0];
}

export class Race {
  /**
   * racers: [{ id, name, person, color, team, bot: null | 'easy' | 'medium' | 'hard', cpu: bool }]
   * mode: 'race' | 'time' | 'battle'
   * on(type, data): 'item' | 'boost' | 'drop' | 'throw' | 'hit' | 'block' | 'zap' | 'jump' | 'pad' | 'lap' | 'finish' | 'pop' | 'out'
   */
  constructor({ track = 0, racers, mode = 'race', cc = 100, on = () => {} }) {
    this.speed = cc === 50 ? 0.8 : cc === 150 ? 1.2 : 1;   // 50cc / 100cc / 150cc
    this.mode = mode;
    this.battle = mode === 'battle';
    // Battle: track -1 is the first arena, -2 the second.
    this.tr = this.battle ? buildArena(track < 0 ? -track - 1 : track) : buildTrack(TRACKS[((track % TRACKS.length) + TRACKS.length) % TRACKS.length]);
    this.on = on;
    this.t = 0;
    this.finished = [];
    this.over = null;
    this.karts = racers.map((r, n) => {
      const k = {
        ...r, x: 0, y: 0, a: 0, v: 0, idx: 0, laps: 0, half: false, started: false,
        off: false, boost: 0, spin: 0, dc: 0, item: null, uses: 0, lastI: undefined,
        inp: { s: 0, d: 0 }, lane: (Math.random() - 0.5) * 40, done: false, place: 0, finishT: 0,
        shield: 0, small: 0, air: 0, hitCD: 0, padCD: 0, ouch: 0, balloons: BALLOONS, out: false, hits: 0,
        lapT0: 0, best: 0, total: 0,
      };
      if (this.battle) {
        const sp = this.tr.def.spawns[n % this.tr.def.spawns.length];
        k.x = sp[0]; k.y = sp[1];
        k.a = Math.atan2(H / 2 - k.y, W / 2 - k.x);
      } else {
        const { N, path, tangent } = this.tr, a0 = tangent(0);
        const back = 34 + Math.floor(n / 2) * 36, sideOff = (n % 2 ? 1 : -1) * 20;
        k.x = path[0][0] - Math.cos(a0) * back + Math.cos(a0 + Math.PI / 2) * sideOff;
        k.y = path[0][1] - Math.sin(a0) * back + Math.sin(a0 + Math.PI / 2) * sideOff;
        k.a = a0; k.idx = (N - 2 - Math.floor(back / 10) + N) % N;
      }
      // Time trial: three rockets to use whenever you like.
      if (mode === 'time') { k.item = 'boost'; k.uses = 3; }
      return k;
    });
    this.boxes = mode === 'time' ? [] : boxSpots(this.tr).map(([x, y]) => ({ x, y, t: 0 }));
    this.traps = [];     // oil slicks and chip piles on the ground
    this.dice = [];      // thrown dice tumbling along
  }

  kart(id) { return this.karts.find((k) => k.id === id); }
  get slicks() { return this.traps; }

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

  /** At "GO!": drift held for under 0.7s is a perfect start; held much longer, the wheels just spin. */
  start(held = {}) {
    for (const k of this.karts) {
      const B = BOT[k.bot] || (k.cpu ? BOT.medium : null);
      const h = B ? (Math.random() < B.start ? 0.4 : -1) : held[k.id] ?? -1;
      if (h >= 0 && h < 0.7) { k.boost = 1.0; this.on('boost', { id: k.id, start: true }); }
      else if (h > 1.6) { k.spin = 0.5; this.on('stall', { id: k.id }); }
    }
  }

  progress(k) {
    if (this.battle) return (k.out ? 0 : 1e6) + k.balloons * 1000 + k.hits * 10 - k.place;
    if (k.done) return 1e9 - k.place;
    return k.started ? k.laps * this.tr.N + k.idx : k.idx - this.tr.N;
  }

  standings() { return [...this.karts].sort((a, b) => this.progress(b) - this.progress(a)); }

  /** What comes out of a ? box depends on how you're doing. */
  rollItem(k, order) {
    if (this.battle) return pickWeighted([['die', 4], ['oil', 2], ['chips', 2], ['shield', 2], ['boost', 2]]);
    const n = order.length, i = order.indexOf(k), f = i / Math.max(1, n - 1);
    if (f < 0.34) return pickWeighted([['oil', 3], ['chips', 3], ['shield', 3], ['die', 2], ['boost', 0.5]]);
    if (f < 0.67) return pickWeighted([['die', 3], ['boost', 2], ['shield', 2], ['chips', 2], ['oil', 1.5]]);
    const last = i === n - 1 && n >= 3;
    return pickWeighted([['boost', 4], ['die', 3], ['shield', 1], ...(last ? [['zap', 1.4]] : [])]);
  }

  useItem(k) {
    if (!k.item || k.done || k.out || k.air > 0) return;
    const it = k.item;
    if (it === 'boost') { k.boost = 1.3; this.on('boost', { id: k.id }); }
    else if (it === 'oil' || it === 'chips') {
      this.traps.push({ kind: it, x: k.x - Math.cos(k.a) * 28, y: k.y - Math.sin(k.a) * 28, arm: 0.4, life: 20, owner: k.id, team: k.team });
      this.on('drop', { id: k.id, kind: it });
    } else if (it === 'die') {
      this.dice.push({ x: k.x + Math.cos(k.a) * 24, y: k.y + Math.sin(k.a) * 24, a: k.a, v: DIE_V + k.v * 0.4, life: 2.6, arm: 0.3, owner: k.id, team: k.team, idx: k.idx, lane: 0, rot: 0 });
      this.on('throw', { id: k.id });
    } else if (it === 'shield') { k.shield = 10; this.on('shield', { id: k.id }); }
    else if (it === 'zap') {
      // Lightning: everyone ahead of you shrinks for a few seconds (a shield soaks it up).
      const me = this.progress(k);
      for (const o of this.karts) {
        if (o === k || o.done || this.progress(o) <= me || (k.team !== undefined && o.team === k.team)) continue;
        if (o.shield > 0) { o.shield = 0; this.on('block', { id: o.id }); continue; }
        o.small = 4; o.v *= 0.6; o.item = null;
      }
      this.on('zap', { id: k.id });
    }
    if (k.uses > 1) k.uses--; else { k.item = null; k.uses = 0; }
  }

  /** Something got you. Returns true if it landed. */
  hit(k, kind, by) {
    if (k.air > 0 || k.hitCD > 0 || k.out || k.done) return false;
    if (k.shield > 0) { k.shield = 0; this.on('block', { id: k.id }); return false; }
    if (kind === 'chips') { k.v *= 0.3; k.spin = 0.35; } else k.spin = 0.9;
    k.hitCD = 1.4; k.ouch = 1.2; k.dc = 0;
    const att = by && this.kart(by);
    if (att && att !== k) att.hits++;
    this.on('hit', { id: k.id, by, kind });
    if (this.battle) {
      k.balloons--;
      this.on('pop', { id: k.id, left: k.balloons });
      if (k.balloons <= 0) {
        k.out = true; k.v = 0; k.item = null;
        k.place = this.karts.filter((o) => !o.out).length + 1;
        this.on('out', { id: k.id });
      }
    }
    return true;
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

  /** Robot driving: race karts follow the road; battle karts hunt. */
  botThink(k, dt, order) {
    const B = BOT[k.bot] || BOT.medium;
    const { N, tangent } = this.tr;
    if (this.battle) {
      const foes = this.karts.filter((o) => o !== k && !o.out && (k.team === undefined || o.team !== k.team));
      let target = null;
      if (!k.item) {
        let bd = 1e9;
        for (const b of this.boxes) if (b.t <= 0) { const d = Math.hypot(b.x - k.x, b.y - k.y); if (d < bd) { bd = d; target = b; } }
      }
      let foe = null, fd = 1e9;
      for (const o of foes) { const d = Math.hypot(o.x - k.x, o.y - k.y); if (d < fd) { fd = d; foe = o; } }
      if (!target) target = foe;
      if (target) {
        // Find a way around the walls (worked out a few times a second, not every frame).
        k.think = (k.think || 0) - dt;
        if (k.think <= 0 || !k.wp) { k.think = 0.35; k.wp = route(this.tr, k, target); }
        const d = angDiff(k.a, Math.atan2(k.wp.y - k.y, k.wp.x - k.x));
        k.inp.s = Math.max(-1, Math.min(1, d * 2 + (Math.random() - 0.5) * B.wob));
      }
      // Stuck on a wall: back off by turning hard.
      k.stuck = k.v < 60 ? (k.stuck || 0) + dt : 0;
      if (k.stuck > 0.6) { k.inp.s = 1; if (k.stuck > 1.4) k.stuck = 0; }
      k.inp.d = 0;
      if (k.item && foe) {
        const facing = Math.abs(angDiff(k.a, Math.atan2(foe.y - k.y, foe.x - k.x)));
        const want = (k.item === 'die' && facing < 0.3 && fd < 420 && sees(this.tr.walls, k.x, k.y, foe.x, foe.y)) || ((k.item === 'oil' || k.item === 'chips') && facing > 2.4 && fd < 160)
          || k.item === 'shield' || k.item === 'boost';
        if (want && Math.random() < dt * (1 + B.item * 3)) this.useItem(k);
      }
      return;
    }
    const look = (k.idx + B.look + (k.v > 200 ? 2 : 0)) % N;
    const [tx, ty] = this.tr.side(look, k.lane);
    const d = angDiff(k.a, Math.atan2(ty - k.y, tx - k.x));
    k.inp.s = Math.max(-1, Math.min(1, d * 2.2 + (Math.random() - 0.5) * B.wob * 0.4));
    const bend = Math.abs(angDiff(tangent(k.idx), tangent((k.idx + 14) % N)));
    k.inp.d = B.drift && bend > 0.5 ? 1 : 0;
    if (Math.random() < dt * 0.3) k.lane = (Math.random() - 0.5) * 44;
    if (k.item) {
      const i = order.indexOf(k);
      const ahead = order[i - 1], behind = order[i + 1];
      const near = (o) => o && Math.hypot(o.x - k.x, o.y - k.y);
      const it = k.item;
      const want = it === 'die' ? (ahead && near(ahead) < 260) : (it === 'oil' || it === 'chips') ? (behind && near(behind) < 140)
        : it === 'boost' ? bend < 0.2 && k.boost <= 0 : true;
      if ((want && Math.random() < dt * (1 + B.item * 2)) || (it !== 'boost' && Math.random() < dt * B.item * 0.15)) this.useItem(k);
    }
  }

  step(dt) {
    if (dt <= 0) return;
    this.t += dt;
    const tr = this.tr, { N } = tr;
    for (const b of this.boxes) if (b.t > 0) b.t -= dt;
    for (const s of this.traps) { s.arm -= dt; s.life -= dt; }
    this.traps = this.traps.filter((s) => s.life > 0);
    const order = this.standings();
    const humans = this.karts.filter((k) => !k.bot && !k.cpu && !k.done);
    const leadHuman = !this.battle && humans.length ? Math.max(...humans.map((k) => this.progress(k))) : null;

    for (const k of this.karts) {
      for (const f of ['shield', 'small', 'hitCD', 'padCD', 'ouch']) if (k[f] > 0) k[f] -= dt;
      if (k.out) continue;
      if ((k.bot || k.cpu) && !k.done) this.botThink(k, dt, order);
      // Robots ease off when far ahead of the people and push when far behind, so races stay close.
      let rubber = 1;
      if ((k.bot || k.cpu) && leadHuman !== null) {
        const gap = this.progress(k) - leadHuman;
        if (gap > N * 0.3) rubber = 0.93; else if (gap < -N * 0.3) rubber = 1.05;
      }
      const B = BOT[k.bot] || (k.cpu ? BOT.medium : null);
      const top = BASE_V * this.speed * (B ? B.spd : 1) * rubber * (k.small > 0 ? 0.72 : 1);
      const ground = k.air > 0 ? 1 : k.dirt ? DIRT : k.off ? FELT : 1;

      if (k.air > 0) k.air -= dt;
      if (k.spin > 0) { k.spin -= dt; k.a += 11 * dt; k.v *= Math.pow(0.15, dt); }
      else {
        const maxV = top * (k.boost > 0 ? 1.55 : 1) * ground * (k.done ? 0.55 : 1);
        k.v += (maxV - k.v) * Math.min(1, dt * (k.v < maxV ? 1.4 : 3.5));
        const drift = k.inp.d && !k.done;
        if (k.air <= 0) k.a += k.inp.s * 2.5 * (drift ? 1.45 : 1) * Math.min(1, k.v / 110) * dt;
        if (drift && Math.abs(k.inp.s) > 0.25 && k.v > 140 && !k.off && k.air <= 0) k.dc += dt;
        else if (k.air <= 0) { if (k.dc > 0.7) { k.boost = Math.max(k.boost, k.dc > 1.5 ? 1.0 : 0.6); this.on('boost', { id: k.id, drift: true }); } k.dc = 0; }
      }
      k.boost -= dt;
      k.x = Math.max(12, Math.min(W - 12, k.x + Math.cos(k.a) * k.v * dt));
      k.y = Math.max(12, Math.min(H - 12, k.y + Math.sin(k.a) * k.v * dt));

      if (this.battle) {
        // Walls stop you and you slide along them (no bouncing). Driving straight in slows you most.
        const scrape = (nx, ny) => { k.v *= 1 - 0.85 * Math.abs(Math.cos(k.a) * nx + Math.sin(k.a) * ny) * Math.min(1, dt * 20); };
        for (const w of tr.walls) {
          const r = 13;
          if (k.x > w.x - r && k.x < w.x + w.w + r && k.y > w.y - r && k.y < w.y + w.h + r) {
            const pl = k.x - (w.x - r), pr = w.x + w.w + r - k.x, pt = k.y - (w.y - r), pb = w.y + w.h + r - k.y;
            const m = Math.min(pl, pr, pt, pb);
            if (m === pl) { k.x = w.x - r; scrape(1, 0); } else if (m === pr) { k.x = w.x + w.w + r; scrape(1, 0); }
            else if (m === pt) { k.y = w.y - r; scrape(0, 1); } else { k.y = w.y + w.h + r; scrape(0, 1); }
          }
        }
        if (k.x <= 12 || k.x >= W - 12) scrape(1, 0);
        if (k.y <= 12 || k.y >= H - 12) scrape(0, 1);
        const c = tr.circle;
        if (c) {
          const dx = k.x - c.x, dy = k.y - c.y, d = Math.hypot(dx, dy), lim = c.r - 16;
          if (d > lim) { k.x = c.x + dx / d * lim; k.y = c.y + dy / d * lim; scrape(dx / d, dy / d); }
        }
      } else {
        const prev = k.idx;
        let [ni, dist] = this.nearest(k);
        // The dirt shortcut counts as progress along the road it skips.
        k.dirt = false;
        if (tr.shortcut && dist > HW - 6) {
          const { i, j, a, b } = tr.shortcut;
          const [sd, st] = segDist(k.x, k.y, a[0], a[1], b[0], b[1]);
          if (sd < 18 && st > 0.03 && st < 0.97) { k.dirt = true; ni = Math.round(i + (j - i) * st); dist = 0; }
        }
        k.idx = ni; k.off = dist > HW && !k.dirt;
        if (!k.started && ni < N / 2) k.started = true;
        if (ni > N * 0.4 && ni < N * 0.6) k.half = true;
        if (k.started && prev > N * 0.8 && ni < N * 0.2 && k.half) this.lap(k);
        // Boost pads and jump ramps.
        for (const p of tr.pads) {
          const dx = k.x - p.x, dy = k.y - p.y, al = dx * Math.cos(p.a) + dy * Math.sin(p.a), ac = -dx * Math.sin(p.a) + dy * Math.cos(p.a);
          if (Math.abs(al) < 18 && Math.abs(ac) < 20 && k.air <= 0) { k.boost = Math.max(k.boost, 0.7); if (k.padCD <= 0) { k.padCD = 1; this.on('pad', { id: k.id }); } }
        }
        for (const r of tr.ramps) {
          const dx = k.x - r.x, dy = k.y - r.y, al = dx * Math.cos(r.a) + dy * Math.sin(r.a), ac = -dx * Math.sin(r.a) + dy * Math.cos(r.a);
          if (Math.abs(al) < 10 && Math.abs(ac) < HW && k.air <= 0 && k.v > 140 && Math.cos(angDiff(r.a, k.a)) > 0.3) { k.air = 0.55; this.on('jump', { id: k.id }); }
        }
        for (const sp of tr.spinners) {
          if (k.air > 0) break;
          const spA = spinnerAngle(this.t, sp.ph);
          const [d] = segDist(k.x, k.y, sp.x, sp.y, sp.x + Math.cos(spA) * sp.len, sp.y + Math.sin(spA) * sp.len);
          if (d < 12) this.hit(k, 'spin', null);
        }
      }
      // Item boxes: further back in the pack, better odds of a boost.
      if (!k.item && !k.done && k.air <= 0) for (const b of this.boxes) {
        if (b.t <= 0 && Math.hypot(b.x - k.x, b.y - k.y) < 18) {
          b.t = this.battle ? 4 : 3;
          k.item = this.rollItem(k, order); k.uses = 1;
          this.on('item', { id: k.id, item: k.item });
          break;
        }
      }
      for (const s of this.traps) {
        if (s.life <= 0 || k.air > 0 || Math.hypot(s.x - k.x, s.y - k.y) > 17) continue;
        if (s.arm > 0 && s.owner === k.id) continue;
        if (s.team !== undefined && s.team === k.team && s.owner !== k.id) continue;
        this.hit(k, s.kind === 'chips' ? 'chips' : 'spin', s.owner);
        s.life = 0;
      }
    }
    this.stepDice(dt);
    // Bumping (not in time trials: nobody gets in your way).
    if (this.mode !== 'time') {
      const ks = this.karts.filter((k) => !k.out && k.air <= 0);
      for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
        const a = ks[i], b = ks[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        const r = (a.small > 0 || b.small > 0) ? 18 : 24;
        if (d < r && d > 0) { const p = (r - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; }
      }
    }
    this.checkOver();
  }

  lap(k) {
    const lt = this.t - k.lapT0;
    k.lapT0 = this.t;
    if (lt > 1) k.best = k.best ? Math.min(k.best, lt) : lt;
    k.laps++; k.half = false;
    if (k.laps >= LAPS && !k.done) {
      k.done = true; k.finishT = this.t; k.total = this.t; k.place = this.finished.length + 1; k.dc = 0;
      this.finished.push(k.id);
      this.on('finish', { id: k.id, place: k.place, best: k.best });
    } else this.on('lap', { id: k.id, lap: k.laps + 1, time: lt });
  }

  stepDice(dt) {
    const tr = this.tr;
    for (const d of this.dice) {
      d.life -= dt; d.arm -= dt; d.rot += dt * 12;
      if (this.battle) {
        d.x += Math.cos(d.a) * d.v * dt; d.y += Math.sin(d.a) * d.v * dt;
        if (d.x < 10 || d.x > W - 10) { d.a = Math.PI - d.a; d.x = Math.max(10, Math.min(W - 10, d.x)); }
        if (d.y < 10 || d.y > H - 10) { d.a = -d.a; d.y = Math.max(10, Math.min(H - 10, d.y)); }
        for (const w of tr.walls) {
          const r = 8;
          if (d.x > w.x - r && d.x < w.x + w.w + r && d.y > w.y - r && d.y < w.y + w.h + r) {
            const pl = d.x - (w.x - r), pr = w.x + w.w + r - d.x, pt = d.y - (w.y - r), pb = w.y + w.h + r - d.y, m = Math.min(pl, pr, pt, pb);
            if (m === pl) { d.x = w.x - r; d.a = Math.PI - d.a; } else if (m === pr) { d.x = w.x + w.w + r; d.a = Math.PI - d.a; }
            else if (m === pt) { d.y = w.y - r; d.a = -d.a; } else { d.y = w.y + w.h + r; d.a = -d.a; }
          }
        }
        const c = tr.circle;
        if (c) {
          const dx = d.x - c.x, dy = d.y - c.y, dd = Math.hypot(dx, dy), lim = c.r - 10;
          if (dd > lim) { const nx = dx / dd, ny = dy / dd; d.x = c.x + nx * lim; d.y = c.y + ny * lim; const vx = Math.cos(d.a), vy = Math.sin(d.a), dot = vx * nx + vy * ny; d.a = Math.atan2(vy - 2 * dot * ny, vx - 2 * dot * nx); }
        }
      } else {
        // On a track the die tumbles down the road.
        const { N, path } = tr;
        let bi = d.idx, bd = 1e12;
        for (let o = -6; o <= 20; o++) { const j = (d.idx + o + N) % N, dd = (path[j][0] - d.x) ** 2 + (path[j][1] - d.y) ** 2; if (dd < bd) { bd = dd; bi = j; } }
        d.idx = bi;
        const [tx, ty] = tr.side(bi + 7, d.lane);
        d.a += angDiff(d.a, Math.atan2(ty - d.y, tx - d.x)) * Math.min(1, dt * 7);
        d.x += Math.cos(d.a) * d.v * dt; d.y += Math.sin(d.a) * d.v * dt;
      }
      for (const k of this.karts) {
        if (k.out || (d.arm > 0 && k.id === d.owner) || (d.team !== undefined && d.team === k.team && k.id !== d.owner)) continue;
        if (Math.hypot(k.x - d.x, k.y - d.y) < 20) { this.hit(k, 'spin', d.owner); d.life = 0; break; }
      }
    }
    this.dice = this.dice.filter((d) => d.life > 0);
  }

  checkOver() {
    if (this.over) return;
    if (this.battle) {
      const alive = this.karts.filter((k) => !k.out);
      const peopleLeft = this.karts.some((k) => !k.bot && !k.cpu && !k.out);
      const hasPeople = this.karts.some((k) => !k.bot && !k.cpu);
      if (alive.length <= 1 || this.t >= BATTLE_SECS || (hasPeople && !peopleLeft)) {
        const order = this.standings();
        order.forEach((k, i) => { if (!k.out) k.place = i + 1; });
        this.finished = [...this.karts].sort((a, b) => a.place - b.place).map((k) => k.id);
        this.over = { order: this.finished, at: this.t };
      }
      return;
    }
    // A race ends when every person is home, or 12 seconds after the first kart finishes
    // (time trial: when everyone has done their laps).
    const people = this.karts.filter((k) => !k.bot && !k.cpu);
    const firstAt = this.finished.length ? this.kart(this.finished[0]).finishT : null;
    const allHome = people.length ? people.every((k) => k.done) : this.karts.every((k) => k.done);
    const late = this.mode === 'time' ? this.t > 300 : firstAt !== null && this.t - firstAt > 12;
    if (this.karts.every((k) => k.done) || allHome || late) {
      for (const k of this.standings()) if (!k.done) { k.done = true; k.place = this.finished.length + 1; this.finished.push(k.id); }
      this.over = { order: [...this.finished], at: this.t };
    }
  }

  /** Finished? Keep the karts rolling slowly so the screen doesn't freeze. */
  stepIdle(dt) {
    for (const k of this.karts) {
      if (k.spin > 0) { k.spin -= dt; k.a += 11 * dt; }
      if (k.ouch > 0) k.ouch -= dt;
      k.v *= Math.pow(0.4, dt);
      k.x = Math.max(10, Math.min(W - 10, k.x + Math.cos(k.a) * k.v * dt));
      k.y = Math.max(10, Math.min(H - 10, k.y + Math.sin(k.a) * k.v * dt));
    }
  }
}
