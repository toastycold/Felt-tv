// Table Flip: the fight itself. Runs at a fixed 60 steps a second on whichever screen hosts (the
// TV, the hosting phone, or your own phone in solo). Nothing in here draws or makes a sound:
// it only emits events with ev(), and draw.js / sound.js react to them.
import { FIGHTERS } from './fighters.js';
import { stageById } from './stages.js';
import { think } from './ai.js';

export const STEP = 1 / 60;
export const BLAST = { x: 1080, top: -900, bottom: 520 };
export const GUARD_MAX = 50;
const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BTNS = ['a', 'p', 's', 'j', 'g', 'c', 'f'];   // attack, power, special, jump, guard, catch (grab), flip
const FREE = new Set(['idle', 'run', 'air']);

export class Fight {
  /** opts: { stage, players: [{ id, name, person, char, pal, team, cpu, giant }], lives, time (seconds, 0 = none), hazards, items, training, on } */
  constructor(opts) {
    this.opts = opts;
    this.stage = stageById(opts.stage);
    this.t = 0;
    this.seed = opts.seed || (Math.random() * 1e9) | 0;
    this.on = opts.on || (() => {});
    this.shots = []; this.temps = []; this.items = []; this.nextShot = 1;
    this.over = null; this.overAt = 0; this.kos = {}; this.outOrder = [];
    this.zoneHits = {};
    this.plats = this.stage.plats.map((p) => ({ ...p, bx: p.x, by: p.y, vx: 0, vy: 0, dip: 0 }));
    const n = opts.players.length;
    this.f = opts.players.map((p, i) => this.makeFighter(p, n === 1 ? -120 : -330 + (660 * i) / (n - 1), i));
    this.stepPlats();
  }
  rand() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  rnd(n) { return Math.floor(this.rand() * n); }
  ev(type, ...a) { this.on(type, ...a); }

  makeFighter(p, x, i) {
    const c = FIGHTERS[p.char] || FIGHTERS.tumble, size = p.giant ? 1.7 : 1;
    // On maps without solid ground, start over whichever platform is nearest.
    if (!this.stage.solids.some((s) => x > s.x + 20 && x < s.x + s.w - 20)) {
      const spots = [...this.stage.solids.map((s) => [s.x + 50, s.x + s.w - 50]), ...this.stage.plats.filter((q) => q.hang).map((q) => [q.x - q.w / 2 + 30, q.x + q.w / 2 - 30])];
      let best = x, bd = 1e9;
      for (const [a, b] of spots) { const q = clamp(x, a, b); if (Math.abs(q - x) < bd) { bd = Math.abs(q - x); best = q; } }
      x = best;
    }
    return {
      id: p.id, i, name: p.name, person: p.person || '', char: c.id, c, pal: p.pal || 0, team: p.team ?? -1, cpu: p.cpu || '', dummy: !!p.dummy,
      x, y: -90, vx: 0, vy: 0, face: x > 0 ? -1 : 1, gnd: null, st: 'air', t: 0, mv: '', chg: 0, hit: {}, jumps: c.jumps,
      wob: 0, lives: this.opts.lives || 0, flip: 0, guard: GUARD_MAX, inv: 0, stun: 0, hp: 0, size, h: c.h * size, w: c.w * size, weight: c.weight * (p.giant ? 1.5 : 1),
      ctl: { x: 0, y: 0, held: {}, press: {}, buf: {} }, cnt: null, past: [], usedSide: 0, airDodge: 0, noLedge: 0, by: null, byT: 0, score: 0, falls: 0, dealt: 0, best: 0, ai: {},
      slow: 0, root: 0, fast: 0, frozen: 0, ghost: 0, boost: 0, burn: 0, held: null, holder: null, drop: 0, jab: 0,
    };
  }
  get(id) { return this.f.find((f) => f.id === id); }
  foe(a, b) { return a !== b && !(a && b && a.team >= 0 && a.team === b.team); }

  // ---------------------------------------------------------------- input
  /** inp: { x, y, h: 'aps…' held letters, n: [press counts in BTNS order] } from a phone or the keyboard. */
  setInput(id, inp) {
    const f = this.get(id);
    if (!f || !inp || f.cpu) return;
    f.ctl.x = clamp(Number(inp.x) || 0, -1, 1); f.ctl.y = clamp(Number(inp.y) || 0, -1, 1);
    const h = String(inp.h || ''), n = Array.isArray(inp.n) ? inp.n : [];
    BTNS.forEach((b, i) => {
      f.ctl.held[b] = h.includes(b);
      // Presses are counted, so a quick tap between two updates still lands.
      if (f.cnt && n[i] > f.cnt[i]) f.ctl.buf[b] = 7;
    });
    f.cnt = BTNS.map((_, i) => n[i] || 0);
  }
  press(f, b) { f.ctl.buf[b] = 7; }
  take(f, b) { if (f.ctl.buf[b] > 0) { f.ctl.buf[b] = 0; return true; } return false; }

  // ---------------------------------------------------------------- one step
  step() {
    this.t++;
    this.stepPlats();
    if (this.opts.hazards !== false || !this.stage.hazard) this.stage.tick?.(this);
    for (const f of this.f) this.stepFighter(f);
    this.pushApart();
    for (const f of this.f) this.doHits(f);
    this.stepShots();
    if (this.opts.items) this.stepItems();
    this.checkOver();
  }

