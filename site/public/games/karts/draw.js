// Felt Karts: drawing a race onto a canvas. The track is a road laid across a green felt game
// table, with dice, chips and cards as scenery. Works for the live race and for a mirror of one.
import { W, H, HW, spinnerAngle, KARTS } from './sim.js';
import { hasSprite, personId } from '../../js/people.js';

// ChatGPT art (art/): karts in the 8 colors, item boxes, oil, table props, felt.
const ART = {};
export function art(name) {
  if (!ART[name]) { const img = new Image(); img.src = new URL(`./art/${name}.webp`, import.meta.url).href; ART[name] = img; }
  const img = ART[name];
  return img.complete && img.naturalWidth ? img : null;
}
export const artUrl = (name) => new URL(`./art/${name}.webp`, import.meta.url).href;
export const KART_ART = { '#e53935': 'kart-red', '#1e88e5': 'kart-blue', '#fdd835': 'kart-yellow', '#8e24aa': 'kart-purple', '#43a047': 'kart-green', '#fb8c00': 'kart-orange', '#00acc1': 'kart-teal', '#ec407a': 'kart-pink' };
/** Each kart body in each color: kart-<body>-<color> (the Classic Kart keeps the original pictures). */
export const kartArtName = (i, color) => { const base = KART_ART[color] || 'kart-red'; return !i ? base : `kart-${KARTS[i]?.id || 'classic'}-${base.slice(5)}`; };
export const kartArtUrl = (i, color) => artUrl(kartArtName(i, color));
const PROPS = ['die1', 'die2', 'die3', 'die4', 'die5', 'die6', 'chip-red', 'chip-blue', 'chip-black', 'chip-green', 'card-back', 'card-ace', 'meeple', 'chip-stack', 'felt', 'box', 'oil', 'pad', 'ramp'];
const SPACE = ['space-star', 'space-sparkle', 'space-saturn', 'space-moon', 'space-comet', 'space-shoot', 'space-stars3', 'space-planet'];
// Each track has its own setting, with its own props (size is the long side, in world units).
const THEMES = {
  kitchen: [['k-plate', 150], ['k-bowl', 140], ['k-mug', 105], ['k-fork', 170], ['k-spoon', 150], ['k-salt', 80], ['k-napkin', 130], ['k-cereal', 90]],
  casino: [['c-wheel', 200], ['c-aces', 130], ['c-stack', 105], ['c-spade', 85], ['c-dice', 100], ['c-shoe', 140], ['c-chips', 115], ['c-jack', 105]],
  desert: [['d-die', 130], ['d-cactus', 100], ['d-weed', 70], ['d-dune', 150], ['d-rocks', 120], ['d-skull', 105], ['d-bush', 95]],
  chess: [['ch-king', 120], ['ch-queen', 115], ['ch-knight', 100], ['ch-rook', 105], ['ch-pawn', 75], ['ch-bishop', 105], ['ch-pile', 110], ['ch-clock', 110]],
  candy: [['cd-gumdrop', 90], ['cd-lolly', 120], ['cd-mint', 80], ['cd-cane', 130], ['cd-choc', 120], ['cd-cupcake', 100], ['cd-ginger', 150], ['cd-cotton', 130]],
  pool: [['p-8ball', 70], ['p-9ball', 70], ['p-rack', 150], ['p-cue', 260], ['p-chalk', 50], ['p-dartboard', 140], ['p-darts', 80]],
  toy: [['t-block', 90], ['t-jenga', 130], ['t-train', 140], ['t-duck', 90], ['t-bear', 130], ['t-top', 85], ['t-soldier', 100], ['t-rocket', 120]],
  jungle: [['jg-palm', 150], ['jg-fern', 110], ['jg-hibiscus', 110], ['jg-block', 110], ['jg-tiki', 120], ['jg-torch', 90], ['jg-arch', 140], ['jg-boulder', 110]],
  beach: [['bh-palm', 90], ['bh-umbrella', 80], ['bh-castle', 80], ['bh-lighthouse', 95], ['bh-hut', 90], ['bh-rowboat', 120], ['bh-sailboat', 130], ['bh-star', 60]],
  ruins: [['rn-palm', 130], ['rn-column', 100], ['rn-sphinx', 160], ['rn-arch', 130], ['rn-temple', 170], ['rn-urn', 70], ['rn-pyramid', 160], ['rn-die', 110]],
  neon: [['ne-tower', 170], ['ne-helipad', 160], ['ne-dice', 120], ['ne-suits', 130], ['ne-star', 130], ['ne-lamp', 70], ['ne-tree', 90], ['ne-billboard', 140]],
  snow: [['sn-pine', 120], ['sn-snowman', 90], ['sn-igloo', 130], ['sn-rock', 110], ['sn-penguin', 65], ['sn-sled', 100], ['sn-crystal', 100], ['sn-cabin', 150]],
  lava: [['lv-boulder', 120], ['lv-pool', 130], ['lv-spire', 110], ['lv-tree', 130], ['lv-vent', 100], ['lv-skull', 130], ['lv-embers', 100], ['lv-tiki', 95]],
  city: [['b-house', 75], ['b-hotel', 100], ['b-cards-o', 105], ['b-cards-y', 105], ['b-train', 120], ['b-hat', 90], ['b-car', 105]],
};
// Tracks whose prop pictures haven't arrived yet: no classic table props on them meanwhile.
const NO_PROPS = new Set([]);
const THEME_ART = [...Object.values(THEMES).flat().map(([n]) => n), 'sand', 'star-pad', 'rainbow-ramp', 'star-rail', 'void', 'torpedo-go', 'smoke'];
const MORE = [...SPACE, ...THEME_ART, 'dirt', 'wall-domino', 'wall-plank', 'wall-chips', 'banner', 'spinner', 'balloon', 'item-die', 'item-shield', 'item-chips', 'item-zap', 'podium', ...Array.from({ length: 10 }, (_, i) => `roll${i}`)];
const SPARKS = Array.from({ length: 10 }, (_, i) => `spark${i}`);   // a boost flame: grows (0-5), burns, fades (7-9)
PROPS.concat(Object.values(KART_ART), SPARKS, MORE).forEach(art);   // start loading right away

// Family faces, cut from each character sheet (192px cells): normal, cheering (won), or knocked over (hit).
const FACE_CROP = { idle: [56, 28, 80], win: [56, 2 * 192 + 28, 80], ouch: [36, 3 * 192 + 14, 84] };
const faces = {};
function face(person) {
  if (!person || !hasSprite(person)) return null;
  const id = personId(person);
  if (!faces[id]) { const img = new Image(); img.src = `people/${id}.webp`; faces[id] = img; }
  return faces[id].complete && faces[id].naturalWidth ? faces[id] : null;
}

// Little cached pictures: a face in its colored ring, and a name tag.
const spriteCache = new Map();
function faceSprite(person, mood, r, ring, lw, dpr) {
  const img = face(person);
  const key = `f|${person}|${mood}|${Math.round(r * 2)}|${ring}|${lw.toFixed(1)}|${dpr}|${img ? 1 : 0}`;
  let c = spriteCache.get(key);
  if (c) return c;
  const w = Math.ceil(r * 2 + lw * 2 + 2);
  c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = c.width; c.w = w;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const m = w / 2;
  g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  if (img) { g.save(); g.clip(); const [cx, cy, cs] = FACE_CROP[mood]; g.drawImage(img, cx, cy, cs, cs, m - r, m - r, r * 2, r * 2); g.restore(); }
  g.lineWidth = lw; g.strokeStyle = ring; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.stroke();
  if (spriteCache.size > 400) spriteCache.clear();
  spriteCache.set(key, c);
  return c;
}
function labelSprite(txt, px, color, dpr) {
  const key = `l|${txt}|${px}|${color}|${dpr}`;
  let c = spriteCache.get(key);
  if (c) return c;
  const font = `800 ${px}px system-ui, sans-serif`;
  const meas = document.createElement('canvas').getContext('2d'); meas.font = font;
  const w = Math.ceil(meas.measureText(txt).width + 8), h = Math.ceil(px * 1.35);
  c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); c.w = w; c.h = h;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'bottom';
  g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(txt, w / 2, h - 1);
  g.fillStyle = color; g.fillText(txt, w / 2, h - 1);
  spriteCache.set(key, c);
  return c;
}

