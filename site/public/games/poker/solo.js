// Poker robots. They guess how often their hand wins (by dealing out the rest many times), compare
// that with the price of calling, and sometimes bluff. Easy robots play loose and call too much;
// hard ones fold junk, value-bet good hands and bluff now and then.
import { equity } from './rules.js';

const STYLE = {
  easy: { noise: 0.22, bluff: 0.03, sims: 60, call: 1.15, raise: 1.25 },
  medium: { noise: 0.1, bluff: 0.07, sims: 120, call: 0.95, raise: 1 },
  hard: { noise: 0.03, bluff: 0.1, sims: 220, call: 0.8, raise: 0.9 },
};

export function soloMove({ state: s, priv = {}, me, level }) {
  if (s.phase === 'setup' || s.phase === 'showdown') return null;
  if (s.phase !== 'play' || s.turn < 0 || s.seats[s.turn] !== me) return null;
  const hole = priv.hole || [];
  if (hole.length < 2) return null;
  const st = STYLE[level] || STYLE.medium;
  const opp = s.seats.filter((id) => id !== me && !s.folded.includes(id) && !s.out.includes(id)).length;
  const eq = Math.min(1, Math.max(0, equity(hole, s.board, Math.max(1, opp), st.sims) + (Math.random() * 2 - 1) * st.noise));
  const top = Math.max(0, ...Object.values(s.bets));
  const mine = s.bets[me] || 0, owe = top - mine, stack = s.stacks[me];
  const pot = Object.values(s.committed).reduce((a, b) => a + b, 0);
  const odds = owe > 0 ? owe / (pot + owe) : 0;
  const fair = 1 / (opp + 1);                 // what an average hand would win
  const strength = eq / fair;                 // >1: better than average at this table
  const raiseTo = (frac) => ['game:act', { move: 'raise', to: top + Math.max(s.minRaise, Math.round((pot * frac) / 5) * 5) }];
  const wait = 700 + Math.random() * 1200;

  if (owe === 0) {
    if (strength > 1.7 * st.raise || (strength > 1.3 * st.raise && Math.random() < 0.5)) return [...raiseTo(strength > 2.4 ? 0.9 : 0.6), wait];
    if (Math.random() < st.bluff) return [...raiseTo(0.5), wait];
    return ['game:act', { move: 'check' }, wait];
  }
  // Facing a bet: call when the hand is worth the price, raise when it's strong.
  if (strength > 2.1 * st.raise && stack > owe) return [...raiseTo(0.8), wait];
  if (eq > odds * st.call || (owe <= s.blinds[1] && strength > 0.7)) return ['game:act', { move: 'call' }, wait];
  if (Math.random() < st.bluff / 2 && owe < stack / 6) return ['game:act', { move: 'call' }, wait];
  return ['game:act', { move: 'fold' }, wait];
}