  stepPlats() {
    for (const p of this.plats) {
      const ox = p.x, oy = p.y;
      if (p.mv) { const a = Math.sin((this.t / p.mv.per) * 2 * Math.PI); p.x = p.bx + p.mv.ax * a; p.y = p.by + p.mv.ay * a; }
      if (p.orb) { const a = (this.t / p.orb.per + p.orb.ph) * 2 * Math.PI; p.x = p.bx + Math.cos(a) * p.orb.rx; p.y = p.by + Math.sin(a) * p.orb.ry; }
      if (p.sink) { const on = this.f?.some((f) => f.gnd === p); p.dip += ((on ? 26 : 0) - p.dip) * 0.05; }
      if (p.bob) p.y = p.by + Math.sin(this.t / 48 + p.bx) * p.bob + p.dip;
      p.vx = p.x - ox; p.vy = p.y - oy;
    }
    for (const p of this.temps) { p.life--; const v = p.vx0 || 0; p.x += v; p.vx = v; p.vy = 0; }
    this.temps = this.temps.filter((p) => p.life > 0);
  }
  addPlat(p) { this.temps.push({ ...p, vx0: p.vx || 0, vx: 0, vy: 0, temp: 1 }); }
  pend() {
    const q = this.stage.pend, a = (this.t / q.per) * 2 * Math.PI, th = Math.sin(a) * q.amp;
    return { x: q.x + Math.sin(th) * q.len, y: q.y + Math.cos(th) * q.len, v: Math.cos(a) * q.amp * (2 * Math.PI / q.per), th };
  }
  surfaces() { return [...this.stage.solids.map((s) => ({ x: s.x + s.w / 2, y: s.y, w: s.w, solid: s, vx: 0, vy: 0 })), ...this.plats, ...this.temps]; }

  set(f, st) { f.st = st; f.t = 0; }
  startMove(f, key, turn = true) {
    const m = f.c.all[key];
    if (!m) return false;
    if (turn && Math.abs(f.ctl.x) > 0.4 && key !== 'bair' && !f.c.normals[key]?.air) { if (f.gnd || ['n', 's'].includes(key)) f.face = Math.sign(f.ctl.x); }
    f.mv = key; f.hit = {}; f.chg = 0; f.stomp = 0; f.dirv = null; f.charging = false; f.missed = 1;
    this.set(f, 'move');
    if (key === 'flip') { f.flip = 0; f.inv = Math.max(f.inv, 34); this.ev('flip', f.x, f.y - f.h / 2, f.id); }
    return true;
  }

  stepFighter(f) {
    const c = f.c, k = f.ctl;
    if (f.st === 'out') return;
    for (const b of BTNS) if (k.buf[b] > 0) k.buf[b]--;
    if (f.cpu || f.dummy) think(this, f);
    if (f.hp > 0) { f.hp--; return; }                                   // the little freeze when a hit lands
    if (f.frozen > 0) { f.frozen--; if (f.st !== 'hurt') return; }
    for (const q of ['inv', 'slow', 'root', 'fast', 'ghost', 'burn', 'noLedge', 'drop', 'byT']) if (f[q] > 0) f[q]--;
    if (f.burn > 0 && f.burn % 20 === 0) f.wob += 0.5;
    if (f.guard < GUARD_MAX && f.st !== 'guard') f.guard = Math.min(GUARD_MAX, f.guard + 0.12);
    if (this.t % 6 === 0) { f.past.push([f.x, f.y]); if (f.past.length > 20) f.past.shift(); }
    if (f.slow > 0 && this.t % 2 && f.st !== 'hurt') return;            // slowed: every other step
    this.stepState(f);
    if (f.fast > 0 && this.t % 3 === 0 && f.st !== 'hurt') this.stepState(f);
    void c;
  }

  stepState(f) {
    const c = f.c, k = f.ctl, x = Math.abs(k.x) > 0.25 ? k.x : 0;
    f.t++;
    if (f.jab > 0) f.jab--;
    switch (f.st) {
      case 'idle': case 'run': {
        if (this.actions(f)) break;
        if (f.root > 0) { f.vx *= 0.6; break; }
        const max = c.run * (Math.abs(x) > 0.7 ? 1 : 0.55), slick = this.stage.ice && f.gnd?.solid;
        if (x) { f.face = Math.sign(x); f.vx += clamp(Math.sign(x) * max - f.vx, slick ? -0.4 : -1.5, slick ? 0.4 : 1.5); if (f.st !== 'run') f.st = 'run'; }
        else { f.vx *= slick ? 0.975 : 0.76; if (f.st !== 'idle') { f.st = 'idle'; f.t = 0; } }
        if (k.y > 0.75 && f.gnd && !f.gnd.solid && !f.gnd.hang) { f.drop = 12; f.gnd = null; f.y += 4; this.set(f, 'air'); }
        break;
      }
      case 'squat':
        if (f.t >= 4) { const hop = !k.held.j && !f.cpu; f.vy = -c.jump * (hop ? 0.72 : 1); f.vx = clamp(f.vx + x * 2, -c.air * 1.35, c.air * 1.35); f.gnd = null; this.set(f, 'air'); this.ev('jump', f.x, f.y); }
        break;
      case 'air':
        this.drift(f, 1);
        this.actions(f);
        break;
      case 'fall':                                                       // spent after an up special: drift only
        this.drift(f, 0.75);
        break;
      case 'move': this.stepMove(f); break;
      case 'land': f.vx *= 0.75; if (f.t >= f.stun) this.set(f, 'idle'); break;
      case 'guard':
        f.vx *= 0.8; f.guard -= 0.14;
        if (f.guard <= 0) { this.breakGuard(f); break; }
        if (Math.abs(k.x) > 0.75 && f.t > 5) { f.dir = Math.sign(k.x); this.set(f, 'roll'); break; }
        if (k.y > 0.75 && f.t > 5) { this.set(f, 'side'); break; }
        if (this.take(f, 'a') || this.take(f, 'c')) { this.set(f, 'grab'); break; }
        if (this.take(f, 'j')) { this.set(f, 'squat'); break; }
        if (!k.held.g && f.t > 6) this.set(f, 'idle');
        break;
      case 'roll': f.vx = f.dir * (f.t < 18 ? 9.2 : 2); f.inv = f.t > 2 && f.t < 17 ? 2 : f.inv; if (f.t > 24) { f.face = -f.dir; this.set(f, 'idle'); } break;
      case 'side': f.vx *= 0.7; if (f.t > 2 && f.t < 18) f.inv = 2; if (f.t > 24) this.set(f, 'idle'); break;
      case 'dodge':
        if (f.t < 20) { f.inv = Math.max(f.inv, 2); f.vx = f.dirv[0] * (11 - f.t * 0.5); f.vy = f.dirv[1] * (11 - f.t * 0.5); } else this.drift(f, 0.5);
        if (f.t > 32) this.set(f, 'air');
        break;
      case 'grab':
        f.vx *= 0.85;
        if (f.t >= 7 && f.t <= 11) this.tryGrab(f);
        if (f.t > 32) this.set(f, 'idle');
        break;
      case 'hold': this.stepHold(f); break;
      case 'held': if (!f.holder || f.holder.st !== 'hold') { f.holder = null; this.set(f, 'air'); } break;
      case 'hurt':
        f.vx *= 0.988; f.stun--;
        if (f.stun <= 0) this.set(f, f.gnd ? 'idle' : 'air');
        break;
      case 'dizzy': f.vx *= 0.8; f.stun -= 1 + (k.buf.a === 6 || k.buf.j === 6 ? 6 : 0); if (f.stun <= 0) { f.guard = GUARD_MAX * 0.6; this.set(f, 'idle'); } break;
      case 'ledge': this.stepLedge(f); return;
      case 'back': {                                                     // riding a coaster back in after a KO
        f.x = f.bx; f.y = -430 + Math.min(1, f.t / 40) * 130; f.vx = 0; f.vy = 0; f.gnd = null; f.inv = 100;
        if (f.t > 40 && (f.t > 210 || Math.abs(k.x) > 0.5 || k.y > 0.5 || BTNS.some((b) => k.buf[b] > 0) || (f.cpu && f.t > 55) || f.dummy)) { this.set(f, 'air'); f.jumps = c.jumps; }
        return;
      }
      default: break;
    }
    this.move(f);
  }

