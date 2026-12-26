// Five Crowns rules: 5 suits, 3 to King, two decks + 6 Jokers (116 cards). Round n deals n+2 cards and
// that rank is wild. Books (3+ of a rank) and runs (3+ in a row, one suit) lay down; wilds fill in.
export const SUITS = ['★', '♥', '♣', '♠', '♦'];
export const SUIT_COLORS = ['#e8a600', '#d93a3a', '#2e8b3e', '#2b2b2b', '#2a63c9'];
export const RANK_NAMES = { 11: 'J', 12: 'Q', 13: 'K' };
export const rankName = (r) => RANK_NAMES[r] || String(r);
export const DECK = (() => {
  const d = [];
  for (let k = 0; k < 2; k++) for (let s = 0; s < 5; s++) for (let r = 3; r <= 13; r++) d.push({ s, r });
  for (let k = 0; k < 6; k++) d.push({ j: true });
  return d;
})();
export const ROUNDS = 11;
export const wildRankFor = (round) => round + 2;   // round 1: 3s wild, 3 cards ... round 11: Kings, 13 cards
export const isWild = (id, wr) => DECK[id].j || DECK[id].r === wr;
export const value = (id, wr) => (DECK[id].j ? 50 : DECK[id].r === wr ? 20 : DECK[id].r);

/** Best way to lay down a hand: { melds: [[ids]], dead: [ids], pts } with the fewest points left. */
export function arrange(hand, wr) {
  const wilds = hand.filter((i) => isWild(i, wr));
  const nat = hand.filter((i) => !isWild(i, wr)).sort((a, b) => DECK[a].s - DECK[b].s || DECK[a].r - DECK[b].r);
  const memo = new Map();
  const key = (list, w) => list.map((i) => DECK[i].s * 20 + DECK[i].r).join(',') + '|' + w;
  // Returns { pts, melds (with 'W' placeholders for wilds), dead, wLeft }
  function f(list, w) {
    if (!list.length) return { pts: 0, melds: [], dead: [], wLeft: w };
    const k = key(list, w);
    if (memo.has(k)) return memo.get(k);
    const x = list[0], X = DECK[x], rest = list.slice(1);
    let best;
    const consider = (pts, melds, dead, wLeft) => { if (!best || pts < best.pts || (pts === best.pts && wLeft > best.wLeft)) best = { pts, melds, dead, wLeft }; };
    { const r = f(rest, w); consider(r.pts + X.r, r.melds, [x, ...r.dead], r.wLeft); }
    // Books with x: x plus j more of its rank, wilds to reach 3.
    const same = rest.filter((i) => DECK[i].r === X.r);
    for (let j = 0; j <= same.length; j++) {
      const need = Math.max(0, 2 - j);
      if (need > w) continue;
      const used = same.slice(0, j), left = rest.filter((i) => !used.includes(i));
      const r = f(left, w - need);
      consider(r.pts, [[x, ...used, ...Array(need).fill('W')], ...r.melds], r.dead, r.wLeft);
    }
    // Runs starting at x in its suit: each next rank is a natural (if there) or a wild.
    const ext = (run, left, wl, next) => {
      if (run.length >= 3) { const r = f(left, wl); consider(r.pts, [run, ...r.melds], r.dead, r.wLeft); }
      if (next > 13) return;
      const n = left.find((i) => DECK[i].s === X.s && DECK[i].r === next);
      if (n !== undefined) ext([...run, n], left.filter((i) => i !== n), wl, next + 1);
      if (wl > 0) ext([...run, 'W'], left, wl - 1, next + 1);
    };
    ext([x], rest, w, X.r + 1);
    memo.set(k, best);
    return best;
  }
  const r = f(nat, wilds.length);
  // Hand out the real wild ids: placeholders first, leftovers join a meld (or make their own, or count).
  const wl = [...wilds];
  const melds = r.melds.map((m) => m.map((i) => (i === 'W' ? wl.shift() : i)));
  let dead = [...r.dead];
  if (wl.length) {
    if (melds.length) melds[0].push(...wl.splice(0));
    else if (wl.length >= 3) melds.push(wl.splice(0));
    else dead.push(...wl.splice(0));
  }
  return { melds, dead, pts: dead.reduce((a, i) => a + value(i, wr), 0) };
}
/** Which card can you throw away to go out? (null if none) */
export function goOutCard(hand, wr) {
  const ok = hand.filter((id) => arrange(hand.filter((i) => i !== id), wr).pts === 0);
  if (!ok.length) return null;
  const rank = (id) => (isWild(id, wr) ? -1 : value(id, wr));
  return ok.sort((a, b) => rank(b) - rank(a))[0];
}
