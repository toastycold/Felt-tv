// Table Flip without a TV ("play nearby"): the hosting phone runs the fight and sends a small
// picture of it about 15 times a second; the other phones redraw it from that.
import { Fight } from './sim.js';
import { FIGHTERS } from './fighters.js';
const r1 = (v) => Math.round((v || 0) * 10) / 10;
const F = ['x', 'y', 'face', 'st', 't', 'mv', 'chg', 'charging', 'wob', 'lives', 'flip', 'guard', 'inv', 'ghost', 'frozen', 'slow', 'root', 'fast', 'burn', 'vx', 'vy', 'loaded', 'launch', 'dj', 'score', 'falls', 'hp'];
const S = ['k', 'x', 'y', 'vx', 'vy', 'r', 't', 'num', 'char', 'pal', 'o', 'dir', 'face', 'spin', 'spring'];
const pack = (o, keys) => keys.map((k) => { const v = o[k]; return typeof v === 'number' ? r1(v) : v === true ? 1 : v || 0; });
const unpack = (a, keys) => Object.fromEntries(keys.map((k, i) => [k, a[i]]));

export class Broadcaster {
  constructor(write) { this.write = write; this.log = []; this.seq = Date.now() % 1e8; this.last = 0; }
  note(ev) { if (ev[0] === 'swing') return; this.log.push([++this.seq, ...ev.map((v) => (typeof v === 'number' ? r1(v) : v))]); if (this.log.length > 40) this.log.shift(); }
  frame(b, round, now) {
    if (!b || now - this.last < 64) return; this.last = now;
    this.write({ j: JSON.stringify({ r: round, t: b.t, f: b.f.map((f) => [f.id, f.gnd ? 1 : 0, ...pack(f, F)]), s: b.shots.slice(0, 50).map((s) => pack(s, S)), p: b.plats.map((p) => [r1(p.x), r1(p.y)]), q: b.temps.map((p) => [p.k, r1(p.x), r1(p.y), p.w, p.life]), i: b.items.map((i) => [i.k, r1(i.x), r1(i.y), i.t]), e: this.log.slice(-24) }) });
  }
}
export class Mirror {
  constructor(on) { this.on = on; this.b = null; this.round = -1; this.seen = 0; }
  /** Start a new fight from the game's public state (names, fighters, map). */
  begin(round, opts) { this.round = round; this.b = new Fight(opts); this.b.step = () => {}; this.seen = 0; this.fresh = true; }
  apply(raw) {
    if (!raw?.j || !this.b) return; let n; try { n = JSON.parse(raw.j); } catch { return; }
    if (n.r !== this.round) return; const b = this.b; b.t = n.t; this.at = performance.now();
    for (const [id, gnd, ...rest] of n.f) { const f = b.f.find((q) => q.id === id); if (!f) continue; const v = unpack(rest, F), far = Math.abs(v.x - f.x) > 160 || Math.abs(v.y - f.y) > 160; f.tx = v.x; f.ty = v.y; if (!far) { delete v.x; delete v.y; } Object.assign(f, v, { gnd: gnd ? {} : null, mv: v.mv || '' }); if (f.st === 'move' && !FIGHTERS[f.char].all[f.mv]) f.st = 'idle'; }
    b.shots = n.s.map((a) => unpack(a, S)); b.temps = n.q.map(([k, x, y, w, life]) => ({ k, x, y, w, life })); b.items = n.i.map(([k, x, y, t]) => ({ k, x, y, t }));
    n.p.forEach(([x, y], i) => { if (b.plats[i]) Object.assign(b.plats[i], { x, y }); });
    if (this.fresh) { this.fresh = false; this.seen = Math.max(0, ...n.e.map((e) => e[0])); }
    for (const [q, ...ev] of n.e) if (q > this.seen) { this.seen = q; this.on(...ev); }
  }
  /** Glide between pictures. */
  tick() { const b = this.b; if (!b) return; b.t++; for (const f of b.f) { if (f.tx === undefined) continue; if (!f.hp) { f.tx += (f.vx || 0) * 0.8; f.ty += f.gnd ? 0 : (f.vy || 0) * 0.8; } f.x += (f.tx - f.x) * 0.35; f.y += (f.ty - f.y) * 0.35; if (!f.charging) f.t++; } for (const s of b.shots) { s.x += s.vx || 0; s.y += s.vy || 0; s.t++; } }
}