  drift(f, k) {
    const c = f.c, x = Math.abs(f.ctl.x) > 0.2 ? f.ctl.x : 0, max = c.air * k;
    if (x) { if (Math.abs(f.vx) < max || Math.sign(x) !== Math.sign(f.vx)) f.vx += x * 0.42; else f.vx *= 0.985; } else f.vx *= 0.975;
    if (f.ctl.y > 0.7 && f.vy > 0) f.vy = Math.min(c.fall * 1.45, f.vy + 1.1);   // hold down to drop faster
  }

  /** Whatever the buttons say to start. Returns true if something started. */
  actions(f) {
    const k = f.ctl, c = f.c, x = k.x, y = k.y, ax = Math.abs(x), ay = Math.abs(y);
    if (f.flip >= 100 && this.take(f, 'f')) return this.startMove(f, 'flip');
    if (this.take(f, 's')) {
      const key = y < -0.5 && ay >= ax * 0.8 ? 'u' : y > 0.5 && ay >= ax ? 'd' : ax > 0.45 ? 's' : 'n';
      const m = c.all[key];
      if (!f.gnd && m.once && f['used' + key]) return false;
      if (m.once) f['used' + key] = 1;
      if (key === 'u') { f.gnd = null; }
      return this.startMove(f, key);
    }
    if (f.gnd) {
      if (this.take(f, 'p')) return this.startMove(f, y < -0.5 ? 'pu' : y > 0.5 ? 'pd' : 'ps');
      if (this.take(f, 'c')) { this.set(f, 'grab'); return true; }
      if (this.take(f, 'a')) {
        if (y < -0.5 && ay > ax * 0.8) return this.startMove(f, 'up');
        if (y > 0.5 && ay > ax * 0.8) return this.startMove(f, 'down');
        if (ax > 0.4) return this.startMove(f, f.st === 'run' && f.t > 9 && Math.abs(f.vx) > c.run * 0.8 ? 'dash' : 'side');
        return this.startMove(f, 'jab');
      }
      if (this.take(f, 'j')) { this.set(f, 'squat'); return true; }
      if (k.held.g) { this.set(f, 'guard'); f.vx *= 0.5; return true; }
      return false;
    }
    if (this.take(f, 'a') || this.take(f, 'p')) {
      if (ay > ax && y < -0.4) return this.startMove(f, 'uair', false);
      if (ay > ax && y > 0.4) return this.startMove(f, 'dair', false);
      if (ax > 0.35) return this.startMove(f, Math.sign(x) === f.face ? 'fair' : 'bair', false);
      return this.startMove(f, 'nair', false);
    }
    if (this.take(f, 'j') && f.jumps > 0) {
      f.jumps--; f.vy = -c.dj; f.vx = clamp(f.vx * 0.5 + x * c.air * 0.8, -c.air * 1.2, c.air * 1.2); if (ax > 0.4) f.face = Math.sign(x); f.t = 0; f.dj = 1; this.ev('jump2', f.x, f.y); return true;
    }
    if (this.take(f, 'g') && !f.airDodge) {
      const m = Math.hypot(x, y); f.airDodge = 1; f.dirv = m > 0.35 ? [x / m, y / m] : [0, 0]; this.set(f, 'dodge'); this.ev('dodge', f.x, f.y - f.h / 2); return true;
    }
    return false;
  }

  stepMove(f) {
    const m = f.c.all[f.mv], k = f.ctl, key = f.mv, power = key === 'ps' || key === 'pu' || key === 'pd';
    // Power attacks and a few specials hold their wind-up while the button is down.
    const btn = power ? 'p' : m.hold ? 's' : '', maxHold = power ? 50 : m.hold || 0, at = power ? Math.max(3, m.a - 6) : m.a - 1;
    if (btn && f.t === at && k.held[btn] && f.chg < maxHold) { f.t--; f.chg++; f.charging = true; f.vx *= 0.8; if (f.chg % 12 === 0) this.ev('charge', f.x, f.y - f.h / 2, f.chg / maxHold); if (!f.gnd) this.drift(f, 0.6); return; }
    f.charging = false;
    m.on?.[f.t]?.(f, this);
    m.tick?.(f, this, f.t);
    if (f.st !== 'move') return;
    if (f.gnd && !m.tick && !m.on) f.vx *= key === 'dash' ? 0.965 : 0.8; else if (!f.gnd && !m.tick) this.drift(f, 0.85); else if (f.gnd) f.vx *= 0.94;
    if (key === 'dash' && f.t === 2) f.vx = f.face * f.c.run * 1.25;
    if (key === 'ps' && f.t === m.a) f.vx = f.face * 4;
    if (f.t === m.a) this.ev('swing', f.x + f.face * (m.hits[0]?.x || 30), f.y - (m.hits[0]?.h || 40), power || m.big ? 2 : 1);
    if (m.jumpOut && f.t > m.jumpOut && this.take(f, 'j')) { f.gnd = null; f.vy = -f.c.jump * 0.85; this.set(f, 'air'); return; }
    if (m.stopA && f.t > 12 && this.take(f, 'a')) { f.vx *= 0.2; this.set(f, f.gnd ? 'idle' : 'air'); return; }
    if ((key === 'jab' || key === 'jab2') && f.t > m.a + m.act && this.take(f, 'a')) { this.startMove(f, key === 'jab' ? 'jab2' : 'jab3'); return; }
    if (f.t >= m.dur) this.set(f, f.gnd ? 'idle' : m.helpless ? 'fall' : 'air');
  }

