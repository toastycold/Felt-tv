// Blokus walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { pieceSvg, bkStyles } from './shared.js';

export const slides = () => {
  bkStyles();
  const p = (i, c, h = 2.4) => `<span style="display:inline-block;height:${h}em">${pieceSvg(i, c).replace('class="bk-svg"', 'class="bk-svg" style="height:100%"')}</span>`;
  const grid = (cells) => `<svg viewBox="0 0 8 6" style="width:15em">${Array.from({ length: 48 }, (_, i) => `<rect x="${i % 8 + .05}" y="${Math.floor(i / 8) + .05}" width=".9" height=".9" rx=".12" fill="rgba(255,255,255,.08)"/>`).join('')}${cells.map(([x, y, col, a]) => `<rect x="${x + .05}" y="${y + .05}" width=".9" height=".9" rx=".14" fill="${col}" opacity="${a || 1}"/>`).join('')}</svg>`;
  const B = '#2f7bd6', Y = '#e0b326';
  return [
    { text: 'Everyone has 21 pieces in their color. Your first piece goes in your <b>corner</b>.',
      scene: () => stage(`${at(50, 48, row([p(0, 0, 1.6), p(4, 1, 4), p(10, 2, 4), p(18, 3, 4.8)], 12))}`) },
    { text: 'Every new piece has to touch one of your pieces <b>corner to corner</b>, and never side to side.',
      scene: () => stage(`${at(50, 50, grid([[0, 0, B], [1, 0, B], [1, 1, B], [2, 2, B, .6], [3, 2, B, .6], [3, 3, B, .6]]))}${pop(28, 30, '<b style="color:#6dd46d;font-size:1.4em">✓</b>', 0.5)}`) },
    { text: 'Block your rivals\u2019 corners! When nobody can play, count the squares you have left. Fewest wins (bonus for using them all).',
      scene: () => stage(`${at(50, 50, grid([[0, 0, B], [1, 0, B], [1, 1, B], [2, 2, Y], [3, 2, Y], [2, 3, Y]]))}`) },
  ];
};
