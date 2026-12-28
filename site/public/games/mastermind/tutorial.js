// Mastermind walkthrough.
import { stage, at, pop, label, row } from '../../js/tutorial.js';
import { peg, fbHtml, mmStyles } from './shared.js';

export const slides = () => {
  mmStyles();
  const pr = (cs) => row(cs.map((c) => peg(c)), 4);
  return [
    { text: 'There\u2019s a secret <b>code</b> of colored pegs. Everyone races to crack the same code.',
      scene: () => stage(`${at(50, 45, row(['❓', '❓', '❓', '❓'].map((q) => `<span style="font-size:2.6em">${q}</span>`), 10))}${label(50, 80, 'The secret code')}`) },
    { text: 'Make a guess. A <b>black</b> marker means a right color in the right spot. A <b>white</b> one means a right color in the wrong spot.',
      scene: () => stage(`${at(42, 45, pr([0, 3, 4, 1]))}${pop(76, 45, `<span style="--fs:1.7em">${fbHtml([1, 2], 4)}</span>`, 0.4)}${label(42, 80, 'Your guess')}${label(76, 80, '1 black, 2 white')}`, { size: 0.09 }) },
    { text: 'Use the markers to narrow it down. Crack it in as few guesses as you can.',
      scene: () => stage(`${at(42, 30, pr([0, 3, 4, 1]))}${at(76, 30, `<span style="--fs:1.7em">${fbHtml([1, 2], 4)}</span>`)}${at(42, 60, pr([4, 3, 0, 2]))}${pop(76, 60, `<span style="--fs:1.7em">${fbHtml([4, 0], 4)}</span>`, 0.4)}${pop(50, 88, '<b style="color:#ffe27a">Cracked it!</b>', 0.8)}`, { size: 0.08 }) },
  ];
};
