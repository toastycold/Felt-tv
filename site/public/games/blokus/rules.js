// Blokus rules: a 20x20 board and 21 pieces per color. Your first piece covers your corner; after that
// each piece must touch your own color at a corner and never along a side.
export const N = 20;
export const COLORS = ['#2f7bd6', '#f2c230', '#d6453d', '#3fa64b'];
export const COLOR_NAMES = ['Blue', 'Yellow', 'Red', 'Green'];
export const CORNERS = [[0, 0], [N - 1, 0], [N - 1, N - 1], [0, N - 1]];
export const PIECES = [
  [[0, 0]],
  [[0, 0], [1, 0]],
  [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]], [[0, 0], [0, 1], [0, 2], [0, 3], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]],
  [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]], [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
];
export const SIZE = PIECES.map((p) => p.length);
export const TOTAL = SIZE.reduce((a, b) => a + b, 0);   // 89

const norm = (cells) => {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
/** The piece turned `rot` quarter turns clockwise, mirrored first if flip. */
export function shape(piece, rot = 0, flip = 0) {
  let c = PIECES[piece].map(([x, y]) => (flip ? [-x, y] : [x, y]));
  for (let k = 0; k < ((rot % 4) + 4) % 4; k++) c = c.map(([x, y]) => [-y, x]);
  return norm(c);
}
// Each piece's different orientations: [{ rot, flip, cells }]
export const ORIENTS = PIECES.map((_, p) => {
  const seen = new Set(), out = [];
  for (let flip = 0; flip < 2; flip++) for (let rot = 0; rot < 4; rot++) {
    const cells = shape(p, rot, flip), id = JSON.stringify(cells);
    if (!seen.has(id)) { seen.add(id); out.push({ rot, flip, cells }); }
  }
  return out;
});

export const at = (board, x, y) => (x < 0 || y < 0 || x >= N || y >= N ? -2 : board[y * N + x]);

/** Is putting these absolute cells down legal for color c? */
export function legal(board, c, cells, first) {
  let corner = false;
  for (const [x, y] of cells) {
    if (at(board, x, y) !== -1) return false;
    if (at(board, x + 1, y) === c || at(board, x - 1, y) === c || at(board, x, y + 1) === c || at(board, x, y - 1) === c) return false;
    if (first) { if (x === CORNERS[c][0] && y === CORNERS[c][1]) corner = true; }
    else if (at(board, x + 1, y + 1) === c || at(board, x - 1, y + 1) === c || at(board, x + 1, y - 1) === c || at(board, x - 1, y - 1) === c) corner = true;
  }
  return corner;
}

/** Empty spots where color c could start a piece (touching its own corner, no side contact). */
export function anchors(board, c, first) {
  if (first) return [CORNERS[c]];
  const out = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (board[y * N + x] !== -1) continue;
    if (at(board, x + 1, y) === c || at(board, x - 1, y) === c || at(board, x, y + 1) === c || at(board, x, y - 1) === c) continue;
    if (at(board, x + 1, y + 1) === c || at(board, x - 1, y + 1) === c || at(board, x + 1, y - 1) === c || at(board, x - 1, y - 1) === c) out.push([x, y]);
  }
  return out;
}

/** Every legal move: [{ piece, rot, flip, x, y, cells }]. stopAfter: quit early (just checking if any exist). */
export function moves(board, c, left, first, stopAfter = Infinity) {
  const out = [], seen = new Set();
  const anc = anchors(board, c, first);
  for (const piece of left) {
    for (const o of ORIENTS[piece]) {
      for (const [ax, ay] of anc) {
        for (const [cx, cy] of o.cells) {
          const x = ax - cx, y = ay - cy;
          const id = `${piece}|${o.rot}|${o.flip}|${x}|${y}`;
          if (seen.has(id)) continue;
          seen.add(id);
          const cells = o.cells.map(([dx, dy]) => [x + dx, y + dy]);
          if (legal(board, c, cells, first)) {
            out.push({ piece, rot: o.rot, flip: o.flip, x, y, cells });
            if (out.length >= stopAfter) return out;
          }
        }
      }
    }
  }
  return out;
}

/** Which colors each player controls: 2 players take two colors each, 3 or 4 take one. */
export function colorsFor(n) {
  if (n === 2) return [[0, 2], [1, 3]];
  return Array.from({ length: n }, (_, i) => [i]);
}

export function colorScore(left, lastPiece) {
  if (!left.length) return 15 + (lastPiece === 0 ? 5 : 0);
  return -left.reduce((a, p) => a + SIZE[p], 0);
}
