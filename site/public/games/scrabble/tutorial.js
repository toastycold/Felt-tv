// Scrabble walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { tileHtml, scrabbleStyles } from './shared.js';

export const slides = () => {
  scrabbleStyles();
  const t = (l) => `<span style="display:inline-block;width:var(--tw);font-size:calc(var(--tw) * .5)">${tileHtml(l)}</span>`;
  const w = (s) => row([...s].map(t), 2);
  return [
    { text: 'You have 7 letter tiles. Make a word in one line. The first word covers the center star.',
      scene: () => stage(`${at(50, 48, w('PLANETS'))}`, { size: 0.1 }) },
    { text: 'After that, every word has to connect to tiles already on the board. Score each letter, plus the bonus squares under new tiles.',
      scene: () => stage(`${at(45, 45, w('HOUSE'))}${move(t('S'), [80, 88], [76, 45], 0)}${pop(50, 18, '<b style="color:#ffe27a">HOUSES +8</b>', 0.9)}`, { size: 0.1 }) },
    { text: 'Use all 7 tiles in one turn for a <b>+50 bingo</b>. Swap tiles or pass if you\u2019re stuck. Highest score when the tiles run out wins.',
      scene: () => stage(`${at(50, 45, w('QUIZ'))}${pop(50, 82, '<b style="color:#ffe27a;font-size:1.2em">Q = 10, Z = 10</b>', 0.4)}`, { size: 0.12 }) },
  ];
};
