// Shut the Box walkthrough.
import { stage, at, pop, label } from '../../js/tutorial.js';
import { rowHtml, diceHtml, sbStyles } from './shared.js';

export const slides = () => {
  sbStyles();
  const box = (open, top = 9) => `<div style="width:22em">${rowHtml({ open: { a: open }, top, seats: ['a'] }, 'a')}</div>`;
  const dc = (d) => `<div style="transform:scale(.6)">${diceHtml(d, false, '#f0a224')}</div>`;
  const note = (t) => `<div class="tut-at" style="left:50%;top:92%"><b style="color:#ffe27a;font-size:1.1em;white-space:nowrap">${t}</b></div>`;
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  return [
    { text: 'Everyone has a row of tiles from 1 to 9 (or 10, 12 or 15). Take turns rolling the dice.',
      scene: () => stage(`${at(50, 35, box(all))}${at(50, 70, dc([3, 5]))}`) },
    { text: 'Shut any tiles that add up to your roll. Rolled 8? Tap the 8, or 5 then 3. Tiles drop as you tap. Roll <b>doubles</b> and you go again!',
      scene: () => stage(`${at(50, 35, box([1, 2, 4, 6, 7, 9]))}${at(50, 70, dc([3, 5]))}${note('5 + 3 = 8')}`) },
    { text: 'Can\u2019t make your roll? You\u2019re out for the round. Your score is the tiles still up. <b>Lowest wins</b>, and shutting every tile is perfect.',
      scene: () => stage(`${at(50, 35, box([2, 9]))}${at(50, 70, dc([6, 6]))}${note('Can\u2019t make 12. Score: 11')}`) },
  ];
};
