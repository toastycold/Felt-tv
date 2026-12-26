// Greedy (Farkle) scoring. Every die you set aside has to count toward the score.
export const COLORS = ['#e5383b', '#2f81f7', '#3fb950', '#f28c28', '#9b59d0', '#17a398', '#d9578e', '#b8860b'];
const counts = (dice) => { const c = [0, 0, 0, 0, 0, 0, 0]; for (const d of dice) c[d]++; return c; };

/** Score for this set of dice if every die counts, else 0. */
export function scoreSet(dice) {
  if (!dice.length) return 0;
  const c = counts(dice);
  let best = 0;
  if (dice.length === 6) {
    const k = c.slice(1);
    if (k.every((n) => n === 1)) best = 1500;                                  // 1-2-3-4-5-6
    if (k.filter((n) => n === 2).length === 3) best = Math.max(best, 1500);    // three pairs
    if (k.filter((n) => n === 3).length === 2) best = Math.max(best, 2500);    // two triplets
    if (k.includes(4) && k.includes(2)) best = Math.max(best, 1500);           // four of a kind + a pair
  }
  const go = (c, n) => {
    if (n === 0) return 0;
    let top = -Infinity;
    for (let f = 1; f <= 6; f++) {
      for (const [k, pts] of [[6, 3000], [5, 2000], [4, 1000], [3, f === 1 ? 1000 : f * 100]]) {
        if (c[f] >= k) { c[f] -= k; top = Math.max(top, pts + go(c, n - k)); c[f] += k; }
      }
    }
    if (c[1]) { c[1]--; top = Math.max(top, 100 + go(c, n - 1)); c[1]++; }
    if (c[5]) { c[5]--; top = Math.max(top, 50 + go(c, n - 1)); c[5]++; }
    return top;
  };
  const g = go(c, dice.length);
  return Math.max(best, g > 0 ? g : 0);
}
/** Does this roll have anything that scores? (If not: Farkle!) */
export const canScore = (dice) => bestPick(dice).score > 0;
/** All the ways to set dice aside from a roll (indexes) with their scores. */
export function picks(dice) {
  const out = [];
  for (let m = 1; m < 1 << dice.length; m++) {
    const idx = dice.map((_, i) => i).filter((i) => m & (1 << i));
    const sc = scoreSet(idx.map((i) => dice[i]));
    if (sc > 0) out.push({ idx, score: sc });
  }
  return out;
}
export function bestPick(dice) { return picks(dice).sort((a, b) => b.score - a.score || b.idx.length - a.idx.length)[0] || { idx: [], score: 0 }; }
