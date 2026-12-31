// Texas Hold'em rules shared by the engine, the views and the robots: the deck, hand ranking and side pots.
export const SUITS = ['C', 'D', 'H', 'S'];
export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
export const suitOf = (c) => c[0];
export const rankOf = (c) => Number(c.slice(1));
export const newDeck = () => SUITS.flatMap((s) => RANKS.map((r) => `${s}${r}`));
const RN = { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
const rn = (r) => RN[r] || String(r);
const plural = (r) => (r === 6 ? 'Sixes' : `${rn(r)}s`);

export const HAND_NAMES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush', 'Royal flush'];

/** Best five of 5–7 cards: { score: [category, ...kickers], name, cards }. Compare scores with cmp(). */
export function best(cards) {
  let top = null;
  const n = cards.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
    const five = [cards[a], cards[b], cards[c], cards[d], cards[e]];
    const r = rank5(five);
    if (!top || cmp(r.score, top.score) > 0) top = r;
  }
  return top;
}

export function cmp(x, y) {
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}

function rank5(five) {
  const rs = five.map(rankOf).sort((a, b) => b - a);
  const flush = five.every((c) => suitOf(c) === suitOf(five[0]));
  const uniq = [...new Set(rs)];
  let straightHigh = 0;
  if (uniq.length === 5) {
    if (rs[0] - rs[4] === 4) straightHigh = rs[0];
    else if (rs.join() === '14,5,4,3,2') straightHigh = 5;   // the wheel: A-2-3-4-5
  }
  const counts = {};
  rs.forEach((r) => { counts[r] = (counts[r] || 0) + 1; });
  const groups = Object.entries(counts).map(([r, k]) => [k, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const ord = groups.map((g) => g[1]);
  let score, name;
  if (straightHigh && flush) { score = [8, straightHigh]; name = straightHigh === 14 ? 'Royal flush' : `Straight flush, ${rn(straightHigh)} high`; if (straightHigh === 14) score = [9, 14]; }
  else if (groups[0][0] === 4) { score = [7, ...ord]; name = `Four ${plural(ord[0])}`; }
  else if (groups[0][0] === 3 && groups[1][0] === 2) { score = [6, ...ord]; name = `Full house, ${plural(ord[0])} over ${plural(ord[1])}`; }
  else if (flush) { score = [5, ...rs]; name = `Flush, ${rn(rs[0])} high`; }
  else if (straightHigh) { score = [4, straightHigh]; name = `Straight, ${rn(straightHigh)} high`; }
  else if (groups[0][0] === 3) { score = [3, ...ord]; name = `Three ${plural(ord[0])}`; }
  else if (groups[0][0] === 2 && groups[1][0] === 2) { score = [2, ...ord]; name = `Two pair, ${plural(ord[0])} and ${plural(ord[1])}`; }
  else if (groups[0][0] === 2) { score = [1, ...ord]; name = `Pair of ${plural(ord[0])}`; }
  else { score = [0, ...rs]; name = `${rn(rs[0])} high`; }
  return { score, name, cards: five };
}

/**
 * Split the chips everyone put in into pots: [{ amount, eligible: [ids] }]. Folded players' chips
 * still count toward the pots, but they can't win them.
 */
export function sidePots(committed, folded) {
  const ids = Object.keys(committed).filter((id) => committed[id] > 0);
  const levels = [...new Set(ids.filter((id) => !folded.includes(id)).map((id) => committed[id]))].sort((a, b) => a - b);
  const pots = [];
  let prev = 0;
  for (const lv of levels) {
    let amount = 0;
    for (const id of ids) amount += Math.max(0, Math.min(committed[id], lv) - prev);
    const eligible = ids.filter((id) => !folded.includes(id) && committed[id] >= lv);
    if (amount > 0) pots.push({ amount, eligible });
    prev = lv;
  }
  // Chips above the biggest live bet (only possible from folded players) go into the last pot.
  const extra = ids.reduce((t, id) => t + Math.max(0, committed[id] - prev), 0);
  if (extra && pots.length) pots[pots.length - 1].amount += extra;
  return pots;
}

/** Rough chance a hand wins against `opp` random hands, by dealing out the rest many times. */
export function equity(hole, board, opp, sims = 200) {
  const used = new Set([...hole, ...board]);
  const rest = newDeck().filter((c) => !used.has(c));
  let wins = 0;
  for (let s = 0; s < sims; s++) {
    const d = rest.slice();
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    let k = 0;
    const full = board.concat(d.slice(k, k + 5 - board.length)); k += 5 - board.length;
    const mine = best(hole.concat(full)).score;
    let lost = false, tie = 0;
    for (let o = 0; o < opp; o++) {
      const theirs = best([d[k++], d[k++]].concat(full)).score;
      const c = cmp(theirs, mine);
      if (c > 0) { lost = true; break; }
      if (c === 0) tie++;
    }
    if (!lost) wins += tie ? 1 / (tie + 1) : 1;
  }
  return wins / sims;
}
