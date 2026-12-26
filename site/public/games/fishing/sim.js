// Fishing Frenzy: one shared pond, everyone's bobber in it at once.
// Runs on the TV (or the phone in solo). Pure simulation: no drawing here.

export const W = 32, H = 18;
export const ROUND_SECONDS = 120;
export const COLORS = ['#e8443a', '#2f7de1', '#f2b21b', '#2fae5c', '#9b59d0', '#f07b22', '#17b3b3', '#ffffff'];
export const COLOR_NAMES = ['Red', 'Blue', 'Yellow', 'Green', 'Purple', 'Orange', 'Teal', 'White'];

// Every fish (and not-fish) in the pond.
//   pts: points; len: body length (world units); speed; window: seconds you get to hook after the bite;
//   fight: 0 = comes straight in, else how hard it fights when reeling (1 easy .. 5 brutal);
//   weight: how common it is; color/belly/stripe: placeholder drawing until the art arrives.
export const SPECIES = {
  minnow:   { name: 'Minnow', pts: 5, len: 0.7, speed: 2.6, window: 0.55, fight: 0, weight: 18, color: '#b9c6cf', belly: '#e9eef2', stripe: '#8796a1' },
  bluegill: { name: 'Bluegill', pts: 10, len: 1.0, speed: 1.6, window: 0.75, fight: 0, weight: 18, color: '#4f8f8a', belly: '#e8a54b', stripe: '#2f5f63' },
  perch:    { name: 'Yellow Perch', pts: 15, len: 1.1, speed: 1.8, window: 0.7, fight: 0, weight: 14, color: '#d9b43a', belly: '#f3e29a', stripe: '#5f5a22' },
  bass:     { name: 'Largemouth Bass', pts: 30, len: 1.6, speed: 1.7, window: 0.7, fight: 1, weight: 11, color: '#6b8a3a', belly: '#d8dca0', stripe: '#3a4d1e' },
  trout:    { name: 'Rainbow Trout', pts: 35, len: 1.6, speed: 2.3, window: 0.6, fight: 2, weight: 9, color: '#8fa7a0', belly: '#f0e6d2', stripe: '#e27b4b' },
  catfish:  { name: 'Catfish', pts: 45, len: 1.9, speed: 1.1, window: 0.9, fight: 2, weight: 7, color: '#6e6457', belly: '#b9ad9a', stripe: '#4d463d', whiskers: true },
  pike:     { name: 'Northern Pike', pts: 55, len: 2.3, speed: 2.4, window: 0.5, fight: 3, weight: 5, color: '#5d7c48', belly: '#d6dfb3', stripe: '#c9d79a' },
  koi:      { name: 'Koi', pts: 70, len: 1.7, speed: 1.3, window: 0.65, fight: 2, weight: 3, color: '#f4f0e8', belly: '#ffffff', stripe: '#ea6a1e' },
  sturgeon: { name: 'Sturgeon', pts: 120, len: 3.2, speed: 1.0, window: 0.8, fight: 4, weight: 1.5, color: '#7c858a', belly: '#c4cacd', stripe: '#4f585d' },
  golden:   { name: 'Golden Fish', pts: 150, len: 1.2, speed: 3.4, window: 0.45, fight: 2, weight: 0, color: '#f6c531', belly: '#fff2a8', stripe: '#c98b0c', rare: true },
  shark:    { name: 'Shark', pts: 250, len: 4.2, speed: 3.0, window: 0.5, fight: 5, weight: 0, color: '#7d8c99', belly: '#dfe6ea', stripe: '#56636e', rare: true },
  // Ice fishing.
  walleye:  { name: 'Walleye', pts: 30, len: 1.5, speed: 1.6, window: 0.6, fight: 1, weight: 0, color: '#a8963d', belly: '#e9e0a8', stripe: '#4f4a22', lb: [1.5, 9] },
  laketrout:{ name: 'Lake Trout', pts: 45, len: 1.9, speed: 1.8, window: 0.6, fight: 2, weight: 0, color: '#6f7f72', belly: '#d8dccb', stripe: '#f1ecd2', lb: [3, 22] },
  burbot:   { name: 'Burbot', pts: 40, len: 1.9, speed: 1.1, window: 0.85, fight: 2, weight: 0, color: '#6b5a3c', belly: '#bfae86', stripe: '#3f3422', whiskers: true, lb: [1, 12] },
  char:     { name: 'Arctic Char', pts: 60, len: 1.6, speed: 2.1, window: 0.55, fight: 2, weight: 0, color: '#4d6155', belly: '#f08a3c', stripe: '#d9e6dc', lb: [2, 15] },
  // Ocean pier.
  mackerel: { name: 'Mackerel', pts: 10, len: 1.0, speed: 2.8, window: 0.55, fight: 0, weight: 0, color: '#6f93b8', belly: '#dfe8ef', stripe: '#2c4a6b', lb: [0.5, 2.5] },
  snapper:  { name: 'Red Snapper', pts: 25, len: 1.3, speed: 1.7, window: 0.7, fight: 1, weight: 0, color: '#e0683a', belly: '#f7c6a5', stripe: '#b5401f', lb: [2, 15] },
  flounder: { name: 'Flounder', pts: 20, len: 1.2, speed: 1.0, window: 0.8, fight: 0, weight: 0, color: '#9a7a52', belly: '#c9ad85', stripe: '#5d4529', lb: [1, 8] },
  puffer:   { name: 'Pufferfish', pts: 15, len: 0.9, speed: 1.1, window: 0.75, fight: 0, weight: 0, color: '#d8c47a', belly: '#f3ecc6', stripe: '#6b5a2a', lb: [0.5, 3] },
  mahi:     { name: 'Mahi-mahi', pts: 45, len: 1.7, speed: 2.5, window: 0.55, fight: 2, weight: 0, color: '#3fae5a', belly: '#f2d23a', stripe: '#1f6b8f', lb: [8, 40] },
  tuna:     { name: 'Bluefin Tuna', pts: 90, len: 2.6, speed: 2.7, window: 0.55, fight: 4, weight: 0, color: '#2c4a7c', belly: '#d7dee6', stripe: '#16264a', lb: [60, 400] },
  swordfish:{ name: 'Swordfish', pts: 110, len: 3.0, speed: 2.9, window: 0.5, fight: 4, weight: 0, color: '#38517a', belly: '#c7d0dc', stripe: '#1b2d4d', lb: [80, 500] },
  octopus:  { name: 'Octopus', pts: 55, len: 1.4, speed: 1.2, window: 0.7, fight: 3, weight: 0, color: '#e2783e', belly: '#f6b98a', stripe: '#a5461c', lb: [3, 25] },
  // Junk sits on the bottom. Park your bobber on it and it snags: hook it whenever you like.
  crab:     { name: 'Blue Crab', pts: 8, len: 0.8, speed: 0, window: 99, fight: 0, weight: 0, junk: true, color: '#4f7fb5', lb: [0.3, 1.2] },
  starfish: { name: 'Starfish', pts: 5, len: 0.7, speed: 0, window: 99, fight: 0, weight: 0, junk: true, color: '#e9873f', lb: [0.1, 0.6] },
  bottle:   { name: 'Message in a Bottle', pts: 0, len: 0.8, speed: 0, window: 99, fight: 0, weight: 0, junk: true, treasure: true, color: '#3f8a4f', lb: [1, 1.5] },
  seaweed:  { name: 'Seaweed', pts: 1, len: 1.0, speed: 0, window: 99, fight: 0, weight: 0, junk: true, color: '#5b6b2a', lb: [0.5, 2] },
  boot:     { name: 'Old Boot', pts: 2, len: 0.9, speed: 0, window: 99, fight: 0, weight: 0, junk: true, color: '#6b4a2e' },
  can:      { name: 'Tin Can', pts: 1, len: 0.6, speed: 0, window: 99, fight: 0, weight: 0, junk: true, color: '#9aa3a8' },
  chest:    { name: 'Treasure Chest', pts: 0, len: 1.1, speed: 0, window: 99, fight: 3, weight: 0, junk: true, color: '#8a5a2b', treasure: true },
};
// Weight ranges in pounds (a catch lands somewhere in here; bigger is rarer).
const LB = { minnow: [0.05, 0.3], bluegill: [0.3, 2], perch: [0.4, 3], bass: [1.5, 12], trout: [1, 10], catfish: [3, 45], pike: [4, 30], koi: [3, 25], sturgeon: [40, 300],
  golden: [1, 6], shark: [150, 900], boot: [1, 3], can: [0.2, 0.5], chest: [10, 40] };
