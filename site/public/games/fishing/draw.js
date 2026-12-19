// Drawing the pond: water, lily pads, fish, bobbers and splashes.
// Uses the ChatGPT art when it's in art/ (listed in art/manifest.json); otherwise draws placeholders.
import { W, H, SPECIES } from './sim.js';

const img = {};
let artVersion = 0;   // bumps as pictures finish loading, so the cached water gets redrawn
const FISH_SCALE = 1.45;   // fish drawn a bit bigger than their hit size so they read on a TV
let manifestLoaded = false;
export function loadArt() {
  if (manifestLoaded) return;
  manifestLoaded = true;
  fetch(new URL('./art/manifest.json', import.meta.url)).then((r) => (r.ok ? r.json() : [])).then((list) => {
    for (const name of list || []) {
      const im = new Image();
      im.onload = () => { img[name] = im; artVersion++; };
      im.src = new URL(`./art/${name}.webp`, import.meta.url).href;
    }
  }).catch(() => {});
}

export class Painter {
  constructor(canvas) {
    this.canvas = canvas; this.g = canvas.getContext('2d');
    loadArt();
  }

  fit(w, h) {
    const scale = Math.min(w / W, h / H);
    this.u = scale;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.dpr = dpr;
    this.canvas.width = Math.round(W * scale * dpr); this.canvas.height = Math.round(H * scale * dpr);
    this.canvas.style.width = `${Math.round(W * scale)}px`; this.canvas.style.height = `${Math.round(H * scale)}px`;
    this.bg = null;
  }

