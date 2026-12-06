// Clue data: the 21 cards, the mansion map and walking distances.

export const SUSPECTS = [
  { id: 'scarlett', name: 'Miss Scarlett', color: '#c8323a' },
  { id: 'mustard', name: 'Colonel Mustard', color: '#d9a92b' },
  { id: 'white', name: 'Mrs. White', color: '#eeeae0' },
  { id: 'green', name: 'Mr. Green', color: '#2f8a4f' },
  { id: 'peacock', name: 'Mrs. Peacock', color: '#2f6fb3' },
  { id: 'plum', name: 'Professor Plum', color: '#7d3f8c' },
];
export const WEAPONS = [
  { id: 'candlestick', name: 'Candlestick' },
  { id: 'knife', name: 'Knife' },
  { id: 'pipe', name: 'Lead Pipe' },
  { id: 'revolver', name: 'Revolver' },
  { id: 'rope', name: 'Rope' },
  { id: 'wrench', name: 'Wrench' },
];
// Grid spots on the TV's mansion map (row, col, row span), like the classic board.
export const ROOMS = [
  { id: 'study', name: 'Study', r: 0, c: 0 },
  { id: 'hall', name: 'Hall', r: 0, c: 1 },
  { id: 'lounge', name: 'Lounge', r: 0, c: 2 },
  { id: 'library', name: 'Library', r: 1, c: 0 },
  { id: 'dining', name: 'Dining Room', r: 1, c: 2, span: 2 },
  { id: 'billiard', name: 'Billiard Room', r: 2, c: 0 },
  { id: 'conservatory', name: 'Conservatory', r: 3, c: 0 },
  { id: 'ballroom', name: 'Ballroom', r: 3, c: 1 },
  { id: 'kitchen', name: 'Kitchen', r: 3, c: 2 },
];
export const PASSAGES = { study: 'kitchen', kitchen: 'study', lounge: 'conservatory', conservatory: 'lounge' };

export const KIND = {};
for (const x of SUSPECTS) KIND[x.id] = 'suspect';
for (const x of WEAPONS) KIND[x.id] = 'weapon';
for (const x of ROOMS) KIND[x.id] = 'room';
export const ALL = [...SUSPECTS, ...WEAPONS, ...ROOMS];
export const NAME = Object.fromEntries(ALL.map((x) => [x.id, x.name]));

// Steps along the hallways between room doors (roughly the classic board).
const EDGES = [
  ['study', 'hall', 4], ['study', 'library', 7], ['hall', 'lounge', 8], ['hall', 'library', 7], ['hall', 'dining', 8],
  ['lounge', 'dining', 4], ['library', 'billiard', 4], ['billiard', 'conservatory', 7], ['billiard', 'ballroom', 6],
  ['conservatory', 'ballroom', 4], ['ballroom', 'kitchen', 7], ['ballroom', 'dining', 7], ['kitchen', 'dining', 6],
  ['library', 'ballroom', 9], ['billiard', 'dining', 10],
];
// Where each suspect starts, as steps to the nearest rooms.
export const STARTS = {
  scarlett: { lounge: 7, hall: 8 },
  mustard: { dining: 7, lounge: 8 },
  white: { kitchen: 8, ballroom: 6 },
  green: { ballroom: 6, conservatory: 9 },
  peacock: { conservatory: 6, billiard: 7 },
  plum: { study: 6, library: 7 },
};

const ids = ROOMS.map((r) => r.id);
export const DIST = Object.fromEntries(ids.map((a) => [a, Object.fromEntries(ids.map((b) => [b, a === b ? 0 : Infinity]))]));
for (const [a, b, d] of EDGES) { DIST[a][b] = Math.min(DIST[a][b], d); DIST[b][a] = DIST[a][b]; }
for (const k of ids) for (const i of ids) for (const j of ids) if (DIST[i][k] + DIST[k][j] < DIST[i][j]) DIST[i][j] = DIST[i][k] + DIST[k][j];

/** Where a suspect stands before their first move: steps to every room. */
export function startSteps(suspect) {
  return Object.fromEntries(ids.map((r) => [r, Math.min(...Object.entries(STARTS[suspect]).map(([x, d]) => d + DIST[x][r]))]));
}

/** Steps from a position to every room. pos is { room } or { hall: {room: steps}, near: room }. */
export function stepsFrom(pos) {
  if (pos.room) { const out = { ...DIST[pos.room] }; delete out[pos.room]; return out; }
  return { ...pos.hall };
}

/** Walk `roll` steps toward `target` without reaching it: the new hallway position. */
export function walkToward(pos, target, roll) {
  const d = stepsFrom(pos);
  const left = d[target] - roll;
  const hall = Object.fromEntries(ids.map((r) => [r, Math.min((d[r] ?? 0) + roll, left + DIST[target][r])]));
  hall[target] = left;
  if (pos.room) hall[pos.room] = Math.min(hall[pos.room], roll);
  return { hall, near: target };
}