for (const [k, v] of Object.entries(LB)) SPECIES[k].lb ||= v;

// The ponds. Each has its own fish (and how common each is), junk, and decorations.
export const PONDS = {
  lake:  { name: 'The Lake', fish: { minnow: 18, bluegill: 18, perch: 14, bass: 11, trout: 9, catfish: 7, pike: 5, koi: 3, sturgeon: 1.5 }, junk: ['boot', 'can', 'chest'], lily: true, shark: [50, 70],
    weather: ['clear', 'clear', 'rain', 'storm', 'fog', 'night'] },
  ice:   { name: 'Ice Fishing', fish: { minnow: 12, perch: 18, walleye: 14, trout: 8, laketrout: 7, burbot: 7, pike: 6, char: 4, sturgeon: 1 }, junk: ['boot', 'can', 'chest'], holes: true, shark: null,
    weather: ['clear', 'snow', 'snow', 'fog', 'night'] },
  ocean: { name: 'Ocean Pier', fish: { mackerel: 20, flounder: 14, snapper: 13, puffer: 10, mahi: 8, octopus: 5, tuna: 3, swordfish: 2 }, junk: ['crab', 'starfish', 'bottle', 'seaweed'], shark: [30, 45],
    weather: ['clear', 'clear', 'rain', 'storm', 'fog', 'night'] },
};
export const POND_ORDER = ['lake', 'ice', 'ocean'];
export const FISH_IDS = Object.keys(SPECIES).filter((k) => SPECIES[k].weight > 0);

