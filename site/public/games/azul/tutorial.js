// Azul walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { atile, boardHtml, azStyles } from './shared.js';
import { emptyBoard } from './rules.js';

export const slides = () => {
  azStyles();
  const a = (c) => atile(c);
  const fac = (cs) => `<div class="az-fac">${cs.map(a).join('')}</div>`;
  const b1 = emptyBoard(); b1.lines[2] = { c: 0, n: 2 }; b1.wall[0][1] = true;
  return [
    { text: 'Take <b>every tile of one color</b> from a factory. The rest slide to the middle.',
      scene: () => stage(`${at(30, 48, fac([0, 0, 2, 3]))}${move(row([a(0), a(0)]), [30, 48], [72, 48], 0)}${label(72, 82, 'You take both blues')}`, { size: 0.08 }) },
    { text: 'Put them in one of your <b>pattern lines</b> (one color per line). Tiles that don\u2019t fit fall to the <b>floor</b> and cost points.',
      scene: () => stage(`${at(50, 50, boardHtml(b1))}`, { size: 0.065 }) },
    { text: 'When the tiles run out, every <b>full line</b> moves one tile onto your <b>wall</b>. It scores more the more tiles it touches across and down.',
      scene: () => stage(`${at(50, 50, boardHtml((() => { const b = emptyBoard(); b.lines[0] = { c: 1, n: 1 }; b.wall[0][0] = true; b.wall[1][1] = true; return b; })()))}${pop(80, 18, '<b style="color:#ffe27a">+2</b>', 0.5)}`, { size: 0.065 }) },
    { text: 'A finished row across ends the game after that round. Bonuses: full row +2, full column +7, all five of a color +10.',
      scene: () => stage(`${at(50, 45, row([a(0), a(1), a(2), a(3), a(4)]))}${label(50, 78, 'Full row = game ends')}`, { size: 0.1 }) },
  ];
};
