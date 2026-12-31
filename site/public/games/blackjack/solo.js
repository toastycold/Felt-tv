// Blackjack robots. Hard robots play perfect basic strategy; medium ones slip now and then; easy
// ones mostly go by gut ("hit until 15"). They all bet a slice of their chips.
import { basicMove, handValue, cardValue } from './rules.js';
import { MIN_BET } from './engine.js';

const SMART = { easy: 0.35, medium: 0.8, hard: 1 };

export function soloMove({ state: s, me, level }) {
  if (!s.seats?.includes(me)) return null;
  if (s.phase === 'bet') {
    if (s.chips[me] < MIN_BET) return ['game:loan', {}, 900];
    if (s.ready.includes(me)) return null;
    const pick = [0.03, 0.05, 0.08, 0.12][Math.floor(Math.random() * 4)];
    const amt = Math.max(MIN_BET, Math.min(s.chips[me], Math.round((s.chips[me] * pick) / 5) * 5));
    if (s.bets[me] !== amt && Math.random() < 0.7) return ['game:bet', { amount: amt }, 500 + Math.random() * 900];
    return ['game:ready', {}, 400 + Math.random() * 700];
  }
  if (s.phase !== 'play' || s.turn?.id !== me) return null;
  const h = s.hands[me][s.turn.i];
  const two = h.cards.length === 2;
  const can = {
    double: two && s.chips[me] >= h.bet,
    split: two && cardValue(h.cards[0]) === cardValue(h.cards[1]) && s.hands[me].length < 4 && s.chips[me] >= h.bet,
  };
  let move;
  if (Math.random() < (SMART[level] ?? 0.8)) move = basicMove(h.cards, s.dealer[0], can);
  else move = handValue(h.cards).total < 15 ? 'hit' : 'stand';
  return ['game:move', { move }, 700 + Math.random() * 900];
}
