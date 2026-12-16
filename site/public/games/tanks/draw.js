// Tanks: drawing the arena on a canvas. Uses the ChatGPT art in ./art when it's there and
// simple painted shapes when it isn't, so the game always works.
import { COLS, ROWS, KINDS } from './sim.js';

const ART = ['hull', 'turret', 'boss-hull', 'boss-turret', 'turret-rocket', 'turret-mine',
  'hull-scout', 'hull-heavy', 'turret-twin', 'turret-sniper', 'turret-ricochet', 'turret-scout', 'turret-heavy', 'turret-sapper', 'floor', 'block-wood', 'block-cork',
  'shell', 'rocket', 'mine', 'mine-lit', 'x', 'boom-0', 'boom-1', 'boom-2', 'boom-3', 'boom-4', 'boom-5'];
const EDGE = 0.45;   // how much of the outer wall shows, in tiles
const img = {};
let meta = {};
let artLoading = null;
export function loadArt() {
  if (artLoading) return artLoading;
  const m = fetch(new URL('./art/meta.json', import.meta.url)).then((r) => r.json()).then((j) => { meta = j; }).catch(() => {});
  artLoading = Promise.all([m, ...ART.map((n) => new Promise((ok) => {
    const i = new Image();
    i.onload = () => { img[n] = i; ok(); };
    i.onerror = () => ok();
    i.src = new URL(`./art/${n}.${n === 'floor' ? 'jpg' : 'png'}`, import.meta.url).href;
  }))]);
  return artLoading;
}

// Grey art recolored per tank color, made once.
const tintCache = new Map();
function tinted(name, color) {
  const key = `${name}|${color}`;
  if (tintCache.has(key)) return tintCache.get(key);
  const src = img[name];
  if (!src) return null;
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  // Lift it back up a touch so dark colors keep their wood grain.
  g.globalCompositeOperation = 'screen';
  g.globalAlpha = 0.18;
  g.drawImage(src, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(src, 0, 0);
  tintCache.set(key, c);
  return c;
}

// Which hull and turret art a tank uses. Player tank styles (team story mode) have their own
// parts, falling back to the classic ones until that art exists.
const STYLE_ART = {
  rocket: ['hull', 'turret-rocket'], scout: ['hull-scout', 'turret-scout'], ricochet: ['hull', 'turret-ricochet'],
  heavy: ['hull-heavy', 'turret-heavy', 'turret'], sapper: ['hull', 'turret-sapper', 'turret-mine'], twin: ['hull', 'turret-twin', 'boss-turret'],
  sniper: ['hull', 'turret-sniper'],
};
export function artFor(t, k) {
  const st = t.kind === 'player' && STYLE_ART[t.loadout];
  if (st) {
    const turret = [st[1], st[2], 'turret'].find((n) => n && img[n]) || 'turret';
    return { hull: img[st[0]] ? st[0] : 'hull', turret };
  }
  return {
    hull: k.heavy ? 'boss-hull' : 'hull',
    turret: k.heavy ? 'boss-turret' : k.rocket ? 'turret-rocket' : k.mines && t.kind !== 'player' && !k.dodge ? 'turret-mine' : 'turret',
  };
}

const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
};

