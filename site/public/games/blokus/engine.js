// Blokus. Runs on the host screen. 2-4 players; with 2, each plays two colors.
import { BaseGameEngine } from '../../js/engine-base.js';
import { N, ORIENTS, legal, moves, colorsFor, colorScore, SIZE } from './rules.js';

export default class BlokusEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], colors: [], owner: {}, turn: 0, board: [], left: {}, first: {}, done: {}, lastPiece: {}, last: null, moveN: 0, scores: {}, winner: [] };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 4);
    const per = colorsFor(s.seats.length);
    s.owner = {};
    per.forEach((cs, i) => cs.forEach((c) => { s.owner[c] = s.seats[i]; }));
    s.colors = Object.keys(s.owner).map(Number).sort();
    Object.assign(s, {
      phase: 'play', turn: 0, board: Array(N * N).fill(-1), last: null, moveN: 0, winner: [],
      left: Object.fromEntries(s.colors.map((c) => [c, [...Array(21).keys()]])),
      first: Object.fromEntries(s.colors.map((c) => [c, true])),
      done: Object.fromEntries(s.colors.map((c) => [c, false])),
      lastPiece: {},
    });
    this.score();
    this.sync();
  }

  get color() { return this.state.colors[this.state.turn]; }

  score() {
    const s = this.state;
    s.colorScores = Object.fromEntries(s.colors.map((c) => [c, colorScore(s.left[c] || [], s.lastPiece[c])]));
    s.scores = Object.fromEntries(s.seats.map((id) => [id, s.colors.filter((c) => s.owner[c] === id).reduce((a, c) => a + s.colorScores[c], 0)]));
  }

  sync() {
    const s = this.state;
    s.current = s.phase === 'play' ? s.owner[this.color] : '';
    s.curColor = s.phase === 'play' ? this.color : -1;
    super.sync();
  }

  /** On to the next color that can still move; colors with no moves are done for good. */
  advance() {
    const s = this.state;
    for (let k = 0; k < s.colors.length; k++) {
      s.turn = (s.turn + 1) % s.colors.length;
      const c = this.color;
      if (s.done[c]) continue;
      if (!s.left[c].length || !moves(s.board, c, s.left[c], s.first[c], 1).length) { s.done[c] = true; continue; }
      return;
    }
    this.finish();
  }

  finish() {
    const s = this.state;
    s.phase = 'over';
    this.score();
    const top = Math.max(...s.seats.map((id) => s.scores[id]));
    s.winner = s.seats.filter((id) => s.scores[id] === top);
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    if (type === 'game:play-again') {
      if (s.phase === 'over' && (meta.isBoard || meta.isVip)) this.onGameStart();
      return;
    }
    if (type !== 'game:place' || s.phase !== 'play' || s.owner[this.color] !== me) return;
    const c = this.color;
    const piece = Number(p.piece);
    if (!s.left[c].includes(piece)) return;
    const o = ORIENTS[piece].find((q) => q.rot === Number(p.rot) && q.flip === Number(p.flip)) || null;
    if (!o) return;
    const x = Math.round(p.x), y = Math.round(p.y);
    const cells = o.cells.map(([dx, dy]) => [x + dx, y + dy]);
    if (!legal(s.board, c, cells, s.first[c])) return;
    for (const [cx, cy] of cells) s.board[cy * N + cx] = c;
    s.left[c] = s.left[c].filter((q) => q !== piece);
    s.first[c] = false;
    s.lastPiece[c] = piece;
    s.last = { color: c, by: me, cells, size: SIZE[piece], n: s.moveN };
    s.moveN += 1;
    this.score();
    this.advance();
    this.sync();
  }

  onPlayerLeave(id) {
    const s = this.state;
    if (s.phase !== 'play') return;
    for (const c of s.colors) if (s.owner[c] === id) s.done[c] = true;
    if (s.owner[this.color] === id) { s.turn = (s.turn - 1 + s.colors.length) % s.colors.length; this.advance(); }
    if (s.colors.every((c) => s.done[c])) this.finish();
    this.sync();
  }
}
