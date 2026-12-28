// Hand and Foot walkthrough.
import { stage, at, move, pop, label, row, sz } from '../../js/tutorial.js';
import { cardHtml, handFootStyles } from './shared.js';

export const slides = () => {
  handFootStyles();
  const c = (x) => cardHtml(x);
  return [
    { text: 'Play in teams. You get a <b>hand</b> and a <b>foot</b>: when your hand runs out, pick up your foot and keep going.',
      scene: () => stage(`${at(30, 48, sz(row([c('7H'), c('KS'), c('3C')]), 1.1))}${at(75, 48, sz(row([c('XJ'), c('9D')]), 1.1))}${label(30, 88, 'Hand')}${label(75, 88, 'Foot')}`) },
    { text: 'Draw 2, play cards, then discard 1. Lay down <b>piles</b> of the same rank (3 or more). <b>2s and Jokers</b> are wild.',
      scene: () => stage(`${at(50, 48, sz(row([c('8H'), c('8S'), c('8D'), c('2C')]), 1.2))}${label(50, 88, 'Pile of 8s with a wild')}`) },
    { text: 'Your team\u2019s first lay-down each round has to reach a <b>minimum</b> score. 7 cards in a pile make a <b>book</b>: clean (no wilds) or dirty.',
      scene: () => stage(`${at(50, 48, sz(row(['QH', 'QS', 'QD', 'QC', 'QH', 'QS', 'QD'].map(c), 1), 1.1))}${pop(50, 88, '<b style="color:#ffe27a">Clean book +500</b>', 0.4)}`) },
    { text: 'Go out once your team has the books it needs. Red 3s cost points; books and cards laid down score. Highest total wins.',
      scene: () => stage(`${at(50, 48, sz(c('3H'), 1.6))}${label(50, 88, 'Red 3 = −500 if stuck')}`) },
  ];
};
