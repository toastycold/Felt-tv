// Felt Karts: drawing a race onto a canvas. The track is a road laid across a green felt game
// table, with dice, chips and cards as scenery. Works for the live race and for a mirror of one.
import { W, H, HW } from './sim.js';
import { hasSprite, personId } from '../../js/people.js';

// ChatGPT art (art/): karts in the 8 colors, item boxes, oil, table props, felt.
const ART = {};
export function art(name) {
  if (!ART[name]) { const img = new Image(); img.src = new URL(`./art/${name}.webp`, import.meta.url).href; ART[name] = img; }
  const img = ART[name];
  return img.complete && img.naturalWidth ? img : null;
}
export const artUrl = (name) => new URL(`./art/${name}.webp`, import.meta.url).href;
const KART_ART = { '#e53935': 'kart-red', '#1e88e5': 'kart-blue', '#fdd835': 'kart-yellow', '#8e24aa': 'kart-purple', '#43a047': 'kart-green', '#fb8c00': 'kart-orange', '#00acc1': 'kart-teal', '#ec407a': 'kart-pink' };
const PROPS = ['die1', 'die2', 'die3', 'die4', 'die5', 'die6', 'chip-red', 'chip-blue', 'chip-black', 'chip-green', 'card-back', 'card-ace', 'meeple', 'chip-stack', 'felt', 'box', 'oil'];
const SPARKS = Array.from({ length: 10 }, (_, i) => `spark${i}`);   // a boost flame: grows (0-5), burns, fades (7-9)
PROPS.concat(Object.values(KART_ART), SPARKS).forEach(art);   // start loading right away

// Family faces, cut from the idle pose of each character sheet (192px cells).
const faces = {};
function face(person) {
  if (!person || !hasSprite(person)) return null;
  const id = personId(person);
  if (!faces[id]) { const img = new Image(); img.src = `people/${id}.webp`; faces[id] = img; }
  return faces[id].complete && faces[id].naturalWidth ? faces[id] : null;
}

// Same scenery every time a track is drawn.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function scenery(tr) {
  const r = rng(tr.N * 7919 + tr.path[0][0]);
  const out = [];
  const clear = (x, y, pad) => tr.path.every(([px, py]) => Math.hypot(px - x, py - y) > HW + pad);
  for (let n = 0; n < 140 && out.length < 16; n++) {
    const kind = ['die', 'chip', 'card', 'chip', 'die'][Math.floor(r() * 5)];
    const x = 40 + r() * (W - 80), y = 40 + r() * (H - 80);
    const size = kind === 'card' ? 30 : kind === 'die' ? 16 : 13;
    if (!clear(x, y, size + 20) || out.some((o) => Math.hypot(o.x - x, o.y - y) < size + o.size + 10)) continue;
    const n = 1 + Math.floor(r() * 6), pick = r();
    const img = kind === 'die' ? `die${n}` : kind === 'card' ? (pick < 0.5 ? 'card-back' : 'card-ace')
      : pick < 0.15 ? 'meeple' : pick < 0.3 ? 'chip-stack' : ['chip-red', 'chip-blue', 'chip-black', 'chip-green'][Math.floor(pick * 40) % 4];
    out.push({ kind, x, y, size, img, a: r() * Math.PI, n, c: ['#d32f2f', '#1565c0', '#212121', '#2e7d32', '#f9a825'][Math.floor(r() * 5)], suit: ['♥', '♠', '♦', '♣'][Math.floor(r() * 4)] });
  }
  return out;
}

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };

