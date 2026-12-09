// Battleship bots for solo play.
// Easy fires mostly at random. Medium hunts on a checkerboard and, after a hit, follows the ship.
// Hard keeps a heat map of every place each remaining ship could still be (ships never touch,
// not even at corners, so the squares around a sunk ship and diagonal to a hit are ruled out).
import { N, FLEET } from './engine.js';

const other = (t) => (t === 'red' ? 'blue' : 'red');
const any = (list) => list[Math.floor(Math.random() * list.length)];
const nbrs = (i) => {
  const r = Math.floor(i / N), c = i % N, out = [];
  if (r > 0) out.push(i - N); if (r < N - 1) out.push(i + N); if (c > 0) out.push(i - 1); if (c < N - 1) out.push(i + 1);
  return out;
};
const ring = (i) => {
  const r = Math.floor(i / N), c = i % N, out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const a = r + dr, b = c + dc;
    if ((dr || dc) && a >= 0 && a < N && b >= 0 && b < N) out.push(a * N + b);
  }
  return out;
};

function pickTarget(s, team, level) {
  const enemy = other(team);
  const shots = s.shots[enemy] || [];
  const tried = new Set(shots.map((x) => x.i));
  const sunkCells = new Set((s.sunk[enemy] || []).flatMap((sh) => sh.cells));
  const open = Array.from({ length: N * N }, (_, i) => i).filter((i) => !tried.has(i));
  // Squares that can't hold a ship: around sunk ships, and diagonal to any hit.
  const blocked = new Set();
  for (const i of sunkCells) ring(i).forEach((k) => blocked.add(k));
  const hits = shots.filter((x) => x.hit && !sunkCells.has(x.i)).map((x) => x.i);
  for (const h of hits) ring(h).filter((k) => !nbrs(h).includes(k)).forEach((k) => blocked.add(k));
  const fresh = open.filter((i) => !blocked.has(i));
  const pool = fresh.length ? fresh : open;

  if (level === 'easy' && (Math.random() < 0.6 || !hits.length)) return any(open);

  if (hits.length && level !== 'hard') {
    // Two or more hits in a line: keep going along that line.
    const rows = new Set(hits.map((h) => Math.floor(h / N))), cols = new Set(hits.map((h) => h % N));
    let next = [];
    if (hits.length > 1 && (rows.size === 1 || cols.size === 1)) {
      const step = rows.size === 1 ? 1 : N;
      const lo = Math.min(...hits), hi = Math.max(...hits);
      next = [lo - step, hi + step].filter((i) => i >= 0 && i < N * N && (step === N || Math.floor(i / N) === Math.floor(lo / N)) && pool.includes(i));
    }
    if (!next.length) next = [...new Set(hits.flatMap(nbrs))].filter((i) => pool.includes(i));
    if (next.length) return any(next);
  }
  if (level !== 'hard') {
    const even = pool.filter((i) => (Math.floor(i / N) + (i % N)) % 2 === 0);
    return any(even.length ? even : pool);
  }

  // Hard: count, for every square, the ways a remaining ship could cover it.
  const left = [...FLEET];
  for (const sh of s.sunk[enemy] || []) { const k = left.findIndex((f) => f.name === sh.name); if (k >= 0) left.splice(k, 1); }
  const misses = new Set(shots.filter((x) => !x.hit).map((x) => x.i));
  const bad = (i) => misses.has(i) || sunkCells.has(i) || blocked.has(i);
  const heat = new Array(N * N).fill(0);
  const hitSet = new Set(hits);
  for (const f of left) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const across of [true, false]) {
      if (across ? c + f.size > N : r + f.size > N) continue;
      const cells = Array.from({ length: f.size }, (_, k) => (across ? r * N + c + k : (r + k) * N + c));
      if (cells.some(bad)) continue;
      const covers = cells.filter((i) => hitSet.has(i)).length;
      if (hits.length && !covers) { cells.forEach((i) => (heat[i] += 0.02)); continue; }
      const w = covers ? 30 ** covers : 1;
      cells.forEach((i) => (heat[i] += w));
    }
  }
  let top = -1, picks = [];
  for (const i of pool) {
    const v = heat[i] + Math.random() * 1e-6;
    if (v > top) { top = v; picks = [i]; }
  }
  return picks[0] ?? any(open);
}

export function soloMove({ state: s, me, level }) {
  const team = ['red', 'blue'].find((t) => s.teams?.[t]?.includes(me));
  if (!team) return null;
  if (s.phase === 'setup') {
    if (!s.locked) return ['game:lock', {}, 2500];
    if (!s.ready[team]) return ['game:ready', {}, 1500];
    return null;
  }
  if (s.phase !== 'play' || s.turn !== team || s.current !== me) return null;
  return ['game:fire', { index: pickTarget(s, team, level) }];
}
