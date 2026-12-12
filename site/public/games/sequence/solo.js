// Sequence robots. They score each space by the lines of five it could help build or block.
import { targets, isDead, isTwoEyed, isOneEyed, isCorner, N } from './rules.js';

const GROW = [1, 5, 25, 150, 5000];   // own chips already in a clear line of five through this space
const BLOCK = [0, 3, 12, 90, 2500];   // their chips in a line of five we'd be cutting

function windows(cell) {
  const out = [];
  const r0 = Math.floor(cell / N), c0 = cell % N;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    for (let k = -4; k <= 0; k++) {
      const w = [];
      for (let j = 0; j < 5; j++) {
        const r = r0 + dr * (k + j), c = c0 + dc * (k + j);
        if (r < 0 || r >= N || c < 0 || c >= N) break;
        w.push(r * N + c);
      }
      if (w.length === 5) out.push(w);
    }
  }
  return out;
}

/** How good is putting `team`'s chip on an empty space? */
export function value(chips, cell, team) {
  let v = 0;
  for (const w of windows(cell)) {
    let own = 0, opp = 0, theirTeam = -1, mixed = false;
    for (const i of w) {
      if (i === cell) continue;
      if (isCorner(i) || chips[i] === team) own++;
      else if (chips[i] !== -1) {
        if (theirTeam !== -1 && chips[i] !== theirTeam) mixed = true;
        theirTeam = chips[i]; opp++;
      }
    }
    if (!opp) v += GROW[own];
    else if (!w.some((i) => i !== cell && chips[i] === team) && !mixed) v += BLOCK[Math.min(4, opp)];
  }
  return v;
}

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const hand = priv.hand || [];
  const team = s.teamOf[me];
  const dead = hand.findIndex((c) => isDead(c, s.chips));
  if (dead >= 0 && !s.traded) return ['game:trade', { card: dead }];
  const moves = [];
  hand.forEach((card, k) => {
    for (const cell of targets(card, s.chips, team, s.locked)) {
      let score;
      if (isOneEyed(card)) {
        // Taking a chip away is worth what that chip is doing for them.
        const chips = [...s.chips]; const them = chips[cell]; chips[cell] = -1;
        score = value(chips, cell, them) * 0.8 - 60;
      } else {
        score = value(s.chips, cell, team) - (isTwoEyed(card) ? 120 : 0);
      }
      moves.push({ card: k, cell, score });
    }
  });
  if (!moves.length) return s.stuck ? ['game:discard', { card: 0 }] : null;
  if (level === 'easy' && Math.random() < 0.5) {
    const plain = moves.filter((m) => !/^J/.test(hand[m.card]));
    const pool = plain.length ? plain : moves;
    const m = pool[Math.floor(Math.random() * pool.length)];
    return ['game:play', { card: m.card, cell: m.cell }];
  }
  const noise = level === 'hard' ? 0 : level === 'medium' ? 6 : 20;
  moves.forEach((m) => (m.score += Math.random() * noise));
  moves.sort((a, b) => b.score - a.score);
  return ['game:play', { card: moves[0].card, cell: moves[0].cell }];
}
