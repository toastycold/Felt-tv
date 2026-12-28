// Blank Slate walkthrough.
import { stage, at, pop, label } from '../../js/tutorial.js';
import { cueHtml, bsStyles } from './shared.js';

export const slides = () => {
  bsStyles();
  const cue = (w) => `<div style="transform:scale(.62)">${cueHtml({ p: '_ CAKE' }, w)}</div>`;
  const chip = (who, w, pts, d) => `<div class="tut-at tut-pop" style="left:${who[0]}%;top:${who[1]}%;--d:${d}s"><span style="background:#fff;color:#222;border-radius:10px;padding:.2em .6em;font-weight:800;font-size:1.05em">${w}</span><small style="margin-left:.3em;color:#ffe27a;font-weight:800;font-size:1.05em">${pts}</small></div>`;
  return [
    { text: 'The TV shows a word with a blank. Everyone secretly types one word to fill it in.',
      scene: () => stage(`${at(50, 45, cue(''))}`) },
    { text: 'Match <b>exactly one</b> other person: you both get <b>3 points</b>.',
      scene: () => stage(`${at(50, 30, cue('CUP'))}${chip([30, 72], 'CUP', '+3', 0.2)}${chip([70, 72], 'CUP', '+3', 0.5)}`) },
    { text: 'Match a crowd (3 or more): <b>1 point</b> each. Nobody matches you: 0. So don\u2019t go too obvious! First to 25 wins.',
      scene: () => stage(`${at(50, 30, cue('BIRTHDAY'))}${chip([17, 72], 'BIRTHDAY', '+1', 0.2)}${chip([50, 72], 'BIRTHDAY', '+1', 0.4)}${chip([84, 72], 'PAN', '0', 0.6)}`) },
  ];
};
