// Racko walkthrough.
import { stage, at, move, pop, label } from '../../js/tutorial.js';
import { rcard, rackHtml, rkStyles } from './shared.js';

export const slides = () => {
  rkStyles();
  const rack = (r, o = {}) => `<div style="width:16em;--rh:1.25em">${rackHtml(r, 60, o)}</div>`;
  return [
    { text: 'You get 10 cards in a <b>rack</b>, slot 5 at the top down to slot 50 at the bottom. You can\u2019t move them around.',
      scene: () => stage(`${at(40, 50, rack([31, 7, 52, 18, 40, 3, 25, 59, 12, 44]))}`) },
    { text: 'Goal: get the numbers <b>in order</b>, lowest at the bottom, highest at the top. That\u2019s <b>Rack-O!</b>',
      scene: () => stage(`${at(40, 50, rack([4, 9, 15, 22, 28, 33, 41, 47, 52, 58], { good: 10 }))}${pop(83, 30, '<b style="font-size:1.3em;color:#ffe27a;white-space:nowrap">Rack-O!</b>', 0.3)}`) },
    { text: 'On your turn, take the top <b>discard</b> or draw from the <b>deck</b>, then swap it into any slot. The old card goes on the discard.',
      scene: () => stage(`${at(40, 50, rack([31, 7, 52, 18, 40, 3, 25, 59, 12, 44]))}${move(rcard(5, 60), [88, 22], [88, 82], 0)}${label(88, 12, 'Draw', true)}`, { size: 0.14 }) },
    { text: 'A card you drew from the deck can also just be thrown away. When someone gets Rack-O, it\u2019s 75 points; everyone else gets 5 for each card in order from the bottom.',
      scene: () => stage(`${at(40, 50, rack([4, 9, 15, 22, 40, 33, 41, 47, 52, 58], { good: 4 }))}${label(83, 50, '4 in order:<br>20 points', true)}`) },
  ];
};
