// Phase 10 walkthrough.
import { stage, at, move, pop, label, row, CHECK } from '../../js/tutorial.js';
import { pcard, p10Styles } from './shared.js';

const n = (v, c) => c * 12 + v - 1, W = 96, SKIP = 104;
export const slides = () => {
  p10Styles();
  const c = (id) => pcard(id);
  return [
    { text: 'Everyone works through the same <b>10 phases</b> in order. Phase 1 is two sets of 3.',
      scene: () => stage(`${at(30, 45, row([c(n(3, 0)), c(n(3, 1)), c(n(3, 2))]))}${at(70, 45, row([c(n(9, 3)), c(n(9, 0)), c(W)]))}${label(30, 82, 'set of 3')}${label(70, 82, 'set of 3 (with a Wild)')}`, { size: 0.09 }) },
    { text: 'A <b>set</b> is the same number. A <b>run</b> is numbers in a row, any colors. <b>Wilds</b> fill in for anything.',
      scene: () => stage(`${at(50, 45, row([c(n(4, 1)), c(n(5, 0)), c(W), c(n(7, 3))]))}${label(50, 82, 'run of 4: 4 5 (W=6) 7')}`, { size: 0.1 }) },
    { text: 'On your turn, <b>draw</b> a card (deck or discard), then <b>discard</b> one. Lay down your whole phase before you discard when you have it.',
      scene: () => stage(`${at(22, 45, c(null))}${label(22, 82, 'Deck', true)}${move(c(n(8, 2)), [22, 45], [62, 45], 0)}${at(62, 45, row([c(n(2, 0)), '<span style="width:var(--cw)"></span>', c(n(11, 1))]))}`, { size: 0.11 }) },
    { text: 'Once your phase is down, add cards to <b>any</b> group on the table, or lay down new sets and runs.',
      scene: () => stage(`${at(45, 45, row([c(n(6, 0)), c(n(6, 1)), c(n(6, 3))]))}${move(c(n(6, 2)), [85, 80], [62, 45], 0)}${pop(45, 15, CHECK, 0.8)}`, { size: 0.1 }) },
    { text: 'Discard a <b>Skip</b> to make someone lose a turn. Make your phase this hand to move on to the next one. First to finish phase 10 wins.',
      scene: () => stage(`${at(50, 45, c(SKIP))}${label(50, 82, 'Skip')}`, { size: 0.14 }) },
  ];
};
