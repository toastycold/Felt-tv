// Blokus robots. They like big pieces early, new corners to grow from, and blocking other colors' corners.
import { N, moves, anchors, at, SIZE } from './rules.js';

const mid = (N - 1) / 2;

export function soloMove({ state: s, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const c = s.curColor;
  const all = moves(s.board, c, s.left[c], s.first[c]);
  if (!all.length) return null;
  let pick;
  if (level === 'easy') {
    const big = Math.max(...all.map((m) => m.cells.length));
    const pool = Math.random() < 0.6 ? all.filter((m) => m.cells.length >= big - 1) : all;
    pick = pool[Math.floor(Math.random() * pool.length)];
  } else {
    const placed = 21 - s.left[c].length;
    const others = s.colors.filter((o) => o !== c && !s.done[o] && s.owner[o] !== me);
    const theirAnchors = new Set(others.flatMap((o) => anchors(s.board, o, s.first[o]).map(([x, y]) => y * N + x)));
    const myBefore = anchors(s.board, c, s.first[c]).length;
    // Check only the most promising few in full (new corners costs a board scan).
    const pre = all.map((m) => {
      const cx = m.cells.reduce((a, q) => a + q[0], 0) / m.cells.length, cy = m.cells.reduce((a, q) => a + q[1], 0) / m.cells.length;
      const center = placed < 8 ? -Math.hypot(cx - mid, cy - mid) * 1.2 : 0;
      const block = m.cells.filter(([x, y]) => theirAnchors.has(y * N + x)).length;
      return { m, v: m.cells.length * (placed < 10 ? 6 : 4) + center + block * (level === 'hard' ? 5 : 2) };
    }).sort((a, b) => b.v - a.v).slice(0, level === 'hard' ? 60 : 25);
    for (const q of pre) {
      const b = s.board.slice();
      for (const [x, y] of q.m.cells) b[y * N + x] = c;
      const grow = anchors(b, c, false).length - myBefore;
      q.v += grow * (level === 'hard' ? 2.2 : 1.4) + (level === 'medium' ? Math.random() * 6 : 0);
      // Hard: keep the little pieces for the end.
      if (level === 'hard' && SIZE[q.m.piece] <= 2 && placed < 14) q.v -= 6;
    }
    pre.sort((a, b) => b.v - a.v);
    pick = pre[0].m;
  }
  return ['game:place', { piece: pick.piece, rot: pick.rot, flip: pick.flip, x: pick.x, y: pick.y }];
}
export { at };
