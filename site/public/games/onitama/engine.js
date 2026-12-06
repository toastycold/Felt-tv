// Onitama for Felt (2 players; anyone else watches). Runs on the host screen.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { CARD_IDS, CARDS, OTHER, newBoard, legalMoves, applyMove } from './rules.js';

export default class OnitamaEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',      // lobby | play | over
      red: '', blue: '',   // player ids
      board: [], hands: { red: [], blue: [] }, side: '',
      turn: 'red', last: null, moveN: 0,
      winner: '', how: '', wins: { red: 0, blue: 0 }, games: 0, log: [], error: null,
    };
    this.firstColor = Math.random() < 0.5 ? 'red' : 'blue';
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    if (!s.red || !this.players.some((p) => p.id === s.red)) {
      [s.red, s.blue] = this.players.slice(0, 2).map((p) => p.id);
      s.wins = { red: 0, blue: 0 };
    }
    this.newGame();
  }

  newGame() {
    const s = this.state;
    const deck = shuffle([...CARD_IDS]);
    Object.assign(s, {
      phase: 'play', board: newBoard(), hands: { red: deck.slice(0, 2), blue: deck.slice(2, 4) }, side: deck[4],
      turn: this.firstColor, last: null, moveN: 0, winner: '', how: '', log: [], error: null,
    });
    this.firstColor = OTHER[this.firstColor];   // the other player starts next game
    this.log(`${this.nameOf(s[s.turn])} goes first`);
    this.sync();
  }

  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  log(t) { this.state.log.unshift(t); this.state.log.length = Math.min(this.state.log.length, 4); }

  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId;
    s.error = null;
    if (type === 'game:again' && (meta.isBoard || meta.isVip) && s.phase === 'over') {
      if (p?.swap) [s.red, s.blue] = [s.blue, s.red];
      this.newGame(); return;
    }
    if (s.phase !== 'play') return;
    if (type !== 'game:move' || me !== s[s.turn]) return;
    const color = s.turn, hand = s.hands[color];
    if (!hand.includes(p.card)) return;
    const legal = legalMoves(s.board, color, hand);
    let mv;
    if (!legal.length) mv = { card: p.card };   // stuck: you still swap a card, without moving
    else {
      mv = legal.find((m) => m.card === p.card && m.from[0] === p.from?.[0] && m.from[1] === p.from?.[1] && m.to[0] === p.to?.[0] && m.to[1] === p.to?.[1]);
      if (!mv) { s.error = { to: me, text: "That piece can't move there with that card." }; this.sync(); return; }
    }
    const captured = mv.to ? s.board[mv.to[0]][mv.to[1]] : '';
    const next = applyMove(s, color, mv);
    Object.assign(s, { board: next.board, hands: next.hands, side: next.side, last: { ...mv, color, captured, k: s.moveN + 1 }, moveN: s.moveN + 1 });
    const who = this.nameOf(me);
    this.log(!mv.from ? `${who} couldn't move and passed with the ${CARDS[mv.card].name}`
      : `${who} used the ${CARDS[mv.card].name}${captured ? ` and took a ${captured[1] === 'M' ? 'Master' : 'Student'}!` : ''}`);
    if (next.win) {
      s.phase = 'over'; s.winner = color; s.how = next.win; s.wins[color] += 1; s.games += 1;
      this.log(`${who} wins by ${next.win === 'stone' ? 'capturing the Master' : 'reaching the Temple'}! 🏆`);
    } else s.turn = OTHER[color];
    this.sync();
  }
}
