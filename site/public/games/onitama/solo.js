// Onitama bots for solo play: how far ahead they look depends on the difficulty.
import { legalMoves } from './rules.js';
import { chooseMove } from './ai.js';

export function soloMove({ state: s, me, level }) {
  if (s.phase !== 'play') return null;
  const color = s.red === me ? 'red' : s.blue === me ? 'blue' : null;
  if (!color || s.turn !== color) return null;
  if (level === 'easy' && Math.random() < 0.45) {
    const moves = legalMoves(s.board, color, s.hands[color]);
    if (moves.length) return ['game:move', moves[Math.floor(Math.random() * moves.length)]];
  }
  return ['game:move', chooseMove(s, color, level === 'easy' ? 1 : level === 'medium' ? 3 : 5)];
}
