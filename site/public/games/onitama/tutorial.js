// Onitama walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { cardHtml, onitamaStyles } from './shared.js';

export const slides = () => {
  onitamaStyles();
  return [
    { text: 'Each side has a <b>master</b> and 4 students. You hold 2 move cards, and one extra card waits on the side.',
      scene: () => stage(`${at(30, 50, cardHtml('tiger'))}${at(70, 50, cardHtml('dragon'))}`, { size: 0.3 }) },
    { text: 'Pick a card and move one piece the way it shows. Then that card goes to the side, and you get the one that was waiting.',
      scene: () => stage(`${at(30, 50, cardHtml('frog'))}${move(cardHtml('frog'), [30, 50], [80, 50], 0.5)}`, { size: 0.3 }) },
    { text: 'Win by capturing the other <b>master</b>, or by walking your master onto their <b>temple</b> square.',
      scene: () => stage(`${at(50, 45, '<span style="font-size:3em">⛩️</span>')}${pop(50, 82, '<b style="color:#ffe27a">Way of the Stream</b>', 0.4)}`) },
  ];
};