  move(f) {
    const c = f.c;
    if (f.gnd) {
      // Carried along by whatever we're standing on.
      f.x += f.gnd.vx || 0;
      const p = f.gnd;
      f.x += f.vx;
      const gone = p.temp && !this.temps.includes(p);
      if (gone || Math.abs(f.x - p.x) > p.w / 2 + 6) {
        // Guarding or attacking never slides you off an edge by accident.
        if (!gone && ['guard', 'side', 'land', 'grab', 'hold'].includes(f.st)) { f.x = clamp(f.x, p.x - p.w / 2, p.x + p.w / 2); f.vx = 0; f.y = p.y; } else { f.gnd = null; if (FREE.has(f.st) || f.st === 'roll') this.set(f, 'air'); }
      } else { f.y = p.y; }
      if (f.gnd) { const pad = this.stage.pads?.find((q) => f.gnd.solid && Math.abs(f.x - q.x) < q.w / 2 && FREE.has(f.st)); if (pad) { f.vy = -pad.up; f.gnd = null; f.jumps = c.jumps; this.set(f, 'air'); this.ev('boing', f.x, f.y); } }
      this.walls(f);
    } else {
      const lift = f.st === 'dodge' && f.t < 20;
      if (!lift) f.vy = Math.min(f.vy + c.grav * (f.st === 'hurt' ? 0.92 : 1), f.st === 'hurt' ? 26 : Math.max(c.fall, Math.min(f.vy, c.fall * 1.45)));
      const oy = f.y;
      f.x += f.vx; f.y += f.vy;
      if (f.vy >= 0) {
        for (const p of this.surfaces()) {
          if (!p.solid && f.drop > 0) continue;
          if (p.o === f.id && f.st === 'move' && f.t < 14) continue;
          if (Math.abs(f.x - p.x) > p.w / 2 + 4) continue;
          if (oy <= p.y + 6 + Math.max(0, -(p.vy || 0)) && f.y >= p.y) { this.landOn(f, p); break; }
        }
      }
      if (!f.gnd) { this.walls(f); if (f.vy >= 0) this.tryLedge(f); }
    }
    if (Math.abs(f.x) > BLAST.x || f.y > BLAST.bottom || (f.y < BLAST.top && f.st === 'hurt') || f.y < BLAST.top - 500) this.ko(f);
  }

  walls(f) {
    for (const s of this.stage.solids) {
      if (f.y > s.y + 5 && f.y - f.h * 0.6 < s.y + s.h) {
        const l = s.x - f.w * 0.7, r = s.x + s.w + f.w * 0.7;
        if (f.x > l && f.x < r) {
          if (f.gnd && f.gnd.solid === s) continue;
          if (f.y - f.h * 0.6 > s.y + s.h - 26 && f.vy < 0) { f.y = s.y + s.h + f.h * 0.6; f.vy = 1; continue; }
          const left = f.x - l < r - f.x;
          f.x = left ? l : r;
          if (f.st === 'hurt' && Math.abs(f.vx) > 9) { f.vx *= -0.6; this.ev('thud', f.x, f.y - f.h / 2); } else f.vx = 0;
        }
      }
    }
  }

  landOn(f, p) {
    f.y = p.y; f.gnd = p; f.jumps = f.c.jumps; f.airDodge = 0; f.usedn = f.useds = f.usedu = f.usedd = 0; f.dj = 0;
    const v = f.vy; f.vy = 0;
    if (f.st === 'hurt') {
      if (v > 9 && f.stun > 12) { f.vy = -v * 0.5; f.vx *= 0.8; f.gnd = null; f.stun = Math.max(8, f.stun - 10); this.ev('thud', f.x, f.y); return; }
      f.stun = Math.min(f.stun, 14); return;
    }
    if (f.st === 'move') {
      const m = f.c.all[f.mv];
      if (/air$/.test(f.mv)) { f.stun = Math.round(4 + m.dur * 0.16); this.set(f, 'land'); } else if (f.stomp || (m.helpless && f.t > m.a + 10)) { f.stun = 16; this.set(f, 'land'); if (f.stomp) this.ev('quake', f.x, f.y); }
    } else if (f.st === 'fall') { f.stun = 14; this.set(f, 'land'); } else if (f.st === 'dodge') { f.stun = 9; this.set(f, 'land'); } else if (f.st === 'air') this.set(f, 'idle');
    if (v > 6) this.ev('land', f.x, f.y);
  }