const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/** The felt, scenery and road, in world units. Drawn once per track and size, then reused. */
function paintTrack(g, tr) {
  const felt = art('felt');
  if (felt) {
    g.save(); g.scale(0.6, 0.6); g.fillStyle = g.createPattern(felt, 'repeat'); g.fillRect(0, 0, W / 0.6, H / 0.6); g.restore();
  } else { g.fillStyle = '#2a7a46'; g.fillRect(0, 0, W, H); }
  const grd = g.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 720);
  grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#5d3a1a'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
  for (const o of scenery(tr)) drawProp(g, o);
  const line = () => { g.beginPath(); tr.path.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  line(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = HW * 2 + 22; g.stroke();
  line(); g.strokeStyle = '#f5f5f5'; g.lineWidth = HW * 2 + 10; g.stroke();
  line(); g.setLineDash([14, 14]); g.strokeStyle = '#d32f2f'; g.stroke(); g.setLineDash([]);
  line(); g.strokeStyle = '#4a4a52'; g.lineWidth = HW * 2; g.stroke();
  line(); g.setLineDash([10, 18]); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
  const a = tr.tangent(0), p = tr.path[0];
  g.save(); g.translate(p[0], p[1]); g.rotate(a);
  for (let r = 0; r < 2; r++) for (let y = -HW; y < HW; y += 8) { g.fillStyle = ((y + HW) / 8 + r) % 2 === 0 ? '#fff' : '#111'; g.fillRect(r * 6 - 6, y, 6, 8); }
  g.restore();
}
const artReady = () => PROPS.every((n) => art(n));

/** Shared by the whole-track view and the follow cam. */
class Painter {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.trails = {}; this.fx = {};
  }

  /** Item boxes, oil, karts. The world transform must already be set on g. */
  drawThings(g, view, opt, now) {
    const bi = art('box');
    for (const b of view.boxes) {
      if (b.t > 0) continue;
      if (bi) { const z = 22 + Math.sin(now / 250 + b.x) * 1.5; g.drawImage(bi, b.x - z / 2, b.y - z / 2, z, z); continue; }
      g.save(); g.translate(b.x, b.y); g.rotate(now / 400);
      g.fillStyle = 'rgba(255,213,79,.92)'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(-8, -8, 16, 16, 3); g.fill(); g.stroke();
      g.restore();
    }
    const oi = art('oil');
    for (const s of view.slicks) {
      if (oi) { g.drawImage(oi, s.x - 16, s.y - 13, 32, 26); continue; }
      g.fillStyle = 'rgba(15,15,25,.88)'; g.beginPath(); g.ellipse(s.x, s.y, 13, 9, 0.4, 0, Math.PI * 2); g.fill();
    }
    const ks = view.karts;
    if (!art('spark5')) for (const k of ks) {
      const tr = (this.trails[k.id] ||= []);
      tr.push([k.x, k.y, k.boost > 0 ? 2 : k.dc > 0.7 ? (k.dc > 1.5 ? 3 : 1) : 0]);
      if (tr.length > 14) tr.shift();
      for (let i = 0; i < tr.length; i++) {
        const [x, y, f] = tr[i];
        if (!f) continue;
        g.globalAlpha = (i / tr.length) * 0.6;
        g.fillStyle = f === 2 ? '#ffb300' : f === 3 ? '#ff7043' : '#64b5f6';
        g.beginPath(); g.arc(x, y, 3 + i * 0.25, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    }
    for (const k of [...ks].sort((a, b) => (a.id === opt.me) - (b.id === opt.me))) {
      g.save(); g.translate(k.x, k.y); g.rotate(k.a);
      const sp = this.flame(k, now);
      if (sp) { const h = 44 * sp.scale, w = sp.img.naturalWidth * h / sp.img.naturalHeight; g.drawImage(sp.img, -13 - w, -h / 2, w, h); }
      const ki = art(KART_ART[k.color]);
      if (ki) {
        g.globalAlpha = 0.35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(2, 3, 17, 12, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        g.drawImage(ki, -17, -13, 34, 26);
      } else {
        g.fillStyle = '#222'; g.fillRect(-11, -10, 7, 4); g.fillRect(-11, 6, 7, 4); g.fillRect(5, -10, 6, 4); g.fillRect(5, 6, 6, 4);
        g.fillStyle = k.color; g.beginPath(); g.roundRect(-12, -7, 26, 14, 5); g.fill();
      }
      if (k.dc > 0.7) { g.strokeStyle = k.dc > 1.5 ? '#ff7043' : '#64b5f6'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 21, 0, Math.PI * 2); g.stroke(); }
      g.restore();
    }
  }

  /** Faces and name tags, upright on screen whichever way the world is turned. Call with the world transform still set. */
  drawFaces(g, view, opt, worldScale) {
    const m = g.getTransform(), d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0);
    const fr = Math.max(6, 7 * worldScale);
    for (const k of view.karts) {
      const p = m.transformPoint(new DOMPoint(k.x, k.y));
      const sx = p.x / d, sy = p.y / d;
      if (sx < -40 || sy < -40 || sx > this.cw + 40 || sy > this.ch + 40) continue;
      const img = face(k.person);
      g.save();
      g.beginPath(); g.arc(sx, sy, fr, 0, Math.PI * 2);
      g.fillStyle = '#fff'; g.fill();
      if (img) { g.clip(); g.drawImage(img, 56, 28, 80, 80, sx - fr, sy - fr, fr * 2, fr * 2); }
      g.restore();
      g.lineWidth = Math.max(1.5, 2 * worldScale); g.strokeStyle = k.color;
      g.beginPath(); g.arc(sx, sy, fr, 0, Math.PI * 2); g.stroke();
      const mine = opt.me && k.id === opt.me;
      if (opt.labels || (mine && !opt.chase) || (opt.chase && !mine)) {
        const txt = mine ? 'YOU' : k.name;
        g.font = `800 ${Math.max(11, Math.round(12 * Math.min(worldScale, 1.4)))}px system-ui, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'bottom';
        g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(txt, sx, sy - fr - 3);
        g.fillStyle = mine ? '#ffeb3b' : '#fff'; g.fillText(txt, sx, sy - fr - 3);
      }
    }
  }

  /** Which spark frame trails behind a kart: small flicker while a drift boost charges, big flame while boosting. */
  flame(k, now) {
    const fx = this.fx[k.id] ||= { mode: '', t0: 0 };
    const boosting = k.boost > 0, charged = k.dc > 0.7;
    if (boosting && fx.mode !== 'boost') { fx.mode = 'boost'; fx.t0 = now; }
    else if (!boosting && fx.mode === 'boost') { fx.mode = 'end'; fx.t0 = now; }
    const t = now - fx.t0;
    let f = -1, scale = 1;
    if (fx.mode === 'boost') f = t < 60 ? 1 : t < 120 ? 2 : 3 + (Math.floor(t / 60) % 4);
    else if (fx.mode === 'end' && t < 180) f = 7 + Math.floor(t / 60);
    else if (charged) { f = Math.floor(now / 70) % 3; scale = k.dc > 1.5 ? 1 : 0.8; }
    if (f < 0) return null;
    const img = art(SPARKS[f]);
    return img ? { img, scale } : null;
  }

  forget() { this.trails = {}; this.fx = {}; }
}

/** The whole track, fitted to the screen (the TV, or a phone showing everything). */
export class Arena extends Painter {
  constructor(canvas) { super(canvas); this.s = 1; this.rot = false; }

  /** Fit the whole track into w x h. rotate: on a phone held upright, turn the track sideways to use the long side. */
  fit(w, h, rotate = false) {
    if (w < 10 || h < 10) return;
    this.rot = rotate && h > w * 1.1;
    const sw = this.rot ? h : w, sh = this.rot ? w : h;
    this.s = Math.min(sw / W, sh / H);
    this.dpr = Math.min(2, devicePixelRatio || 1);
    const cw = (this.rot ? H : W) * this.s, ch = (this.rot ? W : H) * this.s;
    this.cw = cw; this.ch = ch;
    this.canvas.width = Math.round(cw * this.dpr); this.canvas.height = Math.round(ch * this.dpr);
    this.canvas.style.width = `${Math.round(cw)}px`; this.canvas.style.height = `${Math.round(ch)}px`;
    this.bg = null;
  }

  world(g) {
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.rot) { g.translate(H * this.s, 0); g.rotate(Math.PI / 2); }
    g.scale(this.s, this.s);
  }

  screen(x, y) { return this.rot ? [(H - y) * this.s, x * this.s] : [x * this.s, y * this.s]; }

  background(tr) {
    const ready = artReady();
    if (this.bg && this.bgTrack === tr && this.bgReady === ready) return this.bg;
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext('2d');
    this.world(g);
    paintTrack(g, tr);
    this.bg = c; this.bgTrack = tr; this.bgReady = ready;
    return c;
  }

  draw(view, opt = {}) {
    const g = this.g;
    if (!this.cw) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!view) { g.fillStyle = '#174a2d'; g.fillRect(0, 0, this.canvas.width, this.canvas.height); return; }
    g.drawImage(this.background(view.tr), 0, 0);
    this.world(g);
    const now = opt.now || performance.now();
    this.drawThings(g, view, opt, now);
    this.drawFaces(g, view, opt, this.s);
  }
}

/**
 * The follow cam: a close-up of the road around your own kart, turning with you like Mario Kart
 * (or north-up if you'd rather), plus a little map of the whole track in the corner.
 */
const BG_S = 1.6;   // the track picture is kept at 1.6 pixels per world unit
export class Chase extends Painter {
  constructor(canvas) { super(canvas); this.cam = null; this.mini = null; }

  fit(w, h) {
    if (w < 10 || h < 10) return;
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.cw = w; this.ch = h;
    this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${Math.round(w)}px`; this.canvas.style.height = `${Math.round(h)}px`;
    // About 9 kart-lengths of road across the short side of the screen.
    this.z = Math.max(0.9, Math.min(w, h) / 300);
    this.mini = null;
  }

  background(tr) {
    const ready = artReady();
    if (this.bg && this.bgTrack === tr && this.bgReady === ready) return this.bg;
    const c = document.createElement('canvas');
    c.width = W * BG_S; c.height = H * BG_S;
    const g = c.getContext('2d');
    g.scale(BG_S, BG_S);
    paintTrack(g, tr);
    this.bg = c; this.bgTrack = tr; this.bgReady = ready;
    return c;
  }

  minimap(tr) {
    const mw = Math.round(Math.min(this.cw * 0.34, 170)), mh = Math.round(mw * H / W);
    if (this.mini && this.miniTrack === tr && this.mini.width === Math.round(mw * this.dpr)) return this.mini;
    const c = document.createElement('canvas');
    c.width = Math.round(mw * this.dpr); c.height = Math.round(mh * this.dpr);
    const g = c.getContext('2d');
    g.scale(c.width / W, c.height / H);
    g.fillStyle = 'rgba(10,30,18,.7)'; g.beginPath(); g.roundRect(0, 0, W, H, 60); g.fill();
    g.beginPath(); tr.path.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 36; g.stroke();
    g.strokeStyle = '#4a4a52'; g.lineWidth = 22; g.stroke();
    this.mini = c; this.miniTrack = tr; this.miniW = mw; this.miniH = mh;
    return c;
  }

  draw(view, opt = {}) {
    const g = this.g;
    if (!this.cw) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#20140b'; g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (!view) return;
    const now = opt.now || performance.now();
    const dt = Math.min(0.1, (now - (this.lastNow || now)) / 1000);
    this.lastNow = now;
    const me = view.karts.find((k) => k.id === opt.me) || view.karts[0];
    if (!me) return;
    // Camera: sits on your kart; turns with it (smoothly, and not while you spin out).
    const want = opt.rotate === false ? -Math.PI / 2 : me.a;
    if (!this.cam || this.cam.track !== view.tr) this.cam = { a: want, track: view.tr };
    if (!me.spin) this.cam.a += angDiff(this.cam.a, want) * Math.min(1, dt * 6);
    const z = this.z;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.translate(this.cw / 2, this.ch * 0.64);
    g.rotate(-Math.PI / 2 - this.cam.a);
    g.scale(z, z);
    g.translate(-me.x, -me.y);
    g.drawImage(this.background(view.tr), 0, 0, W, H);
    this.drawThings(g, view, opt, now);
    this.drawFaces(g, view, { ...opt, chase: true }, z);
    // Little map of the whole track: where everyone is.
    const mm = this.minimap(view.tr);
    const mx = this.cw - this.miniW - 8, my = 8;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.drawImage(mm, mx, my, this.miniW, this.miniH);
    const sx = this.miniW / W, sy = this.miniH / H;
    for (const k of [...view.karts].sort((a, b) => (a.id === me.id) - (b.id === me.id))) {
      const mine = k.id === me.id;
      g.beginPath(); g.arc(mx + k.x * sx, my + k.y * sy, mine ? 5.5 : 4, 0, Math.PI * 2);
      g.fillStyle = k.color; g.fill();
      g.lineWidth = mine ? 2.5 : 1.2; g.strokeStyle = mine ? '#fff' : 'rgba(0,0,0,.6)'; g.stroke();
    }
  }
}

function drawProp(g, o) {
  g.save(); g.translate(o.x, o.y); g.rotate(o.a);
  const pi = o.img && art(o.img);
  if (pi) {
    const h = o.kind === 'card' ? o.size * 1.6 : o.size * 2.1, w = h * pi.naturalWidth / pi.naturalHeight;
    g.globalAlpha = 0.3; g.fillStyle = '#000'; g.beginPath(); g.ellipse(4, 5, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    g.drawImage(pi, -w / 2, -h / 2, w, h);
    g.restore();
    return;
  }
  g.fillStyle = 'rgba(0,0,0,.25)';
  if (o.kind === 'die') {
    const s = o.size;
    g.beginPath(); g.roundRect(-s + 3, -s + 4, s * 2, s * 2, 5); g.fill();
    g.fillStyle = '#fafafa'; g.beginPath(); g.roundRect(-s, -s, s * 2, s * 2, 5); g.fill();
    g.fillStyle = '#222';
    for (const [px, py] of PIPS[o.n]) { g.beginPath(); g.arc(px * s * 0.5, py * s * 0.5, s * 0.16, 0, Math.PI * 2); g.fill(); }
  } else if (o.kind === 'chip') {
    const s = o.size;
    g.beginPath(); g.arc(2, 3, s, 0, Math.PI * 2); g.fill();
    g.fillStyle = o.c; g.beginPath(); g.arc(0, 0, s, 0, Math.PI * 2); g.fill();
    g.setLineDash([4, 4]); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, s - 2, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, s * 0.55, 0, Math.PI * 2); g.stroke();
  } else {
    const w = o.size * 0.72, h = o.size;
    g.fillRect(-w + 3, -h + 4, w * 2, h * 2);
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w, -h, w * 2, h * 2, 3); g.fill();
    g.fillStyle = o.suit === '♥' || o.suit === '♦' ? '#c62828' : '#212121';
    g.font = `${h}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.suit, 0, 2);
  }
  g.restore();
}
