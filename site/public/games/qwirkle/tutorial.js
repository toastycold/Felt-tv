// Qwirkle walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { tileSvg, qwStyles } from './shared.js';

const t = (color, shape) => `<span style="display:inline-block;width:var(--tw);height:var(--tw)">${tileSvg(color * 6 + shape)}</span>`;
export const slides = () => {
  qwStyles();
  return [
    { text: 'Tiles have 6 colors and 6 shapes. A line has to share <b>one</b>: all the same color, or all the same shape. No repeats.',
      scene: () => stage(`${at(50, 30, row([t(0, 0), t(0, 1), t(0, 2), t(0, 3)], 2))}${at(50, 65, row([t(1, 4), t(2, 4), t(3, 4)], 2))}${label(50, 47, 'Same color', true)}${label(50, 84, 'Same shape', true)}`, { size: 0.11 }) },
    { text: 'On your turn, put one or more tiles in a single line. You score a point for every tile in each line you made or added to.',
      scene: () => stage(`${at(42, 48, row([t(2, 0), t(2, 1), t(2, 2)], 2))}${move(t(2, 5), [90, 85], [67, 48], 0)}${pop(55, 18, '<b style="color:#ffe27a">+4</b>', 0.9)}`, { size: 0.12 }) },
    { text: 'Finish a line of all 6 and it\u2019s a <b>Qwirkle</b>: 12 points! Or trade tiles instead of playing. Highest score when the bag runs out wins.',
      scene: () => stage(`${at(50, 48, row([0, 1, 2, 3, 4, 5].map((s) => t(4, s)), 2))}${pop(50, 82, '<b style="color:#ffe27a;font-size:1.3em">Qwirkle! +12</b>', 0.4)}`, { size: 0.12 }) },
  ];
};