  // ---------------------------------------------------------------- hanging on an edge
  tryLedge(f) {
    if (f.noLedge > 0 || !(f.st === 'air' || f.st === 'fall' || (f.st === 'move' && f.c.all[f.mv].helpless && f.t > f.c.all[f.mv].a + 8)) || f.ctl.y > 0.6) return;
    const edges = [...this.stage.solids.filter((s) => s.h > 100 || s.k === 'motor' || s.k === 'paper').map((s) => ({ l: s.x, r: s.x + s.w, y: s.y, p: null })), ...this.plats.filter((p) => p.hang).map((p) => ({ l: p.x - p.w / 2, r: p.x + p.w / 2, y: p.y, p }))];
    for (const e of edges) for (const side of [-1, 1]) {
      const ex = side < 0 ? e.l : e.r, dx = (f.x - ex) * side, top = f.y - f.h * 0.8 - e.y;
      if (dx < -8 || dx > 44 || top < -46 || top > 42) continue;
      if (this.f.some((o) => o !== f && o.st === 'ledge' && o.edge.side === side && Math.abs(o.edge.x - ex) < 10)) continue;
      f.edge = { side, x: ex, y: e.y, p: e.p }; f.face = -side; f.vx = f.vy = 0; f.jumps = f.c.jumps; f.airDodge = 0; f.usedn = f.useds = f.usedu = f.usedd = 0;
      f.inv = Math.max(f.inv, f.hung ? 0 : 34); f.hung = 1; this.set(f, 'ledge'); this.ev('grabedge', ex, e.y);
      return;
    }
  }
  stepLedge(f) {
    const e = f.edge, k = f.ctl;
    if (e.p) { e.x = e.p.x + (e.side * e.p.w) / 2; e.y = e.p.y; }
    f.x = e.x + e.side * f.w * 0.75; f.y = e.y + f.h * 0.86; f.gnd = null;
    if (f.t < 8) return;
    const up = () => { f.x = e.x - e.side * 26; f.y = e.y; f.gnd = this.surfaces().find((p) => (e.p ? p === e.p : p.solid && Math.abs(p.y - e.y) < 1 && Math.abs(f.x - p.x) <= p.w / 2)) || null; f.vx = f.vy = 0; f.hung = 0; };
    if (this.take(f, 'j')) { f.y = e.y + 6; f.x = e.x + e.side * 8; f.vy = -f.c.jump * 1.02; f.noLedge = 24; this.set(f, 'air'); this.ev('jump', f.x, f.y); return; }
    if (this.take(f, 'a') || this.take(f, 'p')) { up(); f.inv = Math.max(f.inv, 14); this.startMove(f, 'climb', false); return; }
    if (this.take(f, 'g')) { up(); f.dir = -e.side; this.set(f, 'roll'); return; }
    if (k.y < -0.5 || k.x * -e.side > 0.6) { up(); f.inv = Math.max(f.inv, 12); f.stun = 10; this.set(f, 'land'); return; }
    if (k.y > 0.6 || k.x * e.side > 0.7 || f.t > 260) { f.noLedge = 34; this.set(f, 'air'); }
  }

  // ---------------------------------------------------------------- grabs and throws
  tryGrab(f) {
    const reach = 58 * f.size * (f.c.grabR || 1);
    for (const o of this.f) {
      if (!this.foe(f, o) || o.inv > 0 || ['out', 'back', 'held', 'ledge'].includes(o.st)) continue;
      const dx = (o.x - f.x) * f.face;
      if (dx < -10 || dx > reach + o.w * 0.5 || Math.abs(o.y - f.y) > 60) continue;
      f.held = o; o.holder = f; o.vx = o.vy = 0; o.gnd = null; this.set(o, 'held'); this.set(f, 'hold'); this.ev('grab', o.x, o.y - o.h / 2);
      return;
    }
  }
  stepHold(f) {
    const o = f.held, k = f.ctl;
    f.vx *= 0.7;
    if (!o || o.st !== 'held') { f.held = null; this.set(f, 'idle'); return; }
    o.x = f.x + f.face * (f.w + o.w * 0.7); o.y = f.y - 8; o.face = -f.face;
    if (f.t < 6) return;
    const thr = (dx, ang, dmg, b, g, turn) => {
      f.held = null; o.holder = null; if (turn) f.face *= -1;
      const kk = f.c.grabR ? 1.2 : 1;
      f.mv = 'throw'; f.throwDir = ang === 90 ? 'u' : ang > 180 ? 'd' : 's'; this.set(f, 'land'); f.stun = 16;
      this.hurt(o, f, { dmg: dmg * kk, ang, b: b * kk, g: g * kk, dir: dx, thrown: 1 });
    };
    if (k.x * f.face > 0.5) return thr(f.face, 38, 9, 7, 8);
    if (k.x * f.face < -0.5) return thr(-f.face, 42, 10, 7, 9, true);
    if (k.y < -0.5) return thr(f.face, 90, 8, 8, 7);
    if (k.y > 0.5) return thr(f.face, 68, 7, 7, 4);
    if (this.take(f, 'a')) { o.wob += 1.4; f.pum = 8; this.meter(f, 1); this.ev('hit', o.x, o.y - o.h / 2, 2, 0); }
    if (f.t > 70 + o.wob * 0.5) { f.held = null; o.holder = null; o.vx = f.face * 6; o.vy = -5; this.set(o, 'air'); f.vx = -f.face * 5; this.set(f, 'idle'); }
  }
  breakGuard(f) { f.guard = 0; f.vy = -9; f.gnd = null; f.stun = 170; this.set(f, 'dizzy'); this.ev('break', f.x, f.y - f.h / 2); }

  pushApart() {
    for (const a of this.f) for (const b of this.f) {
      if (a.i >= b.i || !a.gnd || !b.gnd || a.gnd !== b.gnd || ['roll', 'held', 'hold'].includes(a.st) || ['roll', 'held', 'hold'].includes(b.st)) continue;
      const d = b.x - a.x, need = (a.w + b.w) * 0.72;
      if (Math.abs(d) < need) { const p = (d >= 0 ? 1 : -1) * Math.min(1.4, (need - Math.abs(d)) * 0.12); a.x -= p; b.x += p; }
    }
  }

  // ---------------------------------------------------------------- hits
  meter(f, n) { if (f && !this.opts.noFlip) { const was = f.flip; f.flip = Math.min(100, f.flip + n); if (was < 100 && f.flip >= 100) this.ev('ready', f.x, f.y - f.h, f.id); } }

