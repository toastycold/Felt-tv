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

export class Arena {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.trails = {};
    this.s = 1; this.rot = false;
  }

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

  /** The track, felt and scenery never change during a race: draw them once. */
  background(tr) {
    const ready = PROPS.every((n) => art(n));
    if (this.bg && this.bgTrack === tr && this.bgReady === ready) return this.bg;
    this.bgReady = ready;
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext('2d');
    this.world(g);
    const felt = art('felt');
    if (felt) {
      g.save(); g.scale(0.6, 0.6); g.fillStyle = g.createPattern(felt, 'repeat'); g.fillRect(0, 0, W / 0.6, H / 0.6); g.restore();
    } else { g.fillStyle = '#2a7a46'; g.fillRect(0, 0, W, H); }
    const grd = g.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 720);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,.45)');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // Table edge.
    g.strokeStyle = '#5d3a1a'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    for (const o of scenery(tr)) drawProp(g, o);
    const line = () => { g.beginPath(); tr.path.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
    g.lineJoin = 'round'; g.lineCap = 'round';
    line(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = HW * 2 + 22; g.stroke();
    line(); g.strokeStyle = '#f5f5f5'; g.lineWidth = HW * 2 + 10; g.stroke();
    line(); g.setLineDash([14, 14]); g.strokeStyle = '#d32f2f'; g.stroke(); g.setLineDash([]);
    line(); g.strokeStyle = '#4a4a52'; g.lineWidth = HW * 2; g.stroke();
    line(); g.setLineDash([10, 18]); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
    // Start line.
    const a = tr.tangent(0), p = tr.path[0];
    g.save(); g.translate(p[0], p[1]); g.rotate(a);
    for (let r = 0; r < 2; r++) for (let y = -HW; y < HW; y += 8) { g.fillStyle = ((y + HW) / 8 + r) % 2 === 0 ? '#fff' : '#111'; g.fillRect(r * 6 - 6, y, 6, 8); }
    g.restore();
    this.bg = c; this.bgTrack = tr;
    return c;
  }

  /**
   * view: { tr, karts, boxes, slicks } (a live Race or a mirror of one)
   * opt: { me, labels, now }
   */
  draw(view, opt = {}) {
    const g = this.g;
    if (!this.cw) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!view) { g.fillStyle = '#174a2d'; g.fillRect(0, 0, this.canvas.width, this.canvas.height); return; }
    g.drawImage(this.background(view.tr), 0, 0);
    this.world(g);
    const now = opt.now || performance.now();
    // Item boxes.
    for (const b of view.boxes) {
      if (b.t > 0) continue;
      const bi = art('box');
      if (bi) { const z = 22 + Math.sin(now / 250 + b.x) * 1.5; g.drawImage(bi, b.x - z / 2, b.y - z / 2, z, z); continue; }
      g.save(); g.translate(b.x, b.y); g.rotate(now / 400);
      g.fillStyle = 'rgba(255,213,79,.92)'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(-8, -8, 16, 16, 3); g.fill(); g.stroke();
      g.rotate(-now / 400);
      g.fillStyle = '#5d4037'; g.font = 'bold 12px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 1);
      g.restore();
    }
    // Oil slicks.
    const oi = art('oil');
    for (const s of view.slicks) {
      if (oi) { g.drawImage(oi, s.x - 16, s.y - 13, 32, 26); continue; }
      g.fillStyle = 'rgba(15,15,25,.88)'; g.beginPath(); g.ellipse(s.x, s.y, 13, 9, 0.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(130,100,220,.5)'; g.beginPath(); g.ellipse(s.x - 3, s.y - 2, 5, 3, 0.4, 0, Math.PI * 2); g.fill();
    }
    // Karts: boost and drift sparks first, then bodies.
    const ks = view.karts;
    for (const k of ks) {
      const tr = (this.trails[k.id] ||= []);
      tr.push([k.x, k.y, k.boost > 0 ? 2 : k.dc > 0.7 ? (k.dc > 1.5 ? 3 : 1) : 0]);
      if (tr.length > 14) tr.shift();
      if (art('spark5')) continue;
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
      const ki = art(KART_ART[k.color]);
      const sp = this.flame(k, now);
      if (sp) { const h = 44 * sp.scale, w = sp.img.naturalWidth * h / sp.img.naturalHeight; g.drawImage(sp.img, -13 - w, -h / 2, w, h); }
      if (ki) {
        g.globalAlpha = 0.35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(2, 3, 17, 12, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        g.drawImage(ki, -17, -13, 34, 26);
        if (k.dc > 0.7) { g.strokeStyle = k.dc > 1.5 ? '#ff7043' : '#64b5f6'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 21, 0, Math.PI * 2); g.stroke(); }
        g.restore();
        continue;
      }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-11, -8, 25, 18);
      g.fillStyle = '#222'; g.fillRect(-11, -10, 7, 4); g.fillRect(-11, 6, 7, 4); g.fillRect(5, -10, 6, 4); g.fillRect(5, 6, 6, 4);
      g.fillStyle = k.color; g.beginPath(); g.roundRect(-12, -7, 26, 14, 5); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(9, -5, 3, 10);
      if (k.dc > 0.7) { g.strokeStyle = k.dc > 1.5 ? '#ff7043' : '#64b5f6'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 18, 0, Math.PI * 2); g.stroke(); }
      g.restore();
    }
    // Drivers' faces and name tags stay upright, whichever way the track is turned.
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const fr = Math.max(6, 7 * this.s);
    for (const k of ks) {
      const [sx, sy] = this.screen(k.x, k.y);
      const img = face(k.person);
      g.save();
      g.beginPath(); g.arc(sx, sy, fr, 0, Math.PI * 2);
      g.fillStyle = '#fff'; g.fill();
      if (img) { g.clip(); g.drawImage(img, 56, 28, 80, 80, sx - fr, sy - fr, fr * 2, fr * 2); }
      g.restore();
      g.lineWidth = Math.max(1.5, 2 * this.s); g.strokeStyle = k.color;
      g.beginPath(); g.arc(sx, sy, fr, 0, Math.PI * 2); g.stroke();
      const mine = opt.me && k.id === opt.me;
      if (opt.labels || mine) {
        const txt = mine ? 'YOU' : k.name;
        g.font = `800 ${Math.max(11, Math.round(12 * this.s))}px system-ui, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'bottom';
        g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(txt, sx, sy - fr - 3);
        g.fillStyle = mine ? '#ffeb3b' : '#fff'; g.fillText(txt, sx, sy - fr - 3);
      }
    }
  }

  /** Which spark frame trails behind a kart: small flicker while a drift boost charges, big flame while boosting. */
  flame(k, now) {
    const fx = (this.fx ||= {})[k.id] ||= { mode: '', t0: 0 };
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
