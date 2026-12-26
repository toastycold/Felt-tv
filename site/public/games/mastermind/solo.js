// Mastermind robots: guess a code that still fits every clue so far. Easy ones sometimes don't bother.
import { candidates, makeCode } from './rules.js';

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || !s.seats.includes(me) || s.done[me]) return null;
  const hist = priv.guesses || [];
  let g;
  if (level === 'easy' && Math.random() < 0.35) g = makeCode(s.len, s.colors, s.dupes);
  else {
    const c = candidates(s.len, s.colors, s.dupes, hist);
    g = c.length ? c[Math.floor(Math.random() * c.length)] : makeCode(s.len, s.colors, s.dupes);
  }
  // Robots take a while to think, like people do.
  const wait = (level === 'hard' ? 5000 : level === 'easy' ? 9000 : 7000) + Math.random() * 5000;
  return ['game:guess', { guess: g }, wait];
}