  doHits(f) {
    if (f.st !== 'move' || f.hp > 0) return;
    const m = f.c.all[f.mv];
    for (let i = 0; i < m.hits.length; i++) {
      const h = m.hits[i];
      if (f.t < h.t0 || f.t > h.t1) continue;
      const hx = f.x + f.face * h.x * f.size, hy = f.y - h.h * f.size, r = h.r * f.size;
      const grp = h.grp || `h${i}`;
      const key = f.mv === 'ps' || f.mv === 'pu' || f.mv === 'pd';
      let pow = key ? 1 + (f.chg / 50) * 0.38 : 1;
      if (h.scale) pow *= h.scale(f);
      for (const o of this.f) {
        const hk = `${o.id}|${grp}`;
        if (!this.foe(f, o) || f.hit[hk] || !this.touch(o, hx, hy, r)) continue;
        f.hit[hk] = 1;
        const spin = Math.abs(h.x) < 12 && h.ang !== 90 && f.mv !== 'bair';   // all-round moves send people away from you
        const res = this.hurt(o, f, { ...h, dmg: h.dmg * pow, dir: spin ? Math.sign(o.x - f.x) || f.face : f.face, x: hx, y: hy, melee: 1 });
        if (res) {
          f.missed = 0;
          if (h.recoil) { f.vx = -f.face * 5; f.vy = -9; this.set(f, 'air'); return; }
          if (m.bounceUp) { f.vy = -12; this.set(f, 'air'); return; }
        }
        if (f.st !== 'move') return;
      }
      // Shots and gadgets that can be knocked away or set off.
      for (const s of this.shots) if (s.popable && s.o !== f.id && Math.hypot(s.x - hx, s.y - hy) < r + s.r) this.boom(s);
        else if (s.k === 'wall' && !f.hit['s' + s.n] && Math.hypot(s.x - hx, s.y - hy) < r + s.r) { f.hit['s' + s.n] = 1; s.o = f.id; s.stick = 0; s.blocks = 0; s.vx = f.face * 9; s.vy = -5; s.g = 0.5; s.arm = 0; s.spin = 1; s.life = 90; this.ev('thud', s.x, s.y); }
    }
  }
  touch(o, x, y, r, ry = r) {
    if (['out', 'back'].includes(o.st) || (o.st === 'held')) return false;
    // A fighter is a capsule: closest point on the middle line, plus its own width.
    const cy = clamp(y, o.y - o.h + o.w * 0.8, o.y - o.w * 0.6), dx = (x - o.x) / (r + o.w * 0.85), dy = (y - cy) / (ry + o.w * 0.85);
    return dx * dx + dy * dy < 1;
  }

  /** Land a hit. h: { dmg, ang, b, g|gr, dir, x, y }. Returns 1 if it connected (0: dodged, guarded or countered). */
  hurt(o, by, h) {
    if (o.inv > 0 && !h.thrown) return 0;
    const m = o.st === 'move' ? o.c.all[o.mv] : null, g = h.g ?? h.gr ?? 0, dir = h.dir || 1;
    let dmg = h.dmg;
    if (by?.boost && by !== o) { dmg *= by.boost; by.boost = 0; by.loaded = 0; }
    if (m?.counter && o.t >= m.counter[0] && o.t <= m.counter[1] && by && by !== o) {
      o.inv = 24; this.ev('counter', o.x, o.y - o.h / 2); o.hp = 8; this.set(o, 'air');
      if (h.melee) this.hurt(by, o, { dmg: Math.max(8, dmg * m.counter[2]), ang: 42, b: 8, g: 10, dir: Math.sign(by.x - o.x) || o.face, x: by.x, y: by.y - by.h / 2 });
      return 0;
    }
    if (o.st === 'guard' && !h.unblock && !h.thrown) {
      o.guard -= dmg * 1.15 + 1; o.vx = dir * (2 + dmg * 0.3); this.ev('block', o.x, o.y - o.h / 2, dmg); this.meter(o, dmg * 0.25);
      if (by) by.hp = Math.min(6, 2 + dmg * 0.2); o.hp = 2;
      if (o.guard <= 0) this.breakGuard(o);
      return 0;
    }
    if (o.held) { const q = o.held; o.held = null; q.holder = null; this.set(q, 'air'); }
    if (o.holder && !h.thrown) { o.holder.held = null; o.holder = null; }
    o.wob = Math.min(999, o.wob + dmg);
    if (by && by !== o) { by.dealt += dmg; this.meter(by, dmg * 0.62); o.by = by.id; o.byT = 420; }
    this.meter(o, dmg * 0.42);
    if (h.burn) o.burn = 70;
    if (h.slow) o.slow = Math.max(o.slow, h.slow);
    if (h.root) { o.root = Math.max(o.root, h.root); o.vx = 0; }
    const pause = Math.round(h.pause ?? Math.min(13, 2.5 + dmg * 0.4));
    if (h.melee && by) by.hp = pause;
    o.hp = pause;
    const armored = (m?.armor && o.t >= m.armor[0] && o.t <= m.armor[1] && dmg < 14) || (m?.armorHold && o.charging && dmg < 9) || (o.size > 1 && dmg < 9);
    const pow = h.b + g * (o.wob / 100) * (0.55 + dmg / 22);
    this.ev('hit', h.x ?? o.x, h.y ?? o.y - o.h / 2, dmg, pow, by?.char || '');
    if (armored || (h.b === 0 && g === 0)) return 1;
    // Launched. Heavier fighters go less far; holding the stick bends the path a little.
    const v = pow * (205 / (105 + o.weight));
    let a = h.ang * RAD;
    const bend = clamp(o.ctl.x * dir * 0.12 * Math.sin(a) - o.ctl.y * 0.1 * Math.cos(a), -0.24, 0.24);
    a = h.ang > 200 ? a : a - bend * -1;
    o.vx = Math.cos(a) * v * dir; o.vy = -Math.sin(a) * v;
    if (o.gnd && o.vy > 0) o.vy = -o.vy * 0.75;                          // spiked into the floor: bounce
    if (o.vy < -1 || !o.gnd) o.gnd = null;
    o.stun = Math.round((h.soft ? 3 : 6) + v * 1.45); o.launch = v; o.face = -dir;
    this.set(o, 'hurt');
    if (v > 24) this.ev('launch', o.x, o.y - o.h / 2, v, Math.atan2(o.vy, o.vx));
    return 1;
  }
  /** One instant all-round hit from a fighter. */
  burst(f, h) { const x = f.x + f.face * h.x, y = f.y - h.h; for (const o of this.f) if (this.foe(f, o) && this.touch(o, x, y, h.r, h.ry)) this.hurt(o, f, { ...h, x: o.x, y: o.y - o.h / 2, dir: Math.sign(o.x - f.x) || 1 }); }
  /** A hazard rectangle that belongs to the map. */
  zone(x, y, w, h, hit) {
    for (const o of this.f) {
      if (['out', 'back'].includes(o.st) || o.inv > 0 || o.x + o.w < x || o.x - o.w > x + w || o.y < y || o.y - o.h > y + h) continue;
      const k = `${hit.key || 'z'}|${o.id}`;
      if (this.t - (this.zoneHits[k] ?? -99) < 45) continue;
      this.zoneHits[k] = this.t;
      this.hurt(o, null, { ...hit, dir: hit.dir || Math.sign(o.x - (x + w / 2)) || 1 });
    }
  }
  pull(f, range, k) {
    for (const o of this.f) {
      if (!this.foe(f, o) || o.inv > 0 || ['out', 'back', 'ledge', 'held'].includes(o.st)) continue;
      const dx = f.x - o.x, dy = f.y - f.h / 2 - (o.y - o.h / 2), d = Math.hypot(dx, dy);
      if (d > range || d < 12) continue;
      o.vx = clamp(o.vx + (dx / d) * k, -13, 13);
      if (o.gnd) o.x += (dx / d) * k * 1.6; else o.vy = clamp(o.vy + (dy / d) * k * 0.9, -13, 13);
    }
  }

