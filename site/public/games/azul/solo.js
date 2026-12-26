// Azul robots: try every take (source, color, line) and score it: tiles that fit, finishing a line
// (plus what that tile would score on the wall), minus what falls on the floor.
import { lineOk, wallCol, placePoints, floorPenalty, FIRST } from './rules.js';

export function moves(s, me) {
  const b = s.boards[me], out = [];
  const sources = [...s.factories.map((f, i) => [i, f]), ['center', s.center]];
  for (const [from, pool] of sources) {
    for (const color of new Set(pool.filter((t) => t !== FIRST))) {
      const got = pool.filter((t) => t === color).length;
      const marker = from === 'center' && pool.includes(FIRST) ? 1 : 0;
      for (let line = -1; line < 5; line++) {
        if (line >= 0 && !lineOk(b, line, color)) continue;
        let fits = 0, over = got, done = false, wallPts = 0;
        if (line >= 0) { const room = line + 1 - b.lines[line].n; fits = Math.min(room, got); over = got - fits; done = fits === room; if (done) { const w = b.wall.map((r) => [...r]); const c = wallCol(line, color); w[line][c] = true; wallPts = placePoints(w, line, c); } }
        const fl = b.floor.length;
        const pen = floorPenalty(fl + over + marker) - floorPenalty(fl);
        const v = fits * 1.2 + (done ? 2 + wallPts : 0) + pen * 1.4 - (line >= 0 && !done ? (line + 1 - b.lines[line].n - fits) * 0.3 : 0) + (marker ? 0.6 : 0) - (line < 0 ? 1 : 0);
        out.push({ from, color, line, v });
      }
    }
  }
  return out;
}
export function soloMove({ state: s, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const ms = moves(s, me);
  if (!ms.length) return null;
  const noise = level === 'easy' ? 4 : level === 'hard' ? 0 : 1;
  ms.forEach((m) => (m.v += Math.random() * noise));
  ms.sort((a, b) => b.v - a.v);
  const m = ms[0];
  return ['game:take', { from: m.from, color: m.color, line: m.line }];
}