// Same scenery every time a track is drawn.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const sceneryCache = new WeakMap();
function scenery(tr) {
  if (!sceneryCache.has(tr)) sceneryCache.set(tr, makeScenery(tr));
  return sceneryCache.get(tr);
}
function makeScenery(tr) {
  if (tr.battle) return [];
  const r = rng(tr.N * 7919 + tr.path[0][0]);
  const out = [];
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
  const clear = (x, y, pad) => tr.path.every(([px, py], j) => Math.hypot(px - x, py - y) > tr.hw[j] + pad)
    && (!tr.shortcut || segD(x, y, tr.shortcut.a, tr.shortcut.b) > 20 + pad)
    && tr.spinners.every((sp) => Math.hypot(sp.x - x, sp.y - y) > 40 + pad);
  const set = THEMES[tr.theme];
  if (!set && NO_PROPS.has(tr.theme)) return out;
  if (set) {
    // Big themed props first, then a sprinkle of the old table pieces between them.
    for (let n = 0; n < 2200 && out.length < 48; n++) {
      const [img, big] = set[Math.floor(r() * set.length)], size = big * (0.8 + r() * 0.4) / 2;
      const x = 40 + r() * (W - 80), y = 40 + r() * (H - 80);
      if (!clear(x, y, size + 12) || out.some((o) => Math.hypot(o.x - x, o.y - y) < size + o.size + 14)) continue;
      // Jungle: nothing standing in the river.
      if (tr.def.river) {
        const rv = tr.def.river; let rd = 1e9;
        for (let i = 0; i < rv.length - 1; i++) { const [ax, ay] = rv[i], [bx, by] = rv[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); rd = Math.min(rd, Math.hypot(x - ax - dx * t, y - ay - dy * t)); }
        if (rd < 95 + size) continue;
      }
      // Beach Island: boats and starfish out at sea; everything else on the strip of sand by the road.
      if (tr.theme === 'beach' && !/boat|star/.test(img)) {
        const d = Math.min(...tr.path.map(([px, py]) => Math.hypot(px - x, py - y)));
        if (d > tr.hwMax + tr.edge + 12) continue;
      }
      out.push({ kind: 'img', x, y, size, img, a: /fork|spoon|train|car|jack|aces|cue|cane|choc|darts/.test(img) ? r() * Math.PI * 2 : r() * 0.5 - 0.25 });
    }
    return out;
  }
  if (tr.theme === 'rainbow') {
    // A few holes torn in space.
    for (let n = 0; n < 400 && out.length < 5; n++) {
      const x = 80 + r() * (W - 160), y = 80 + r() * (H - 160), size = 55 + r() * 30;
      if (!clear(x, y, size + 20) || out.some((o) => Math.hypot(o.x - x, o.y - y) < size + o.size + 60)) continue;
      out.push({ kind: 'img', x, y, size, img: 'void', a: r() * 0.6, flat: 1 });
    }
  }
  for (let n = 0; n < 1300 && out.length < 86; n++) {
    const kind = ['die', 'chip', 'card', 'chip', 'die'][Math.floor(r() * 5)];
    const x = 40 + r() * (W - 80), y = 40 + r() * (H - 80);
    const size = kind === 'card' ? 30 : kind === 'die' ? 16 : 13;
    if (!clear(x, y, size + 20) || out.some((o) => Math.hypot(o.x - x, o.y - y) < size + o.size + 10)) continue;
    const n = 1 + Math.floor(r() * 6), pick = r();
    if (tr.theme === 'rainbow') {
      const img = SPACE[Math.floor(pick * SPACE.length)], big = /saturn|planet|moon/.test(img);
      out.push({ kind: 'space', x, y, size: big ? 26 + r() * 14 : 14 + r() * 8, img, a: /comet|shoot/.test(img) ? 0 : r() * 0.6 - 0.3, n });
      continue;
    }
    const img = kind === 'die' ? `die${n}` : kind === 'card' ? (pick < 0.5 ? 'card-back' : 'card-ace')
      : pick < 0.15 ? 'meeple' : pick < 0.3 ? 'chip-stack' : ['chip-red', 'chip-blue', 'chip-black', 'chip-green'][Math.floor(pick * 40) % 4];
    out.push({ kind, x, y, size, img, a: r() * Math.PI, n, c: ['#d32f2f', '#1565c0', '#212121', '#2e7d32', '#f9a825'][Math.floor(r() * 5)], suit: ['♥', '♠', '♦', '♣'][Math.floor(r() * 4)] });
  }
  return out;
}

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };

const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/** The felt, scenery and road, in world units. Drawn once per track and size, then reused. */
const PIECE = 6;   // road points per drawn piece
const RAINBOW = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'];
/** The road's outline, built once per track and reused every frame. */
function roadPaths(tr) {
  if (!tr.p2d) {
    // The road, with gaps left out (Rainbow Felt's jumps), plus any stretch that passes over another.
    const gapped = tr.gaps?.length, p2 = new Path2D();
    let pen = false;
    tr.path.forEach((p, i) => {
      if (gapped && tr.gapAt(i)) { pen = false; return; }
      if (pen) p2.lineTo(p[0], p[1]); else { p2.moveTo(p[0], p[1]); pen = true; }
    });
    if (!gapped) p2.closePath(); else if (!tr.gapAt(0)) p2.lineTo(tr.path[0][0], tr.path[0][1]);
    tr.p2d = p2;
    tr.p2over = (tr.over || []).map(([a, b]) => { const q = new Path2D(); for (let i = a; i <= b; i++) (i === a ? q.moveTo : q.lineTo).call(q, tr.path[i][0], tr.path[i][1]); return q; });
    // Runs of road between gaps, as lists of point numbers (a closed loop ends back at its start).
    const runs = [];
    if (!gapped) runs.push([...tr.path.keys(), 0]);
    else {
      let cur = [];
      for (let i = 0; i < tr.N; i++) { if (tr.gapAt(i)) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(i); }
      if (cur.length > 1) { if (runs.length && runs[0][0] === 0) runs[0] = cur.concat(runs[0]); else runs.push(cur); }
    }
    tr.rp = roadPieces(tr, runs, p2);
    tr.rpOver = (tr.over || []).map(([a, b], k) => roadPieces(tr, [Array.from({ length: b - a + 1 }, (_, j) => a + j)], tr.p2over[k]));
  }
  return tr.p2d;
}

/** Cut a run of road into short pieces, each drawn at the road's width there. */
function roadPieces(tr, runs, full) {
  const segs = [];
  for (const L of runs) {
    for (let c = 0; c < L.length - 1; c += PIECE) {
      const q = new Path2D(), qo = new Path2D(), end = Math.min(L.length - 1, c + PIECE), endo = Math.min(L.length - 1, end + 1);
      for (let j = c; j <= end; j++) (j === c ? q.moveTo : q.lineTo).call(q, tr.path[L[j]][0], tr.path[L[j]][1]);
      for (let j = c; j <= endo; j++) (j === c ? qo.moveTo : qo.lineTo).call(qo, tr.path[L[j]][0], tr.path[L[j]][1]);
      // p: exactly this piece (for see-through layers); po: a point longer, so solid layers join seamlessly.
      segs.push({ p: q, po: qo, hw: tr.hw[L[Math.min(end, c + (PIECE >> 1))]], off: L[c] * 9 });
    }
  }
  return { full, segs };
}

/**
 * Stroke the road at its own width everywhere: w(hw) gives the line width for a piece whose half-width
 * is hw. Each layer goes all the way round before the next starts, so the pieces join invisibly.
 */
function strokeRoad(g, rp, w, solid = true) {
  if (!rp.segs) { g.lineWidth = w(HW); g.stroke(rp); return; }
  const base = g.lineDashOffset, dashed = g.getLineDash().length > 0;
  for (const sg of rp.segs) { g.lineWidth = w(sg.hw); if (dashed) g.lineDashOffset = base + sg.off; g.stroke(solid ? sg.po : sg.p); }
  g.lineDashOffset = base;
}