  // ---------------------------------------------------------------- shots, traps and gadgets
  limit(f, k, n) { const mine = this.shots.filter((s) => s.o === f.id && s.k === k); while (mine.length >= n) { const s = mine.shift(); s.dead = 1; this.ev('fizzle', s.x, s.y); } }
  shoot(f, o) {
    const dir = o.dirw || f.face;
    const s = { n: this.nextShot++, o: f.id, char: f.char, pal: f.pal, team: f.team, t: 0, hit: {}, face: dir, ...o };
    s.x = o.wx ?? f.x + (o.abs ? Math.sign(o.vx || f.face) : f.face) * (o.x || 0); s.y = o.wy ?? f.y - (o.h || 0) * f.size;
    s.vx = o.abs || o.wx !== undefined && !o.dirw && !o.keepv && Math.abs(o.vx) < 8 ? o.vx : o.vx * dir;
    s.dir = Math.sign(s.vx) || dir; s.num = o.n || 0; s.n = this.nextShot - 1;
    this.shots.push(s);
    this.ev('shoot', s.x, s.y, s.k);
    return s;
  }
  boom(s) {
    if (s.dead) return; s.dead = 1;
    const by = this.get(s.o), r = s.blast || s.r * 1.7;
    this.ev('burst', s.x, s.y, r);
    for (const o of this.f) if (this.foe(by, o) && this.touch(o, s.x, s.y, r)) this.hurt(o, by, { dmg: s.dmg, ang: s.ang, b: s.b, g: s.gr, dir: Math.sign(o.x - s.x) || 1, x: s.x, y: s.y });
  }
  stepShots() {
    const solids = this.stage.solids;
    for (const s of this.shots) {
      if (s.dead) continue;
      s.t++; s.life--;
      const by = this.get(s.o);
      if (s.orbit) { if (!by || by.st === 'out') { s.dead = 1; continue; } const a = s.orbit + s.t * 0.09; s.x = by.x + Math.cos(a) * 72; s.y = by.y - by.h / 2 + Math.sin(a) * 46; }
      else if (!s.fixed) {
        s.tick?.(s, this);
        s.vy += s.g || 0; s.x += s.vx; s.y += s.vy;
        if (!s.thru) {
          for (const q of solids) {
            if (s.x < q.x - s.r || s.x > q.x + q.w + s.r || s.y + s.r < q.y || s.y - s.r > q.y + q.h) continue;
            const over = s.y - s.vy <= q.y - s.r + 8 || s.y < q.y;
            if (over && s.x > q.x - s.r * 0.5 && s.x < q.x + q.w + s.r * 0.5) {
              s.y = q.y - s.r;
              if (s.stick) { s.vx = 0; s.vy = 0; } else if (s.roll || s.floor) s.vy = 0; else if (s.bounce > 0) { s.bounce--; s.vy = -Math.abs(s.vy) * 0.82; if (s.zip) { s.vx *= s.zip; s.vy *= s.zip; s.dmg += 1; } this.ev('tick', s.x, s.y); } else this.endShot(s);
            } else if (s.bounce > 0) { s.bounce--; s.vx *= -1; s.dir *= -1; s.x += s.vx * 1.5; this.ev('tick', s.x, s.y); } else this.endShot(s);
          }
          if (s.stick && s.vy >= 0) for (const p of [...this.plats, ...this.temps]) if (Math.abs(s.x - p.x) < p.w / 2 && s.y + s.r >= p.y && s.y + s.r - s.vy <= p.y + 9) { s.y = p.y - s.r; s.vy = 0; s.x += p.vx || 0; }
          if (s.floor && !solids.some((q) => s.x > q.x && s.x < q.x + q.w && Math.abs(s.y + s.r - q.y) < 14)) s.dead = 1;
        }
      }
      if (s.dead) continue;
      if (Math.abs(s.x) > BLAST.x + 340 || s.y > BLAST.bottom + 100) { s.dead = 1; continue; }
      if (s.life <= 0) { if (s.boom || s.fuse) this.boom(s); else { s.dead = 1; this.ev('fizzle', s.x, s.y); } continue; }
      if (s.blocks) for (const q of this.shots) if (q !== s && !q.dead && !q.stick && !q.fixed && !q.orbit && this.foeShot(s, q) && Math.abs(q.x - s.x) < 22 + q.r && Math.abs(q.y - s.y) < 52 + q.r) this.endShot(q);
      if (s.arm && s.t < s.arm) continue;
      for (const o of this.f) {
        if (!this.foe(by, o) || o.id === s.o || !this.touch(o, s.x, s.y, s.r)) continue;
        if (s.hit[o.id] && (!s.rehit || s.t - s.hit[o.id] < s.rehit)) continue;
        const m = o.st === 'move' ? o.c.all[o.mv] : null;
        if (m?.reflect && o.t >= m.reflect[0] && o.t <= m.reflect[1] && !s.fixed && !s.stick) { s.o = o.id; s.team = o.team; s.vx *= -1.25; s.vy *= -0.6; s.dir *= -1; s.dmg *= 1.25; s.hit = {}; s.life = Math.max(s.life, 60); this.ev('counter', s.x, s.y); break; }
        if (o.inv > 0) continue;
        s.hit[o.id] = s.t;
        if (s.boom) { this.boom(s); break; }
        const dir = Math.abs(s.vx) > 0.5 ? Math.sign(s.vx) : s.dirw || Math.sign(o.x - s.x) || s.face;
        const ok = this.hurt(o, by, { dmg: s.dmg, ang: s.ang, b: s.b, g: s.gr, dir, x: s.x, y: s.y, burn: s.burn, slow: s.slow, root: s.root });
        if (ok && s.reel && by) { o.vx = (by.x + by.face * 50 - o.x) / 13; o.vy = -5; o.gnd = null; o.stun = 17; this.set(o, 'hurt'); }
        if (s.root) { s.dead = 1; break; }
        if (!s.pierce) { if (!s.slow) this.endShot(s); break; }
      }
    }
    this.shots = this.shots.filter((s) => !s.dead);
  }
  foeShot(a, b) { return a.o !== b.o && !(a.team >= 0 && a.team === b.team); }
  endShot(s) { if (s.dead) return; if (s.boom) { this.boom(s); return; } s.dead = 1; this.ev('fizzle', s.x, s.y); }

