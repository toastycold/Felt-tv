// Azul rules: five colors, a fixed wall pattern, pattern lines 1-5, floor penalties, end bonuses.
export const COLORS = ['#1e6fd9', '#f2b630', '#d9452b', '#2b2b2b', '#8fd8d8'];
export const COLOR_NAMES = ['blue', 'yellow', 'red', 'black', 'teal'];
export const FLOOR = [-1, -1, -2, -2, -2, -3, -3];
export const FIRST = 'F';   // the first-player marker
export const wallColor = (r, c) => (c - r + 5) % 5;
export const wallCol = (r, color) => (color + r) % 5;
export const factoriesFor = (n) => (n <= 2 ? 5 : n === 3 ? 7 : 9);
export const emptyBoard = () => ({ lines: [0, 1, 2, 3, 4].map(() => ({ c: -1, n: 0 })), wall: [0, 1, 2, 3, 4].map(() => [false, false, false, false, false]), floor: [] });
/** Can this color go in pattern line r? */
export const lineOk = (b, r, color) => !b.wall[r][wallCol(r, color)] && (b.lines[r].c === -1 || (b.lines[r].c === color && b.lines[r].n < r + 1));
/** Points for placing a tile at (r, c) on this wall (the tile is already set). */
export function placePoints(wall, r, c) {
  let h = 1, v = 1;
  for (let x = c - 1; x >= 0 && wall[r][x]; x--) h++;
  for (let x = c + 1; x < 5 && wall[r][x]; x++) h++;
  for (let y = r - 1; y >= 0 && wall[y][c]; y--) v++;
  for (let y = r + 1; y < 5 && wall[y][c]; y++) v++;
  if (h === 1 && v === 1) return 1;
  return (h > 1 ? h : 0) + (v > 1 ? v : 0);
}
export const floorPenalty = (n) => FLOOR.slice(0, Math.min(n, 7)).reduce((a, v) => a + v, 0);
export function endBonus(wall) {
  let rows = 0, cols = 0, colors = 0;
  for (let r = 0; r < 5; r++) if (wall[r].every(Boolean)) rows++;
  for (let c = 0; c < 5; c++) if (wall.every((row) => row[c])) cols++;
  for (let k = 0; k < 5; k++) if ([0, 1, 2, 3, 4].every((r) => wall[r][wallCol(r, k)])) colors++;
  return { rows, cols, colors, pts: rows * 2 + cols * 7 + colors * 10 };
}
