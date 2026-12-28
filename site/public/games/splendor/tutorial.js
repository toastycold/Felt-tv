// Splendor walkthrough.
import { stage, at, move, pop, label, row, sz } from '../../js/tutorial.js';
import { gem, cardHtml, splendorStyles } from './shared.js';

export const slides = () => {
  splendorStyles();
  const g = (c, n = '') => sz(gem(c, n), 0.9);
  const card = (o) => `<div style="width:5.5rem">${cardHtml(o)}</div>`;
  return [
    { text: 'On your turn, take gems: <b>3 different colors</b>, or <b>2 of the same</b> color if there are 4 or more of it left.',
      scene: () => stage(`${at(30, 48, row([g('red'), g('blue'), g('green')], 4))}${at(74, 48, row([g('black'), g('black')], 4))}${label(30, 86, '3 different')}${label(74, 86, '2 the same')}`) },
    { text: 'Spend gems to <b>buy a card</b>. Each card gives you a permanent gem <b>discount</b>, and some give points.',
      scene: () => stage(`${at(30, 50, sz(card({ tier: 1, color: 'blue', points: 1, cost: { red: 2, green: 2 } }), 0.85))}${move(row([g('red'), g('red'), g('green'), g('green')], 2), [80, 50], [30, 50], 0)}`) },
    { text: 'Or <b>reserve</b> a card for later and take a gold gem, which is wild.',
      scene: () => stage(`${at(50, 48, g('gold'))}${label(50, 82, 'Gold = any color')}`) },
    { text: 'Nobles visit when your card discounts match what they want (3 points each). First to <b>15 points</b> ends the game.',
      scene: () => stage(`${at(50, 45, '<span style="font-size:3em">👑</span>')}${pop(50, 82, '<b style="color:#ffe27a;font-size:1.2em">15 points wins</b>', 0.4)}`) },
  ];
};
