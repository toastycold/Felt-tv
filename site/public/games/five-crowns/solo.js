// Five Crowns robots: take the discard if it makes the hand better, go out when they can, and throw
// away whichever card leaves the fewest points behind (never a wild if they can help it).
import { arrange, goOutCard, isWild, value } from './rules.js';

function bestThrow(hand, wr, noise) {
  let best = null, bestV = Infinity;
  for (const id of hand) {
    const v = arrange(hand.filter((i) => i !== id), wr).pts + (isWild(id, wr) ? 60 : 0) - value(id, wr) * 0.05 + Math.random() * noise;
    if (v < bestV) { bestV = v; best = id; }
  }
  return { card: best, v: bestV };
}
export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const hand = priv.hand || [], wr = s.wild, noise = level === 'easy' ? 12 : level === 'hard' ? 0 : 3;
  if (!s.drew) {
    const top = s.discard[s.discard.length - 1];
    if (top == null) return ['game:draw', { from: 'deck' }];
    const now = arrange(hand, wr).pts;
    const withTop = isWild(top, wr) ? -1 : bestThrow([...hand, top], wr, 0).v;
    return ['game:draw', { from: withTop < now - (level === 'easy' ? 6 : 1) ? 'discard' : 'deck' }];
  }
  if (!s.outBy) { const c = goOutCard(hand, wr); if (c != null && (level !== 'easy' || Math.random() < 0.7)) return ['game:discard', { card: c, out: true }]; }
  return ['game:discard', { card: bestThrow(hand, wr, noise).card }];
}