  // ---------------------------------------------------------------- snacks and surprises that drop in
  stepItems() {
    if (this.t % 560 === 300 && this.items.length < 3 && !this.over) {
      const k = ['cookie', 'token', 'popper', 'cookie', 'feather'][this.rnd(5)];
      this.items.push({ k, x: (this.rand() - 0.5) * 640, y: -480, vy: 0, t: 0, n: this.t });
    }
    for (const it of this.items) {
      it.t++;
      const p = this.surfaces().find((q) => Math.abs(q.x - it.x) < q.w / 2 && it.y + it.vy + 18 >= q.y && it.y + 18 <= q.y + 14);
      if (p) { it.y = p.y - 18; it.vy = 0; it.x += p.vx || 0; } else { it.vy = Math.min(3.6, it.vy + 0.12); it.y += it.vy; }
      if (it.t > 900 || it.y > BLAST.bottom) { it.dead = 1; continue; }
      for (const f of this.f) {
        if (it.dead || !this.touch(f, it.x, it.y, 20)) continue;
        it.dead = 1; this.ev('item', it.x, it.y, it.k);
        if (it.k === 'cookie') f.wob = Math.max(0, f.wob - 30);
        else if (it.k === 'token') this.meter(f, 35);
        else if (it.k === 'feather') { f.fast = 360; f.jumps = f.c.jumps + 1; }
        else { this.shots.push({ n: this.nextShot++, k: 'popper', o: f.id, team: f.team, char: f.char, pal: 0, face: f.face, dir: f.face, x: f.x + f.face * 40, y: f.y - 60, vx: f.face * 12, vy: -6, g: 0.45, r: 18, blast: 120, dmg: 18, ang: 60, b: 9, gr: 12, life: 70, boom: 1, fuse: 1, t: 0, hit: {} }); }
      }
    }
    this.items = this.items.filter((it) => !it.dead);
  }

  // ---------------------------------------------------------------- knocked off the table
  ko(f) {
    this.ev('ko', clamp(f.x, -BLAST.x, BLAST.x), clamp(f.y, BLAST.top, BLAST.bottom), f.id, f.byT > 0 ? f.by : '');
    if (f.held) { f.held.holder = null; this.set(f.held, 'air'); f.held = null; }
    if (f.holder) { f.holder.held = null; f.holder = null; }
    const by = f.byT > 0 ? this.get(f.by) : null;
    if (by && this.foe(by, f)) { by.score++; this.meter(by, 12); }
    f.falls++; f.by = null; f.byT = 0;
    if (this.opts.lives) f.lives--;
    Object.assign(f, { vx: 0, vy: 0, wob: 0, guard: GUARD_MAX, slow: 0, root: 0, fast: 0, frozen: 0, burn: 0, boost: 0, loaded: 0, stun: 0, hp: 0, gnd: null, hung: 0, usedn: 0, useds: 0, usedu: 0, usedd: 0, airDodge: 0, mv: '', chg: 0 });
    if (this.opts.lives && f.lives <= 0) { f.x = 0; f.y = -2000; this.set(f, 'out'); this.outOrder.push(f.id); return; }
    f.bx = (f.i - (this.f.length - 1) / 2) * 110; f.x = f.bx; f.y = -430; f.inv = 120; f.past = [];
    this.set(f, 'back');
  }
  timeLeft() { return this.opts.time ? Math.max(0, this.opts.time - this.t / 60) : 0; }
  sides() { return [...new Set(this.f.filter((f) => f.st !== 'out').map((f) => (f.team >= 0 ? `t${f.team}` : f.id)))]; }

  checkOver() {
    if (this.over) return;
    if (this.opts.training) return;
    const timeUp = this.opts.time && this.t >= this.opts.time * 60;
    const left = this.sides();
    if (!timeUp && !(this.opts.lives && left.length <= 1)) return;
    // Best first: still standing, then lives, then knockoffs minus falls, then the least wobble.
    const rank = (f) => [this.opts.lives ? (f.st === 'out' ? this.outOrder.indexOf(f.id) - 100 : f.lives) : f.score - f.falls, -f.wob];
    const order = [...this.f].sort((a, b) => { const x = rank(a), y = rank(b); return y[0] - x[0] || y[1] - x[1]; });
    const team = order[0].team;
    let winTeam = team;
    if (team >= 0) { const sum = (n) => this.f.filter((f) => f.team === n).reduce((v, f) => v + (this.opts.lives ? Math.max(0, f.lives) : f.score - f.falls), 0); winTeam = sum(0) === sum(1) ? team : sum(0) > sum(1) ? 0 : 1; }
    this.over = { winner: order[0].id, team: winTeam, order: order.map((f) => f.id), stats: Object.fromEntries(this.f.map((f) => [f.id, { kos: f.score, falls: f.falls, dealt: Math.round(f.dealt) }])) };
    this.overAt = this.t;
    this.ev('over', 0, 0);
  }
}
