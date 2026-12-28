// Phase 10 robots. Take the discard if it brings them closer to their phase, lay down as soon as they
// can, hit wherever cards fit, Skip whoever's furthest ahead, and throw away what helps least.
import { DECK, PHASES, isSkip, isWild, findPhase, missing, validGroup, candidates } from './rules.js';

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const hand = priv.hand || [], ph = s.phases[me];
  const top = s.discard[s.discard.length - 1];
  if (!s.drew) {
    const want = top != null && !isSkip(top) && (isWild(top) || (!s.made[me] && missing([...hand, top], ph) < missing(hand, ph)));
    return ['game:draw', { from: want && level !== 'easy' ? 'discard' : want && Math.random() < 0.5 ? 'discard' : 'deck' }];
  }
  if (!s.made[me]) { const g = findPhase(hand, ph); if (g) return ['game:laydown', { groups: g }]; }
  if (s.made[me]) {
    for (const spec of [['set', 3], ['run', 4]]) {
      const g = candidates(hand, spec).find((c) => validGroup(c, spec[0], spec[1]) && c.filter(isWild).length < c.length - 1);
      if (g && g.length < hand.length) return ['game:meld', { cards: g }];
    }
    for (const id of hand) {
      if (isSkip(id)) continue;
      for (let k = 0; k < s.groups.length; k++) { const g = s.groups[k]; if (validGroup([...g.cards, id], g.t, g.n)) return ['game:hit', { group: k, cards: [id] }]; }
    }
  }
  // Discard. A Skip first (aimed at the leader), else the card that helps the phase least.
  const skip = hand.find(isSkip);
  const others = s.seats.filter((x) => x !== me && !s.skipped?.[x]);
  const leader = [...others].sort((a, b) => s.phases[b] - s.phases[a] || s.handCounts[a] - s.handCounts[b])[0];
  if (skip !== undefined && others.length) return ['game:discard', { card: skip, target: leader }];
  let best = null, bestV = Infinity;
  for (const id of hand) {
    if (isWild(id) && hand.length > 1) continue;
    const rest = hand.filter((x) => x !== id);
    let v = s.made[me] ? -(DECK[id].v || 0) : missing(rest, ph) * 10 - (DECK[id].v >= 10 ? 1 : 0);
    if (level === 'easy') v += Math.random() * 15;
    if (v < bestV) { bestV = v; best = id; }
  }
  return ['game:discard', { card: best ?? hand[0] }];
}
export { PHASES };
