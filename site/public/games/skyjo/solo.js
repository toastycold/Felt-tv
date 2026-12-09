// Skyjo bots for solo play.
// Face-down cards average about 5. A bot keeps low cards, swaps out high ones, builds columns of
// the same number (they disappear), and on hard won't flip its last card unless it's likely lowest.
const COLS = [0, 1, 2, 3].map((c) => [c, c + 4, c + 8]);
const HIDDEN = 5.1;
const any = (list) => list[Math.floor(Math.random() * list.length)];

/** How much better off the grid is if card v goes into spot i (bigger is better). */
function gain(grid, i, v) {
  const c = grid[i];
  const before = c.v === null ? HIDDEN : c.v;
  let g = before - v;
  // Columns: matching the other two cards in this column wipes it out.
  const col = COLS.find((cc) => cc.includes(i));
  const others = col.filter((k) => k !== i).map((k) => grid[k]);
  if (others.every((o) => !o.gone && o.v === v)) g += 2 * v + v + 4;              // clears the column
  else if (others.some((o) => !o.gone && o.v === v) && v > 0) g += 1.2;             // a pair started
  if (c.v !== null && others.some((o) => !o.gone && o.v === c.v) && c.v > 0) g -= 1.2;   // breaks a pair
  return g;
}

function bestSpot(grid, v, { revealedOnly = false } = {}) {
  let best = -1, bestG = -Infinity;
  grid.forEach((c, i) => {
    if (c.gone || (revealedOnly && c.v === null)) return;
    const g = gain(grid, i, v);
    if (g > bestG) { bestG = g; best = i; }
  });
  return { i: best, g: bestG };
}

export function soloMove({ state: s, me, level }) {
  const grid = s.grids?.[me];
  if (!grid) return null;
  const hidden = grid.map((c, i) => (!c.gone && c.v === null ? i : -1)).filter((i) => i >= 0);
  if (s.phase === 'setup') {
    if (grid.filter((c) => c.v !== null).length >= 2 || !hidden.length) return null;
    return ['game:flip', { index: any(hidden) }, 500 + Math.random() * 900];
  }
  if (s.phase !== 'play' || s.seats[s.turn] !== me) return null;
  const sloppy = level === 'easy' ? 0.45 : level === 'medium' ? 0.12 : 0;
  const mine = grid.reduce((a, c) => a + (c.gone ? 0 : c.v === null ? HIDDEN : c.v), 0);
  const others = s.seats.filter((id) => id !== me).map((id) => s.grids[id].reduce((a, c) => a + (c.gone ? 0 : c.v === null ? HIDDEN : c.v), 0));
  const lowest = mine <= Math.min(...others) - 2;
  // Flipping or filling the last hidden card ends the round. On hard, only do it when ahead.
  const careful = level === 'hard' && hidden.length === 1 && !lowest;

  if (s.step === 'choose') {
    const top = s.discard[s.discard.length - 1];
    if (top === undefined) return ['game:draw-deck'];
    const { g } = bestSpot(grid, top, { revealedOnly: careful });
    const take = Math.random() < sloppy ? Math.random() < 0.3 : g >= 3 || top <= 0;
    return [take ? 'game:take-discard' : 'game:draw-deck'];
  }
  const v = s.drawn;
  if (Math.random() < sloppy) {
    const spots = grid.map((c, i) => (c.gone ? -1 : i)).filter((i) => i >= 0);
    if (s.step === 'deck' && hidden.length && Math.random() < 0.5) return ['game:toss-and-flip', { index: any(hidden) }];
    return ['game:swap', { index: any(spots) }];
  }
  const { i, g } = bestSpot(grid, v, { revealedOnly: careful });
  if (s.step === 'discard' || !hidden.length) return ['game:swap', { index: i >= 0 ? i : bestSpot(grid, v).i }];
  // From the deck: keep it if it helps enough, otherwise toss it and flip a hidden card.
  if (g >= 2 || (v <= 3 && i >= 0)) return ['game:swap', { index: i }];
  if (careful) return ['game:swap', { index: bestSpot(grid, v, { revealedOnly: true }).i }];
  // Flip in a column that already has a pair-worthy card if we can; else any hidden card.
  return ['game:toss-and-flip', { index: any(hidden) }];
}
