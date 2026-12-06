// An Onitama opponent: looks a few moves ahead (minimax with alpha-beta) and scores positions by
// pieces, how close each Master is to the other Temple Arch, and how much each side can attack.
import { legalMoves, applyMove, OTHER, ARCH } from './rules.js';

const WIN = 100000;

function evaluate(pos, me) {
  const opp = OTHER[me];
  let v = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const p = pos.board[r][c];
    if (!p) continue;
    const mine = (p[0] === 'r') === (me === 'red');
    const sign = mine ? 1 : -1;
    if (p[1] === 'M') {
      const [ar, ac] = ARCH[mine ? opp : me];
      v += sign * (-6 * (Math.abs(r - ar) + Math.abs(c - ac)));   // Master near the other arch
    } else {
      v += sign * 100;
      v += sign * (2 - Math.abs(c - 2)) * 2;                     // students like the center
    }
  }
  v += 3 * (legalMoves(pos.board, me, pos.hands[me]).length - legalMoves(pos.board, opp, pos.hands[opp]).length);
  return v;
}

function search(pos, color, me, depth, alpha, beta) {
  if (depth === 0) return evaluate(pos, me);
  let moves = legalMoves(pos.board, color, pos.hands[color]);
  if (!moves.length) moves = pos.hands[color].map((card) => ({ card }));
  // Captures first: they cut the search down the most.
  moves.sort((a, b) => (b.to && pos.board[b.to[0]][b.to[1]] ? 1 : 0) - (a.to && pos.board[a.to[0]][a.to[1]] ? 1 : 0));
  const maxing = color === me;
  let best = maxing ? -Infinity : Infinity;
  for (const mv of moves) {
    const next = applyMove(pos, color, mv);
    const v = next.win ? (maxing ? WIN + depth : -WIN - depth) : search(next, OTHER[color], me, depth - 1, alpha, beta);
    if (maxing) { if (v > best) best = v; alpha = Math.max(alpha, v); }
    else { if (v < best) best = v; beta = Math.min(beta, v); }
    if (beta <= alpha) break;
  }
  return best;
}

/** The bot's move for `color` (depth 4 by default: its move, yours, its, yours). */
export function chooseMove(pos, color, depth = 4) {
  let moves = legalMoves(pos.board, color, pos.hands[color]);
  if (!moves.length) return { card: pos.hands[color][0] };
  let best = null, bestV = -Infinity;
  // A little shuffle so it doesn't play the same game every time.
  moves = moves.map((m) => [Math.random(), m]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  for (const mv of moves) {
    const next = applyMove(pos, color, mv);
    const v = next.win ? WIN * 2 : search(next, OTHER[color], color, depth - 1, -Infinity, Infinity);
    if (v > bestV) { bestV = v; best = mv; }
  }
  return best;
}
