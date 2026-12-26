// Rook rules: four colors of 1 and 5-14, plus the Rook bird card (45 cards). 1s are high.
// The Rook is the highest trump and belongs to the trump color. Counters: 5s 5, 10s and 14s 10,
// 1s 15, Rook 20, plus 20 for the last trick: 200 a hand.
export const COLORS = ['#d93a3a', '#e8b400', '#2e8b3e', '#262626'];
export const COLOR_NAMES = ['Red', 'Yellow', 'Green', 'Black'];
export const RANKS = [1, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
export const ROOK = 44;
export const DECK = (() => {
  const d = [];
  for (let c = 0; c < 4; c++) for (const r of RANKS) d.push({ c, r });
  d.push({ rook: true });
  return d;
})();
export const power = (id) => (DECK[id].rook ? 99 : DECK[id].r === 1 ? 15 : DECK[id].r);
export const points = (id) => { const c = DECK[id]; if (c.rook) return 20; return c.r === 5 ? 5 : c.r === 10 || c.r === 14 ? 10 : c.r === 1 ? 15 : 0; };
/** The color a card plays as (the Rook plays as trump). */
export const colorOf = (id, trump) => (DECK[id].rook ? trump : DECK[id].c);
export function legal(hand, trick, trump) {
  if (!trick.length) return [...hand];
  const led = colorOf(trick[0].card, trump);
  const follow = hand.filter((i) => colorOf(i, trump) === led);
  return follow.length ? follow : [...hand];
}
export function trickWinner(trick, trump) {
  const led = colorOf(trick[0].card, trump);
  let best = trick[0];
  const score = (t) => (colorOf(t.card, trump) === trump ? 200 + power(t.card) : colorOf(t.card, trump) === led ? 100 + power(t.card) : 0);
  for (const t of trick) if (score(t) > score(best)) best = t;
  return best.by;
}
export const teamOf = (seat) => seat % 2;
