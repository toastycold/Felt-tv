// Greedy robots. Keep the scoring dice that leave the most dice to roll for the points, and bank once
// the turn is worth it for how few dice are left. Easy ones push their luck more, hard ones are smarter.
import { picks } from './rules.js';

export function soloMove({ state: s, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me || s.farkle) return null;
  if (!s.rolled) return ['game:roll', {}];
  const all = picks(s.dice);
  if (!all.length) return null;
  // Fewer dice kept means more dice to roll; points still matter.
  const val = (p) => p.score + (s.dice.length - p.idx.length === 0 ? 400 : (s.dice.length - p.idx.length) * (level === 'hard' ? 60 : 45));
  const best = [...all].sort((a, b) => b.score - a.score)[0];
  const keep = level === 'easy' ? best : all.sort((a, b) => val(b) - val(a))[0];
  const total = s.turnPts + keep.score, left = s.dice.length - keep.idx.length;
  const need = s.entry && s.totals[me] === 0 ? s.entry : 0;
  const lead = Math.max(...s.seats.filter((x) => x !== me).map((x) => s.totals[x]), 0);
  const finalStretch = s.endsAt != null && s.totals[me] + total <= lead;   // last turn and behind: keep going
  let bankAt = left === 0 ? Infinity : level === 'easy' ? [0, 250, 300, 400, 600, 800][left] : level === 'hard' ? [0, 300, 350, 450, 600, 900][left] : [0, 300, 400, 500, 650, 900][left];
  bankAt = Math.max(bankAt, need);
  if (s.totals[me] + total >= s.target && s.endsAt == null) bankAt = 0;   // reaching the target: bank it
  const bank = !finalStretch && total >= bankAt;
  return [bank ? 'game:bank' : 'game:roll', { keep: keep.idx }];
}
