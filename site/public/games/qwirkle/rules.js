// Qwirkle rules: 108 tiles (6 colors x 6 shapes x 3). Lines share a color or a shape, never repeat a tile, and max out at 6.
export const COLORS = ['#e8453c', '#f28c28', '#f5d033', '#4cb548', '#3f8fdc', '#9b59d0'];
export const COLOR_NAMES = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
export const SHAPES = ['circle', 'square', 'diamond', 'clover', 'star', 'burst'];
export const HAND = 6;
export const colorOf = (t) => Math.floor(t / 6);
export const shapeOf = (t) => t % 6;
export const tileName = (t) => `${COLOR_NAMES[colorOf(t)]} ${SHAPES[shapeOf(t)]}`;
export const key = (x, y) => `${x},${y}`;

export function newBag() {
  const bag = [];
  for (let k = 0; k < 3; k++) for (let t = 0; t < 36; t++) bag.push(t);
  return bag;
}

/** Board as a Map "x,y" -> tile, from the [x, y, t] list kept in state. */
export const toMap = (cells = []) => new Map(cells.map(([x, y, t]) => [key(x, y), t]));

function lineValid(tiles) {
  if (tiles.length > 6) return false;
  if (new Set(tiles).size !== tiles.length) return false;
  const sameColor = tiles.every((t) => colorOf(t) === colorOf(tiles[0]));
  const sameShape = tiles.every((t) => shapeOf(t) === shapeOf(tiles[0]));
  return sameColor || sameShape;
}

/** The full run of tiles through (x, y) along (dx, dy) on map m. Returns [{x, y, t}]. */
function run(m, x, y, dx, dy) {
  let sx = x, sy = y;
  while (m.has(key(sx - dx, sy - dy))) { sx -= dx; sy -= dy; }
  const out = [];
  for (let cx = sx, cy = sy; m.has(key(cx, cy)); cx += dx, cy += dy) out.push({ x: cx, y: cy, t: m.get(key(cx, cy)) });
  return out;
}

/**
 * Check a move: place = [{x, y, t}]. Returns { ok, score, qwirkles, why }.
 */
export function evaluate(board, place) {
  if (!place.length) return { ok: false, why: 'Place a tile first.' };
  const m = new Map(board);
  for (const p of place) {
    if (m.has(key(p.x, p.y))) return { ok: false, why: 'That spot is taken.' };
    m.set(key(p.x, p.y), p.t);
  }
  const sameRow = place.every((p) => p.y === place[0].y), sameCol = place.every((p) => p.x === place[0].x);
  if (!sameRow && !sameCol) return { ok: false, why: 'All your tiles go in one line.' };
  const [dx, dy] = place.length === 1 ? [1, 0] : sameRow ? [1, 0] : [0, 1];
  // All placed tiles must sit in one unbroken run.
  if (place.length > 1) {
    const main = run(m, place[0].x, place[0].y, dx, dy);
    const inMain = new Set(main.map((c) => key(c.x, c.y)));
    if (!place.every((p) => inMain.has(key(p.x, p.y)))) return { ok: false, why: 'Your tiles have to touch in one line.' };
  }
  if (board.size && !place.some((p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, ay]) => board.has(key(p.x + ax, p.y + ay))))) {
    return { ok: false, why: 'Your tiles have to touch the tiles on the table.' };
  }
  const seen = new Set();
  let score = 0, qwirkles = 0, lines = 0;
  for (const p of place) {
    for (const [ax, ay] of [[1, 0], [0, 1]]) {
      const r = run(m, p.x, p.y, ax, ay);
      if (r.length < 2) continue;
      const id = `${r[0].x},${r[0].y},${ax}`;
      if (seen.has(id)) continue;
      seen.add(id);
      if (!lineValid(r.map((c) => c.t))) return { ok: false, why: r.length > 6 ? 'A line can only be 6 long.' : 'Each line needs one color or one shape, with no repeats.' };
      score += r.length; lines++;
      if (r.length === 6) { score += 6; qwirkles++; }
    }
  }
  if (!lines) score = 1;   // the very first single tile
  return { ok: true, score, qwirkles };
}

/** Empty spots touching the table (or the middle, on an empty table). */
export function frontier(m) {
  if (!m.size) return [[0, 0]];
  const out = new Map();
  for (const k of m.keys()) {
    const [x, y] = k.split(',').map(Number);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const kk = key(x + ax, y + ay);
      if (!m.has(kk)) out.set(kk, [x + ax, y + ay]);
    }
  }
  return [...out.values()];
}

/** Every legal move for a hand (each different set of tiles/spots once). Returns [{ place: [{i, x, y, t}], score, qwirkles }]. */
export function allMoves(board, hand, limit = 4000) {
  const moves = [];
  const seenMove = new Set();
  const tryAdd = (place) => {
    const ev = evaluate(board, place);
    if (!ev.ok) return null;
    const id = place.map((p) => `${p.x},${p.y},${p.t}`).sort().join('|');
    if (!seenMove.has(id)) { seenMove.add(id); moves.push({ place: place.map((p) => ({ ...p })), ...ev }); }
    return ev;
  };
  const grow = (place, used, dx, dy) => {
    if (moves.length > limit) return;
    const m = new Map(board);
    for (const p of place) m.set(key(p.x, p.y), p.t);
    const r = run(m, place[0].x, place[0].y, dx, dy);
    const ends = [[r[0].x - dx, r[0].y - dy], [r[r.length - 1].x + dx, r[r.length - 1].y + dy]];
    const triedT = new Set();
    for (let i = 0; i < hand.length; i++) {
      if (used.has(i)) continue;
      for (const [x, y] of ends) {
        const sig = `${hand[i]}@${x},${y}`;
        if (triedT.has(sig)) continue;
        triedT.add(sig);
        const next = [...place, { i, x, y, t: hand[i] }];
        if (tryAdd(next)) { used.add(i); grow(next, used, dx, dy); used.delete(i); }
      }
    }
  };
  for (const [x, y] of frontier(board)) {
    const tried = new Set();
    for (let i = 0; i < hand.length; i++) {
      if (tried.has(hand[i])) continue;
      tried.add(hand[i]);
      const one = [{ i, x, y, t: hand[i] }];
      if (!tryAdd(one)) continue;
      const used = new Set([i]);
      grow(one, used, 1, 0);
      grow(one, used, 0, 1);
    }
  }
  return moves;
}

export { run };