export const BOBBER_SPEED = 7;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pickFrom = (table) => { let t = 0; for (const k in table) t += table[k]; let r = Math.random() * t; for (const k in table) { r -= table[k]; if (r <= 0) return k; } return Object.keys(table)[0]; };
const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

const BOT = {
  easy:   { react: [0.25, 0.5], miss: 0.3, pump: 4.5, careful: 0.55, patience: 6 },
  medium: { react: [0.15, 0.32], miss: 0.14, pump: 6, careful: 0.8, patience: 5 },
  hard:   { react: [0.08, 0.2], miss: 0.04, pump: 7.5, careful: 0.96, patience: 4 },
};

export class Pond {
  constructor({ players, botIds = {}, on = () => {}, seconds = ROUND_SECONDS, pond = 'lake', weather = 'clear', teamOf = null }) {
    this.on = on;
    this.kind = PONDS[pond] ? pond : 'lake'; this.spec = PONDS[this.kind]; this.weather = weather; this.teamOf = teamOf;
    this.lastTeamCatch = {};
    this.t = 0; this.length = seconds; this.over = false; this.uid = 1;
    this.fish = []; this.fx = []; this.floats = [];
    this.call = null; this.nextCall = 14; this.nextGold = rnd(35, 55); this.nextShark = rnd(50, 70);
    // Bobbers start spread along the near shore.
    const n = players.length;
    this.bobbers = players.map((p, i) => ({
      id: p.id, name: p.name, color: p.color, i,
      x: (W / (n + 1)) * (i + 1), y: H - 3, vx: 0, vy: 0,
      st: 'idle', fish: null, t: 0, score: 0, catches: [], hookSeen: undefined, reelSeen: undefined,
      snaps: 0, chomps: 0, junk: 0,
      tension: 0, prog: 0, cool: 0, bot: botIds[p.id] ? { ...BOT[botIds[p.id]] || BOT.medium, goal: null, wait: 0 } : null,
    }));
    this.inputs = {};
    // More fishermen, more fish.
    this.target = Math.min(30, 10 + n * 2.5);
    // Ice fishing: you can only fish through the holes.
    this.holes = [];
    if (this.spec.holes) {
      const k = Math.max(6, n + 4);
      for (let i = 0; i < k * 30 && this.holes.length < k; i++) {
        const h = { x: rnd(3, W - 3), y: rnd(3.6, H - 3.9), r: rnd(1.25, 1.6) };
        if (this.holes.every((o) => Math.hypot(o.x - h.x, o.y - h.y) > o.r + h.r + 1.6)) this.holes.push(h);
      }
    }
    for (let i = 0; i < this.target; i++) this.spawnFish(pickFrom(this.spec.fish), false);
    // Junk lying on the bottom.
    for (let i = 0; i < 3 + Math.floor(n / 2); i++) this.spawnJunk();
    this.lily = this.spec.lily ? Array.from({ length: 7 }, () => ({ x: rnd(2, W - 2), y: rnd(2, H - 2), r: rnd(0.6, 1.1), a: rnd(0, 6.28) })) : [];
    if (!this.spec.shark) this.nextShark = Infinity; else this.nextShark = rnd(...this.spec.shark);
    // Weather: rain gets fish biting sooner; storms bring the big ones up.
    this.biteBoost = weather === 'rain' || weather === 'storm' ? 0.55 : 1;
    this.nextFlash = rnd(4, 9); this.flash = 0;
  }

  setInput(id, inp) { this.inputs[id] = inp; }
  bobber(id) { return this.bobbers.find((b) => b.id === id); }

