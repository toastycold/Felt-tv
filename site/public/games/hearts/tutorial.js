// Hearts walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { cardImg, heartsStyles } from './shared.js';

export const slides = () => {
  heartsStyles();
  const c = (x) => cardImg(x);
  return [
    { text: 'Four players, 13 cards each. Before each hand, pass 3 cards to another player.',
      scene: () => stage(`${at(30, 50, row([c('S12'), c('H14'), c('D3')]))}${move(row([c('S12'), c('H14'), c('D3')]), [30, 50], [80, 50], 0)}`, { size: 0.12 }) },
    { text: 'The <b>2♣</b> leads first. Follow the suit that was led if you can. The highest card of that suit takes the trick.',
      scene: () => stage(`${at(25, 48, c('C2'))}${at(42, 48, c('C9'))}${at(59, 48, c('C5'))}${move(c('C13'), [90, 90], [76, 48], 0)}${pop(76, 12, '<b style="color:#ffe27a">Takes it</b>', 0.9)}`, { size: 0.13 }) },
    { text: 'Every <b>heart</b> you take is 1 point, and the <b>Q♠</b> is 13. Points are bad! You can\u2019t lead hearts until one has been played.',
      scene: () => stage(`${at(35, 48, row([c('H4'), c('H10'), c('H13')]))}${at(76, 48, c('S12'))}${label(35, 86, '3 points')}${label(76, 86, '13 points')}`, { size: 0.13 }) },
    { text: 'Take <b>every</b> heart and the Q♠ and you <b>shoot the moon</b>: everyone else gets 26. Lowest score when someone hits 100 wins.',
      scene: () => stage(`${at(50, 45, '<span style="font-size:3em">🌙</span>')}${pop(50, 82, '<b style="color:#ffe27a">Everyone else +26</b>', 0.4)}`) },
  ];
};
