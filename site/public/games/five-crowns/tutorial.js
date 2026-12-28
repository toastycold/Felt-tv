// Five Crowns walkthrough.
import { stage, at, move, pop, label, row, CHECK } from '../../js/tutorial.js';
import { fcard, fcStyles } from './shared.js';

const id = (r, s) => s * 11 + (r - 3), J = 110;
export const slides = () => {
  fcStyles();
  const c = (x, wr = 0) => fcard(x, { wr });
  return [
    { text: 'Five suits: stars, hearts, clubs, spades and diamonds, from 3 to King. Round 1 deals 3 cards and <b>3s are wild</b>.',
      scene: () => stage(`${at(50, 45, row([c(id(3, 0), 3), c(id(7, 1), 3), c(id(11, 2), 3), c(id(13, 3), 3), c(id(5, 4), 3)]))}${label(50, 84, 'Gold border = wild this round')}`, { size: 0.1 }) },
    { text: 'Every round deals one more card, and the wild card goes up with it: 4 cards with 4s wild, up to 13 cards with Kings wild. <b>Jokers</b> are always wild.',
      scene: () => stage(`${at(35, 45, c(J))}${at(65, 45, c(id(13, 0), 13))}${label(35, 84, 'Joker')}${label(65, 84, 'King, round 11')}`, { size: 0.13 }) },
    { text: 'Make <b>books</b> (3+ of a rank) and <b>runs</b> (3+ in a row, same suit). Wilds fill gaps.',
      scene: () => stage(`${at(30, 45, row([c(id(8, 1)), c(id(8, 3)), c(id(8, 4))]))}${at(72, 45, row([c(id(5, 2)), c(J), c(id(7, 2))]))}${label(30, 84, 'book')}${label(72, 84, 'run')}`, { size: 0.09 }) },
    { text: 'Draw from the deck or the discard, then throw one away. When <b>every</b> card left fits, you go out. Everyone else gets one last turn.',
      scene: () => stage(`${at(40, 45, row([c(id(9, 0)), c(id(9, 1)), c(id(9, 2)), c(id(12, 3))]))}${move(c(id(12, 3)), [55.5, 45], [85, 45], 0)}${pop(40, 15, CHECK, 0.8)}`, { size: 0.1 }) },
    { text: 'Cards that don\u2019t fit count against you (J 11, Q 12, K 13, wild 20, Joker 50). Lowest total after 11 rounds wins.',
      scene: () => stage(`${at(50, 45, row([c(id(13, 1)), c(J)]))}${label(50, 84, '13 + 50 = 63 points against you')}`, { size: 0.13 }) },
  ];
};
