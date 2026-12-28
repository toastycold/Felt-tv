// Racko robots. They judge a rack by how hard it is to finish:
import { SLOTS } from './rules.js';
// How hard is this rack to finish? Keep some cards that are already in order, and for every gap between
// kept cards, count how hard it is to find cards that fit there (a narrow gap needs exact cards).
// The rack's cost is the cheapest way to choose which cards to keep.
export function rackCost(r, max) {
  const n = r.length, val = (i) => (i < 0 ? 0 : i >= n ? max + 1 : r[i]);
  const dp = new Array(n + 2).fill(Infinity); // dp[j+1]: cheapest with card j kept (j=-1 start, j=n end)
  dp[0] = 0;
  for (let j = 0; j <= n; j++) {
    for (let i = -1; i < j; i++) {
      if (dp[i + 1] === Infinity) continue;
      const a = val(i), b = val(j), k = j - i - 1, room = b - a - 1;
      if (b <= a || room < k) continue;
      const g = k ? k * k * max / room : 0;
      if (dp[i + 1] + g < dp[j + 1]) dp[j + 1] = dp[i + 1] + g;
    }
  }
  return dp[n + 1];
}
function best(rack, v, max) {
  const base = rackCost(rack, max);
  let slot = -1, gain = 0;
  for (let i = 0; i < SLOTS; i++) { const r = rack.slice(); r[i] = v; const g = base - rackCost(r, max); if (g > gain) { gain = g; slot = i; } }
  return { slot, gain };
}
export function soloMove({ state: s, priv = {}, level = 'medium', me }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const rack = priv.rack || [], max = s.max;
  // Easier robots sometimes pass up a good card.
  const miss = level === 'easy' ? 0.45 : level === 'medium' ? 0.18 : 0;
  if (!s.from) {
    const top = s.discard[s.discard.length - 1];
    const b = top != null ? best(rack, top, max) : { slot: -1, gain: 0 };
    return [b.slot >= 0 && b.gain > 2 && Math.random() >= miss ? 'game:take' : 'game:draw', {}];
  }
  const b = best(rack, priv.drawn, max);
  if (s.from === 'discard') return ['game:swap', { slot: b.slot >= 0 ? b.slot : 0 }];
  if (b.slot >= 0 && b.gain > 0 && Math.random() >= miss) return ['game:swap', { slot: b.slot }];
  return ['game:toss', {}];
}