  spawnFish(kind, fromEdge = true) {
    const sp = SPECIES[kind];
    let x, y, a;
    if (fromEdge) {
      const side = Math.floor(Math.random() * 4);
      x = side === 0 ? -1 : side === 1 ? W + 1 : rnd(2, W - 2);
      y = side === 2 ? -1 : side === 3 ? H + 1 : rnd(2, H - 2);
      a = Math.atan2(H / 2 - y, W / 2 - x) + rnd(-0.5, 0.5);
    } else { x = rnd(2, W - 2); y = rnd(2, H - 3); a = rnd(0, Math.PI * 2); }
    if (this.spec.holes && !fromEdge && this.holes.length) { const h = this.holes[Math.floor(Math.random() * this.holes.length)]; x = h.x + rnd(-1, 1); y = h.y + rnd(-1, 1); }
    const f = { id: this.uid++, kind, x, y, a, speed: sp.speed * rnd(0.8, 1.15), st: 'swim', t: 0, target: null, depth: rnd(0.35, 0.8), wig: rnd(0, 6), scared: 0, turn: rnd(-0.6, 0.6), nibbles: 0 };
    this.fish.push(f);
    return f;
  }
  inHole(x, y) { return !this.spec.holes || this.holes.some((h) => Math.hypot(h.x - x, h.y - y) < h.r - 0.25); }

  spawnJunk() {
    const list = this.spec.junk, rare = list.filter((k) => SPECIES[k].treasure), plain = list.filter((k) => !SPECIES[k].treasure);
    const kind = Math.random() < 0.22 && rare.length ? rare[0] : plain[Math.floor(Math.random() * plain.length)];
    let x = rnd(3, W - 3), y = rnd(3, H - 4);
    if (this.spec.holes) { const h = this.holes[Math.floor(Math.random() * this.holes.length)]; const a = rnd(0, 6.28), d = rnd(0, h.r - 0.6); x = h.x + Math.cos(a) * d; y = h.y + Math.sin(a) * d; }
    this.fish.push({ id: this.uid++, kind, x, y, a: rnd(0, 6.28), speed: 0, st: 'junk', t: 0, depth: 0.85, wig: 0, scared: 0, turn: 0, nibbles: 0 });
  }

  step(dt) {
    if (this.over) { this.stepFx(dt); return; }
    this.t += dt;
    for (const b of this.bobbers) this.stepBobber(b, dt);
    for (const f of this.fish) this.stepFish(f, dt);
    this.fish = this.fish.filter((f) => !f.gone);
    // Keep the pond stocked.
    const live = this.fish.filter((f) => !SPECIES[f.kind].junk && !SPECIES[f.kind].rare).length;
    if (live < this.target && Math.random() < dt * 1.5) this.spawnFish(pickFrom(this.spec.fish));
    if (this.fish.filter((f) => SPECIES[f.kind].junk).length < 3 && Math.random() < dt * 0.1) this.spawnJunk();
    this.events(dt);
    this.stepFx(dt);
    if (this.t >= this.length) this.finish();
  }

  events(dt) {
    if (this.weather === 'storm') {
      this.flash = Math.max(0, this.flash - dt);
      if (this.t >= this.nextFlash) { this.flash = 0.6; this.nextFlash = this.t + rnd(5, 11); this.on('thunder', {}); }
    }
    // Called fish: "Catch a Rainbow Trout! Triple points."
    if (this.call && (this.t > this.call.until || !this.fish.some((f) => f.kind === this.call.kind && !f.gone))) { this.call = null; this.nextCall = this.t + rnd(6, 12); }
    if (!this.call && this.t >= this.nextCall && this.length - this.t > 12) {
      const kinds = [...new Set(this.fish.filter((f) => !SPECIES[f.kind].junk && !SPECIES[f.kind].rare).map((f) => f.kind))];
      if (kinds.length) { const kind = kinds[Math.floor(Math.random() * kinds.length)]; this.call = { kind, until: this.t + 18 }; this.on('call', { kind }); }
    }
    // The golden fish shows up once in a while and doesn't stay long.
    if (this.t >= this.nextGold) {
      this.nextGold = this.t + rnd(40, 60);
      const g = this.spawnFish('golden'); g.leaveAt = this.t + 14; this.on('golden', {});
    }
    // Shark! It cruises across, scattering fish. It eats fish off lines it passes. You can even hook it...
    if (this.t >= this.nextShark && this.length - this.t > 15) {
      this.nextShark = this.t + rnd(...this.spec.shark);
      const left = Math.random() < 0.5, y = rnd(4, H - 5);
      const s = this.spawnFish('shark'); s.x = left ? -3 : W + 3; s.y = y; s.a = left ? 0 : Math.PI; s.leaveAt = this.t + 16; s.cruise = true;
      this.on('shark', {});
    }
  }

