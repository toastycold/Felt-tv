// Monopoly Deal walkthrough.
import { stage, at, move, pop, label, row, sz } from '../../js/tutorial.js';
import { cardHtml, dealStyles } from './shared.js';

export const slides = () => {
  dealStyles();
  const m = (v) => cardHtml({ id: `t${v}`, type: 'money', value: v });
  const p = (color, name, value) => cardHtml({ id: `p${name}`, type: 'property', color, value, name });
  const a = (action, value) => cardHtml({ id: `a${action}`, type: 'action', action, value });
  const r = (colors) => cardHtml({ id: 'r1', type: 'rent', colors, value: 1 });
  return [
    { text: 'Draw 2 cards, then play up to <b>3</b>. Goal: be first to collect <b>3 full property sets</b> in different colors.',
      scene: () => stage(`${at(50, 48, sz(row([p('darkblue', 'Park Place', 4), p('darkblue', 'Boardwalk', 4)], 4), 0.75))}${pop(50, 90, '<b style="color:#ffe27a">Full set!</b>', 0.4)}`) },
    { text: 'Put money in your <b>bank</b>, properties on the table, or play an <b>action</b>. Any card can go in the bank as money.',
      scene: () => stage(`${at(28, 48, sz(m(5), 0.7))}${at(72, 48, sz(a('slydeal', 3), 0.7))}${label(28, 90, 'Bank it')}${label(72, 90, 'Or play it')}`) },
    { text: 'Charge <b>rent</b> for a color you own. Players pay from their bank and properties. No change is given!',
      scene: () => stage(`${at(28, 48, sz(r(['darkblue', 'green']), 0.7))}${move(sz(m(3), 0.6), [80, 20], [80, 70], 0)}${label(80, 92, 'Pay up', true)}`) },
    { text: '<b>Just Say No</b> cancels an action against you. Deal Breakers steal whole sets. Have 7 cards max at the end of your turn.',
      scene: () => stage(`${at(50, 48, sz(a('justsayno', 4), 0.85))}`) },
  ];
};
