// Sequence. Runs on the host screen. 2–12 players in 2 or 3 teams, seated so teams alternate.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { LAYOUT, newDeck, handSize, teamCount, needed, targets, isDead, isOneEyed, newSequences, isCorner } from './rules.js';

export const TEAM_NAMES = ['Green', 'Blue', 'Red'];

export default class SequenceEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',          // lobby | play | over
      seats: [], turn: 0, teamOf: {}, teams: 2, need: 2,
      chips: Array(100).fill(-1), locked: Array(100).fill(false),
      sequences: [],           // { team, cells }
      last: null,              // { cell, card, by, kind: 'place' | 'remove' | 'trade' }
      discard: [], deckLeft: 0, handCounts: {},
      traded: false,           // a dead card was traded in this turn
      winner: [], winTeam: -1, moveN: 0,
    };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    const ids = this.players.map((p) => p.id);
    const n = ids.length;
    s.teams = teamCount(n);
    s.need = needed(s.teams);
    // Seat so the teams take turns: player 1 on team 0, player 2 on team 1, …
    s.seats = ids;
    s.teamOf = Object.fromEntries(ids.map((id, i) => [id, i % s.teams]));
    Object.assign(s, { phase: 'play', turn: 0, chips: Array(100).fill(-1), locked: Array(100).fill(false), sequences: [], last: null, discard: [], traded: false, winner: [], winTeam: -1, moveN: 0 });
    this.secret.deck = shuffle(newDeck());
    this.secret.hands = {};
    const k = handSize(n);
    for (const id of ids) this.hands[id] = this.secret.deck.splice(0, k);
    this.sync();
  }

  get hands() { return (this.secret.hands ||= {}); }

  get current() { return this.state.seats[this.state.turn]; }

  sync() {
    const s = this.state;
    for (const id of s.seats) this.setPrivate(id, { hand: this.hands[id] || [] });
    s.handCounts = Object.fromEntries(s.seats.map((id) => [id, (this.hands[id] || []).length]));
    s.deckLeft = this.secret.deck?.length || 0;
    s.current = s.phase === 'play' ? this.current : '';
    s.stuck = s.phase === 'play' && !!s.current && !this.canPlay(s.current);
    super.sync();
  }

  /** Can this player do anything with their hand (play, or trade a dead card)? */
  canPlay(id) {
    const s = this.state;
    const hand = this.hands[id] || [];
    return hand.some((c) => targets(c, s.chips, s.teamOf[id], s.locked).length) || (!s.traded && hand.some((c) => isDead(c, s.chips)));
  }

  draw(id) {
    if (!this.secret.deck.length) {
      const top = this.state.discard.slice(-1);
      this.secret.deck = shuffle(this.state.discard.slice(0, -1));
      this.state.discard = top;
    }
    const c = this.secret.deck.pop();
    if (c) this.hands[id].push(c);
  }

  nextTurn() {
    const s = this.state;
    s.traded = false;
    // Skip anyone who has run out of cards (only possible once both decks are gone).
    for (let k = 0; k < s.seats.length; k++) {
      s.turn = (s.turn + 1) % s.seats.length;
      if (this.hands[this.current]?.length) return;
    }
  }

  play(id, cardIdx, cell) {
    const s = this.state;
    const hand = this.hands[id];
    const card = hand[cardIdx];
    const team = s.teamOf[id];
    if (!card || !targets(card, s.chips, team, s.locked).includes(cell)) return false;
    hand.splice(cardIdx, 1);
    s.discard.push(card);
    s.moveN += 1;
    if (isOneEyed(card)) {
      s.chips[cell] = -1;
      s.last = { cell, card, by: id, kind: 'remove' };
    } else {
      s.chips[cell] = team;
      s.last = { cell, card, by: id, kind: 'place' };
      const made = newSequences(s.chips, cell, team, s.sequences);
      for (const q of made) {
        s.sequences.push(q);
        for (const i of q.cells) if (!isCorner(i)) s.locked[i] = true;
      }
      if (made.length) s.last.made = made.length;
      if (s.sequences.filter((q) => q.team === team).length >= s.need) {
        s.winTeam = team;
        s.winner = s.seats.filter((x) => s.teamOf[x] === team);
        s.phase = 'over';
        return true;
      }
    }
    this.draw(id);
    this.nextTurn();
    return true;
  }

  onPlayerLeave(id) {
    const s = this.state;
    if (s.phase !== 'play') return;
    // Their cards go back under the deck; the seat is skipped.
    const i = s.seats.indexOf(id);
    if (i < 0) return;
    this.secret.deck.unshift(...(this.hands[id] || []));
    delete this.hands[id];
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; s.winTeam = s.teamOf[s.seats[0]] ?? -1; }
    this.sync();
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    switch (type) {
      case 'game:play':
        if (s.phase !== 'play' || me !== this.current) return;
        if (!this.play(me, Number(p.card), Number(p.cell))) return;
        break;
      case 'game:trade': {
        // Swap a dead card (both spaces taken) for a new one, once per turn, before playing.
        if (s.phase !== 'play' || me !== this.current || s.traded) return;
        const hand = this.hands[me];
        const card = hand[Number(p.card)];
        if (!card || !isDead(card, s.chips)) return;
        hand.splice(Number(p.card), 1);
        s.discard.push(card);
        this.draw(me);
        s.traded = true;
        s.last = { cell: -1, card, by: me, kind: 'trade' };
        break;
      }
      case 'game:discard': {
        // Nothing in the hand can be played (rare): throw one card away, draw, and pass.
        if (s.phase !== 'play' || me !== this.current || this.canPlay(me)) return;
        const hand = this.hands[me];
        const i = Math.max(0, Math.min(hand.length - 1, Number(p.card) || 0));
        s.discard.push(...hand.splice(i, 1));
        this.draw(me);
        this.nextTurn();
        break;
      }
      case 'game:play-again':
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip)) return;
        this.onGameStart();
        return;
      default:
        return;
    }
    this.sync();
  }
}

export { LAYOUT };
