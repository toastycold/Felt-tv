// Rummikub walkthrough.
import { stage, at, move, pop, label, row, CHECK } from '../../js/tutorial.js';
import { tile, rmStyles } from './shared.js';

const id = (c, v) => c * 13 + v - 1, J = 104;
export const slides = () => {
  rmStyles();
  const t = (x) => tile(x);
  return [
    { text: 'A <b>run</b> is 3+ numbers in a row of one color. A <b>set</b> is 3 or 4 of a number, all different colors.',
      scene: () => stage(`${at(30, 45, row([t(id(1, 4)), t(id(1, 5)), t(id(1, 6))]))}${at(72, 45, row([t(id(0, 9)), t(id(2, 9)), t(id(3, 9))]))}${label(30, 80, 'run')}${label(72, 80, 'set')}`, { size: 0.09 }) },
    { text: 'Your first play has to add up to <b>30 points</b> or more, from your own tiles.',
      scene: () => stage(`${at(50, 45, row([t(id(3, 10)), t(id(3, 11)), t(id(3, 12))]))}${label(50, 80, '10 + 11 + 12 = 33')}${pop(50, 15, CHECK, 0.4)}`, { size: 0.09 }) },
    { text: 'After that, add tiles to groups on the table, and <b>rearrange</b> the table any way you like. Every group has to be valid when you\u2019re done.',
      scene: () => stage(`${at(45, 45, row([t(id(2, 3)), t(id(2, 4)), t(id(2, 5)), t(id(2, 6))]))}${move(t(id(2, 7)), [85, 85], [67, 45], 0)}`, { size: 0.08 }) },
    { text: 'The <b>joker</b> can be any tile. Can\u2019t play? Draw a tile. First to empty their rack wins the round.',
      scene: () => stage(`${at(50, 45, row([t(id(0, 8)), t(J), t(id(0, 10))]))}${label(50, 80, 'joker = 9')}`, { size: 0.1 }) },
  ];
};
