// A Patchwork opponent. It weighs each patch: squares covered (each empty square costs 2 at the end),
// button income still to come, the price and the time it costs (a time step is worth about a
// button, since advancing pays 1 per step). Then it sews the patch where it fits most snugly.
import { BY_ID, INCOME_AT, END, N, allPlacements, market } from './rules.js';

const incomeLeft = (pos) => INCOME_AT.filter((x) => x > pos).length;

function snug(quilt, cells) {
  const mine = new Set(cells.map(([r, c]) => r * N + c));
  let v = 0;
  for (const [r, c] of cells) {
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || rr >= N || cc < 0 || cc >= N) v += 1.2;          // against the edge
      else if (quilt[rr * N + cc]) v += 1.5;                         // against another patch
      else if (!mine.has(rr * N + cc)) {
        // An empty neighbor: count how boxed-in it would become (lonely holes are bad).
        let walls = 0;
        for (const [er, ec] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = rr + er, b = cc + ec;
          if (a < 0 || a >= N || b < 0 || b >= N || quilt[a * N + b] || mine.has(a * N + b)) walls++;
        }
        if (walls >= 4) v -= 6; else if (walls === 3) v -= 1.5;
      }
    }
  }
  return v;
}

export function bestPlacement(quilt, id) {
  let best = null, bestV = -Infinity;
  for (const pl of allPlacements(quilt, id)) {
    const v = snug(quilt, pl.cells) + Math.random() * 0.01;
    if (v > bestV) { bestV = v; best = pl; }
  }
  return best;
}

/** Decide a move for player `me`: { type: 'buy', patch, cells } or { type: 'advance' }. */
export function chooseMove(s, me) {
  const p = s.p[me];
  let best = null, bestV = 0.5;   // buying has to beat simply advancing
  for (const id of market(s.ring, s.token)) {
    const patch = BY_ID[id];
    if (patch.cost > p.buttons) continue;
    const place = bestPlacement(p.quilt, id);
    if (!place) continue;
    const newPos = Math.min(END, p.pos + patch.time);
    const v = 2 * patch.cells.length + patch.buttons * incomeLeft(newPos) - patch.cost - (newPos - p.pos) + snug(p.quilt, place.cells) * 0.15;
    if (v > bestV) { bestV = v; best = { type: 'buy', patch: id, cells: place.cells }; }
  }
  return best || { type: 'advance' };
}

/** Where to sew a leather patch. */
export function chooseLeather(quilt) {
  let best = null, bestV = -Infinity;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (quilt[r * N + c]) continue;
    const v = snug(quilt, [[r, c]]);
    if (v > bestV) { bestV = v; best = [r, c]; }
  }
  return best;
}