  // ---------------------------------------------------------------- bobbers
  stepBobber(b, dt) {
    b.cool = Math.max(0, b.cool - dt);
    if (b.bot) this.botThink(b, dt);
    const inp = this.inputs[b.id] || {};
    // Hook (a flick or the button) and reel pumps arrive as counters, so none get lost.
    const hook = inp.h | 0, reel = inp.r | 0;
    if (b.hookSeen === undefined) { b.hookSeen = hook; b.reelSeen = reel; }
    const hooks = hook - b.hookSeen, pumps = reel - b.reelSeen;
    b.hookSeen = hook; b.reelSeen = reel;

    if (b.st === 'reel') { this.stepReel(b, dt, hooks + pumps); return; }
    if (hooks > 0) this.tryHook(b);

    // Drift where the thumb says. Moving fast scares nearby fish.
    let mx = +inp.mx || 0, my = +inp.my || 0;
    const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    const busy = b.st === 'nibble' || b.st === 'bite';
    const sp = BOBBER_SPEED * (busy ? 0.15 : 1);
    b.vx += (mx * sp - b.vx) * Math.min(1, dt * 8);
    b.vy += (my * sp - b.vy) * Math.min(1, dt * 8);
    b.x = clamp(b.x + b.vx * dt, 0.6, W - 0.6);
    b.y = clamp(b.y + b.vy * dt, 0.6, H - 0.6);
    // Bobbers bump each other apart.
    for (const o of this.bobbers) {
      if (o === b) continue;
      const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy);
      if (d < 0.9 && d > 0.001) { b.x += dx / d * (0.9 - d) * 0.5; b.y += dy / d * (0.9 - d) * 0.5; }
    }
    if (Math.hypot(b.vx, b.vy) > 2.5 && b.fish && (b.st === 'nibble')) this.spook(b, 'moved');
    if (b.st === 'bite') {
      b.t -= dt;
      if (b.t <= 0) { this.spook(b, 'late'); }
    }
  }

  tryHook(b) {
    if (b.cool > 0) return;
    const f = b.fish && this.fish.find((x) => x.id === b.fish);
    if (b.st === 'bite' && f) {
      const sp = SPECIES[f.kind];
      if (sp.fight) {
        b.st = 'reel'; b.prog = 0.12; b.tension = 0; b.calm = true; b.phaseT = rnd(1.2, 2); f.st = 'hooked';
        this.on('hooked', { id: b.id, kind: f.kind, x: b.x, y: b.y });
      } else this.land(b, f);
      return;
    }
    if (b.st === 'nibble') { this.spook(b, 'early'); return; }
    // Hooking nothing: a little splash, and a short wait so you can't spam it.
    b.cool = 0.6;
    this.fx.push({ type: 'ring', x: b.x, y: b.y, t: 0 });
    this.on('whiff', { id: b.id });
  }

  spook(b, why) {
    const f = b.fish && this.fish.find((x) => x.id === b.fish);
    if (f) { f.st = 'swim'; f.target = null; f.scared = 3; f.a = Math.atan2(f.y - b.y, f.x - b.x); f.speed = SPECIES[f.kind].speed * 1.8; }
    b.st = 'idle'; b.fish = null; b.cool = 0.5;
    this.on('spook', { id: b.id, why });
  }

  /** Reeling: pump while the fish rests; stop while it thrashes or the line snaps. */
  stepReel(b, dt, pumps) {
    const f = this.fish.find((x) => x.id === b.fish);
    if (!f) { b.st = 'idle'; b.fish = null; return; }
    const sp = SPECIES[f.kind];
    b.phaseT -= dt;
    if (b.phaseT <= 0) {
      b.calm = !b.calm;
      // Fish rest longer and thrash for shorter bursts than before (playtest: it was too mean).
      b.phaseT = b.calm ? rnd(1.6, 2.8) / (1 + sp.fight * 0.05) : rnd(0.45, 0.65 + sp.fight * 0.1);
      b.thrashT = 0;
      if (!b.calm) this.on('thrash', { id: b.id });
    }
    if (!b.calm) b.thrashT = (b.thrashT || 0) + dt;
    for (let i = 0; i < pumps; i++) {
      if (b.calm) b.prog += 0.16 / (0.6 + sp.fight * 0.25);
      else if (b.thrashT > 0.35) b.tension += 0.2;   // a moment to notice it's fighting before reeling hurts
    }
    if (!b.calm) b.prog -= dt * 0.03 * sp.fight;
    b.tension = Math.max(0, b.tension - dt * 0.7);
    b.prog = clamp(b.prog, 0, 1);
    // The fish drags the bobber around.
    f.wig += dt * (b.calm ? 6 : 22);
    const pull = b.calm ? 0.3 : 1.1 + sp.fight * 0.2;
    f.a += (Math.random() - 0.5) * dt * (b.calm ? 2 : 8);
    b.x = clamp(b.x + Math.cos(f.a) * pull * dt, 0.8, W - 0.8);
    b.y = clamp(b.y + Math.sin(f.a) * pull * dt, 0.8, H - 0.8);
    if (b.x <= 0.81 || b.x >= W - 0.81 || b.y <= 0.81 || b.y >= H - 0.81) f.a += Math.PI * 0.7;
    f.x = b.x - Math.cos(f.a) * sp.len * 0.35; f.y = b.y - Math.sin(f.a) * sp.len * 0.35;
    if (b.tension >= 1) {   // snap!
      f.st = 'swim'; f.scared = 4; f.speed = sp.speed * 2;
      b.st = 'idle'; b.fish = null; b.cool = 1; b.tension = 0;
      this.fx.push({ type: 'snap', x: b.x, y: b.y, t: 0 });
      b.snaps++;
      this.on('snap', { id: b.id, kind: f.kind });
      return;
    }
    if (b.prog >= 1) this.land(b, f);
  }

  land(b, f) {
    const sp = SPECIES[f.kind];
    // How big is it? Most are average; a few are monsters (and worth a bit more).
    const q = Math.pow(Math.random(), this.weather === 'storm' ? 1.4 : 2.2);
    const [lo, hi] = sp.lb || [1, 2];
    const lb = Math.round((lo + (hi - lo) * q) * 10) / 10;
    let pts = sp.treasure ? 10 * Math.floor(rnd(4, 11)) : Math.round(sp.pts * (0.8 + 0.5 * q));
    let called = false;
    if (this.call && this.call.kind === f.kind) { pts *= 3; called = true; this.call = null; this.nextCall = this.t + rnd(6, 12); }
    // Teams: a teammate landing one right after you is a combo.
    let combo = false;
    if (this.teamOf && !sp.junk) {
      const team = this.teamOf[b.id], last = this.lastTeamCatch[team];
      if (last && last.id !== b.id && this.t - last.t < 8) { pts += 15; combo = true; }
      this.lastTeamCatch[team] = { id: b.id, t: this.t };
    }
    if (sp.junk && !sp.treasure) b.junk++;
    b.score += pts;
    b.catches.push({ kind: f.kind, pts, called, lb });
    f.gone = true;
    b.st = 'idle'; b.fish = null; b.cool = 0.8; b.tension = 0; b.prog = 0;
    this.fx.push({ type: 'leap', kind: f.kind, x: b.x, y: b.y, t: 0, color: b.color });
    this.floats.push({ text: `+${pts}${called ? ' ×3!' : combo ? ' combo!' : ''}`, x: b.x, y: b.y - 1, t: 0, color: b.color });
    this.floats.push({ text: `${lb} lb`, x: b.x, y: b.y - 0.2, t: 0, color: '#ffffff', small: true });
    this.on('catch', { id: b.id, kind: f.kind, pts, called, lb, combo, x: b.x, y: b.y });
  }

  // ---------------------------------------------------------------- fish
  stepFish(f, dt) {
    const sp = SPECIES[f.kind];
    f.t += dt; f.scared = Math.max(0, f.scared - dt);
    if (f.st === 'junk') {
      // Junk snags any idle bobber that sits on it.
      if (!f.snagged) {
        const b = this.bobbers.find((o) => o.st === 'idle' && o.cool <= 0 && Math.hypot(o.x - f.x, o.y - f.y) < 0.55 && Math.hypot(o.vx, o.vy) < 1.5 && this.inHole(o.x, o.y));
        if (b) { f.snagged = b.id; b.st = 'bite'; b.fish = f.id; b.t = sp.window; this.on('snag', { id: b.id, kind: f.kind }); }
      } else {
        const b = this.bobber(f.snagged);
        if (!b || b.fish !== f.id) f.snagged = null;
        else if (Math.hypot(b.x - f.x, b.y - f.y) > 0.9) { b.st = 'idle'; b.fish = null; f.snagged = null; }
      }
      return;
    }
    if (f.st === 'hooked') return;
    if (f.leaveAt && this.t > f.leaveAt && f.st !== 'leaving') { f.st = 'leaving'; }
    if (f.st === 'leaving') {
      f.speed = sp.speed * 1.4;
      if (f.x < -4 || f.x > W + 4 || f.y < -4 || f.y > H + 4) { f.gone = true; return; }
    }
    f.wig += dt * (4 + f.speed * 3);

    // Interested in a bobber?
    if (f.st === 'swim' && !f.scared && !sp.junk && !f.cruise && f.t > 1) {
      let best = null, bd = 3 + sp.len * 0.4;
      for (const b of this.bobbers) {
        if (b.st !== 'idle' || b.cool > 0 || Math.hypot(b.vx, b.vy) > 1.2 || !this.inHole(b.x, b.y)) continue;
        if (this.fish.some((o) => o.target === b.id && o !== f)) continue;
        const d = Math.hypot(b.x - f.x, b.y - f.y);
        if (d < bd) { bd = d; best = b; }
      }
      if (best && Math.random() < dt * 1.2 / this.biteBoost) { f.st = 'curious'; f.target = best.id; }
    }
    // The shark is just passing through... unless a bobber's right in front of it.
    if (f.cruise && f.st !== 'leaving') {
      for (const b of this.bobbers) {
        const d = Math.hypot(b.x - f.x, b.y - f.y);
        if (d < 1.3 && b.st === 'reel') {   // chomp: steals the fish off your line
          const prey = this.fish.find((x) => x.id === b.fish);
          if (prey) prey.gone = true;
          b.st = 'idle'; b.fish = null; b.cool = 1; b.chomps++;
          this.fx.push({ type: 'chomp', x: b.x, y: b.y, t: 0 });
          this.on('chomp', { id: b.id, kind: prey?.kind });
        } else if (d < 1.1 && b.st === 'idle' && b.cool <= 0 && !f.target && Math.random() < 0.6) {
          f.st = 'curious'; f.target = b.id; f.cruise = false;
        }
      }
      for (const o of this.fish) if (o !== f && o.st === 'swim' && !SPECIES[o.kind].junk && Math.hypot(o.x - f.x, o.y - f.y) < 4) { o.scared = 2; o.a = Math.atan2(o.y - f.y, o.x - f.x); o.speed = SPECIES[o.kind].speed * 2; }
    }

    if (f.st === 'curious' || f.st === 'nibbling') {
      const b = this.bobber(f.target);
      if (!b || (b.st !== 'idle' && b.fish !== f.id) || b.cool > 0) { f.st = 'swim'; f.target = null; return; }
      const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy);
      const mouth = sp.len * 0.45;
      if (f.st === 'curious') {
        f.a += angTo(f.a, Math.atan2(dy, dx)) * Math.min(1, dt * 3);
        const v = Math.min(f.speed * 0.7, d);
        f.x += Math.cos(f.a) * v * dt; f.y += Math.sin(f.a) * v * dt;
        if (d < mouth + 0.15) {
          if (b.st !== 'idle') { f.st = 'swim'; f.target = null; return; }
          f.st = 'nibbling'; f.nibbles = Math.floor(Math.random() * (this.biteBoost < 1 ? 2 : 3)) + (this.biteBoost < 1 ? 0 : 1); f.t = 0; f.nextNib = rnd(0.5, 1.1) * this.biteBoost;
          b.st = 'nibble'; b.fish = f.id;
        }
        return;
      }
      // Nibbling: a few teasing tugs, then the real bite.
      f.a += angTo(f.a, Math.atan2(dy, dx)) * Math.min(1, dt * 4);
      f.x = b.x - Math.cos(f.a) * mouth; f.y = b.y - Math.sin(f.a) * mouth;
      if (b.st === 'nibble' && f.t >= f.nextNib) {
        f.t = 0;
        if (f.nibbles > 0) { f.nibbles--; f.nextNib = rnd(0.5, 1.2); this.fx.push({ type: 'nib', x: b.x, y: b.y, t: 0 }); this.on('nibble', { id: b.id }); }
        else { b.st = 'bite'; b.t = sp.window + 0.25; this.fx.push({ type: 'bite', x: b.x, y: b.y, t: 0 }); this.on('bite', { id: b.id, kind: f.kind }); }
      }
      return;
    }

    // Swim around, turning gently, staying in the pond.
    if (f.st !== 'leaving') {
      f.turn += (Math.random() - 0.5) * dt * 2;
      f.turn = clamp(f.turn, -0.9, 0.9);
      f.a += f.turn * dt;
      // Under the ice, fish drift from hole to hole (that's where the light is).
      if (this.spec.holes && this.holes.length) {
        if (!f.way || f.t > (f.wayT || 0)) { f.way = this.holes[Math.floor(Math.random() * this.holes.length)]; f.wayT = f.t + rnd(5, 10); }
        if (Math.hypot(f.way.x - f.x, f.way.y - f.y) > f.way.r * 0.6) f.a += angTo(f.a, Math.atan2(f.way.y - f.y, f.way.x - f.x)) * Math.min(1, dt * 1.2);
      }
      const m = 1.5;
      if (f.x < m || f.x > W - m || f.y < m || f.y > H - m) f.a += angTo(f.a, Math.atan2(H / 2 - f.y, W / 2 - f.x)) * Math.min(1, dt * 2);
      if (!f.scared) f.speed += (sp.speed - f.speed) * dt;
    }
    f.x += Math.cos(f.a) * f.speed * 0.55 * dt; f.y += Math.sin(f.a) * f.speed * 0.55 * dt;
  }

  // ---------------------------------------------------------------- robots
  botThink(b, dt) {
    const k = b.bot, inp = this.inputs[b.id] || (this.inputs[b.id] = { mx: 0, my: 0, h: 0, r: 0 });
    inp.h ||= 0; inp.r ||= 0;
    if (b.st === 'bite') {
      k.react ??= 0;
      if (!k.hookAt) k.hookAt = this.t + rnd(...k.react) * (SPECIES[this.fish.find((f) => f.id === b.fish)?.kind]?.junk ? 3 : 1);
      if (this.t >= k.hookAt) { k.hookAt = 0; if (Math.random() > k.miss) inp.h++; }
      inp.mx = inp.my = 0; return;
    }
    k.hookAt = 0;
    if (b.st === 'nibble') { inp.mx = inp.my = 0; if (Math.random() < dt * (1 - k.careful) * 0.6) inp.h++; return; }
    if (b.st === 'reel') {
      inp.mx = inp.my = 0;
      k.pumpT = (k.pumpT || 0) - dt;
      const pumping = b.calm ? true : (b.tension < 0.35 && Math.random() > k.careful);
      if (pumping && k.pumpT <= 0) { inp.r++; k.pumpT = 1 / k.pump * rnd(0.8, 1.2); }
      return;
    }
    // Pick a fish to go after (bigger ones, called ones), park near its path, and wait a while.
    k.wait -= dt;
    let goal = k.goal && this.fish.find((f) => f.id === k.goal && !f.gone && f.st !== 'hooked');
    if (!goal || k.wait <= 0) {
      const cands = this.fish.filter((f) => !f.gone && f.st !== 'hooked' && f.st !== 'leaving' && !(f.target && f.target !== b.id) && !f.snagged && this.inHole(f.x, f.y));
      let best = null, bs = -1;
      for (const f of cands) {
        const sp = SPECIES[f.kind];
        const crowd = this.bobbers.some((o) => o !== b && Math.hypot(o.x - f.x, o.y - f.y) < 2.8) ? 0.25 : 1;   // spread out
        const val = crowd * (sp.treasure ? 60 : sp.pts) * (this.call?.kind === f.kind ? 3 : 1) / (3 + Math.hypot(f.x - b.x, f.y - b.y));
        if (val * rnd(0.7, 1.3) > bs) { bs = val; best = f; }
      }
      goal = best; k.goal = best?.id; k.wait = k.patience * rnd(0.7, 1.4);
    }
    if (!goal) { inp.mx = inp.my = 0; return; }
    const lead = SPECIES[goal.kind].junk ? 0 : 1.6;
    const tx = goal.x + Math.cos(goal.a) * lead, ty = goal.y + Math.sin(goal.a) * lead;
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
    // Get close, then hold still so it'll come to you.
    if (d > (SPECIES[goal.kind].junk ? 0.15 : 1.4)) { inp.mx = dx / d * Math.min(1, d / 2); inp.my = dy / d * Math.min(1, d / 2); }
    else { inp.mx = inp.my = 0; }
  }

  stepFx(dt) {
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter((f) => f.t < 1.6);
    for (const f of this.floats) { f.t += dt; f.y -= dt * 0.8; }
    this.floats = this.floats.filter((f) => f.t < 1.8);
  }

  finish() {
    if (this.over) return;
    this.over = true;
    for (const b of this.bobbers) if (b.st === 'reel') { b.st = 'idle'; b.fish = null; }
    this.on('over', {});
  }

  standings() { return [...this.bobbers].sort((a, b) => b.score - a.score).map((b) => ({ id: b.id, score: b.score, catches: b.catches, snaps: b.snaps, chomps: b.chomps, junk: b.junk })); }
}
