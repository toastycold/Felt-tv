// Greedy (Farkle) walkthrough.
import { stage, at, pop, label, row, X } from '../../js/tutorial.js';
import { die, grStyles } from './shared.js';

export const slides = () => {
  grStyles();
  const d = (v, cls = '') => `<span style="--c:#e5383b">${die(v, { cls })}</span>`;
  return [
    { text: 'Roll 6 dice. <b>1s</b> are 100, <b>5s</b> are 50, three of a kind are worth 100 × the number (three 1s are 1,000).',
      scene: () => stage(`${at(50, 45, row([d(1), d(5), d(3), d(3), d(3), d(6)], 6))}${label(50, 82, '100 + 50 + 300 = 450')}`, { size: 0.09 }) },
    { text: 'Set aside the dice that score, then <b>bank</b> your points or <b>roll the rest</b> for more.',
      scene: () => stage(`${at(30, 45, row([d(1), d(5)], 6))}${label(30, 82, 'Set aside')}${at(72, 45, row([d(2), d(4), d(6), d(2)], 6))}${label(72, 82, 'Roll again?')}`, { size: 0.09 }) },
    { text: 'Roll and nothing scores? That\u2019s a <b>farkle</b>: you lose everything from this turn. Don\u2019t get too greedy!',
      scene: () => stage(`${at(50, 45, row([d(2), d(4), d(6), d(3)], 6))}${pop(50, 45, X, 0.5)}${label(50, 82, 'Farkle! 0 points this turn')}`, { size: 0.1 }) },
    { text: 'Score with all six dice and you get to roll all six again (<b>hot dice</b>). First to the target score wins.',
      scene: () => stage(`${at(50, 45, row([d(1), d(2), d(3), d(4), d(5), d(6)], 6))}${label(50, 82, 'Straight 1-6 = 1,500')}`, { size: 0.09 }) },
  ];
};
