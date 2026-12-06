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

// Steps along the hallways between room doors (roughly the classic board). Each step is a square.
export const EDGES = [
  ['study', 'hall', 4], ['study', 'library', 7], ['hall', 'lounge', 8], ['hall', 'library', 7], ['hall', 'dining', 8],
  ['lounge', 'dining', 4], ['library', 'billiard', 4], ['billiard', 'conservatory', 7], ['billiard', 'ballroom', 6],
  ['conservatory', 'ballroom', 4], ['ballroom', 'kitchen', 7], ['ballroom', 'dining', 7], ['kitchen', 'dining', 6],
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
// Every hallway, including the ones from each start square. Start squares are nodes named "S:<suspect>".
export const HALLS = [...EDGES, ...Object.entries(STARTS).flatMap(([sid, m]) => Object.entries(m).map(([r, d]) => [`S:${sid}`, r, d]))];
const roomIds = ROOMS.map((r) => r.id);
const NODES = [...roomIds, ...Object.keys(STARTS).map((x) => `S:${x}`)];
const ADJ = Object.fromEntries(NODES.map((n) => [n, []]));
for (const [a, b, d] of HALLS) { ADJ[a].push([b, d]); ADJ[b].push([a, d]); }
export const D = Object.fromEntries(NODES.map((a) => [a, Object.fromEntries(NODES.map((b) => [b, a === b ? 0 : Infinity]))]));
for (const [a, b, d] of HALLS) { D[a][b] = Math.min(D[a][b], d); D[b][a] = D[a][b]; }
for (const k of NODES) for (const i of NODES) for (const j of NODES) if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j];
export const DIST = D;
const hallLen = (a, b) => HALLS.find(([x, y]) => (x === a && y === b) || (x === b && y === a))[2];

/** Where a suspect stands before their first move. */
export const startPos = (sid) => ({ node: `S:${sid}` });

/** Steps from a position to every node. pos is { room }, { node } (a start square) or { edge: [a, b], k } (k steps from a). */
export function nodeSteps(pos) {
  if (pos.room || pos.node) return { ...D[pos.room || pos.node] };
  const [a, b] = pos.edge, len = hallLen(a, b);
  return Object.fromEntries(NODES.map((n) => [n, Math.min(pos.k + D[a][n], len - pos.k + D[b][n])]));
}

/** Steps to every room you could walk to (not the one you're in). */
export function stepsFrom(pos) {
  const all = nodeSteps(pos);
  const out = Object.fromEntries(roomIds.map((r) => [r, all[r]]));
  if (pos.room) delete out[pos.room];
  return out;
}

/** Walk up to `roll` steps toward `target`: into the room if you reach it, otherwise onto a hallway square. */
export function walk(pos, target, roll) {
  const all = nodeSteps(pos);
  if (all[target] <= roll) return { room: target };
  // Pick the way out of where we are, then follow the shortest path square by square.
  let at, left = roll, prev = null;
  if (pos.edge) {
    const [a, b] = pos.edge, len = hallLen(a, b);
    const viaA = pos.k + D[a][target], viaB = len - pos.k + D[b][target];
    const [next, before, gap] = viaB <= viaA ? [b, a, len - pos.k] : [a, b, pos.k];
    if (left < gap) return { edge: next === b ? [a, b] : [a, b], k: next === b ? pos.k + left : pos.k - left, near: target };
    left -= gap; at = next; prev = before;
  } else at = pos.room || pos.node;
  for (;;) {
    const [nb, d] = ADJ[at].filter(([n]) => n !== prev && !n.startsWith('S:')).find(([n, d]) => d + D[n][target] === D[at][target]) || [];
    if (!nb) return { room: target };
    if (left < d) return left === 0 ? (at.startsWith('S:') ? { node: at } : { room: at }) : { edge: [at, nb], k: left, near: target };
    left -= d; prev = at; at = nb;
    if (at === target) return { room: target };
  }
}