function paintTrack(g, tr, cull = null) {
  if (!tr.battle) roadPaths(tr);
  const seen = (x, y, pad = 60) => !cull || Math.hypot(x - cull.x, y - cull.y) < cull.r + pad;
  const felt = art('felt');
  if (tr.theme === 'rainbow') {
    // Rainbow Felt: midnight-blue felt with stars.
    g.fillStyle = '#0d1440'; g.fillRect(0, 0, W, H);
    if (felt) { g.save(); g.globalAlpha = 0.18; g.globalCompositeOperation = 'luminosity'; g.scale(0.6, 0.6); g.fillStyle = g.createPattern(felt, 'repeat'); g.fillRect(0, 0, W / 0.6, H / 0.6); g.restore(); }
    for (let i = 0; i < 260; i++) { const x = (i * 977.3) % W, y = (i * 613.7) % H, r = 1 + (i % 3); if (!seen(x, y)) continue; g.fillStyle = i % 7 ? 'rgba(255,255,255,.7)' : '#fff59d'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  } else if (tr.theme === 'kitchen') {
    // A wooden kitchen table: long planks with grain.
    const rr = rng(3);
    for (let y = 0, i = 0; y < H; y += 150, i++) {
      g.fillStyle = ['#b9824e', '#ad7644', '#c08a55', '#a97142'][i % 4]; g.fillRect(0, y, W, 150);
      g.strokeStyle = 'rgba(80,45,20,.18)'; g.lineWidth = 3;
      for (let k = 0; k < 7; k++) { const yy = y + 12 + rr() * 126; if (!seen(W / 2, yy, W)) continue; g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= W; x += 120) g.lineTo(x, yy + Math.sin(x / 300 + k) * 6); g.stroke(); }
      g.fillStyle = 'rgba(60,30,10,.5)'; g.fillRect(0, y, W, 4);
      for (let x = (i % 2) * 400 + 300; x < W; x += 800) g.fillRect(x, y, 4, 150);
    }
  } else if (tr.theme === 'jungle') {
    // Jungle: deep green, leafy, with a river winding through (bridges where the road crosses).
    g.fillStyle = '#2e7d32'; g.fillRect(0, 0, W, H);
    const rr = rng(21);
    for (let i = 0; i < 700; i++) { const x = rr() * W, y = rr() * H, r = 14 + rr() * 30, ci = Math.floor(rr() * 5), rot = rr() * 3; if (!seen(x, y, r)) continue; g.fillStyle = ['#1b5e20', '#388e3c', '#43a047', '#2e7d32', '#66bb6a'][ci]; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rot, 0, Math.PI * 2); g.fill(); }
    if (tr.def.river) {
      const rv = new Path2D(); tr.def.river.forEach(([x, y], i) => (i ? rv.lineTo(x, y) : rv.moveTo(x, y)));
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = '#5d4037'; g.lineWidth = 190; g.stroke(rv);
      g.strokeStyle = '#0f6f8f'; g.lineWidth = 160; g.stroke(rv);
      g.strokeStyle = '#26a7c9'; g.lineWidth = 118; g.stroke(rv);
      g.setLineDash([30, 60]); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 6; g.stroke(rv); g.setLineDash([]);
    }
  } else if (tr.theme === 'ruins') {
    // Desert ruins: sand with red-rock mesas.
    const sand = art('sand');
    if (sand) { g.save(); g.scale(0.9, 0.9); g.fillStyle = g.createPattern(sand, 'repeat'); g.fillRect(0, 0, W / 0.9, H / 0.9); g.restore(); } else { g.fillStyle = '#e2b866'; g.fillRect(0, 0, W, H); }
    // Mesas, kept clear of the road (worked out once per track).
    if (!tr.mesas) {
      const rr = rng(33); tr.mesas = [];
      for (let i = 0; i < 70 && tr.mesas.length < 36; i++) {
        const x = rr() * W, y = rr() * H, r = 60 + rr() * 90;
        if (tr.path.some(([px, py], j) => Math.hypot(px - x, py - y) < r + tr.hw[j] + 24)) continue;
        tr.mesas.push([x, y, r]);
      }
    }
    for (const [x, y, r] of tr.mesas) {
      if (!seen(x, y, r)) continue;
      g.fillStyle = '#8d4a2b'; g.beginPath(); g.ellipse(x + 10, y + 14, r, r * 0.75, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c56a3c'; g.beginPath(); g.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d98a55'; g.beginPath(); g.ellipse(x - r * 0.15, y - r * 0.12, r * 0.6, r * 0.42, 0, 0, Math.PI * 2); g.fill();
    }
    // The canyon you jump across.
    for (const gp of tr.gaps || []) {
      const a = tr.path[gp.i0], b = tr.path[gp.i1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!seen(cx, cy, 500)) continue;
      g.save(); g.translate(cx, cy); g.rotate(gp.a);
      g.fillStyle = '#7a3b1f'; g.beginPath(); g.roundRect(-len / 2 - 14, -300, len + 28, 600, 40); g.fill();
      g.fillStyle = '#4a2010'; g.beginPath(); g.roundRect(-len / 2, -300, len, 600, 30); g.fill();
      g.fillStyle = '#2a8fbf'; g.fillRect(-len * 0.18, -300, len * 0.36, 600);
      g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = -280; y < 300; y += 60) g.fillRect(-len * 0.1, y, len * 0.2, 6);
      g.restore();
    }
  } else if (tr.theme === 'neon') {
    // Neon City at night: dark blocks of buildings with lit windows.
    g.fillStyle = '#120d2b'; g.fillRect(0, 0, W, H);
    const rr = rng(44);
    for (let x = 0; x < W; x += 200) for (let y = 0; y < H; y += 200) {
      if (!seen(x + 100, y + 100, 150)) continue;
      const rr = rng(44 + x * 7 + y * 131);   // per block, so every tile agrees
      const c = ['#2a2155', '#1f2b5a', '#33204f'][Math.floor(rr() * 3)];
      g.fillStyle = c; g.fillRect(x + 24, y + 24, 152, 152);
      g.strokeStyle = rr() < 0.5 ? '#ff4fd8' : '#40e0ff'; g.lineWidth = 3; g.strokeRect(x + 24, y + 24, 152, 152);
      for (let wx = x + 38; wx < x + 168; wx += 22) for (let wy = y + 38; wy < y + 168; wy += 22) { if (rr() < 0.45) continue; g.fillStyle = ['#ffe066', '#7df9ff', '#ff8ae2'][Math.floor(rr() * 3)]; g.fillRect(wx, wy, 9, 9); }
    }
  } else if (tr.theme === 'beach') {
    // Beach Island: open sea all around; a strip of sand along the road (go past it and you're in the water).
    g.fillStyle = '#1d9bc4'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 5;
    for (let y = 40; y < H; y += 70) { if (!seen(W / 2, y, W)) continue; g.beginPath(); for (let x = 0; x <= W; x += 30) g.lineTo(x, y + Math.sin(x / 90 + y) * 8); g.stroke(); }
    if (tr.p2d) {
      const band = (hw) => (hw + tr.edge) * 2 + 10;
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = '#e4f5fa'; strokeRoad(g, tr.rp, (hw) => band(hw) + 28);
      g.strokeStyle = '#7fd3e6'; strokeRoad(g, tr.rp, (hw) => band(hw) + 16);
      g.strokeStyle = '#f2d79b'; strokeRoad(g, tr.rp, band);
      g.strokeStyle = '#7cb342'; strokeRoad(g, tr.rp, (hw) => hw * 2 + 40);
    }
  } else if (tr.theme === 'snow') {
    // Snow Peak: snowfields with blue drifts.
    g.fillStyle = '#f2f7fc'; g.fillRect(0, 0, W, H);
    const rr = rng(55);
    for (let i = 0; i < 160; i++) { const x = rr() * W, y = rr() * H, r = 40 + rr() * 90, rot = rr() * 0.6; if (!seen(x, y, r)) continue; g.fillStyle = 'rgba(160,190,225,.35)'; g.beginPath(); g.ellipse(x, y, r, r * 0.45, rot, 0, Math.PI * 2); g.fill(); }
  } else if (tr.theme === 'lava') {
    // Lava Volcano: a sea of lava; the road runs along the top of dark rock (go off it and you fall in).
    g.fillStyle = '#c62800'; g.fillRect(0, 0, W, H);
    const rr = rng(66);
    for (let i = 0; i < 260; i++) { const x = rr() * W, y = rr() * H, r = 20 + rr() * 70, hot = rr() < 0.5, rot = rr() * 3; if (!seen(x, y, r)) continue; g.fillStyle = hot ? '#ff8f00' : '#ffca28'; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(x, y, r, r * 0.6, rot, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
    if (tr.p2d) {
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = '#1d1414'; strokeRoad(g, tr.rp, (hw) => (hw + tr.edge) * 2 + 34);
      g.strokeStyle = '#3e2c2c'; strokeRoad(g, tr.rp, (hw) => (hw + tr.edge) * 2 + 16);
    }
  } else if (tr.theme === 'chess') {
    // A giant chessboard inside a wooden frame.
    const S = 150;
    for (let y = 0, r = 0; y < H; y += S, r++) for (let x = 0, c = 0; x < W; x += S, c++) {
      if (!seen(x + S / 2, y + S / 2, S)) continue;
      g.fillStyle = (r + c) % 2 ? '#7a5233' : '#efe1c0'; g.fillRect(x, y, S, S);
    }
    g.strokeStyle = '#4e2f17'; g.lineWidth = 60; g.strokeRect(30, 30, W - 60, H - 60);
    g.strokeStyle = '#d4a537'; g.lineWidth = 6; g.strokeRect(63, 63, W - 126, H - 126);
  } else if (tr.theme === 'pool') {
    // A pool table: green cloth, wooden rails with diamonds, and six pockets.
    g.fillStyle = '#1b7a45'; g.fillRect(0, 0, W, H);
    if (felt) { g.save(); g.globalAlpha = 0.35; g.scale(0.6, 0.6); g.fillStyle = g.createPattern(felt, 'repeat'); g.fillRect(0, 0, W / 0.6, H / 0.6); g.restore(); }
    g.strokeStyle = '#5b3417'; g.lineWidth = 80; g.strokeRect(40, 40, W - 80, H - 80);
    g.strokeStyle = '#0f5a33'; g.lineWidth = 14; g.strokeRect(87, 87, W - 174, H - 174);
    g.fillStyle = '#f5e6c8';
    for (let i = 1; i < 8; i++) { const x = (W * i) / 8; for (const y of [40, H - 40]) { g.beginPath(); g.ellipse(x, y, 9, 6, 0, 0, Math.PI * 2); g.fill(); } }
    for (let i = 1; i < 4; i++) { const y = (H * i) / 4; for (const x of [40, W - 40]) { g.beginPath(); g.ellipse(x, y, 6, 9, 0, 0, Math.PI * 2); g.fill(); } }
    for (const [x, y] of [[70, 70], [W / 2, 55], [W - 70, 70], [70, H - 70], [W / 2, H - 55], [W - 70, H - 70]]) {
      g.fillStyle = '#3e2410'; g.beginPath(); g.arc(x, y, 62, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#0b0b0b'; g.beginPath(); g.arc(x, y, 48, 0, Math.PI * 2); g.fill();
    }
  } else if (tr.theme === 'candy') {
    // Candy land: pink frosting, wavy icing and sprinkles.
    g.fillStyle = '#fbd3e3'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 26;
    for (let y = 120; y < H; y += 260) { if (!seen(W / 2, y, W)) continue; g.beginPath(); for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x / 140) * 30); g.stroke(); }
    const rr = rng(11), cols = ['#ff4081', '#7c4dff', '#00e5ff', '#76ff03', '#ffea00', '#ff9100'];
    for (let i = 0; i < 900; i++) {
      const x = rr() * W, y = rr() * H, a = rr() * Math.PI, c = cols[Math.floor(rr() * cols.length)];
      if (!seen(x, y, 20)) continue;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.roundRect(-7, -2.5, 14, 5, 2.5); g.fill(); g.restore();
    }
  } else if (tr.theme === 'toy') {
    // A playroom floor far below the block towers, with a big round rug.
    for (let x = 0, i = 0; x < W; x += 120, i++) { g.fillStyle = i % 2 ? '#d4a067' : '#c99560'; g.fillRect(x, 0, 120, H); g.fillStyle = 'rgba(90,50,20,.35)'; g.fillRect(x, 0, 3, H); }
    for (const [r, c] of [[620, '#3f6fb5'], [540, '#f4f1e8'], [470, '#e25b45'], [400, '#3f6fb5'], [320, '#f2c14e'], [240, '#3f6fb5']]) { g.fillStyle = c; g.beginPath(); g.ellipse(W / 2, H / 2, r * 1.5, r, 0, 0, Math.PI * 2); g.fill(); }
  } else if (tr.theme === 'desert') {
    const sand = art('sand');
    if (sand) { g.save(); g.scale(0.9, 0.9); g.fillStyle = g.createPattern(sand, 'repeat'); g.fillRect(0, 0, W / 0.9, H / 0.9); g.restore(); } else { g.fillStyle = '#e0b45c'; g.fillRect(0, 0, W, H); }
  } else if (tr.theme === 'city') {
    // A board-game town: green park, with a ring of colored property squares round the edge.
    g.fillStyle = '#cfe3b4'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(70,110,60,.12)'; g.lineWidth = 2;
    for (let x = 0; x < W; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 100) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const cols = ['#8d5524', '#81d4fa', '#ec407a', '#ff9800', '#e53935', '#fdd835', '#43a047', '#1e3a8a'], S = 110, B = 60;
    let i = 0;
    const sq = (x, y, w, h, band) => { g.fillStyle = '#f4efdc'; g.fillRect(x, y, w, h); g.fillStyle = cols[Math.floor(i++ / 3) % cols.length]; g.fillRect(...band); g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(x, y, w, h); };
    for (let x = B; x < W - B - S; x += S) { sq(x, 0, S, B, [x, B - 18, S, 18]); }
    for (let y = B; y < H - B; y += S) { sq(W - B, y, B, Math.min(S, H - B - y), [W - B, y, 18, Math.min(S, H - B - y)]); }
    for (let x = W - B - S; x >= B; x -= S) { sq(x, H - B, S, B, [x, H - B, S, 18]); }
    for (let y = H - B - S; y >= B; y -= S) { sq(0, y, B, S, [B - 18, y, 18, S]); }
    for (const [x, y] of [[0, 0], [W - B, 0], [0, H - B], [W - B, H - B]]) { g.fillStyle = '#f4efdc'; g.fillRect(x, y, B, B); g.strokeStyle = '#333'; g.strokeRect(x, y, B, B); }
  } else if (felt) {
    g.save(); g.scale(0.6, 0.6); g.fillStyle = g.createPattern(felt, 'repeat'); g.fillRect(0, 0, W / 0.6, H / 0.6); g.restore();
    if (tr.theme === 'casino') {
      // A casino table: a gold rail, and a padded edge.
      g.strokeStyle = '#3b1f10'; g.lineWidth = 60; g.strokeRect(30, 30, W - 60, H - 60);
      g.strokeStyle = '#d4a537'; g.lineWidth = 8; g.strokeRect(62, 62, W - 124, H - 124);
    }
  } else { g.fillStyle = '#2a7a46'; g.fillRect(0, 0, W, H); }
  const grd = g.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1500);
  grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#5d3a1a'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
  for (const o of scenery(tr)) if (seen(o.x, o.y)) drawProp(g, o);
  if (tr.battle) { paintArena(g, tr); return; }
  const road = tr.rp;
  const line = () => { g.beginPath(); };
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (tr.shortcut) {
    // The dirt shortcut: bumpy and slow, unless you hit it with a rocket.
    const { a, b } = tr.shortcut;
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 40; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.strokeStyle = '#9c7446'; g.lineWidth = 34; g.stroke();
    g.setLineDash([3, 9]); g.strokeStyle = 'rgba(70,45,20,.55)'; g.lineWidth = 26; g.stroke(); g.setLineDash([]);
  }
  if (tr.theme === 'toy') {
    // Block towers: a deep shadow on the floor far below makes the road stand up high.
    g.strokeStyle = 'rgba(40,20,5,.35)'; g.lineWidth = HW * 2 + 14; g.save(); g.translate(22, 30); g.stroke(road.full); g.restore();
  }
  line(); g.strokeStyle = '#2a211b'; strokeRoad(g, road, (hw) => hw * 2 + 22);   // a dark outline
  roadStyle(g, tr, road);
  if (tr.theme === 'jungle') paintBridges(g, tr, seen);
  paintOver(g, tr);
  // Gaps: a ramp at the edge, and a dotted trail of sparkles showing where you'll fly.
  if (tr.gaps?.length) {
    for (const gp of tr.gaps) {
      const a = tr.path[gp.i0], b = tr.path[gp.i1];
      g.save(); g.setLineDash([4, 22]); g.lineWidth = 6; g.strokeStyle = gp.kind === 'star' ? 'rgba(255,235,59,.75)' : 'rgba(255,255,255,.4)';
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore();
      g.save(); g.translate(a[0], a[1]); g.rotate(gp.a);
      const sp = art(gp.kind === 'star' ? 'star-pad' : tr.theme === 'rainbow' ? 'rainbow-ramp' : 'ramp');
      if (sp) {
        if (gp.kind === 'star') { g.shadowColor = '#fff176'; g.shadowBlur = 30; g.rotate(Math.PI / 2); g.drawImage(sp, -50, -8, 100, 100 * sp.naturalHeight / sp.naturalWidth); }
        else { const w = 70, h = tr.hw[gp.i0] * 2 + 12; g.drawImage(sp, 10 - w, -h / 2, w, h); }   // high end at the gap's edge
      } else if (gp.kind === 'star') {
        g.fillStyle = '#fdd835'; g.strokeStyle = '#fff59d'; g.lineWidth = 4; g.shadowColor = '#fff176'; g.shadowBlur = 30;
        g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 46, t = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(-24 + Math.cos(t) * r, Math.sin(t) * r); } g.closePath(); g.fill(); g.stroke();
      } else {
        const ri = art('ramp'), h = tr.hw[gp.i0]; if (ri) g.drawImage(ri, -34, -h, 32, h * 2); else { g.fillStyle = '#a1887f'; g.fillRect(-30, -h, 28, h * 2); }
      }
      g.restore();
    }
  }
  const a = tr.tangent(0), p = tr.path[0];
  g.save(); g.translate(p[0], p[1]); g.rotate(a);
  const h0 = Math.ceil(tr.hw[0] / 8) * 8;
  for (let r = 0; r < 2; r++) for (let y = -h0; y < h0; y += 8) { g.fillStyle = ((y + h0) / 8 + r) % 2 === 0 ? '#fff' : '#111'; g.fillRect(r * 6 - 6, y, 6, 8); }
  // The start/finish banner, strung across the road between two chip-stack posts.
  const bn = art('banner');
  if (bn) { const len = h0 * 2 + 64, th = len * bn.naturalHeight / bn.naturalWidth; g.rotate(Math.PI / 2); g.drawImage(bn, -len / 2, -th / 2, len, th); }
  g.restore();
  const pi = art('pad'), ri = art('ramp');
  for (const q of tr.pads) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); if (pi) g.drawImage(pi, -20, -12, 40, 24); else { g.fillStyle = '#fdd835'; g.fillRect(-18, -10, 36, 20); } g.restore(); }
  for (const q of tr.ramps) { g.save(); g.translate(q.x, q.y); g.rotate(q.a); if (ri) g.drawImage(ri, -16, -q.hw, 32, q.hw * 2); else { g.fillStyle = '#a1887f'; g.fillRect(-14, -q.hw, 28, q.hw * 2); } g.restore(); }
  for (const s of tr.spinners) { const si = art('spinner'); if (si) g.drawImage(si, s.x - 20, s.y - 20, 40, 40); }
}

