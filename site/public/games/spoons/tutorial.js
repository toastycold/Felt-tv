// Spoons walkthrough.
import { stage, at, move, pop, label, row, sz } from '../../js/tutorial.js';
import { cardHtml, styles } from './views.js';

export const slides = () => {
  styles();
  const c = (x) => cardHtml(x);
  const sp = '<span style="font-size:2.2em;display:inline-block;transform:rotate(-30deg)">🥄</span>';
  return [
    { text: 'Everyone holds 4 cards. There\u2019s one <b>spoon</b> fewer than players.',
      scene: () => stage(`${at(50, 40, sz(row([c('7S'), c('7H'), c('2D'), c('KC')], 4), 0.75))}${at(50, 85, row([sp, sp, sp], 8))}`) },
    { text: 'Cards pass around fast: grab one, keep it or pass a card on. Always hold 4.',
      scene: () => stage(`${at(50, 45, sz(row([c('7S'), c('7H'), c('7C'), c('KC')], 4), 0.75))}${move(sz(c('KC'), 0.75), [72, 45], [95, 45], 0)}`) },
    { text: 'Get <b>four of a kind</b> and grab a spoon! Once one spoon goes, everyone grabs. Whoever misses out gets a letter of S-P-O-O-N.',
      scene: () => stage(`${at(50, 40, sz(row([c('7S'), c('7H'), c('7C'), c('7D')], 4), 0.75))}${pop(50, 85, sp, 0.5)}`) },
  ];
};