/** Draws one Battle onto a canvas, sized to fit its box. */
export class Arena {
  constructor(canvas) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.floor = document.createElement('canvas');   // floor with baked-in marks
    this.blocks = document.createElement('canvas');  // walls and cork, redrawn when cork breaks
    this.shake = 0;
    this.labels = true;
    loadArt().then(() => { this.battle && this.reset(this.battle); });
  }

  /** Fit the canvas to its box (keeps the arena's shape). On a tall phone it can turn sideways to be bigger. */
  fit(w, h) {
    const flat = Math.min(w / (COLS + 2 * EDGE), h / (ROWS + 2 * EDGE));
    const side = this.allowRotate ? Math.min(w / (ROWS + 2 * EDGE), h / (COLS + 2 * EDGE)) : 0;
    const rot = side > flat * 1.12;
    const tile = Math.max(8, Math.floor(rot ? side : flat));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let cw = Math.round(tile * (COLS + 2 * EDGE)), ch = Math.round(tile * (ROWS + 2 * EDGE));
    if (rot) [cw, ch] = [ch, cw];
    if (this.tile === tile && this.dpr === dpr && this.rot === rot) return;
    this.tile = tile; this.dpr = dpr; this.rot = rot;
    this.c.width = cw * dpr; this.c.height = ch * dpr;
    this.c.style.width = `${cw}px`; this.c.style.height = `${ch}px`;
    if (this.battle) this.reset(this.battle);
  }

  reset(b) {
    this.battle = b;
    if (!this.tile) return;
    const T = this.tile * this.dpr;
    for (const cv of [this.floor, this.blocks]) { cv.width = T * (COLS + 2); cv.height = T * (ROWS + 2); }
    const f = this.floor.getContext('2d');
    if (img.floor) {
      // One big piece of table (no repeating seams), cropped to fill.
      const W = this.floor.width, H = this.floor.height, k = Math.max(W / img.floor.width, H / img.floor.height);
      f.drawImage(img.floor, (W - img.floor.width * k) / 2, (H - img.floor.height * k) / 2, img.floor.width * k, img.floor.height * k);
    } else {
      f.fillStyle = '#e2b77c'; f.fillRect(0, 0, this.floor.width, this.floor.height);
      f.strokeStyle = 'rgba(120,80,40,.18)'; f.lineWidth = Math.max(1, T / 20);
      for (let y = 0; y <= ROWS + 2; y += 1) { f.beginPath(); f.moveTo(0, y * T); f.lineTo(this.floor.width, y * T); f.stroke(); }
      for (let i = 0; i < 260; i++) {   // a little grain
        f.fillStyle = `rgba(140,90,40,${Math.random() * 0.06})`;
        f.fillRect(Math.random() * this.floor.width, Math.random() * this.floor.height, T * (0.5 + Math.random() * 3), Math.max(1, T / 30));
      }
    }
    // Bake in any marks from before (when resizing mid-game).
    for (const d of b.allDecals || []) this.bake(d);
    this.drawBlocks();
  }

  drawBlocks() {
    const b = this.battle, T = this.tile * this.dpr;
    const g = this.blocks.getContext('2d');
    g.clearRect(0, 0, this.blocks.width, this.blocks.height);
    const lift = T * 0.16;
    const list = [], craters = [];
    for (let y = -1; y <= ROWS; y++) for (let x = -1; x <= COLS; x++) {
      const v = x < 0 || y < 0 || x >= COLS || y >= ROWS ? 2 : b.grid[y * COLS + x];
      if (v === 3) craters.push([x, y]);
      else if (v) list.push([x, y, v]);
    }
    // Mine craters: a dark pit in the floor (no lift, no shadow).
    for (const [x, y] of craters) {
      const cx = (x + 1.5) * T, cy = (y + 1.5) * T;
      const grd = g.createRadialGradient(cx, cy, T * 0.05, cx, cy, T * 0.62);
      grd.addColorStop(0, 'rgba(25,14,6,.95)'); grd.addColorStop(0.6, 'rgba(50,30,14,.85)'); grd.addColorStop(1, 'rgba(70,45,20,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, T * 0.62, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(120,80,40,.6)'; g.lineWidth = Math.max(1, T / 16);
      g.beginPath(); g.arc(cx, cy, T * 0.44, 0, Math.PI * 2); g.stroke();
    }
    // Shadows first, then the blocks (lifted a bit, with a darker front edge, like toy blocks).
    g.fillStyle = 'rgba(60,30,10,.22)';
    for (const [x, y] of list) g.fillRect((x + 1) * T + T * 0.08, (y + 1) * T + T * 0.1, T, T);
    for (const [x, y, v] of list) {
      const px = (x + 1) * T, py = (y + 1) * T - lift;
      g.fillStyle = v === 2 ? '#5a3a22' : '#a8794a';
      g.fillRect(px, py + T * 0.5, T, T * 0.5 + lift);
      const art = img[v === 2 ? 'block-wood' : 'block-cork'];
      if (art) g.drawImage(art, px, py, T, T);
      else {
        g.fillStyle = v === 2 ? '#7b5232' : '#d4a86a';
        g.fillRect(px, py, T, T);
        g.strokeStyle = v === 2 ? '#3d2614' : '#8d6438'; g.lineWidth = Math.max(1, T / 14);
        g.strokeRect(px + g.lineWidth / 2, py + g.lineWidth / 2, T - g.lineWidth, T - g.lineWidth);
        if (v === 1) { g.fillStyle = 'rgba(110,70,30,.35)'; for (let i = 0; i < 6; i++) g.fillRect(px + T * (0.15 + ((i * 37) % 70) / 100), py + T * (0.2 + ((i * 53) % 60) / 100), T * 0.08, T * 0.08); }
      }
    }
  }

  /** Marks that stay on the floor: scorch, tread, the X where a tank went. */
  bake(d) {
    const T = this.tile * this.dpr, f = this.floor.getContext('2d');
    const px = (d.x + 1) * T, py = (d.y + 1) * T;
    f.save();
    if (d.type === 'tread') {
      f.translate(px, py); f.rotate(d.a);
      // Two rows of tread links, like Wii Tanks.
      const w = (d.w || 0.4) * T;
      f.fillStyle = 'rgba(80,50,22,.30)';
      for (const side of [-1, 1]) {
        const y0 = side * w * 0.78 - w * 0.17;
        f.fillRect(-T * 0.1, y0, T * 0.07, w * 0.34);
        f.fillRect(T * 0.03, y0, T * 0.07, w * 0.34);
      }
    } else if (d.type === 'scorch') {
      const s = d.size * T;
      if (img.scorch) { f.globalAlpha = 0.75; f.drawImage(img.scorch, px - s / 2, py - s / 2, s, s); }
      else {
        const gr = f.createRadialGradient(px, py, 0, px, py, s / 2);
        gr.addColorStop(0, 'rgba(30,18,8,.55)'); gr.addColorStop(1, 'rgba(30,18,8,0)');
        f.fillStyle = gr; f.beginPath(); f.arc(px, py, s / 2, 0, Math.PI * 2); f.fill();
      }
    } else if (d.type === 'crater') {
      // Mine crater: a dark soot ring, a dug-out middle, and bits of wood thrown around it.
      const r = d.size * T / 2;
      let gr = f.createRadialGradient(px, py, r * 0.2, px, py, r);
      gr.addColorStop(0, 'rgba(25,15,8,.6)'); gr.addColorStop(0.55, 'rgba(35,20,10,.45)'); gr.addColorStop(1, 'rgba(35,20,10,0)');
      f.fillStyle = gr; f.beginPath(); f.arc(px, py, r, 0, Math.PI * 2); f.fill();
      f.fillStyle = 'rgba(60,35,15,.75)'; f.beginPath();
      for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, rr = r * (0.36 + Math.sin(i * 2.7 + px) * 0.05); f.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
      f.fill();
      gr = f.createRadialGradient(px - r * 0.08, py - r * 0.08, 0, px, py, r * 0.34);
      gr.addColorStop(0, 'rgba(15,8,4,.8)'); gr.addColorStop(1, 'rgba(40,22,10,.2)');
      f.fillStyle = gr; f.beginPath(); f.arc(px, py, r * 0.32, 0, Math.PI * 2); f.fill();
      f.strokeStyle = 'rgba(230,190,130,.35)'; f.lineWidth = T * 0.05; f.beginPath(); f.arc(px, py, r * 0.38, Math.PI * 0.9, Math.PI * 1.6); f.stroke();
      f.fillStyle = 'rgba(70,40,18,.55)';
      for (let i = 0; i < 16; i++) { const a = Math.random() * Math.PI * 2, rr = r * (0.5 + Math.random() * 0.55); f.fillRect(px + Math.cos(a) * rr, py + Math.sin(a) * rr, T * 0.07, T * 0.07); }
    } else if (d.type === 'x') {
      const s = T * 0.8;
      if (img.x) { f.globalAlpha = 0.85; f.drawImage(img.x, px - s / 2, py - s / 2, s, s); }
      else {
        f.strokeStyle = 'rgba(255,255,255,.8)'; f.lineWidth = T * 0.14; f.lineCap = 'round';
        f.beginPath(); f.moveTo(px - s / 3, py - s / 3); f.lineTo(px + s / 3, py + s / 3); f.moveTo(px + s / 3, py - s / 3); f.lineTo(px - s / 3, py + s / 3); f.stroke();
      }
      f.globalAlpha = 1;
      f.fillStyle = d.color; f.beginPath(); f.arc(px, py, T * 0.1, 0, Math.PI * 2); f.fill();
    } else if (d.type === 'crumbs') {
      f.fillStyle = 'rgba(170,120,70,.55)';
      for (let i = 0; i < 9; i++) f.fillRect(px + (Math.random() - 0.5) * T, py + (Math.random() - 0.5) * T, T * 0.1, T * 0.1);
    }
    f.restore();
  }

  draw(b, { now = performance.now(), me = null } = {}) {
    if (b !== this.battle) this.reset(b);
    if (!this.tile) return;
    b.allDecals ||= [];
    for (const d of b.decals) { this.bake(d); if (d.type !== 'tread' || b.allDecals.length < 4000) b.allDecals.push(d); }
    b.decals.length = 0;
    if (b.gridChanged) { b.gridChanged = false; this.drawBlocks(); }
    const g = this.g, T = this.tile * this.dpr;
    // Screen shake from explosions.
    for (const f of b.fx) if (f.type === 'boom' && f.t < 0.05) this.shake = Math.max(this.shake, f.size * 0.09);
    this.shake *= 0.88;
    const sx = (Math.random() - 0.5) * this.shake * T, sy = (Math.random() - 0.5) * this.shake * T;
    // Turned sideways: the arena's left edge runs down the right side of the screen.
    // Only part of the outer wall shows, so the arena itself gets more of the screen.
    const cut = (1 - EDGE) * T;
    if (this.rot) g.setTransform(0, 1, -1, 0, this.c.width + sx + cut, sy - cut);
    else g.setTransform(1, 0, 0, 1, sx - cut, sy - cut);
    g.drawImage(this.floor, 0, 0);
    g.drawImage(this.blocks, 0, 0);
    const P = (v) => (v + 1) * T;

    // Mines (under tanks)
    for (const m of b.mines) {
      const lit = m.age > m.fuse - 2.5 ? Math.floor(m.age * 8) % 2 === 0 : Math.floor(m.age * 2) % 2 === 0;
      const s = T * 0.62;
      const art = img[lit ? 'mine-lit' : 'mine'];
      if (art) g.drawImage(art, P(m.x) - s / 2, P(m.y) - s / 2, s, s);
      else {
        g.fillStyle = '#3b3b40'; g.beginPath(); g.arc(P(m.x), P(m.y), s / 2.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = lit ? '#ff3b2f' : '#6b2a26'; g.beginPath(); g.arc(P(m.x), P(m.y), s / 6, 0, Math.PI * 2); g.fill();
      }
    }

    // Tanks
    for (const t of b.tanks) {
      if (!t.alive) continue;
      const k = KINDS[t.kind];
      let alpha = 1;
      if (k.invisible) alpha = Math.max(0, Math.min(1, t.seen / 0.6));
      if (alpha <= 0.02) continue;
      g.globalAlpha = alpha;
      const x = P(t.x), y = P(t.y), s = t.r * 2 * T;
      const flash = b.t - t.hitT < 0.15;
      // Shadow
      g.fillStyle = 'rgba(50,25,5,.25)';
      g.beginPath(); g.ellipse(x + T * 0.06, y + T * 0.1, s * 0.66, s * 0.58, 0, 0, Math.PI * 2); g.fill();
      // Hull
      g.save(); g.translate(x, y); g.rotate(t.hull);
      const look = artFor(t, k);
      const hname = look.hull;
      const hull = tinted(hname, flash ? '#ffffff' : t.color);
      // Drawn a bit bigger than the hit circle so the art's detail shows.
      const hw = s * 1.55;
      if (hull) { const h = hw * hull.height / hull.width; g.drawImage(hull, -hw / 2, -h / 2, hw, h); }
      else {
        g.fillStyle = '#3b2a1c'; g.fillRect(-s * 0.6, -s * 0.55, s * 1.2, s * 0.26); g.fillRect(-s * 0.6, s * 0.29, s * 1.2, s * 0.26);
        g.fillStyle = flash ? '#fff' : t.color; roundRect(g, -s * 0.52, -s * 0.36, s * 1.04, s * 0.72, s * 0.12); g.fill();
        g.strokeStyle = shade(t.color, -0.45); g.lineWidth = Math.max(1, T / 16); g.stroke();
      }
      g.restore();
      // Turret (kicks back when it fires)
      g.save(); g.translate(x, y); g.rotate(t.tur); g.translate(-(t.kick || 0) * T * 0.1, 0);
      const tname = look.turret;
      const tur = tinted(tname, flash ? '#ffffff' : t.color);
      if (tur) {
        const w = hw * ((meta[tname]?.w || 500) / (meta[hname]?.w || 550)), h = w * tur.height / tur.width;
        g.drawImage(tur, -w * (meta[tname]?.px ?? 0.3), -h / 2, w, h);
      }
      else {
        g.fillStyle = shade(t.color, -0.2);
        const bl = k.rocket ? s * 0.95 : s * 0.75, bw = s * (k.heavy ? 0.13 : 0.16);
        if (k.twin) { g.fillRect(0, -s * 0.18 - bw / 2, bl, bw); g.fillRect(0, s * 0.18 - bw / 2, bl, bw); }
        else g.fillRect(0, -bw / 2, bl, bw);
        g.fillStyle = flash ? '#fff' : shade(t.color, 0.12);
        g.beginPath(); g.arc(0, 0, s * 0.3, 0, Math.PI * 2); g.fill();
        g.strokeStyle = shade(t.color, -0.45); g.lineWidth = Math.max(1, T / 16); g.stroke();
      }
      g.restore();
      // Aim guide: a short dotted line from the barrel so people can see where a shot will go.
      if (t.kind === 'player' && t.human !== false && (!me || t.id === me || !b.mirror)) {
        const ca = Math.cos(t.tur), sa = Math.sin(t.tur);
        let len = t.r + 0.35, x0 = t.x + ca * len, y0 = t.y + sa * len, x1 = x0, y1 = y0;
        for (let d = 0; d < 3; d += 0.1) {
          const nx = x0 + ca * d, ny = y0 + sa * d;
          if ([1, 2].includes(b.grid[Math.floor(ny) * COLS + Math.floor(nx)]) || nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) break;
          x1 = nx; y1 = ny;
        }
        g.save();
        g.setLineDash([T * 0.12, T * 0.14]); g.lineCap = 'round';
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = T * 0.06;
        g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = T * 0.08;
        g.beginPath(); g.moveTo(P(x0), P(y0)); g.lineTo(P(x1), P(y1)); g.stroke();
        g.restore();
      }
      g.globalAlpha = 1;
      // Boss health pips
      if (k.hp > 1) {
        for (let i = 0; i < k.hp; i++) {
          g.fillStyle = i < t.hp ? '#ffd23f' : 'rgba(0,0,0,.35)';
          g.fillRect(x - k.hp * T * 0.11 + i * T * 0.22, y - s * 0.95, T * 0.18, T * 0.1);
        }
      }
      // Names over people's tanks (battles), and a ring around your own.
      if (t.kind === 'player') {
        if (t.id === me) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = T * 0.06; g.beginPath(); g.arc(x, y, s * 0.85, 0, Math.PI * 2); g.stroke(); }
        if (this.labels && !this.rot && b.t < 3 + (b.mode === 'battle' ? 1e9 : 0)) {
          g.font = `800 ${Math.round(T * 0.38)}px system-ui, sans-serif`; g.textAlign = 'center';
          g.lineWidth = T * 0.1; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(t.name, x, y - s * 0.85);
          g.fillStyle = '#fff'; g.fillText(t.name, x, y - s * 0.85);
        }
      }
    }

    // Shells
    for (const s of b.shells) {
      const x = P(s.x), y = P(s.y), a = Math.atan2(s.vy, s.vx);
      // Trail
      g.strokeStyle = s.rocket ? 'rgba(255,150,40,.55)' : 'rgba(255,255,255,.45)';
      g.lineWidth = T * (s.rocket ? 0.14 : 0.08); g.lineCap = 'round';
      g.beginPath(); s.trail.forEach(([tx, ty], i) => (i ? g.lineTo(P(tx), P(ty)) : g.moveTo(P(tx), P(ty)))); g.lineTo(x, y); g.stroke();
      g.save(); g.translate(x, y); g.rotate(a);
      const art = img[s.rocket ? 'rocket' : 'shell'];
      const w = T * (s.rocket ? 0.7 : 0.42);
      if (art) { const h = w * art.height / art.width; g.drawImage(art, -w / 2, -h / 2, w, h); }
      else {
        g.fillStyle = s.rocket ? '#e04a2a' : '#e8c66a';
        roundRect(g, -w / 2, -T * 0.08, w, T * 0.16, T * 0.08); g.fill();
        g.strokeStyle = '#5a3a14'; g.lineWidth = Math.max(1, T / 24); g.stroke();
      }
      g.restore();
    }

    // Effects
    for (const f of b.fx) {
      const x = P(f.x), y = P(f.y);
      if (f.type === 'boom') {
        const life = f.t / 0.9, size = f.size * T;
        const frame = Math.min(5, Math.floor(life * 6));
        const art = img[`boom-${frame}`];
        if (art) { const s = size * (1.1 + life * 0.7); g.drawImage(art, x - s / 2, y - s / 2, s, s); }
        else {
          const r = size * (0.25 + life * 0.45);
          if (life < 0.45) {
            const gr = g.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.35, 'rgba(255,200,60,.95)'); gr.addColorStop(0.75, 'rgba(240,100,30,.85)'); gr.addColorStop(1, 'rgba(200,60,20,0)');
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = `rgba(80,70,65,${Math.max(0, 0.6 - life * 0.6)})`;
          for (let i = 0; i < 6; i++) { const a = i * 1.05 + f.size; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.45 * (0.6 + life), 0, Math.PI * 2); g.fill(); }
        }
        // Ring
        if (life < 0.4) { g.strokeStyle = `rgba(255,240,200,${0.8 - life * 2})`; g.lineWidth = T * 0.12; g.beginPath(); g.arc(x, y, size * (0.3 + life * 1.6), 0, Math.PI * 2); g.stroke(); }
      } else if (f.type === 'puff') {
        const life = f.t / 0.35;
        g.fillStyle = `rgba(240,235,225,${0.8 - life * 0.8})`;
        g.beginPath(); g.arc(x, y, T * (f.big ? 0.35 : 0.22) * (0.6 + life), 0, Math.PI * 2); g.fill();
      } else if (f.type === 'spark') {
        g.fillStyle = `rgba(255,240,150,${1 - f.t / 0.2})`;
        for (let i = 0; i < 5; i++) { const a = i * 1.26; g.fillRect(x + Math.cos(a) * T * f.t * 2, y + Math.sin(a) * T * f.t * 2, T * 0.07, T * 0.07); }
      } else if (f.type === 'flash') {
        g.fillStyle = `rgba(255,230,140,${1 - f.t / 0.1})`;
        g.beginPath(); g.arc(x, y, T * 0.22, 0, Math.PI * 2); g.fill();
      } else if (f.type === 'debris') {
        g.save(); g.translate(x, y); g.rotate(f.spin * f.t);
        g.globalAlpha = 1 - f.t / 0.8;
        g.fillStyle = f.color; g.fillRect(-T * 0.08, -T * 0.05, T * 0.16, T * 0.1);
        g.restore(); g.globalAlpha = 1;
      } else if (f.type === 'crumbs') {
        g.fillStyle = `rgba(200,150,90,${1 - f.t / 0.6})`;
        for (let i = 0; i < 8; i++) { const a = i * 0.8; g.fillRect(x + Math.cos(a) * T * f.t * 2.5, y + Math.sin(a) * T * f.t * 2.5 - T * f.t, T * 0.12, T * 0.12); }
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
}

/** A spot on the screen -> arena tiles. */
Arena.prototype.toWorld = function (clientX, clientY) {
  const r = this.c.getBoundingClientRect(), T = r.width / (this.rot ? ROWS + 2 * EDGE : COLS + 2 * EDGE);
  const sx = clientX - r.left, sy = clientY - r.top;
  return this.rot ? { x: sy / T - EDGE, y: (r.width - sx) / T - EDGE } : { x: sx / T - EDGE, y: sy / T - EDGE };
};
/** A direction on the screen -> a direction in the arena. */
Arena.prototype.toWorldVec = function (dx, dy) { return this.rot ? { x: dy, y: -dx } : { x: dx, y: dy }; };

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
