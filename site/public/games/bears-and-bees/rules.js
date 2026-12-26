// The Bears and the Bees: hexagon cards build one hive. A card has to touch 2 or more cards with
// every touching side matching (honey matches anything). Touch 3 or more and you play again.
export const COLORS = ['#e0533d', '#3c87d6', '#f7dd3c', '#8e5cc8', '#ef6fae'];
export const COLOR_NAMES = ['red', 'blue', 'yellow', 'purple', 'pink'];
export const HONEY = 5, BEAR = 6;
// Sides in order: E, SE, SW, W, NW, NE (pointy-top hexes, axial coordinates).
export const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
export const POINTS = { comb: 5, drone: 10, worker: 10, flower: 10, bear: 15 };
export const NAMES = { comb: 'Honeycomb', drone: 'Drone', worker: 'Worker Bee', flower: 'Flower', bear: 'Bear', queen: 'Queen Bee' };

// A fixed deck (same every game), made from a seeded shuffle so colors spread out evenly.
function seeded(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function buildDeck() {
  const rnd = seeded(20181);
  const d = [{ kind: 'queen', sides: [5, 5, 5, 5, 5, 5] }];
  const pairs = [];
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (a !== b) pairs.push([a, b]);
  // Honeycomb edges are all flower colors (no honey; only the Queen, Drones and Worker Bees have honey):
  // 30 half-and-half, 25 three colors in pairs, 15 with the colors mixed up more.
  for (let i = 0; i < 30; i++) { const [a, b] = pairs[i % pairs.length]; d.push({ kind: 'comb', sides: [a, a, a, b, b, b] }); }
  for (let i = 0; i < 25; i++) {
    const a = i % 5, b = (a + 1 + (i % 3)) % 5; let c = (b + 1 + Math.floor(i / 5) % 3) % 5; if (c === a) c = (c + 1) % 5;
    d.push({ kind: 'comb', sides: [a, a, b, b, c, c] });
  }
  for (let i = 0; i < 15; i++) { const [a, b] = pairs[(i * 7) % pairs.length]; const c = [0, 1, 2, 3, 4].find((x) => x !== a && x !== b && (x + i) % 2 === 0) ?? [0, 1, 2, 3, 4].find((x) => x !== a && x !== b); d.push({ kind: 'comb', sides: [a, a, b, c, c, b] }); }
  for (let c = 0; c < 5; c++) for (let k = 0; k < 2; k++) d.push({ kind: 'drone', sides: [5, 5, 5, c, c, c] });
  for (let i = 0; i < 15; i++) {
    const order = [0, 1, 2, 3, 4];
    for (let j = 4; j > 0; j--) { const r = Math.floor(rnd() * (j + 1)); [order[j], order[r]] = [order[r], order[j]]; }
    d.push({ kind: 'worker', sides: [5, ...order] });
  }
  for (let c = 0; c < 5; c++) d.push({ kind: 'flower', sides: [c, c, c, c, c, c] });
  for (let k = 0; k < 3; k++) d.push({ kind: 'bear', sides: [6, 6, 6, 6, 6, 6] });
  // Turn each card a random way so hands look varied.
  return d.map((c, id) => ({ ...c, id, sides: c.kind === 'queen' ? c.sides : rotateSides(c.sides, Math.floor(rnd() * 6)) }));
}
function rotateSides(s, k) { return s.map((_, d) => s[(d - k + 6) % 6]); }
export const DECK = buildDeck();   // 104 cards; id 0 is the Queen
export const QUEEN = 0;

export const kindOf = (id) => DECK[id].kind;
export const side = (id, rot, d) => DECK[id].sides[(d - rot + 6) % 6];
export const key = (q, r) => `${q},${r}`;
export const toMap = (cells = []) => new Map(cells.map(([q, r, id, rot]) => [key(q, r), { id, rot }]));
/** Different turns of a card (a flower looks the same every way). */
export function rotations(id) {
  const seen = new Set(), out = [];
  for (let rot = 0; rot < 6; rot++) { const sig = [0, 1, 2, 3, 4, 5].map((d) => side(id, rot, d)).join(''); if (!seen.has(sig)) { seen.add(sig); out.push(rot); } }
  return out;
}

/** Can card id go at (q, r) turned rot? Returns { ok, touch, why }. */
export function check(m, id, q, r, rot) {
  if (m.has(key(q, r))) return { ok: false, why: 'Taken.' };
  const kind = kindOf(id);
  let touch = 0, honeyBee = false;
  for (let d = 0; d < 6; d++) {
    const n = m.get(key(q + DIRS[d][0], r + DIRS[d][1]));
    if (!n) continue;
    touch++;
    const nk = kindOf(n.id);
    if (nk === 'bear') return { ok: false, why: 'Nothing can touch a Bear.' };
    if (nk === 'queen' && kind !== 'comb') return { ok: false, why: 'Only Honeycombs can touch the Queen.' };
    const mine = side(id, rot, d), theirs = side(n.id, n.rot, (d + 3) % 6);
    if (kind === 'bear') { if ((nk === 'drone' || nk === 'worker') && theirs === HONEY) honeyBee = true; continue; }
    if (!(mine === HONEY || theirs === HONEY || mine === theirs)) return { ok: false, why: 'Every touching side has to match.' };
  }
  if (touch < 2) return { ok: false, why: 'It has to touch at least 2 cards.' };
  if (kind === 'bear' && !honeyBee) return { ok: false, why: 'A Bear has to touch the honey side of a Drone or Worker Bee.' };
  return { ok: true, touch };
}

/** Empty spots touching 2+ cards (the only places anything can go). */
export function spots(m) {
  const count = new Map();
  for (const k of m.keys()) {
    const [q, r] = k.split(',').map(Number);
    for (const [dq, dr] of DIRS) {
      const kk = key(q + dq, r + dr);
      if (!m.has(kk)) count.set(kk, (count.get(kk) || 0) + 1);
    }
  }
  return [...count].filter(([, n]) => n >= 2).map(([k]) => k.split(',').map(Number));
}

/** Every legal play for these cards: [{ i, id, q, r, rot, touch }] */
export function plays(m, hand) {
  const out = [], sp = spots(m);
  hand.forEach((id, i) => {
    for (const [q, r] of sp) for (const rot of rotations(id)) {
      const c = check(m, id, q, r, rot);
      if (c.ok) out.push({ i, id, q, r, rot, touch: c.touch });
    }
  });
  return out;
}

export const handPoints = (hand = []) => hand.reduce((a, id) => a + POINTS[kindOf(id)], 0);
export const handSize = (n) => (n <= 3 ? 9 : 8);

export const adjacent = (a, b) => DIRS.some(([dq, dr]) => a[0] + dq === b[0] && a[1] + dr === b[1]);
/** What can be played right now, given the turn's state (first card, connected play, bonus plays). */
export function legalNow(s, hand) {
  if (s.phase !== 'play') return [];
  const fresh = !s.played, conn = s.connAvail && s.firstCell, bonus = (s.bonusN || 0) > 0;
  if (!fresh && !conn && !bonus) return [];
  const all = plays(toMap(s.cells), hand);
  if (fresh || bonus) return all;
  return all.filter((p) => adjacent([p.q, p.r], s.firstCell));   // only the connected play is left
}
