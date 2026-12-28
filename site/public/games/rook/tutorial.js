// Rook walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { rcard, rkStyles, trumpTag } from './shared.js';
import { RANKS, ROOK } from './rules.js';

const id = (c, r) => c * 11 + RANKS.indexOf(r);
export const slides = () => {
  rkStyles();
  const c = (x) => rcard(x);
  return [
    { text: 'Four players, two teams: your partner sits <b>across</b> from you. The cards go 1 and 5 to 14 in four colors, and 1 is high.',
      scene: () => stage(`${at(50, 45, row([c(id(0, 1)), c(id(1, 14)), c(id(2, 5)), c(id(3, 10)), c(ROOK)]))}`, { size: 0.1 }) },
    { text: '<b>Bid</b> how many points your team will take. The high bidder takes the <b>nest</b> (5 extra cards), buries 5, and picks <b>trump</b>.',
      scene: () => stage(`${at(30, 45, row([c(null), c(null), c(null), c(null), c(null)]))}${label(30, 80, 'The nest')}${pop(76, 45, `<span style="font-size:1.1em">${trumpTag(0)}</span>`, 0.3)}`, { size: 0.08 }) },
    { text: 'Follow the color that was led if you can. Highest <b>trump</b> wins the trick, or else the highest card of the color led. The <b>Rook</b> is the highest trump.',
      scene: () => stage(`${at(30, 45, c(id(1, 12)))}${at(45, 45, c(id(1, 9)))}${at(60, 45, c(id(1, 1)))}${move(c(ROOK), [90, 85], [75, 45], 0)}${pop(75, 12, '<b style="color:#ffe27a">Wins!</b>', 0.9)}`, { size: 0.11 }) },
    { text: 'Points: 5s are 5, 10s and 14s are 10, 1s are 15, the Rook is 20, plus 20 for the last trick. Make your bid, or lose that much.',
      scene: () => stage(`${at(50, 45, row([c(id(2, 5)), c(id(0, 10)), c(id(3, 14)), c(id(1, 1)), c(ROOK)]))}${label(50, 84, '5 + 10 + 10 + 15 + 20 = 60')}`, { size: 0.1 }) },
  ];
};
