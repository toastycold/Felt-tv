// Blackjack card math shared by the engine, views and robots.
export const rankOf = (c) => Number(c.slice(1));
export const cardValue = (c) => { const r = rankOf(c); return r === 14 ? 11 : Math.min(10, r); };

/** { total, soft } — soft means an ace is still counting as 11. */
export function handValue(cards) {
  let total = 0, aces = 0;
  for (const c of cards) { total += cardValue(c); if (rankOf(c) === 14) aces++; }
  while (total > 21 && aces) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}
export const isBlackjack = (cards) => cards.length === 2 && handValue(cards).total === 21;
export const totalText = (cards) => {
  if (!cards.length) return '';
  const v = handValue(cards);
  if (isBlackjack(cards)) return 'Blackjack';
  if (v.total > 21) return `Bust (${v.total})`;
  return v.soft && v.total < 21 ? `${v.total - 10} or ${v.total}` : String(v.total);
};

export function newShoe(decks = 6) {
  const one = ['C', 'D', 'H', 'S'].flatMap((s) => [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((r) => `${s}${r}`));
  const shoe = [];
  for (let i = 0; i < decks; i++) shoe.push(...one);
  for (let i = shoe.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shoe[i], shoe[j]] = [shoe[j], shoe[i]]; }
  return shoe;
}

/**
 * Basic strategy (6 decks, dealer stands on soft 17, double after split allowed).
 * Returns 'hit' | 'stand' | 'double' | 'split'. `can` says which moves are allowed right now.
 */
export function basicMove(cards, up, can) {
  const d = cardValue(up);   // 2..11
  const v = handValue(cards);
  if (can.split && cards.length === 2 && cardValue(cards[0]) === cardValue(cards[1])) {
    const p = cardValue(cards[0]);
    const split = p === 11 || p === 8 || (p === 9 && ![7, 10, 11].includes(d)) || ((p === 7 || p === 3 || p === 2) && d <= 7)
      || (p === 6 && d <= 6) || (p === 4 && (d === 5 || d === 6));
    if (split) return 'split';
  }
  const dbl = (m) => (can.double ? 'double' : m);
  if (v.soft && v.total <= 21) {
    const t = v.total;
    if (t >= 20) return 'stand';
    if (t === 19) return d === 6 ? dbl('stand') : 'stand';
    if (t === 18) return d <= 6 ? dbl('stand') : d <= 8 ? 'stand' : 'hit';
    if (t === 17) return d >= 3 && d <= 6 ? dbl('hit') : 'hit';
    if (t >= 15) return d >= 4 && d <= 6 ? dbl('hit') : 'hit';
    return d >= 5 && d <= 6 ? dbl('hit') : 'hit';
  }
  const t = v.total;
  if (t >= 17) return 'stand';
  if (t >= 13) return d <= 6 ? 'stand' : 'hit';
  if (t === 12) return d >= 4 && d <= 6 ? 'stand' : 'hit';
  if (t === 11) return dbl('hit');
  if (t === 10) return d <= 9 ? dbl('hit') : 'hit';
  if (t === 9) return d >= 3 && d <= 6 ? dbl('hit') : 'hit';
  return 'hit';
}
