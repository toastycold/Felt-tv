// Bears and the Bees robots. They chase bonus plays, dump their expensive cards, and aim
// Worker Bees and Bears at whoever is closest to going out.
import { toMap, plays, kindOf, POINTS, handPoints } from './rules.js';

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const hand = priv.hand || [];
  const m = toMap(s.cells);
  const others = s.seats.filter((x) => x !== me);
  const leader = [...others].sort((a, b) => (s.handCounts[a] - s.handCounts[b]) || (s.totals[a] - s.totals[b]))[0];
  let options = (s.played && !s.bonus) ? [] : plays(m, hand);
  if (!options.length) {
    if (s.played) return ['game:done', {}];
    if (!s.deckLeft && !s.discardN) return ['game:pass', {}];
    // Swap away a Bear or Flower that won't fit, otherwise draw.
    const bad = hand.findIndex((id) => ['bear', 'flower'].includes(kindOf(id)));
    if (level !== 'easy' && bad >= 0 && hand.length > 3) return ['game:swap', { card: bad }];
    return ['game:draw', {}];
  }
  let pick;
  if (level === 'easy') pick = options[Math.floor(Math.random() * options.length)];
  else {
    for (const o of options) {
      const kind = kindOf(o.id);
      o.v = POINTS[kind] + (o.touch >= 3 && kind !== 'bear' ? 14 : 0) + o.touch * (level === 'hard' ? 2 : 1);
      if (level === 'hard' && kind === 'comb' && hand.length > 2) o.v -= 2;   // keep easy cards for later bonus chains
      if (level === 'medium') o.v += Math.random() * 6;
    }
    options.sort((a, b) => b.v - a.v);
    pick = options[0];
  }
  const payload = { card: pick.i, q: pick.q, r: pick.r, rot: pick.rot };
  const kind = kindOf(pick.id);
  if (kind === 'worker' || kind === 'bear') payload.target = level === 'easy' ? others[Math.floor(Math.random() * others.length)] : leader;
  if (kind === 'bear') {
    // Give away the priciest other card.
    let best = -1;
    hand.forEach((id, j) => { if (j !== pick.i && (best < 0 || POINTS[kindOf(id)] > POINTS[kindOf(hand[best])])) best = j; });
    payload.give = best;
  }
  return ['game:play', payload];
}
export { handPoints };
