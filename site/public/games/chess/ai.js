// Chess robots: alpha-beta search with piece-square tables. Easy looks one move ahead and is careless,
// medium looks two moves ahead, hard keeps looking deeper until its time runs out.
import { legalMoves, makeMove, inCheck, typeOf, colorOf } from './rules.js';

const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
// Tables from White's point of view, row 0 = rank 8.
const PST = {
  P: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  N: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  B: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  R: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  Q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  K: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  KE: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
};
const MATE = 100000;

/** Score from the side to move's point of view. */
function evaluate(pos) {
  const b = pos.b;
  let mat = 0;
  for (const p of b) if (p && typeOf(p) !== 'P' && typeOf(p) !== 'K') mat += VAL[typeOf(p)];
  const endgame = mat <= 2600;
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p) continue;
    const t = typeOf(p), white = colorOf(p) === 'w';
    const sq = white ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8);
    const v = VAL[t] + (t === 'K' && endgame ? PST.KE : PST[t])[sq];
    score += white ? v : -v;
  }
  return pos.turn === 'w' ? score : -score;
}

const order = (moves) => moves.sort((a, b) => (b.cap ? 10 * VAL[typeOf(b.cap)] - VAL[typeOf(b.piece)] : 0) + (b.promo ? 800 : 0)
  - ((a.cap ? 10 * VAL[typeOf(a.cap)] - VAL[typeOf(a.piece)] : 0) + (a.promo ? 800 : 0)));

class Timeout extends Error {}

export function chooseMove(pos, level = 'medium', { timeMs } = {}) {
  const moves = legalMoves(pos);
  if (!moves.length) return null;
  if (moves.length === 1) return moves[0];
  const noise = level === 'easy' ? 90 : level === 'medium' ? 20 : 4;
  const maxDepth = level === 'easy' ? 1 : level === 'medium' ? 2 : 6;
  const deadline = Date.now() + (timeMs ?? (level === 'hard' ? 1600 : 900));
  let nodes = 0;

  function quiesce(p, alpha, beta, depth) {
    const stand = evaluate(p);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (depth <= 0) return alpha;
    for (const m of order(legalMoves(p).filter((x) => x.cap || x.promo))) {
      const v = -quiesce(makeMove(p, m), -beta, -alpha, depth - 1);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  function search(p, depth, alpha, beta, ply) {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) throw new Timeout();
    const list = legalMoves(p);
    if (!list.length) return inCheck(p) ? -MATE + ply : 0;
    if (p.half >= 100) return 0;
    if (depth <= 0) return quiesce(p, alpha, beta, level === 'easy' ? 0 : 4);
    for (const m of order(list)) {
      const v = -search(makeMove(p, m), depth - 1, -beta, -alpha, ply + 1);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  // Look deeper and deeper; keep the best answer from the last finished depth.
  let best = moves[0], rootOrder = order(moves.slice());
  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      const scored = [];
      for (const m of rootOrder) {
        const v = -search(makeMove(pos, m), depth - 1, -MATE - 1, MATE + 1, 1);
        scored.push({ m, v: v + Math.random() * noise });
      }
      scored.sort((a, b) => b.v - a.v);
      best = scored[0].m;
      rootOrder = scored.map((x) => x.m);
      if (scored[0].v > MATE - 100) break;   // found a mate
    } catch (e) { if (e instanceof Timeout) break; throw e; }
    if (Date.now() > deadline - 50) break;
  }
  // Easy robots sometimes just play something reasonable-looking instead.
  if (level === 'easy' && Math.random() < 0.25) {
    const safe = moves.filter((m) => !m.cap || VAL[typeOf(m.cap)] >= VAL[typeOf(m.piece)]);
    best = safe[Math.floor(Math.random() * safe.length)] || best;
  }
  return best;
}