/** Battle: the open table; walls are rows of dice (big blocks get a wooden fill with dice along the edge). */
function paintArena(g, tr) {
  const c = tr.circle;
  if (c) {
    // Dirt Bowl: a big round dirt floor ringed with stacks of poker chips.
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(c.x + 10, c.y + 14, c.r + 30, 0, Math.PI * 2); g.fill();
    // Packed dirt: warm browns, darker toward the rim, speckles and pebbles, and tire tracks going round.
    const dg = g.createRadialGradient(c.x, c.y, 40, c.x, c.y, c.r + 20);
    dg.addColorStop(0, '#c99560'); dg.addColorStop(0.7, '#b07a45'); dg.addColorStop(1, '#8a5a2e');
    g.fillStyle = dg; g.beginPath(); g.arc(c.x, c.y, c.r + 20, 0, Math.PI * 2); g.fill();
    const rr = rng(7);
    for (let i = 0; i < 900; i++) {
      const a = rr() * Math.PI * 2, d = Math.sqrt(rr()) * c.r, x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d;
      g.fillStyle = rr() < 0.5 ? 'rgba(90,55,25,.25)' : 'rgba(235,200,150,.25)'; g.fillRect(x, y, 3 + rr() * 5, 3 + rr() * 5);
    }
    for (let i = 0; i < 40; i++) {
      const a = rr() * Math.PI * 2, d = Math.sqrt(rr()) * (c.r - 40), x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d, r = 5 + rr() * 9;
      g.fillStyle = '#7d6a58'; g.beginPath(); g.ellipse(x + 2, y + 3, r, r * 0.7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b9a690'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2); g.fill();
    }
    g.save(); g.setLineDash([8, 8]); g.strokeStyle = 'rgba(70,40,15,.28)'; g.lineWidth = 10;
    for (const f of [0.3, 0.55, 0.78]) { g.beginPath(); g.ellipse(c.x, c.y, c.r * f, c.r * f * 0.9, f, 0, Math.PI * 2); g.stroke(); }
    g.restore();
    g.strokeStyle = '#5a3818'; g.lineWidth = 8; g.beginPath(); g.arc(c.x, c.y, c.r + 4, 0, Math.PI * 2); g.stroke();
    const st = art('chip-stack'), n = Math.round((2 * Math.PI * (c.r + 22)) / 52);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = c.x + Math.cos(a) * (c.r + 22), y = c.y + Math.sin(a) * (c.r + 22);
      if (st) g.drawImage(st, x - 28, y - 30, 56, 60); else { g.fillStyle = i % 2 ? '#e53935' : '#fafafa'; g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill(); }
    }
  }
  // Block Fort: raised toy blocks with ramps (a long shadow and a darker front face make them stand up).
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };
  for (const b of tr.blocks || []) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(b.x + 26, b.y + 34, b.w, b.h); }
  for (const b of tr.blocks || []) {
    for (const r of b.ramps) {
      // The ramp: a wooden slope with stripes across it, lighter toward the top.
      const gr = r.dx ? g.createLinearGradient(r.x, 0, r.x + r.w, 0) : g.createLinearGradient(0, r.y, 0, r.y + r.h);
      const lo = '#8a5a2b', hi = '#d9a066';
      gr.addColorStop(0, r.dx < 0 || r.dy < 0 ? hi : lo); gr.addColorStop(1, r.dx < 0 || r.dy < 0 ? lo : hi);
      g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
      g.strokeStyle = 'rgba(60,35,15,.55)'; g.lineWidth = 3;
      if (r.dx) for (let x = r.x + 14; x < r.x + r.w; x += 18) { g.beginPath(); g.moveTo(x, r.y); g.lineTo(x, r.y + r.h); g.stroke(); }
      else for (let y = r.y + 14; y < r.y + r.h; y += 18) { g.beginPath(); g.moveTo(r.x, y); g.lineTo(r.x + r.w, y); g.stroke(); }
      g.strokeStyle = '#3e2410'; g.lineWidth = 4; g.strokeRect(r.x, r.y, r.w, r.h);
      // Chevrons pointing up the ramp.
      g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.rotate(Math.atan2(r.dy, r.dx));
      g.strokeStyle = '#fdd835'; g.lineWidth = 7; g.lineCap = 'round';
      for (const o of [-30, 0, 30]) { g.beginPath(); g.moveTo(o - 12, -22); g.lineTo(o + 10, 0); g.lineTo(o - 12, 22); g.stroke(); }
      g.restore();
    }
    // Front face (the side toward the bottom of the screen) to show height, then the top.
    g.fillStyle = shade(b.color, 0.55); g.fillRect(b.x, b.y + b.h - 4, b.w, 26);
    g.fillStyle = b.color; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 16); g.fill();
    g.fillStyle = shade(b.color, 1.18); g.beginPath(); g.roundRect(b.x + 18, b.y + 18, b.w - 36, b.h - 36, 12); g.fill();
    g.strokeStyle = shade(b.color, 0.75); g.lineWidth = 6; g.beginPath(); g.roundRect(b.x + 18, b.y + 18, b.w - 36, b.h - 36, 12); g.stroke();
    g.strokeStyle = shade(b.color, 0.45); g.lineWidth = 6; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 16); g.stroke();
    // Studs, like a toy building block.
    g.fillStyle = shade(b.color, 1.3);
    for (let y = b.y + 75; y < b.y + b.h - 40; y += 150) for (let x = b.x + 90; x < b.x + b.w - 40; x += 175) { g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.fill(); }
  }
  g.fillStyle = 'rgba(0,0,0,.3)';
  for (const w of tr.walls) g.fillRect(w.x + 8, w.y + 10, w.w, w.h);
  let n = 0;
  for (const w of tr.walls) {
    const t = Math.min(w.w, w.h);
    if (t > 90) {
      // A big block: a wooden box.
      g.fillStyle = '#6d4425'; g.fillRect(w.x, w.y, w.w, w.h);
      g.strokeStyle = '#4a2c14'; g.lineWidth = 3;
      for (let y = w.y + 30; y < w.y + w.h; y += 30) { g.beginPath(); g.moveTo(w.x, y); g.lineTo(w.x + w.w, y); g.stroke(); }
      g.strokeStyle = '#2e1a0b'; g.lineWidth = 6; g.strokeRect(w.x + 3, w.y + 3, w.w - 6, w.h - 6);
      continue;
    }
    // Square posts in the Dirt Bowl: tall stacks of chips.
    if (tr.def.wall === 'wall-chips' && Math.abs(w.w - w.h) < 10) {
      const cs = art('chip-stack');
      if (cs) { const sz = w.w * 1.25; g.drawImage(cs, w.x + w.w / 2 - sz / 2, w.y + w.h / 2 - sz / 2, sz, sz * cs.naturalHeight / cs.naturalWidth); continue; }
    }
    // Long thin walls: a row of dominoes, or a wooden plank (the arena picks).
    const strip = art(tr.def.wall || 'wall-domino');
    if (strip) {
      const L = Math.max(w.w, w.h), tile = t * strip.naturalWidth / strip.naturalHeight;
      g.save(); g.translate(w.x, w.y);
      if (w.h > w.w) { g.translate(w.w, 0); g.rotate(Math.PI / 2); }
      for (let x0 = 0; x0 < L; x0 += tile) {
        const len = Math.min(tile, L - x0);
        g.drawImage(strip, 0, 0, strip.naturalWidth * len / tile, strip.naturalHeight, x0, 0, len, t);
      }
      g.restore();
      continue;
    }
    const cnt = Math.max(1, Math.round(Math.max(w.w, w.h) / t));
    for (let i = 0; i < cnt; i++) {
      const di = art(`die${(n++ % 6) + 1}`);
      const x = w.w > w.h ? w.x + (w.w / cnt) * i : w.x, y = w.w > w.h ? w.y : w.y + (w.h / cnt) * i;
      const bw = w.w > w.h ? w.w / cnt : w.w, bh = w.w > w.h ? w.h : w.h / cnt;
      if (di) g.drawImage(di, x - 1, y - 1, bw + 2, bh + 2); else { g.fillStyle = '#fafafa'; g.fillRect(x, y, bw, bh); }
    }
  }
}
const artReady = () => PROPS.every((n) => art(n)) && MORE.every((n) => art(n));

