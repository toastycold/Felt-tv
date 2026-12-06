// Patchwork rules, shared by the engine, the phones and the bot.
//
// Two quilters, each with a 9x9 quilt and 5 buttons. The player furthest behind on the time track
// takes the turn (if tied, whoever got there last). On your turn either:
//   - Advance: jump to one space past your opponent and take 1 button per space moved, or
//   - Buy one of the 3 patches after the neutral token: pay its buttons, sew it onto your quilt
//     (turned or flipped any way), move the token there, and move forward by its time.
// Passing a button space pays you the buttons sewn into your quilt. The first to pass each
// leather space sews that 1x1 patch on right away. The first to fill a 7x7 square gets 7 buttons.
// When both reach the end: buttons, plus 7 for the bonus, minus 2 for each empty square.

// The 33 patches (from the published game data): cost in buttons, time, buttons of income, shape.
export const PATCHES = [
  { id: 1, cost: 2, time: 1, buttons: 0, cells: [[0,0],[0,1]] },
  { id: 2, cost: 3, time: 1, buttons: 0, cells: [[0,1],[1,0],[1,1]] },
  { id: 3, cost: 1, time: 3, buttons: 0, cells: [[0,1],[1,0],[1,1]] },
  { id: 4, cost: 6, time: 5, buttons: 2, cells: [[0,1],[1,0],[1,1]] },
  { id: 5, cost: 2, time: 2, buttons: 0, cells: [[0,0],[0,1],[0,2]] },
  { id: 6, cost: 3, time: 2, buttons: 1, cells: [[0,1],[0,2],[1,0],[1,1]] },
  { id: 7, cost: 7, time: 6, buttons: 3, cells: [[0,1],[0,2],[1,0],[1,1]] },
  { id: 8, cost: 4, time: 6, buttons: 2, cells: [[0,2],[1,0],[1,1],[1,2]] },
  { id: 9, cost: 4, time: 2, buttons: 1, cells: [[0,2],[1,0],[1,1],[1,2]] },
  { id: 10, cost: 2, time: 2, buttons: 0, cells: [[0,1],[1,0],[1,1],[1,2]] },
  { id: 11, cost: 1, time: 2, buttons: 0, cells: [[0,0],[0,2],[1,0],[1,1],[1,2]] },
  { id: 12, cost: 2, time: 2, buttons: 0, cells: [[0,1],[0,2],[1,0],[1,1],[1,2]] },
  { id: 13, cost: 3, time: 3, buttons: 1, cells: [[0,0],[0,1],[0,2],[0,3]] },
  { id: 14, cost: 3, time: 4, buttons: 1, cells: [[0,2],[1,0],[1,1],[1,2],[1,3]] },
  { id: 15, cost: 7, time: 4, buttons: 2, cells: [[0,1],[0,2],[1,0],[1,1],[1,2],[1,3]] },
  { id: 16, cost: 2, time: 3, buttons: 1, cells: [[0,1],[0,2],[0,3],[1,0],[1,1]] },
  { id: 17, cost: 10, time: 3, buttons: 2, cells: [[0,3],[1,0],[1,1],[1,2],[1,3]] },
  { id: 18, cost: 10, time: 5, buttons: 3, cells: [[0,2],[0,3],[1,0],[1,1],[1,2],[1,3]] },
  { id: 19, cost: 4, time: 2, buttons: 0, cells: [[0,1],[0,2],[0,3],[1,0],[1,1],[1,2]] },
  { id: 20, cost: 7, time: 1, buttons: 1, cells: [[0,0],[0,1],[0,2],[0,3],[0,4]] },
  { id: 21, cost: 5, time: 4, buttons: 2, cells: [[0,1],[1,0],[1,1],[1,2],[2,1]] },
  { id: 22, cost: 5, time: 5, buttons: 2, cells: [[0,0],[1,0],[1,1],[1,2],[2,0]] },
  { id: 23, cost: 8, time: 6, buttons: 3, cells: [[0,1],[0,2],[1,0],[1,1],[1,2],[2,0]] },
  { id: 24, cost: 3, time: 6, buttons: 2, cells: [[0,1],[1,0],[1,1],[1,2],[2,0],[2,2]] },
  { id: 25, cost: 2, time: 3, buttons: 0, cells: [[0,0],[0,2],[1,0],[1,1],[1,2],[2,0],[2,2]] },
  { id: 26, cost: 10, time: 4, buttons: 3, cells: [[0,2],[1,1],[1,2],[2,0],[2,1]] },
  { id: 27, cost: 0, time: 3, buttons: 1, cells: [[0,1],[1,0],[1,1],[1,2],[1,3],[2,1]] },
  { id: 28, cost: 5, time: 3, buttons: 1, cells: [[0,1],[0,2],[1,0],[1,1],[1,2],[1,3],[2,1],[2,2]] },
  { id: 29, cost: 2, time: 1, buttons: 0, cells: [[0,2],[1,0],[1,1],[1,2],[1,3],[2,1]] },
  { id: 30, cost: 7, time: 2, buttons: 2, cells: [[0,0],[1,0],[1,1],[1,2],[1,3],[2,0]] },
  { id: 31, cost: 1, time: 2, buttons: 0, cells: [[0,0],[1,0],[1,1],[1,2],[1,3],[2,3]] },
  { id: 32, cost: 1, time: 5, buttons: 1, cells: [[0,0],[0,3],[1,0],[1,1],[1,2],[1,3]] },
  { id: 33, cost: 1, time: 4, buttons: 1, cells: [[0,2],[1,0],[1,1],[1,2],[1,3],[1,4],[2,2]] },
];
export const BY_ID = Object.fromEntries(PATCHES.map((p) => [p.id, p]));
export const START_PATCH = 1;                  // the little 1x2: the neutral token starts just after it
export const END = 53;
export const INCOME_AT = [5, 11, 17, 23, 29, 35, 41, 47, 53];
export const LEATHER_AT = [20, 26, 32, 44, 50];
export const N = 9;

