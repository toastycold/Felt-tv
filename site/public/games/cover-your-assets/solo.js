// Cover Your Assets robots: pair up the best cards, grab matching discards, steal fat sets
// when they hold backup, and fight for sets that are worth it.
import { TYPES, pairType, fits, isWild, value, setValue, canBeStolen } from './rules.js';

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  const hand = priv.hand || [];
  if (s.phase === 'challenge') {
    const ch = s.challenge;
    if (ch.to !== me) return null;
    const ok = hand.map((c, i) => [c, i]).filter(([c]) => fits(c, ch.type));
    if (!ok.length) return ['game:fold', {}];
    const pot = ch.cards.reduce((a, x) => a + value(x.card), 0) + setValue(s.stacks[ch.defender][s.stacks[ch.defender].length - 1]);
    // Play a real match before a wild; easy robots give up sometimes.
    ok.sort((a, b) => (isWild(a[0]) ? 1 : 0) - (isWild(b[0]) ? 1 : 0) || value(a[0]) - value(b[0]));
    if (level === 'easy' && Math.random() < 0.3) return ['game:fold', {}];
    if (level !== 'easy' && isWild(ok[0][0]) && value(ok[0][0]) > pot * 0.9 && ch.n > 3) return ['game:fold', {}];
    return ['game:fight', { card: ok[0][1] }, 1400];
  }
  if (s.phase !== 'play' || s.current !== me) return null;
  const top = s.discard[s.discard.length - 1];
  // Pairs in hand.
  const pairs = [];
  for (let a = 0; a < hand.length; a++) for (let b = a + 1; b < hand.length; b++) {
    const t = pairType(hand[a], hand[b]);
    if (t) pairs.push({ a, b, v: value(hand[a]) + value(hand[b]) - (isWild(hand[a]) || isWild(hand[b]) ? (level === 'hard' ? 22000 : 8000) : 0) });
  }
  pairs.sort((x, y) => y.v - x.v);
  const matches = hand.map((c, a) => ({ a, t: pairType(c, top), v: value(c) + value(top) - (isWild(c) ? 15000 : 0) })).filter((m) => m.t).sort((x, y) => y.v - x.v);
  // Steals.
  const steals = [];
  if ((s.stacks[me] || []).length) {
    for (const id of s.seats) {
      if (id === me || !canBeStolen(s.stacks, id)) continue;
      const set = s.stacks[id][s.stacks[id].length - 1];
      const backup = hand.filter((c) => fits(c, set.type)).length;
      if (!backup) continue;
      const lead = (s.values?.[id] || 0) + (s.totals?.[id] || 0);
      const a = hand.findIndex((c) => c === set.type) >= 0 ? hand.findIndex((c) => c === set.type) : hand.findIndex((c) => fits(c, set.type));
      steals.push({ a, target: id, v: setValue(set) * (backup >= 2 ? 1.5 : 0.8) + lead / 50 });
    }
  }
  steals.sort((x, y) => y.v - x.v);
  const wantSteal = steals[0] && (level === 'hard' ? steals[0].v > 25000 : level === 'medium' ? steals[0].v > 35000 : Math.random() < 0.25);
  if (wantSteal && (level === 'hard' || !pairs.length || steals[0].v > (pairs[0]?.v || 0) * 1.5)) return ['game:steal', { a: steals[0].a, target: steals[0].target }];
  if (pairs.length && (!matches.length || pairs[0].v >= matches[0].v)) return ['game:pair', { a: pairs[0].a, b: pairs[0].b }];
  if (matches.length) return ['game:match', { a: matches[0].a }];
  if (steals.length && level !== 'easy') return ['game:steal', { a: steals[0].a, target: steals[0].target }];
  // Throw away the cheapest card that isn't wild (keep a card that's one of a kind... unless that's all there is).
  const order = hand.map((c, a) => ({ a, v: isWild(c) ? 1e6 : value(c) + hand.filter((x) => x === c).length * 1000 })).sort((x, y) => x.v - y.v);
  return ['game:discard', { a: order[0].a }];
}
export { TYPES };
