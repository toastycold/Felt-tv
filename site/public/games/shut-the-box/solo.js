// Shut the Box robots: shut the biggest tiles they can with as few tiles as possible
// (the high ones are the hardest to get rid of later). Easy ones pick at random.
import { combos, diceChoices, sum } from './rules.js';

export function soloMove({ state: s, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me || s.stuck) return null;
  const open = s.open[me] || [];
  if (!s.rolled) {
    // Fewer dice once only small tiles are left, when that's the better bet.
    const ch = diceChoices(open, s.top);
    let n = ch[0];
    for (const k of ch) if (level === 'easy' ? Math.random() < 0.4 : sum(open) <= k * (level === 'hard' ? 3.6 : 3.2)) n = k;
    return ['game:roll', { n }];
  }
  const all = combos(open, sum(s.dice));
  if (!all.length) return null;
  if (level === 'easy') return ['game:shut', { tiles: all[Math.floor(Math.random() * all.length)] }];
  all.sort((a, b) => (a.length - b.length) || (Math.max(...b) - Math.max(...a)));
  return ['game:shut', { tiles: all[0] }];
}