/** All 8 turns/flips of a shape, normalized to start at (0,0), without duplicates. */
export function orientations(cells) {
  const out = [], seen = new Set();
  let cur = cells;
  for (let f = 0; f < 2; f++) {
    for (let r = 0; r < 4; r++) {
      const minR = Math.min(...cur.map((c) => c[0])), minC = Math.min(...cur.map((c) => c[1]));
      const norm = cur.map(([a, b]) => [a - minR, b - minC]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      const key = JSON.stringify(norm);
      if (!seen.has(key)) { seen.add(key); out.push(norm); }
      cur = cur.map(([a, b]) => [b, -a]);                 // turn 90°
    }
    cur = cells.map(([a, b]) => [a, -b]);                 // flip
  }
  return out;
}
export const ORIENT = Object.fromEntries(PATCHES.map((p) => [p.id, orientations(p.cells)]));
export const area = (id) => BY_ID[id].cells.length;

/** Cells for a patch in orientation o with its top-left corner at (r, c). */
export const placeCells = (id, o, r, c) => ORIENT[id][o % ORIENT[id].length].map(([a, b]) => [a + r, b + c]);

/** Does this set of cells fit on the quilt (in bounds and empty)? */
export const fits = (quilt, cells) => cells.every(([r, c]) => r >= 0 && r < N && c >= 0 && c < N && !quilt[r * N + c]);

/** Is `cells` exactly some turn/flip of patch `id`? */
export function matchesShape(id, cells) {
  const minR = Math.min(...cells.map((c) => c[0])), minC = Math.min(...cells.map((c) => c[1]));
  const key = JSON.stringify(cells.map(([a, b]) => [a - minR, b - minC]).sort((x, y) => x[0] - y[0] || x[1] - y[1]));
  return ORIENT[id].some((o) => JSON.stringify(o) === key);
}

/** Every place a patch could go: [{ o, r, c, cells }]. */
export function allPlacements(quilt, id) {
  const out = [];
  ORIENT[id].forEach((shape, o) => {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const cells = shape.map(([a, b]) => [a + r, b + c]);
      if (fits(quilt, cells)) out.push({ o, r, c, cells });
    }
  });
  return out;
}

/** Has this quilt got a completely filled 7x7 square? */
export function has7x7(quilt) {
  for (let r = 0; r <= N - 7; r++) for (let c = 0; c <= N - 7; c++) {
    let full = true;
    for (let i = 0; i < 7 && full; i++) for (let j = 0; j < 7; j++) if (!quilt[(r + i) * N + c + j]) { full = false; break; }
    if (full) return true;
  }
  return false;
}

/** The 3 patches you can buy: the next ones after the neutral token. `token` is the index of the
 *  first of them in the ring (patches are removed from the ring as they're bought). */
export function market(ring, token) {
  const n = Math.min(3, ring.length);
  return Array.from({ length: n }, (_, k) => ring[(token + k) % ring.length]);
}

export const score = (p) => p.buttons + (p.bonus ? 7 : 0) - 2 * p.quilt.filter((x) => !x).length;
