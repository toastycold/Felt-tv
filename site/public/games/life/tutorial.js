// Game of Life walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { lfStyles, spinnerHtml } from './shared.js';

export const slides = () => {
  lfStyles();
  const sp = (c, e) => `<span style="display:inline-grid;place-items:center;width:2.6em;height:2.6em;font-size:1.2em;border-radius:50%;background:${c};border:3px solid #fff;color:#fff;font-weight:900">${e}</span>`;
  const car = '<span style="font-size:2.4em">🚗</span>';
  const road = row([sp('#f2c230', '🎓'), sp('#2e9e4f', '$'), sp('#ef8c00', '!'), sp('#7b3fbf', 'L'), sp('#ec6aa0', '👶'), sp('#f2c230', '💍')], 6);
  return [
    { text: 'Start with <b>College</b> (loans, but better jobs) or a <b>Career</b> right away.',
      scene: () => stage(`${at(30, 45, '<span style="font-size:4em">🎓</span>')}${at(70, 45, '<span style="font-size:4em">💼</span>')}${label(30, 78, 'College')}${label(70, 78, 'Career')}`) },
    { text: 'Spin 1 to 10 and drive that far. <b>Paydays</b> ($) pay your salary as you pass them.',
      scene: () => stage(`${at(17, 50, `<div style="transform:scale(.6)">${spinnerHtml(4)}</div>`)}${at(66, 50, `<div style="transform:scale(.8)">${road}</div>`)}${move(car, [45, 28], [70, 28], 0)}`) },
    { text: 'Orange spaces are life events. <b>LIFE tiles</b> are secret cash for the end. You always stop at the gold spaces: graduation, wedding, house, the fork, and retirement.',
      scene: () => stage(`${at(50, 45, road)}${label(50, 80, 'Gold = always stop')}`) },
    { text: 'When everyone retires: cash + house + $50k per kid + LIFE tiles − loans. Most money wins!',
      scene: () => stage(`${at(50, 45, '<span style="font-size:4em">🏖️ 💰</span>')}${pop(50, 80, '<b style="color:#ffe27a;font-size:1.2em">Most money wins</b>', 0.3)}`) },
  ];
};
