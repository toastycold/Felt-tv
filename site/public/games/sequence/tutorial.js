// Sequence walkthrough.
import { stage, at, move, pop, label, row } from '../../js/tutorial.js';
import { cardFace, sequenceStyles } from './shared.js';
import { isRed } from './rules.js';

export const slides = () => {
  sequenceStyles();
  const cell = (c, chip = -1) => `<div class="sq-cell ${isRed(c) ? 'red' : ''}" style="width:var(--cw);height:calc(var(--cw) * 1.25);font-size:calc(var(--cw) * .38)">${cardFace(c)}${chip >= 0 ? `<i class="sq-chip t${chip}"></i>` : ''}</div>`;
  const line = (cs, chips) => `<div style="display:flex;gap:3px;background:#6b4a2b;padding:4px;border-radius:8px">${cs.map((c, i) => cell(c, chips[i] ?? -1)).join('')}</div>`;
  const hand = (c) => `<div class="sq-cell ${isRed(c) ? 'red' : ''}" style="width:var(--cw);height:calc(var(--cw) * 1.4);font-size:calc(var(--cw) * .42);box-shadow:0 3px 0 rgba(0,0,0,.3)">${cardFace(c)}</div>`;
  const chip = (t) => `<i class="sq-chip t${t}" style="position:static;display:block;width:calc(var(--cw) * .8);height:calc(var(--cw) * .8)"></i>`;
  return [
    { text: 'Play in teams. Play a card from your hand and put your chip on a matching space on the board. Every card shows up <b>twice</b>.',
      scene: () => stage(`${at(22, 48, hand('7H'))}${at(64, 48, line(['5S', '7H', 'QD', '2C'], []))}${move(chip(1), [22, 48], [57.5, 48], 0.3)}`, { size: 0.12 }) },
    { text: 'Get <b>five in a row</b> (across, down or diagonal) to make a sequence. The corners count for everyone.',
      scene: () => stage(`${at(50, 48, line(['5S', '7H', 'QD', '2C', '9H'], [1, 1, 1, 1, 1]))}${pop(50, 85, '<b style="color:#ffe27a">Sequence!</b>', 0.4)}`, { size: 0.12 }) },
    { text: '<b>Two-eyed Jacks</b> are wild: place a chip anywhere. <b>One-eyed Jacks</b> remove an opponent\u2019s chip.',
      scene: () => stage(`${at(30, 48, hand('JD'))}${at(70, 48, hand('JS'))}${label(30, 88, 'Wild')}${label(70, 88, 'Remove')}`, { size: 0.15 }) },
  ];
};
