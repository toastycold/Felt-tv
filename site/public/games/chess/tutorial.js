// Chess walkthrough: the basics and how this version works.
import { stage, at, pop, label } from '../../js/tutorial.js';
import { boardHtml, chessStyles } from './shared.js';

export const slides = () => {
  chessStyles();
  const b = (fen, o = {}) => `<div class="ch-root" style="width:14em">${boardHtml(fen, o)}</div>`;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  return [
    { text: 'White moves first. Tap a piece to see where it can go, then tap a square.',
      scene: () => stage(`${at(50, 50, b(START, { sel: 52, targets: [44, 36] }))}`) },
    { text: 'Put the other king in <b>check</b> so it can\u2019t escape: that\u2019s <b>checkmate</b> and you win.',
      scene: () => stage(`${at(50, 50, b('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', { check: true }))}${pop(80, 12, '<b style="color:#ffe27a">Mate!</b>', 0.4)}`) },
    { text: 'Special moves work too: castling, en passant, and pawns that reach the end become a queen (or another piece).',
      scene: () => stage(`${at(50, 50, b('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', { sel: 60, targets: [62, 58] }))}`) },
  ];
};