  /** The water (or ice, or sea), drawn once and reused. */
  background(pond) {
    const u = this.u * this.dpr, cw = this.canvas.width, ch = this.canvas.height;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    const kind = pond?.kind || 'lake';
    this.bgKind = kind; this.ice = null;
    if (kind === 'ice') {
      // Dark water underneath; the ice sheet (with holes cut in it) goes on top of the fish.
      g.fillStyle = '#123f52'; g.fillRect(0, 0, cw, ch);
      const ice = document.createElement('canvas'); ice.width = cw; ice.height = ch;
      const ig = ice.getContext('2d');
      if (img['pond-ice']) ig.drawImage(img['pond-ice'], 0, 0, cw, ch);
      else {
        const gr = ig.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, '#e8f4fb'); gr.addColorStop(0.5, '#cfe6f3'); gr.addColorStop(1, '#e9f5fb');
        ig.fillStyle = gr; ig.fillRect(0, 0, cw, ch);
        let seed = 3; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
        ig.strokeStyle = 'rgba(120,160,190,.5)'; ig.lineWidth = u * 0.04;
        for (let i = 0; i < 16; i++) { let x = r() * cw, y = r() * ch; ig.beginPath(); ig.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * u * 3; y += (r() - 0.5) * u * 2; ig.lineTo(x, y); } ig.stroke(); }
        ig.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 30; i++) { ig.beginPath(); ig.ellipse(r() * cw, r() * ch, u * (0.5 + r()), u * 0.25, r() * 3, 0, Math.PI * 2); ig.fill(); }
      }
      ig.globalCompositeOperation = 'destination-out';
      for (const h of pond.holes) { ig.beginPath(); ig.arc(h.x * u, h.y * u, h.r * u, 0, Math.PI * 2); ig.fill(); }
      ig.globalCompositeOperation = 'source-over';
      for (const h of pond.holes) {
        ig.strokeStyle = '#f7fbff'; ig.lineWidth = u * 0.28; ig.beginPath(); ig.arc(h.x * u, h.y * u, h.r * u + u * 0.1, 0, Math.PI * 2); ig.stroke();
        ig.strokeStyle = 'rgba(60,90,110,.6)'; ig.lineWidth = u * 0.06; ig.beginPath(); ig.arc(h.x * u, h.y * u, h.r * u, 0, Math.PI * 2); ig.stroke();
      }
      this.ice = ice; this.bg = c; return;
    }
    if (kind === 'ocean') {
      if (img['pond-ocean']) { g.drawImage(img['pond-ocean'], 0, 0, cw, ch); this.bg = c; return; }
      const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, '#0f4c7a'); gr.addColorStop(1, '#1b77a8');
      g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#7a5532'; g.fillRect(0, ch - u * 0.9, cw, u * 0.9);
      g.strokeStyle = '#4a3119'; g.lineWidth = u * 0.06; for (let x = 0; x < cw; x += u * 1.4) { g.beginPath(); g.moveTo(x, ch - u * 0.9); g.lineTo(x, ch); g.stroke(); }
      this.bg = c; return;
    }
    if (img.pond) { g.drawImage(img.pond, 0, 0, cw, ch); this.bg = c; return; }
    const gr = g.createRadialGradient(cw / 2, ch / 2, ch * 0.1, cw / 2, ch / 2, cw * 0.62);
    gr.addColorStop(0, '#1f7f8c'); gr.addColorStop(0.7, '#2b97a0'); gr.addColorStop(1, '#5fbfb0');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    // Rocks and weeds on the bottom.
    let seed = 7; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 26; i++) {
      const x = r() * cw, y = r() * ch, s = (0.3 + r() * 0.7) * u;
      g.fillStyle = `rgba(20,70,70,${0.06 + r() * 0.08})`;
      g.beginPath(); g.ellipse(x, y, s * 1.4, s, r() * 3, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 18; i++) {
      const x = r() * cw, y = r() * ch;
      g.strokeStyle = 'rgba(40,110,70,.35)'; g.lineWidth = u * 0.08;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * u, y - u * 0.5, x + (r() - 0.5) * u * 1.4, y - u * (0.8 + r() * 0.6)); g.stroke(); }
    }
    // Grassy banks along the top and bottom.
    for (const [y0, dir] of [[0, 1], [ch, -1]]) {
      const bank = g.createLinearGradient(0, y0, 0, y0 + dir * u * 0.9);
      bank.addColorStop(0, '#4f9a3b'); bank.addColorStop(0.65, '#76b84d'); bank.addColorStop(1, 'rgba(160,200,120,0)');
      g.fillStyle = bank; g.fillRect(0, Math.min(y0, y0 + dir * u * 0.9), cw, u * 0.9);
    }
    this.bg = c;
  }

  draw(pond, now, { me = null } = {}) {
    const g = this.g, u = this.u * this.dpr;
    if (!u) return;
    if (!this.bg || this.bgVer !== artVersion || this.bgPond !== pond) { this.background(pond); this.bgVer = artVersion; this.bgPond = pond; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.bg, 0, 0);
    if (!pond) return;
    const t = now / 1000;
    // Soft moving light on the water.
    g.save(); g.globalAlpha = 0.08; g.strokeStyle = '#fff'; g.lineWidth = u * 0.06;
    for (let i = 0; i < 9; i++) {
      const y = ((i * 2.1 + t * 0.35) % (H + 2) - 1) * u;
      g.beginPath();
      for (let x = 0; x <= W; x += 1) g.lineTo(x * u, y + Math.sin(x * 0.7 + t + i) * u * 0.25);
      g.stroke();
    }
    g.restore();
    // Fish and junk, deepest first.
    const fish = [...pond.fish].sort((a, b) => b.depth - a.depth);
    for (const f of fish) this.fish(f, t);
    // Ice fishing: the ice sheet covers the fish, except through the holes.
    if (this.ice) { g.save(); g.globalAlpha = 0.93; g.drawImage(this.ice, 0, 0); g.restore(); }
    // Lily pads float above the fish.
    pond.lily.forEach((l, i) => this.lily(l, i));
    this.weather(pond, t);
    for (const f of pond.fx) this.fx(f);
    for (const b of pond.bobbers) this.bobber(b, t, b.id === me, pond);
    for (const f of pond.floats) {
      g.save(); g.globalAlpha = Math.min(1, 2 - f.t); g.font = `800 ${u * (f.small ? 0.5 : 0.75)}px Fredoka, system-ui, sans-serif`; g.textAlign = 'center';
      g.lineWidth = u * 0.14; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(f.text, f.x * u, f.y * u); g.fillStyle = f.color; g.fillText(f.text, f.x * u, f.y * u);
      g.restore();
    }
  }

  /** Rain, storms, fog, night and snow. Bobbers stay visible: fog and darkness clear around them. */
  weather(pond, t) {
    const wx = pond.weather, g = this.g, u = this.u * this.dpr, cw = this.canvas.width, ch = this.canvas.height;
    if (!wx || wx === 'clear') return;
    if (wx === 'fog' || wx === 'night' || wx === 'storm') {
      if (!this.wx || this.wx.width !== cw || this.wx.height !== ch) { this.wx = document.createElement('canvas'); this.wx.width = cw; this.wx.height = ch; }
      const o = this.wx.getContext('2d');
      o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, cw, ch);
      const dark = wx === 'storm' ? Math.max(0, 0.62 - pond.flash * 1.6) : 1;
      o.fillStyle = wx === 'fog' ? 'rgba(225,232,236,.82)' : wx === 'night' ? 'rgba(8,16,40,.78)' : `rgba(12,18,30,${dark})`;
      o.fillRect(0, 0, cw, ch);
      o.globalCompositeOperation = 'destination-out';
      const R = (wx === 'fog' ? 3.2 : 2.6) * u;
      for (const b of pond.bobbers) {
        const gr = o.createRadialGradient(b.x * u, b.y * u, R * 0.3, b.x * u, b.y * u, R);
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        o.fillStyle = gr; o.beginPath(); o.arc(b.x * u, b.y * u, R, 0, Math.PI * 2); o.fill();
      }
      if (wx === 'night') for (const f of pond.fish) if (f.kind === 'golden') { o.beginPath(); o.arc(f.x * u, f.y * u, u * 1.6, 0, Math.PI * 2); o.fill(); }
      g.drawImage(this.wx, 0, 0);
      if (wx === 'storm' && pond.flash > 0.4) { g.fillStyle = `rgba(255,255,255,${(pond.flash - 0.4) * 2})`; g.fillRect(0, 0, cw, ch); }
    }
    if (wx === 'rain' || wx === 'storm') {
      g.save(); g.strokeStyle = 'rgba(220,235,255,.45)'; g.lineWidth = Math.max(1, u * 0.03);
      const n = wx === 'storm' ? 120 : 70;
      g.beginPath();
      for (let i = 0; i < n; i++) { const x = ((i * 97.3 + t * 260 * (1 + (i % 3) * 0.2)) % (cw + 200)) - 100, y = ((i * 53.7 + t * 900) % (ch + 100)) - 50; g.moveTo(x, y); g.lineTo(x - u * 0.25, y + u * 0.7); }
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 18; i++) { const k = (t * 1.7 + i * 0.37) % 1, x = ((i * 211.7) % W) * u, y = ((i * 131.3 + Math.floor(t * 1.7 + i * 0.37) * 7) % H) * u; g.beginPath(); g.arc(x, y, u * (0.1 + k * 0.5), 0, Math.PI * 2); g.globalAlpha = 1 - k; g.stroke(); }
      g.restore();
    }
    if (wx === 'snow') {
      g.save(); g.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 90; i++) { const x = ((i * 123.7 + Math.sin(t + i) * 30 + t * 30) % (cw + 40)) - 20, y = ((i * 77.1 + t * 60 * (1 + (i % 4) * 0.25)) % (ch + 40)) - 20; g.beginPath(); g.arc(x, y, u * (0.05 + (i % 3) * 0.03), 0, Math.PI * 2); g.fill(); }
      g.restore();
    }
  }

  lily(l, i = 0) {
    const g = this.g, u = this.u * this.dpr;
    const art = img[`lily${(i % 3) + 1}`];
    g.save(); g.translate(l.x * u, l.y * u); g.rotate(l.a);
    if (art) {
      const s = l.r * u * 2.1;
      g.shadowColor = 'rgba(0,30,30,.35)'; g.shadowOffsetX = u * 0.1; g.shadowOffsetY = u * 0.14; g.shadowBlur = u * 0.1;
      g.drawImage(art, -s / 2, -s / 2, s, s);
      g.shadowColor = 'transparent';
      if (i % 3 === 1 && img.flower) { const f = s * 0.5; g.rotate(-l.a); g.drawImage(img.flower, s * 0.05, -s * 0.35, f, f); }
      g.restore(); return;
    }
    g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.arc(u * 0.08, u * 0.1, l.r * u, 0.25, Math.PI * 2 - 0.05); g.lineTo(0, 0); g.fill();
    g.fillStyle = '#4caf50'; g.beginPath(); g.arc(0, 0, l.r * u, 0.25, Math.PI * 2 - 0.05); g.lineTo(0, 0); g.closePath(); g.fill();
    g.strokeStyle = '#2e7d32'; g.lineWidth = u * 0.04; g.stroke();
    g.restore();
  }

  fish(f, t) {
    const g = this.g, u = this.u * this.dpr, sp = SPECIES[f.kind];
    const L = sp.len * u * FISH_SCALE;
    g.save();
    g.translate(f.x * u, f.y * u);
    g.rotate(f.a);
    const near = f.st === 'curious' || f.st === 'nibbling' || f.st === 'hooked';
    g.globalAlpha = sp.junk ? 0.8 : near ? 0.95 : 0.55 + (1 - f.depth) * 0.35;
    const art = img[`fish-${f.kind}`] || img[f.kind];
    const wig = Math.sin(f.wig) * (sp.speed ? 0.18 : 0);
    if (art) {
      const asp = art.height / art.width;
      g.rotate(wig * 0.4);
      g.drawImage(art, -L / 2, -L * asp / 2, L, L * asp);
    } else if (sp.junk) this.junk(f, L);
    else {
      // Placeholder fish, seen from above: body, tail, fins, a stripe, an eye.
      const bw = L * (f.kind === 'pike' || f.kind === 'minnow' ? 0.18 : f.kind === 'shark' || f.kind === 'sturgeon' ? 0.24 : 0.3);
      g.fillStyle = 'rgba(0,30,40,.35)';
      g.beginPath(); g.ellipse(u * 0.12, u * 0.18, L * 0.5, bw, 0, 0, Math.PI * 2); g.fill();
      g.save(); g.translate(-L * 0.42, 0); g.rotate(wig);
      g.fillStyle = sp.stripe; g.beginPath(); g.moveTo(0, 0); g.lineTo(-L * 0.28, -bw * 0.95); g.lineTo(-L * 0.2, 0); g.lineTo(-L * 0.28, bw * 0.95); g.closePath(); g.fill();
      g.restore();
      g.fillStyle = sp.stripe;
      g.beginPath(); g.ellipse(-L * 0.02, -bw * 0.95, L * 0.14, bw * 0.35, -0.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(-L * 0.02, bw * 0.95, L * 0.14, bw * 0.35, 0.5, 0, Math.PI * 2); g.fill();
      const gr = g.createLinearGradient(0, -bw, 0, bw);
      gr.addColorStop(0, sp.color); gr.addColorStop(0.5, sp.belly); gr.addColorStop(1, sp.color);
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, L * 0.5, bw, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = u * 0.04; g.stroke();
      g.fillStyle = sp.stripe; g.globalAlpha *= 0.8;
      if (f.kind === 'koi') { for (const [x, y, r] of [[0.1, -0.3, 0.3], [-0.15, 0.25, 0.25], [0.3, 0.1, 0.2]]) { g.beginPath(); g.arc(x * L, y * bw * 2, r * bw * 1.4, 0, Math.PI * 2); g.fill(); } }
      else if (f.kind === 'perch') { for (let i = -2; i <= 2; i++) g.fillRect(i * L * 0.12 - L * 0.02, -bw, L * 0.05, bw * 2); }
      else g.fillRect(-L * 0.35, -bw * 0.12, L * 0.7, bw * 0.24);
      if (f.kind === 'shark') { g.fillStyle = '#56636e'; g.beginPath(); g.moveTo(L * 0.05, 0); g.lineTo(-L * 0.12, -bw * 0.3); g.lineTo(-L * 0.12, bw * 0.3); g.fill(); }
      if (sp.whiskers) { g.strokeStyle = '#3d362e'; g.lineWidth = u * 0.03; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(L * 0.45, s * bw * 0.3); g.quadraticCurveTo(L * 0.62, s * bw * 0.9, L * 0.5, s * bw * 1.5); g.stroke(); } }
      g.globalAlpha = Math.min(1, g.globalAlpha / 0.8);
      g.fillStyle = '#111'; g.beginPath(); g.arc(L * 0.33, -bw * 0.45, Math.max(1, u * 0.05), 0, Math.PI * 2); g.arc(L * 0.33, bw * 0.45, Math.max(1, u * 0.05), 0, Math.PI * 2); g.fill();
    }
    g.restore();
    // The golden fish sparkles.
    if (f.kind === 'golden') {
      g.save(); g.fillStyle = '#fff6b0';
      for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.6, r = L * (0.5 + 0.2 * Math.sin(t * 5 + i)); const s = u * 0.09 * (1 + Math.sin(t * 9 + i)); g.fillRect(f.x * u + Math.cos(a) * r - s / 2, f.y * u + Math.sin(a) * r - s / 2, s, s); }
      g.restore();
    }
  }

  junk(f, L) {
    const g = this.g;
    if (f.kind === 'boot') {
      g.fillStyle = '#5b3d24'; g.beginPath(); g.roundRect(-L * 0.45, -L * 0.18, L * 0.7, L * 0.36, L * 0.1); g.fill();
      g.beginPath(); g.roundRect(-L * 0.45, -L * 0.18, L * 0.3, L * 0.6, L * 0.08); g.fill();
      g.strokeStyle = '#2d1d10'; g.lineWidth = L * 0.04; g.stroke();
    } else if (f.kind === 'can') {
      g.fillStyle = '#9aa3a8'; g.fillRect(-L * 0.4, -L * 0.22, L * 0.8, L * 0.44);
      g.fillStyle = '#b5462e'; g.fillRect(-L * 0.2, -L * 0.22, L * 0.4, L * 0.44);
      g.strokeStyle = '#555'; g.lineWidth = L * 0.04; g.strokeRect(-L * 0.4, -L * 0.22, L * 0.8, L * 0.44);
    } else if (f.kind !== 'chest') {
      const sp = SPECIES[f.kind];
      g.fillStyle = sp.color; g.beginPath(); g.ellipse(0, 0, L * 0.45, L * 0.3, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = L * 0.05; g.stroke();
    } else {
      g.fillStyle = '#7a4b22'; g.fillRect(-L * 0.5, -L * 0.32, L, L * 0.64);
      g.fillStyle = '#e1b23a'; g.fillRect(-L * 0.5, -L * 0.05, L, L * 0.1); g.fillRect(-L * 0.06, -L * 0.32, L * 0.12, L * 0.64);
      g.strokeStyle = '#3b230e'; g.lineWidth = L * 0.05; g.strokeRect(-L * 0.5, -L * 0.32, L, L * 0.64);
    }
  }

  bobber(b, t, mine, pond) {
    const g = this.g, u = this.u * this.dpr;
    const x = b.x * u, y = b.y * u;
    let r = u * 0.32, dip = 0;
    if (b.st === 'nibble') dip = Math.max(0, Math.sin(t * 14)) * 0.25;
    if (b.st === 'bite') dip = 0.55;
    if (b.st === 'reel') dip = 0.3 + Math.sin(t * 20) * 0.1;
    r *= 1 - dip * 0.5;
    // Ripples.
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = u * 0.04;
    const k = (t * (b.st === 'idle' ? 0.6 : 2)) % 1;
    g.beginPath(); g.arc(x, y, u * (0.35 + k * 0.6), 0, Math.PI * 2); g.globalAlpha = 1 - k; g.stroke(); g.globalAlpha = 1;
    // Player color ring, then the bobber.
    g.lineWidth = u * (mine ? 0.12 : 0.08); g.strokeStyle = b.color;
    g.beginPath(); g.arc(x, y, u * 0.48, 0, Math.PI * 2); g.stroke();
    if (img.bobber) g.drawImage(img.bobber, x - r * 1.45, y - r * 1.25, r * 2.9, r * 2.9 * img.bobber.height / img.bobber.width);
    else {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e53935'; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill();
      g.strokeStyle = '#333'; g.lineWidth = u * 0.03; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
    }
    // Name tag.
    g.font = `800 ${u * 0.42}px Fredoka, system-ui, sans-serif`; g.textAlign = 'center';
    const label = b.name.length > 10 ? b.name.slice(0, 9) + '…' : b.name;
    const ty = y - u * 0.72;
    g.lineWidth = u * 0.12; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(label, x, ty); g.fillStyle = b.color === '#ffffff' ? '#fff' : b.color; g.fillText(label, x, ty);
    if (b.st === 'bite') {
      g.font = `900 ${u * 0.9}px Fredoka, system-ui, sans-serif`; g.fillStyle = '#ffeb3b'; g.lineWidth = u * 0.15; g.strokeStyle = '#b71c1c';
      const s = 1 + Math.sin(t * 30) * 0.08;
      g.save(); g.translate(x + u * 0.6, y - u * 0.2); g.scale(s, s); g.strokeText('!', 0, 0); g.fillText('!', 0, 0); g.restore();
    }
    if (b.st === 'reel') {
      // Progress (how close to landing it) and line tension.
      const w = u * 1.6, h = u * 0.18, bx = x - w / 2, by = y + u * 0.62;
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(bx - 2, by - 2, w + 4, h * 2 + 6);
      g.fillStyle = '#4caf50'; g.fillRect(bx, by, w * b.prog, h);
      g.fillStyle = b.tension > 0.7 ? '#f44336' : b.tension > 0.4 ? '#ff9800' : '#ffeb3b'; g.fillRect(bx, by + h + 2, w * Math.min(1, b.tension), h);
      g.font = `800 ${u * 0.36}px Fredoka, system-ui, sans-serif`; g.fillStyle = b.calm ? '#b9f6ca' : '#ff8a80';
      g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = u * 0.1;
      const word = b.calm ? 'REEL!' : 'WAIT!';
      g.strokeText(word, x, by + h * 2 + u * 0.45); g.fillText(word, x, by + h * 2 + u * 0.45);
    }
  }

  fx(f) {
    const g = this.g, u = this.u * this.dpr, x = f.x * u, y = f.y * u;
    const k = f.t;
    if (f.type === 'ring' || f.type === 'nib' || f.type === 'bite') {
      const big = f.type === 'bite' ? 1.6 : f.type === 'nib' ? 0.7 : 1;
      g.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.8 - k)})`; g.lineWidth = u * 0.07;
      for (const d of [0, 0.25]) { const kk = Math.max(0, k - d); g.beginPath(); g.arc(x, y, u * (0.3 + kk * 1.4 * big), 0, Math.PI * 2); g.stroke(); }
      if (f.type === 'bite' && k < 0.5) {
        g.fillStyle = 'rgba(200,240,255,.8)';
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * u * (0.4 + k * 2), y + Math.sin(a) * u * (0.4 + k * 2), u * 0.08, 0, Math.PI * 2); g.fill(); }
      }
    } else if (f.type === 'leap') {
      // The catch jumps out of the water toward the camera and spins away.
      if (k > 1.2) return;
      const sp = SPECIES[f.kind], s = 1 + Math.sin(Math.min(1, k / 1.2) * Math.PI) * 0.7;
      g.save(); g.translate(x, y - Math.sin(Math.min(1, k / 1.2) * Math.PI) * u * 1.5); g.rotate(-0.6 + k * 4); g.scale(s, s); g.globalAlpha = Math.max(0, 1.2 - k);
      this.fish({ ...f, a: 0, wig: k * 30, depth: 0, st: 'hooked', x: 0, y: 0 }, 0);
      g.restore();
      if (k < 0.6) { g.fillStyle = `rgba(220,245,255,${0.8 - k})`; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * u * (0.5 + k * 3), y + Math.sin(a) * u * (0.3 + k * 2), u * 0.1, 0, Math.PI * 2); g.fill(); } }
      void sp;
    } else if (f.type === 'snap' || f.type === 'chomp') {
      if (k > 1.4) return;
      g.save(); g.globalAlpha = Math.max(0, 1.4 - k);
      g.font = `900 ${u * (0.9 + k * 0.4)}px Fredoka, system-ui, sans-serif`; g.textAlign = 'center';
      g.lineWidth = u * 0.16; g.strokeStyle = '#000'; g.fillStyle = f.type === 'chomp' ? '#ff5252' : '#fff';
      const word = f.type === 'chomp' ? 'CHOMP!' : 'SNAP!';
      g.strokeText(word, x, y - u * (0.6 + k)); g.fillText(word, x, y - u * (0.6 + k));
      g.restore();
    }
  }
}

// The fish's own fish-function draws at (0,0) when called from 'leap'; patch fish() to accept that.
