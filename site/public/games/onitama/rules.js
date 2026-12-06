// Onitama rules, shared by the engine, the phones and the bot.
//
// 5x5 board. Each side has a Master in the middle of its back row (on its Temple Arch) and four
// Students. Five move cards are in play: two for each player and one on the side. On your turn,
// pick one of your two cards and move one of your pieces by one of its arrows. The card you used
// goes to the side and you take the card that was there. Win by capturing the other Master, or by
// walking your Master onto the other side's Temple Arch.
//
// Board: rows 0..4 from the top of the TV. Red plays from the bottom (row 4), Blue from the top.
// Card moves are written as [right, forward] from the mover's point of view.

export const CARDS = {
  tiger: { name: 'Tiger', moves: [[0, 2], [0, -1]] },
  dragon: { name: 'Dragon', moves: [[-2, 1], [2, 1], [-1, -1], [1, -1]] },
  frog: { name: 'Frog', moves: [[-2, 0], [-1, 1], [1, -1]] },
  rabbit: { name: 'Rabbit', moves: [[2, 0], [1, 1], [-1, -1]] },
  crab: { name: 'Crab', moves: [[0, 1], [-2, 0], [2, 0]] },
  elephant: { name: 'Elephant', moves: [[-1, 1], [1, 1], [-1, 0], [1, 0]] },
  goose: { name: 'Goose', moves: [[-1, 1], [-1, 0], [1, 0], [1, -1]] },
  rooster: { name: 'Rooster', moves: [[1, 1], [-1, 0], [1, 0], [-1, -1]] },
  monkey: { name: 'Monkey', moves: [[-1, 1], [1, 1], [-1, -1], [1, -1]] },
  mantis: { name: 'Mantis', moves: [[-1, 1], [1, 1], [0, -1]] },
  horse: { name: 'Horse', moves: [[0, 1], [-1, 0], [0, -1]] },
  ox: { name: 'Ox', moves: [[0, 1], [1, 0], [0, -1]] },
  crane: { name: 'Crane', moves: [[0, 1], [-1, -1], [1, -1]] },
  boar: { name: 'Boar', moves: [[0, 1], [-1, 0], [1, 0]] },
  eel: { name: 'Eel', moves: [[-1, 1], [1, 0], [-1, -1]] },
  cobra: { name: 'Cobra', moves: [[1, 1], [-1, 0], [1, -1]] },
};
export const CARD_IDS = Object.keys(CARDS);
export const OTHER = { red: 'blue', blue: 'red' };
export const ARCH = { red: [4, 2], blue: [0, 2] };            // each side's own Temple Arch

/** A fresh board: '' empty, else color + 'M' (master) or 'S' (student), e.g. 'rM'. */
export function newBoard() {
  const b = Array.from({ length: 5 }, () => Array(5).fill(''));
  for (let c = 0; c < 5; c++) { b[0][c] = c === 2 ? 'bM' : 'bS'; b[4][c] = c === 2 ? 'rM' : 'rS'; }
  return b;
}
const colorOf = (p) => (p ? (p[0] === 'r' ? 'red' : 'blue') : null);

/** Where a card's arrow takes a piece of `color` standing at (r, c). */
export function target(color, r, c, [dx, dy]) {
  return color === 'red' ? [r - dy, c + dx] : [r + dy, c - dx];
}

/** Every legal move for `color`: { card, from: [r, c], to: [r, c] }. */
export function legalMoves(board, color, hand) {
  const out = [];
  for (const card of hand) {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      if (colorOf(board[r][c]) !== color) continue;
      for (const m of CARDS[card].moves) {
        const [tr, tc] = target(color, r, c, m);
        if (tr < 0 || tr > 4 || tc < 0 || tc > 4 || colorOf(board[tr][tc]) === color) continue;
        out.push({ card, from: [r, c], to: [tr, tc] });
      }
    }
  }
  return out;
}

/** Apply a move (or a pass: { card } with no from/to). Returns { board, hands, side, win }. */
export function applyMove({ board, hands, side }, color, mv) {
  const b = board.map((row) => [...row]);
  let win = null;
  if (mv.from) {
    const [fr, fc] = mv.from, [tr, tc] = mv.to;
    const piece = b[fr][fc], taken = b[tr][tc];
    b[tr][tc] = piece; b[fr][fc] = '';
    if (taken && taken[1] === 'M') win = 'stone';                          // Way of the Stone
    const [ar, ac] = ARCH[OTHER[color]];
    if (piece[1] === 'M' && tr === ar && tc === ac) win = 'stream';       // Way of the Stream
  }
  const h = { ...hands, [color]: hands[color].map((x) => (x === mv.card ? side : x)) };
  return { board: b, hands: h, side: mv.card, win };
}
