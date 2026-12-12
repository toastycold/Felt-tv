// Sequence rules, shared by the engine, the views and the robots.
//
// A 10×10 board of playing cards (Felt's own layout): every card except Jacks appears twice, and
// the four corners are free spaces that count for everyone. Play a card from your hand and put a
// chip on one of its two spaces. Two-eyed Jacks (♦ ♣) go anywhere; one-eyed Jacks (♥ ♠) remove an
// opponent's chip that isn't part of a finished sequence. Five in a row is a sequence.
export const SUITS = ['S', 'H', 'D', 'C'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'Q', 'K'];
export const SUIT_ICON = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RANK_LABEL = (r) => (r === 'T' ? '10' : r);
export const isRed = (c) => c[1] === 'H' || c[1] === 'D';
export const isTwoEyed = (c) => c === 'JD' || c === 'JC';
export const isOneEyed = (c) => c === 'JH' || c === 'JS';
export const isJack = (c) => c[0] === 'J';
export const N = 10;
export const CORNERS = [0, 9, 90, 99];
export const isCorner = (i) => CORNERS.includes(i);

// Felt's board: the top half is a fixed shuffle of the 48 non-Jack cards; the bottom half is the
// same cards turned 180°, so every card's twin is on the far side of the board.
function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
export const LAYOUT = (() => {
  const cards = SUITS.flatMap((su) => RANKS.map((r) => r + su));
  const rnd = seeded(20261212);
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  const board = Array(100).fill(null);
  let k = 0;
  for (let i = 0; i < 50; i++) if (!isCorner(i)) board[i] = cards[k++];
  for (let i = 0; i < 50; i++) if (!isCorner(i)) board[99 - i] = board[i];
  return board;
})();

export function newDeck() {
  const one = [...SUITS.flatMap((su) => [...RANKS, 'J'].map((r) => r + su))];
  return [...one, ...one];
}

export function handSize(n) {
  return n <= 2 ? 7 : n <= 4 ? 6 : n <= 6 ? 5 : n <= 9 ? 4 : 3;
}
export const teamCount = (n) => (n === 3 || n === 9 ? 3 : 2);
export const needed = (teams) => (teams === 2 ? 2 : 1);

/** Cells a card can go on. chips[i] is a team number or -1. locked[i] is true for chips in a finished sequence. */
export function targets(card, chips, team, locked = []) {
  if (isTwoEyed(card)) return chips.map((c, i) => (c === -1 && !isCorner(i) ? i : -1)).filter((i) => i >= 0);
  if (isOneEyed(card)) return chips.map((c, i) => (c !== -1 && c !== team && !locked[i] ? i : -1)).filter((i) => i >= 0);
  return LAYOUT.map((c, i) => (c === card && chips[i] === -1 ? i : -1)).filter((i) => i >= 0);
}

/** A card with both of its spaces taken can be traded in. */
export const isDead = (card, chips) => !isJack(card) && LAYOUT.every((c, i) => c !== card || chips[i] !== -1);

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
const owns = (chips, i, team) => isCorner(i) || chips[i] === team;

/**
 * New sequences made by a chip at `cell`. A new sequence is 5 in a row through that chip, and may
 * share at most one space with each of the team's earlier sequences.
 */
export function newSequences(chips, cell, team, existing) {
  const found = [];
  const r0 = Math.floor(cell / N), c0 = cell % N;
  for (const [dr, dc] of DIRS) {
    // The whole run through the cell in this direction.
    let r = r0, c = c0;
    while (r - dr >= 0 && r - dr < N && c - dc >= 0 && c - dc < N && owns(chips, (r - dr) * N + (c - dc), team)) { r -= dr; c -= dc; }
    const run = [];
    while (r >= 0 && r < N && c >= 0 && c < N && owns(chips, r * N + c, team)) { run.push(r * N + c); r += dr; c += dc; }
    if (run.length < 5) continue;
    const at = run.indexOf(cell);
    for (let start = Math.max(0, at - 4); start <= Math.min(at, run.length - 5); start++) {
      const win = run.slice(start, start + 5);
      const all = [...existing.filter((s) => s.team === team).map((s) => s.cells), ...found.map((s) => s.cells)];
      if (all.every((cells) => cells.filter((x) => win.includes(x)).length <= 1)) found.push({ team, cells: win });
    }
  }
  return found;
}
