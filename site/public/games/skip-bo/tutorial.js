// Skip-Bo walkthrough for How to play.
import { stage, at, move, pop, glow, tap, label, row } from '../../js/tutorial.js';
import { card, skStyles } from './shared.js';
import { WILD } from './rules.js';

export const slides = () => {
  skStyles();
  const c = (v, o) => card(v, o);
  return [
    { text: 'Everyone gets a <b>stockpile</b>. Be the first to play every card in it.',
      scene: () => stage(`${at(30, 48, c(7, { count: 20 }))}${label(30, 88, 'Your stockpile')}${at(70, 48, row([c(3), c(9), c(WILD), c(12), c(5)]))}${label(70, 88, 'Your hand (5 cards)')}`, { size: 0.1 }) },
    { text: 'The <b>building piles</b> in the middle go up from 1 to 12. Play a card that is one higher than the top card.',
      scene: () => stage(`${at(25, 45, c(1))}${at(42, 45, c(3))}${label(25, 80, 'next: 2', true)}${label(42, 80, 'next: 4', true)}${move(c(4), [70, 45], [42, 45], 0)}${pop(58, 22, '<span class="tut-check">✓</span>', 0.6)}`) },
    { text: '<b>Skip-Bo</b> cards are wild: they can be any number you need.',
      scene: () => stage(`${at(35, 45, c(5))}${label(35, 80, 'next: 6', true)}${move(c(WILD), [72, 45], [35, 45], 0)}${pop(35, 18, '<b style="font-size:1.4em;color:#ffe27a">= 6</b>', 0.7)}`) },
    { text: 'You can play from your <b>hand</b>, the top of your <b>stockpile</b>, or the top of one of your <b>discard piles</b>.',
      scene: () => stage(`${glow(18, 45, c(8, { count: 14 }), 0)}${label(18, 85, 'Stockpile')}${glow(48, 45, row([c(2), c(6)]), 0.5)}${label(48, 85, 'Discard piles')}${glow(80, 45, row([c(4), c(11)]), 1)}${label(80, 85, 'Hand')}`, { size: 0.11 }) },
    { text: 'When you can’t play any more, put one card from your hand on a <b>discard pile</b> to end your turn. You start your next turn with 5 cards again.',
      scene: () => stage(`${at(30, 45, row([c(null), c(9), c(null), c(null)]))}${label(30, 82, 'Your 4 discard piles')}${move(c(10), [78, 45], [24.6, 45], 0)}`) },
    { text: 'On your phone, <b>drag</b> a card onto a pile (or tap it, then tap the pile).',
      scene: () => stage(`${at(32, 40, c(6))}${label(32, 75, 'next: 7', true)}${move(c(7), [72, 62], [32, 40], 0)}${tap([72, 72], [72, 72], 0)}`) },
  ];
};
