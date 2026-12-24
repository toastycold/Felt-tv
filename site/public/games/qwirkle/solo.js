// Qwirkle robots. Easy plays something small, medium plays the best score with a wobble,
// hard plays the best score but won't leave a line of 5 for someone else to finish.
import { toMap, allMoves, run, key } from './rules.js';

function opensFive(board, place) {
  const m = new Map(board);
  for (const p of place) m.set(key(p.x, p.y), p.t);
  for (const p of place) for (const [dx, dy] of [[1, 0], [0, 1]]) if (run(m, p.x, p.y, dx, dy).length === 5) return true;
  return false;
}

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const hand = priv.hand || [];
  const board = toMap(s.cells);
  const moves = allMoves(board, hand, level === 'hard' ? 6000 : 2500);
  if (!moves.length) {
    if (!s.bagLeft) return ['game:pass', {}];
    // Swap the duplicates and odd ones out (all of them if it's a mess).
    const keep = new Set(), out = [];
    hand.forEach((t, i) => { if (keep.has(t)) out.push(i); else keep.add(t); });
    const idx = out.length ? out : hand.map((_, i) => i);
    return ['game:swap', { idx: idx.slice(0, s.bagLeft) }];
  }
  let pick;
  if (level === 'easy') {
    moves.sort((a, b) => a.score - b.score);
    pick = moves[Math.floor(Math.random() * Math.min(moves.length, Math.max(3, moves.length / 2)))];
  } else {
    for (const m of moves) {
      m.v = m.score + m.place.length * 0.3;
      if (level === 'hard' && !m.qwirkles && opensFive(board, m.place)) m.v -= 9;
      if (level === 'medium') m.v += Math.random() * 4;
    }
    moves.sort((a, b) => b.v - a.v);
    pick = moves[0];
  }
  return ['game:place', { place: pick.place.map((p) => ({ i: p.i, x: p.x, y: p.y })) }];
}
