// Cover Your Assets walkthrough.
import { stage, at, move, pop, label, row, sz } from '../../js/tutorial.js';
import { cardHtml, cyStyles } from './shared.js';

export const slides = () => {
  cyStyles();
  const c = (x) => cardHtml(x);
  return [
    { text: 'Make <b>pairs</b> of the same asset and stack them face up in front of you. First to $1,000,000 wins.',
      scene: () => stage(`${at(50, 48, sz(row([c('home'), c('home')], 6), 0.8))}${pop(50, 90, '<b style="color:#ffe27a">$40,000 pair</b>', 0.4)}`) },
    { text: 'Make a pair from two cards in your hand, or one card plus the top of the <b>discard</b>. Then draw back up to 4.',
      scene: () => stage(`${at(30, 48, sz(c('jewels'), 0.8))}${move(sz(c('jewels'), 0.8), [75, 48], [38, 52], 0)}${label(75, 90, 'Discard pile', true)}`) },
    { text: 'Steal someone\u2019s top pair by playing a matching card. They can fight back with a match of their own. Highest bid takes the whole pile.',
      scene: () => stage(`${at(30, 48, sz(c('auto'), 0.8))}${at(70, 48, sz(row([c('auto'), c('auto')], 6), 0.8))}${label(70, 90, 'Their top pair')}`) },
    { text: 'Wild cards (cash, gold, silver) can pair with anything. Only your <b>top</b> pair can be stolen, so cover your assets!',
      scene: () => stage(`${at(50, 48, sz(row([c('gold'), c('silver')], 6), 0.8))}`) },
  ];
};
