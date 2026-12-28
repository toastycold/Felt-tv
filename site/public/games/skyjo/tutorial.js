// Skyjo walkthrough.
import { stage, at, move, pop, label, row, sz } from '../../js/tutorial.js';
import { cardHtml, skyjoStyles } from './shared.js';

export const slides = () => {
  skyjoStyles();
  const c = (v) => cardHtml(v, { attrs: 'style="width:2.6rem;font-size:1.3rem"' });
  const grid = (vals) => `<div style="display:grid;grid-template-columns:repeat(4,2.6rem);gap:.25rem">${vals.map((v) => (v == null ? cardHtml(null, { attrs: 'style="width:2.6rem;font-size:1.3rem"' }) : c(v))).join('')}</div>`;
  const B = null;
  return [
    { text: 'Everyone gets 12 cards face down in a grid. Flip 2 to start. Cards go from <b>−2 to 12</b>. You want the <b>lowest</b> total.',
      scene: () => stage(`${at(50, 48, sz(grid([B, 5, B, B, B, B, -2, B, B, B, B, B]), 0.85))}`) },
    { text: 'On your turn, take the discard or draw a card. Swap it for any card in your grid, or throw the drawn card away and flip one.',
      scene: () => stage(`${at(36, 48, sz(grid([B, 5, B, B, B, B, -2, B, B, B, B, B]), 0.85))}${move(sz(c(0), 0.85), [86, 30], [44, 34], 0)}${label(86, 15, 'Drawn', true)}`) },
    { text: 'Three of the same number in a <b>column</b> get cleared away.',
      scene: () => stage(`${at(50, 48, sz(grid([7, 5, 2, 9, 7, 1, -2, 4, 7, 0, 3, 6]), 0.85))}${pop(29, 48, '<b style="color:#ffe27a;font-size:1.4em">✕</b>', 0.6)}`) },
    { text: 'When someone flips their last card, everyone else gets one more turn. If the person who ended it doesn\u2019t have the lowest score, theirs counts <b>double</b>. Game ends at 100.',
      scene: () => stage(`${at(50, 48, sz(grid([1, 0, 2, -1, 3, 0, -2, 4, 1, 0, 2, 1]), 0.85))}${label(50, 92, 'Total: 11', true)}`) },
  ];
};