/** Shared by the whole-track view and the follow cam. */
class Painter {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.trails = {}; this.fx = {};
  }

  /** Item boxes, oil, karts. The world transform must already be set on g. */
  drawThings(g, view, opt, now) {
    const kz = opt.kz || 1;   // the whole-track view on a big table draws karts and items a bit bigger
    const bi = art('box');
    for (const b of view.boxes) {
      if (b.t > 0) continue;
      if (bi) { const z = (22 + Math.sin(now / 250 + b.x) * 1.5) * kz; g.drawImage(bi, b.x - z / 2, b.y - z / 2, z, z); continue; }
      g.save(); g.translate(b.x, b.y); g.rotate(now / 400);
      g.fillStyle = 'rgba(255,213,79,.92)'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(-8, -8, 16, 16, 3); g.fill(); g.stroke();
      g.restore();
    }
    const oi = art('oil'), ci = art('item-chips');
    for (const s of view.slicks) {
      if (s.kind === 'chips' && ci) { g.drawImage(ci, s.x - 16 * kz, s.y - 16 * kz, 32 * kz, 32 * kz); continue; }
      if (oi) { g.drawImage(oi, s.x - 16 * kz, s.y - 13 * kz, 32 * kz, 26 * kz); continue; }
      g.fillStyle = 'rgba(15,15,25,.88)'; g.beginPath(); g.ellipse(s.x, s.y, 13, 9, 0.4, 0, Math.PI * 2); g.fill();
    }
    // The spinner's arm sweeps across the road.
    for (const sp of view.tr.spinners || []) {
      const a = spinnerAngle(view.t || 0, sp.ph);
      g.save(); g.translate(sp.x, sp.y); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(4, -3, sp.len, 12);
      g.fillStyle = '#8d5a2b'; g.strokeStyle = '#3e2410'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(0, -6, sp.len, 12, 5); g.fill(); g.stroke();
      g.fillStyle = '#fdd835'; g.beginPath(); g.moveTo(sp.len + 8, 0); g.lineTo(sp.len - 6, -10); g.lineTo(sp.len - 6, 10); g.closePath(); g.fill(); g.stroke();
      g.restore();
      const si = art('spinner');
      if (si) g.drawImage(si, sp.x - 12, sp.y - 12, 24, 24);
    }
    // Thrown dice, tumbling.
    for (const d of view.dice || []) {
      if (d.ace) {
        // The Ace flies high: big, spinning, glowing, with its shadow far below.
        const ai = art('card-ace'), z = (30 + Math.sin(now / 90) * 3) * kz;
        g.globalAlpha = 0.25; g.fillStyle = '#000'; g.beginPath(); g.ellipse(d.x + 18, d.y + 26, 14, 10, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        g.fillStyle = 'rgba(80,160,255,.35)'; g.beginPath(); g.arc(d.x, d.y, z * 1.1, 0, Math.PI * 2); g.fill();
        g.save(); g.translate(d.x, d.y); g.rotate(now / 120);
        if (ai) g.drawImage(ai, -z * 0.7, -z, z * 1.4, z * 2); else { g.fillStyle = '#fff'; g.fillRect(-z * 0.6, -z * 0.85, z * 1.2, z * 1.7); }
        g.restore();
        continue;
      }
      g.globalAlpha = 0.3; g.fillStyle = '#000'; g.beginPath(); g.ellipse(d.x + 3, d.y + 5, 12, 9, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      const si = d.kind === 'seek' && art('item-seek');
      if (si) {
        // The seeking die: the angry red one, tumbling.
        g.save(); g.translate(d.x, d.y); g.rotate((d.rot || 0) * 0.6);
        g.drawImage(si, -16 * kz, -16 * kz, 32 * kz, 32 * kz); g.restore();
        continue;
      }
      const di = art(`roll${Math.floor(d.rot || 0) % 10}`);
      if (di) g.drawImage(di, d.x - 14 * kz, d.y - 14 * kz, 28 * kz, 28 * kz); else { g.fillStyle = '#fff'; g.fillRect(d.x - 10, d.y - 10, 20, 20); }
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
    // Rainbow Felt's bridge: karts underneath are drawn first, then the bridge over them, then karts on top.
    const tr = view.tr, hasOver = tr.p2over?.length;
    const sorted = [...ks].sort((a, b) => (a.id === opt.me) - (b.id === opt.me) || (a.air > 0) - (b.air > 0));
    let lower = sorted, upper = [];
    if (hasOver) {
      lower = []; upper = [];
      for (const k of sorted) { const st = overState(tr, k); k._under = st === false; (st === false ? lower : upper).push(k); }
    }
    this.drawKarts(g, lower, opt, now, kz);
    if (hasOver && lower.some((k) => k._under)) paintOver(g, tr);
    this.drawKarts(g, upper, opt, now, kz);
  }

  drawKarts(g, list, opt, now, kz) {
    for (const k of list) {
      g.save(); g.translate(k.x, k.y);
      if (k.out) g.globalAlpha = 0.35;
      // Falling off the edge: spin away and shrink into the void.
      const fall = k.fall > 0 ? Math.max(0.05, Math.min(1, k.fall / 1.1)) : 1;
      if (fall < 1) {
        const sm = art('smoke'), r = 20 + (1 - fall) * 34;
        if (sm) { g.globalAlpha = 0.85 * fall; g.drawImage(sm, -r, -r, r * 2, r * 2); }
        g.globalAlpha = fall; g.rotate((1 - fall) * 8);
      }
      // In the air: a bit bigger, shadow left behind on the ground. Zapped: shrunk. A drift starts with a little hop.
      const z = (k.air > 0 ? 1.28 : 1) * (1 + (k.z || 0) * 0.14) * (k.small > 0 ? 0.62 : 1) * (1 + Math.max(0, k.hop || 0) * 0.8) * fall * kz;
      if (k.air > 0) { g.globalAlpha = 0.3; g.fillStyle = '#000'; g.beginPath(); g.ellipse(6, 12, 16, 11, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; g.translate(-3, -6); }
      if (k.shield > 0) {
        const pulse = 0.55 + Math.sin(now / 120) * 0.15;
        g.fillStyle = `rgba(80,170,255,${pulse * 0.35})`; g.strokeStyle = `rgba(150,210,255,${pulse})`; g.lineWidth = 2.5;
        g.beginPath(); g.arc(0, 0, 25 * z, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.rotate(k.a); g.scale(z, z);
      // Chips or oil held out behind as a shield.
      if (k.holding && (k.item === 'chips' || k.item === 'oil')) {
        const hi = art(k.item === 'chips' ? 'item-chips' : 'oil');
        if (hi) g.drawImage(hi, -46, -13, 26, 26);
      }
      const sp = this.flame(k, now);
      if (sp) { const h = 44 * sp.scale, w = sp.img.naturalWidth * h / sp.img.naturalHeight; g.drawImage(sp.img, -13 - w, -h / 2, w, h); }
      // Drift sparks off the back wheels: blue, then orange, then purple as the mini-turbo charges.
      if (k.drift && k.dc > 0.6) {
        const col = k.dc > 2.4 ? ['#b388ff', '#e1bee7'] : k.dc > 1.4 ? ['#ff9100', '#ffe082'] : ['#29b6f6', '#e1f5fe'];
        for (let i = 0; i < 6; i++) {
          const sy = (i % 2 ? 1 : -1) * 11, t = (now / 40 + i * 1.7) % 6;
          g.fillStyle = col[i % 2]; g.beginPath(); g.arc(-15 - t * 2.4, sy + Math.sin(now / 30 + i) * 3, 3.2 - t * 0.35, 0, Math.PI * 2); g.fill();
        }
      }
      // Drifting karts (not the Classic) show their angled side-on picture, mirrored to the way they're sliding.
      const kn = kartArtName(k.kart || 0, k.color), dk = k.drift && k.kart ? art(kn + '-d') : null;
      const ki = dk || art(kn) || art(KART_ART[k.color]);
      if (k.torp > 0) {
        // Torpedo (until its art arrives): a dark bullet with red fins.
        const ti = art('torpedo-go') || art('torpedo');
        if (ti) { const h = 40, w = h * ti.naturalWidth / ti.naturalHeight; g.drawImage(ti, 30 - w, -h / 2, w, h); }
        else {
          g.fillStyle = '#d32f2f'; g.beginPath(); g.moveTo(-22, -16); g.lineTo(-10, -8); g.lineTo(-10, 8); g.lineTo(-22, 16); g.closePath(); g.fill();
          g.fillStyle = '#263238'; g.beginPath(); g.ellipse(2, 0, 24, 12, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#90a4ae'; g.beginPath(); g.ellipse(6, -4, 12, 4, 0, 0, Math.PI * 2); g.fill();
        }
      } else if (ki) {
        g.globalAlpha = 0.35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(2, 3, 17, 12, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
        // Same footprint for every kart, but each keeps its own shape (a rocket is long and thin).
        const ar = ki.naturalWidth / ki.naturalHeight || 1.31, kw = Math.min(46, Math.sqrt(34 * 26 * ar)), kh = kw / ar;
        if (dk && k.drift < 0) { g.save(); g.scale(1, -1); g.drawImage(ki, -kw / 2, -kh / 2, kw, kh); g.restore(); }
        else g.drawImage(ki, -kw / 2, -kh / 2, kw, kh);
      } else {
        g.fillStyle = '#222'; g.fillRect(-11, -10, 7, 4); g.fillRect(-11, 6, 7, 4); g.fillRect(5, -10, 6, 4); g.fillRect(5, 6, 6, 4);
        g.fillStyle = k.color; g.beginPath(); g.roundRect(-12, -7, 26, 14, 5); g.fill();
      }
      g.restore();
    }
  }

  /** Faces and name tags, upright on screen whichever way the world is turned. Call with the world transform still set. */
  drawFaces(g, view, opt, worldScale) {
    const m = g.getTransform(), d = this.dpr;
    g.setTransform(d, 0, 0, d, 0, 0);
    const fr = Math.max(6, 7 * worldScale * (opt.kz || 1));
    for (const k of view.karts) {
      const p = m.transformPoint(new DOMPoint(k.x, k.y));
      const sx = p.x / d; let sy = p.y / d;
      if (sx < -40 || sy < -40 || sx > this.cw + 40 || sy > this.ch + 40 || k.fall > 0 || k._under) continue;
      // Faces and name tags are drawn once into little pictures and reused (much faster with lots of karts).
      const fs = faceSprite(k.person, k.ouch > 0 ? 'ouch' : k.win ? 'win' : 'idle', fr, k.ring || k.color, Math.max(1.5, (k.ring ? 3 : 2) * worldScale), d);
      g.drawImage(fs, sx - fs.w / 2, sy - fs.w / 2, fs.w, fs.w);
      // Battle: balloons left, floating over your head.
      if (k.balloons !== undefined && view.battle && !k.out) {
        const bi = art('balloon'), bh = Math.max(12, 15 * worldScale), bw = bh * 0.7;
        for (let i = 0; i < k.balloons; i++) {
          const bx = sx + (i - (k.balloons - 1) / 2) * bw * 0.9 - bw / 2, by = sy - fr - bh - 2 + Math.sin(performance.now() / 300 + i) * 1.5;
          if (bi) g.drawImage(bi, bx, by, bw, bh); else { g.fillStyle = '#e53935'; g.beginPath(); g.arc(bx + bw / 2, by + bw / 2, bw / 2, 0, Math.PI * 2); g.fill(); }
        }
      }
      const mine = opt.me && k.id === opt.me;
      if (opt.labels || (mine && !opt.chase) || (opt.chase && !mine)) {
        const txt = mine ? 'YOU' : k.name;
        const up = view.battle && !k.out ? Math.max(12, 15 * worldScale) + 2 : 0;
        sy -= up;
        const ls = labelSprite(txt, Math.max(11, Math.round(12 * Math.min(worldScale, 1.4))), mine ? '#ffeb3b' : '#fff', d);
        g.drawImage(ls, sx - ls.w / 2, sy - fr - 3 - ls.h, ls.w, ls.h);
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
    if (f < 0) return null;
    const img = art(SPARKS[f]);
    return img ? { img, scale } : null;
  }

  /** Shake the screen (a hit) or flash it white (lightning). */
  shake(amp = 6, secs = 0.35) { this.shk = { amp, until: performance.now() + secs * 1000, secs }; }
  flash() { this.fl = performance.now(); }
  post(g, now) {
    const st = this.canvas.style;
    if (this.shk && now < this.shk.until) {
      const f = (this.shk.until - now) / (this.shk.secs * 1000), a = this.shk.amp * f;
      st.transform = `translate(${((Math.random() - 0.5) * 2 * a).toFixed(1)}px, ${((Math.random() - 0.5) * 2 * a).toFixed(1)}px)`;
    } else if (st.transform) st.transform = '';
    if (this.fl && now - this.fl < 450) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = `rgba(255,250,200,${(0.7 * (1 - (now - this.fl) / 450)).toFixed(2)})`;
      g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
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
    if (opt.pack && !this.rot && view.karts?.length) return this.drawPack(view, opt);
    g.drawImage(this.background(view.tr), 0, 0);
    this.world(g);
    const now = opt.now || performance.now();
    const o = { ...opt, kz: Math.max(1, 0.85 / this.s) };
    this.drawThings(g, view, o, now);
    this.drawFaces(g, view, o, this.s);
    this.post(g, now);
  }
}

/** The TV's camera on a big table: follows the people's karts (or everyone), zooming in when they're close together. */
Arena.prototype.bigBackground = function (tr) {
  const ready = artReady(), bs = Math.min(0.55, this.s * this.dpr * 2.2);
  if (this.bb && this.bbTrack === tr && this.bbReady === ready && this.bbS === bs) return this.bb;
  const c = document.createElement('canvas');
  c.width = Math.round(W * bs); c.height = Math.round(H * bs);
  const g = c.getContext('2d');
  g.setTransform(bs, 0, 0, bs, 0, 0);
  paintTrack(g, tr);
  Object.assign(this, { bb: c, bbTrack: tr, bbReady: ready, bbS: bs });
  return c;
};
Arena.prototype.drawPack = function (view, opt) {
  const g = this.g, now = opt.now || performance.now();
  const dt = Math.min(0.1, (now - (this.packT || now)) / 1000); this.packT = now;
  const live = view.karts.filter((k) => !k.out && !(k.fall > 0));
  const people = live.filter((k) => !k.bot && !k.cpu && !k.done);
  const ks = people.length ? people : live.length ? live : view.karts;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const k of ks) { x0 = Math.min(x0, k.x); x1 = Math.max(x1, k.x); y0 = Math.min(y0, k.y); y1 = Math.max(y1, k.y); }
  const PAD = 520, MINW = 1500;
  let vw = Math.max(x1 - x0 + PAD * 2, (y1 - y0 + PAD * 2) * W / H, MINW);
  vw = Math.min(vw, W);
  const vh = vw * H / W;
  const want = { cx: Math.max(vw / 2, Math.min(W - vw / 2, (x0 + x1) / 2)), cy: Math.max(vh / 2, Math.min(H - vh / 2, (y0 + y1) / 2)), vw };
  if (!this.pc || this.pc.tr !== view.tr) this.pc = { ...want, tr: view.tr };
  const pc = this.pc, kc = Math.min(1, dt * 2.4), kz = Math.min(1, dt * 1.3);
  pc.vw += (want.vw - pc.vw) * kz;
  const pvh = pc.vw * H / W;
  pc.cx += (want.cx - pc.cx) * kc; pc.cy += (want.cy - pc.cy) * kc;
  pc.cx = Math.max(pc.vw / 2, Math.min(W - pc.vw / 2, pc.cx)); pc.cy = Math.max(pvh / 2, Math.min(H - pvh / 2, pc.cy));
  const lx = pc.cx - pc.vw / 2, ty = pc.cy - pvh / 2;
  const bg = this.bigBackground(view.tr), bs = this.bbS;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(bg, lx * bs, ty * bs, pc.vw * bs, pvh * bs, 0, 0, this.canvas.width, this.canvas.height);
  const z = this.cw / pc.vw;
  g.setTransform(this.dpr * z, 0, 0, this.dpr * z, -lx * z * this.dpr, -ty * z * this.dpr);
  const o = { ...opt, kz: Math.max(1, 1.15 / z) };   // karts a good bit bigger on the TV
  this.drawThings(g, view, o, now);
  this.drawFaces(g, view, o, z);
  this.post(g, now);
};

/**
 * The follow cam: a close-up of the road around your own kart, turning with you like Mario Kart
 * (or north-up if you'd rather), plus a little map of the whole track in the corner.
 */
const BG_S = 1.6;   // the track picture is kept at 1.6 pixels per world unit
const TILE = 384, PAD = 2, MAX_TILES = 48, ROUGH_S = 0.4;   // follow-cam tiles
const QUALITY = [1, 0.8, 0.65, 0.5];   // share of full resolution the follow cam draws at
let quality = (() => { try { return Math.min(QUALITY.length - 1, Math.max(0, parseInt(localStorage.getItem('kt-quality'), 10) || 0)); } catch { return 0; } })();
export class Chase extends Painter {
  constructor(canvas) { super(canvas); this.cam = null; this.mini = null; this.firstFrame = true; }

  fit(w, h) {
    if (w < 10 || h < 10) return;
    this.dpr = Math.min(2, devicePixelRatio || 1) * QUALITY[quality];
    this.cw = w; this.ch = h;
    this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${Math.round(w)}px`; this.canvas.style.height = `${Math.round(h)}px`;
    // About 9 kart-lengths of road across the short side of the screen (times the zoom button).
    this.z = Math.max(0.9, Math.min(w, h) / 300);
    this.mini = null;
  }

  /** A small picture of the whole table, shown under any tile that isn't painted yet. */
  rough(tr) {
    const ready = artReady();
    if (this.rg && this.rgTrack === tr && this.rgReady === ready) return this.rg;
    const c = document.createElement('canvas');
    c.width = Math.round(W * ROUGH_S); c.height = Math.round(H * ROUGH_S);
    const g = c.getContext('2d'); g.scale(ROUGH_S, ROUGH_S); paintTrack(g, tr);
    this.rg = c; this.rgTrack = tr; this.rgReady = ready;
    return c;
  }

  /**
   * The table is painted once, in square tiles at the current zoom, and each frame just stamps the
   * tiles that are on screen. Repainting the whole track every frame was what made phones lag.
   */
  tiles(tr, S) {
    const ready = artReady();
    if (!this.tc || this.tc.tr !== tr || this.tc.S !== S || this.tc.ready !== ready) {
      this.tc = { tr, S, ready, tw: TILE / S, map: new Map(), tick: 0 };
    }
    return this.tc;
  }

  bakeTile(tc, ix, iy) {
    // Keep memory in check: forget the tiles used longest ago.
    if (tc.map.size >= MAX_TILES) {
      const old = [...tc.map.entries()].sort((a, b) => a[1].used - b[1].used).slice(0, 8);
      for (const [k] of old) tc.map.delete(k);
    }
    const c = document.createElement('canvas');
    c.width = c.height = TILE + PAD * 2;
    const g = c.getContext('2d');
    const x0 = ix * tc.tw, y0 = iy * tc.tw, pw = PAD / tc.S;
    g.setTransform(tc.S, 0, 0, tc.S, -(x0 - pw) * tc.S, -(y0 - pw) * tc.S);
    paintTrack(g, tc.tr, { x: x0 + tc.tw / 2, y: y0 + tc.tw / 2, r: tc.tw * 0.75 + 260 });
    const t = { c, used: tc.tick };
    tc.map.set(`${ix},${iy}`, t);
    return t;
  }

  /** Draw the table: box is what the screen sees (world units); ahead is where you're driving to. */
  drawTable(g, tr, S, box, ahead) {
    const tc = this.tiles(tr, S); tc.tick++;
    const tw = tc.tw, pw = PAD / S;
    const ix0 = Math.max(0, Math.floor(box.x0 / tw)), ix1 = Math.min(Math.ceil(W / tw) - 1, Math.floor(box.x1 / tw));
    const iy0 = Math.max(0, Math.floor(box.y0 / tw)), iy1 = Math.min(Math.ceil(H / tw) - 1, Math.floor(box.y1 / tw));
    let budget = this.firstFrame ? 99 : 3, missing = false;
    const want = [];
    for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) want.push([ix, iy]);
    // Nearest tiles first, so what's right around you is never blurry.
    const d = (a) => Math.hypot((a[0] + 0.5) * tw - box.cx, (a[1] + 0.5) * tw - box.cy);
    want.sort((a, b) => d(a) - d(b));
    const got = [];
    for (const [ix, iy] of want) {
      let t = tc.map.get(`${ix},${iy}`);
      if (!t && budget > 0) { t = this.bakeTile(tc, ix, iy); budget--; }
      if (t) { t.used = tc.tick; got.push([ix, iy, t]); } else missing = true;
    }
    if (missing) g.drawImage(this.rough(tr), 0, 0, W, H);
    for (const [ix, iy, t] of got) g.drawImage(t.c, ix * tw - pw, iy * tw - pw, tw + pw * 2, tw + pw * 2);
    // With time to spare, paint the tiles you're about to drive into.
    if (budget > 0 && ahead) {
      const ax = Math.floor(ahead.x / tw), ay = Math.floor(ahead.y / tw);
      for (let iy = ay - 1; iy <= ay + 1 && budget > 0; iy++) for (let ix = ax - 1; ix <= ax + 1 && budget > 0; ix++) {
        if (ix < 0 || iy < 0 || ix * tw >= W || iy * tw >= H || tc.map.has(`${ix},${iy}`)) continue;
        this.bakeTile(tc, ix, iy); budget--;
      }
    }
    this.firstFrame = false;
  }

  minimap(tr) {
    const mw = Math.round(Math.min(this.cw * 0.34, 170)), mh = Math.round(mw * H / W);
    if (this.mini && this.miniTrack === tr && this.mini.width === Math.round(mw * this.dpr)) return this.mini;
    const c = document.createElement('canvas');
    c.width = Math.round(mw * this.dpr); c.height = Math.round(mh * this.dpr);
    const g = c.getContext('2d');
    g.scale(c.width / W, c.height / H);
    g.fillStyle = 'rgba(10,30,18,.7)'; g.beginPath(); g.roundRect(0, 0, W, H, 120); g.fill();
    if (tr.battle) {
      if (tr.circle) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 40; g.beginPath(); g.arc(tr.circle.x, tr.circle.y, tr.circle.r, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.75)'; for (const w of tr.walls) g.fillRect(w.x, w.y, w.w, w.h);
    }
    else {
      g.beginPath(); tr.path.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
      g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 70; g.stroke();
      g.strokeStyle = '#4a4a52'; g.lineWidth = 44; g.stroke();
    }
    this.mini = c; this.miniTrack = tr; this.miniW = mw; this.miniH = mh;
    return c;
  }

  /**
   * Automatic quality: if this phone can't keep up, draw the race with fewer pixels until it can.
   * The level sticks (saved on the phone), and creeps back up only after a long smooth stretch.
   */
  pace(now) {
    const iv = now - (this.paceAt || now);
    this.paceAt = now;
    if (!iv || iv > 250) return;   // paused or backgrounded
    this.ema = this.ema ? this.ema * 0.95 + iv * 0.05 : iv;
    this.slowN = this.ema > 24 ? (this.slowN || 0) + 1 : 0;
    this.fastN = this.ema < 15 ? (this.fastN || 0) + 1 : 0;
    let q = quality;
    if (this.slowN > 60 && q < QUALITY.length - 1) q++;
    else if (this.fastN > 900 && q > 0) q--;
    if (q === quality) return;
    quality = q; this.slowN = this.fastN = 0; this.ema = 0;
    try { localStorage.setItem('kt-quality', String(q)); } catch { /* fine */ }
    this.fit(this.cw, this.ch);
  }

  draw(view, opt = {}) {
    const g = this.g;
    if (!this.cw) return;
    this.pace(opt.now || performance.now());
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
    if (!(me.spin > 0)) this.cam.a += angDiff(this.cam.a, want) * Math.min(1, dt * 6);
    const z = this.z * (opt.zoom || 1);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.translate(this.cw / 2, this.ch * 0.64);
    g.rotate(-Math.PI / 2 - this.cam.a);
    g.scale(z, z);
    g.translate(-me.x, -me.y);
    // The table comes from cached tiles (see drawTable). Work out what the screen can see, in world units.
    {
      const S = Math.round(z * this.dpr * 20) / 20;
      const ca = Math.cos(-Math.PI / 2 - this.cam.a), sa = Math.sin(-Math.PI / 2 - this.cam.a);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [sx, sy] of [[0, 0], [this.cw, 0], [0, this.ch], [this.cw, this.ch]]) {
        const dx = (sx - this.cw / 2) / z, dy = (sy - this.ch * 0.64) / z;
        const wx = me.x + dx * ca + dy * sa, wy = me.y - dx * sa + dy * ca;
        x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); y0 = Math.min(y0, wy); y1 = Math.max(y1, wy);
      }
      const sp = Math.min(1.2, (me.v || 0) / 200);
      this.drawTable(g, view.tr, S, { x0, y0, x1, y1, cx: me.x, cy: me.y }, { x: me.x + Math.cos(me.a) * 420 * sp, y: me.y + Math.sin(me.a) * 420 * sp });
    }
    this.drawThings(g, view, opt, now);
    this.drawFaces(g, view, { ...opt, chase: true }, z);
    // Little map of the whole track: where everyone is.
    const mm = this.minimap(view.tr);
    // On a full-screen sideways phone the top bar sits over the race, so the map goes below it.
    if (this.myAt !== this.cw) { this.myAt = this.cw; this.my = this.canvas.closest?.('.kt-solo') && matchMedia('(orientation: landscape) and (max-height: 600px)').matches ? 50 : 8; }
    const my = this.my;
    const mx = this.cw - this.miniW - 8;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.drawImage(mm, mx, my, this.miniW, this.miniH);
    const sx = this.miniW / W, sy = this.miniH / H;
    for (const k of [...view.karts].sort((a, b) => (a.id === me.id) - (b.id === me.id))) {
      const mine = k.id === me.id;
      g.beginPath(); g.arc(mx + k.x * sx, my + k.y * sy, mine ? 5.5 : 4, 0, Math.PI * 2);
      g.fillStyle = k.color; g.fill();
      g.lineWidth = mine ? 2.5 : 1.2; g.strokeStyle = mine ? '#fff' : 'rgba(0,0,0,.6)'; g.stroke();
    }
    this.post(g, now);
  }
}

/** The road surface for each kind of track. rp is a road from roadPieces (or a plain Path2D). */
function roadStyle(g, tr, rp) {
  if (rp instanceof Path2D) rp = { full: rp, segs: null };
  const S = (w) => strokeRoad(g, rp.segs ? rp : rp.full, w);
  const full = rp.full;
  if (tr.theme === 'rainbow') return rainbowRoad(g, rp, S);
  g.lineJoin = 'round';
  const cap = g.lineCap;
  if (tr.theme === 'toy') {
    // The tops of wooden toy blocks in a row: red, blue, yellow, green, with seams between them.
    g.strokeStyle = '#8a5a2b'; S((hw) => hw * 2 + 10);
    ['#e53935', '#1e88e5', '#fdd835', '#43a047'].forEach((c, i) => { g.lineCap = 'butt'; g.setLineDash([90, 270]); g.lineDashOffset = -i * 90; g.strokeStyle = c; S((hw) => hw * 2); });
    g.setLineDash([3, 87]); g.lineDashOffset = 0; g.strokeStyle = '#6b4a2a'; S((hw) => hw * 2);
    g.setLineDash([]); g.lineCap = cap;
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = HW * 1.2; g.stroke(full);
    return;
  }
  const surface = { candy: '#6d3f26', chess: '#3f3f46', jungle: '#c49a62', snow: '#a9d3ee', neon: '#2b2840', lava: '#3a3a40' }[tr.theme] || '#4a4a52';
  const curbB = { candy: '#e91e63', pool: '#ffffff', chess: '#111111', neon: '#ff4fd8' }[tr.theme] || '#d32f2f';
  const curbA = { chess: '#f5f0e1', neon: '#40e0ff' }[tr.theme] || '#f5f5f5';
  if (tr.theme === 'neon') { g.strokeStyle = 'rgba(64,224,255,.25)'; g.lineWidth = tr.hwMax * 2 + 20; g.stroke(full); }
  g.strokeStyle = curbA; S((hw) => hw * 2 + 10);
  g.setLineDash([14, 14]); g.strokeStyle = curbB; S((hw) => hw * 2 + 10); g.setLineDash([]);
  g.strokeStyle = surface; S((hw) => hw * 2);
  if (tr.theme === 'snow') { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = HW * 1.1; g.setLineDash([60, 40]); g.stroke(full); g.setLineDash([]); }
  g.setLineDash([10, 18]); g.strokeStyle = tr.theme === 'candy' ? 'rgba(255,205,225,.55)' : tr.theme === 'neon' ? 'rgba(255,230,102,.6)' : 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.stroke(full); g.setLineDash([]);
}

/** Jungle Temple Run: wooden planks where the road crosses the river. */
function paintBridges(g, tr, seen) {
  const rv = tr.def.river;
  if (!rv) return;
  const near = (x, y) => { let best = 1e9; for (let i = 0; i < rv.length - 1; i++) { const [ax, ay] = rv[i], [bx, by] = rv[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return best; };
  tr.bridgeIdx ||= tr.path.map(([x, y], i) => (near(x, y) < 100 ? i : -1)).filter((i) => i >= 0);
  for (const i of tr.bridgeIdx) {
    const [x, y] = tr.path[i];
    if (!seen(x, y)) continue;
    g.save(); g.translate(x, y); g.rotate(tr.tangent(i));
    const h = tr.hw[i];
    g.fillStyle = i % 2 ? '#8d5a2b' : '#a26a36'; g.fillRect(-5, -h - 8, 10, h * 2 + 16);
    g.fillStyle = '#4e2f17'; g.fillRect(-5, -h - 12, 10, 5); g.fillRect(-5, h + 7, 10, 5);
    g.restore();
  }
}

/** Rainbow Felt's road: stripes of color with a dashed center line. */
function rainbowRoad(g, rp, S) {
  RAINBOW.forEach((c, i) => { g.strokeStyle = c; S((hw) => hw * 2 + 8 - i * (hw * 2 + 8) / RAINBOW.length); });
  g.setLineDash([10, 18]); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.stroke(rp.full); g.setLineDash([]);
}
/** The bridge where the road crosses over itself (also drawn again over karts passing underneath). */
function paintOver(g, tr) {
  (tr.rpOver || []).forEach((rp) => { g.lineCap = 'butt'; g.strokeStyle = 'rgba(0,0,0,.55)'; strokeRoad(g, rp, (hw) => hw * 2 + 26, false); roadStyle(g, tr, rp); g.lineCap = 'round'; });
}
/** Is this kart on the bridge (true), under it (false), or nowhere near it (null)? */
function overState(tr, k) {
  if (!tr.over?.length) return null;
  for (const [a, b] of tr.over) {
    if (k.idx >= a - 2 && k.idx <= b + 2) return true;
  }
  for (const [a, b] of tr.over) for (let i = a; i <= b; i += 3) { const p = tr.path[i]; if (Math.abs(p[0] - k.x) < tr.hw[i] + 26 && Math.abs(p[1] - k.y) < tr.hw[i] + 26) return false; }
  return null;
}

function drawProp(g, o) {
  g.save(); g.translate(o.x, o.y); g.rotate(o.a);
  const pi = o.img && art(o.img);
  if (pi) {
    let h = o.kind === 'card' ? o.size * 1.6 : o.size * 2.1, w = h * pi.naturalWidth / pi.naturalHeight;
    if (o.kind === 'img') { const k = o.size * 2 / Math.max(pi.naturalWidth, pi.naturalHeight); w = pi.naturalWidth * k; h = pi.naturalHeight * k; }
    if (o.kind !== 'space' && o.kind !== 'img' && !o.flat) { g.globalAlpha = 0.3; g.fillStyle = '#000'; g.beginPath(); g.ellipse(4, 5, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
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

/** A picture of a whole track (used to make course cards). */
export function trackPicture(tr, w = 960) {
  const c = document.createElement('canvas'), s = w / W;
  c.width = w; c.height = Math.round(H * s);
  const g = c.getContext('2d'); g.scale(s, s);
  paintTrack(g, tr);
  return c;
}
