// Five Crowns. Round n: deal n+2 cards, that rank is wild. Draw (deck or discard), discard one.
// Go out when everything left lays down in books and runs. Everyone else gets one last turn, then
// cards that don't fit count against you (face value, wild rank 20, Joker 50). Lowest after 11 rounds wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { DECK, ROUNDS, wildRankFor, arrange } from './rules.js';

export default class FiveCrownsEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], turn: 0, dealer: 0, round: 0, lastRound: ROUNDS, firstRound: 1, scores: {}, discard: [], deckLeft: 0, drew: false, outBy: '', finalLeft: [], handCounts: {}, reveal: {}, roundPts: {}, last: null, moveN: 0, winner: [], short: false };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 7);
    Object.assign(s, { phase: 'setup', scores: Object.fromEntries(s.seats.map((id) => [id, 0])), dealer: 0, winner: [], reveal: {} });
    this.sync();
  }
  newRound() {
    const s = this.state;
    s.round = s.round ? s.round + 1 : s.firstRound;
    s.wild = wildRankFor(s.round);
    this.secret.deck = shuffle(DECK.map((_, i) => i));
    this.secret.hands = {};
    for (const id of s.seats) this.secret.hands[id] = this.secret.deck.splice(0, s.round + 2);
    Object.assign(s, { phase: 'play', discard: [this.secret.deck.pop()], drew: false, outBy: '', finalLeft: [], reveal: {}, roundPts: {}, last: null, turn: (s.dealer + 1) % s.seats.length });
    s.dealer = (s.dealer + 1) % s.seats.length;
    s.moveN += 1;
  }
  get current() { return this.state.seats[this.state.turn]; }
  sync() {
    const s = this.state;
    if (this.secret.hands) {
      for (const id of s.seats) this.setPrivate(id, { hand: this.secret.hands[id] || [] });
      s.handCounts = Object.fromEntries(s.seats.map((id) => [id, (this.secret.hands[id] || []).length]));
      s.deckLeft = this.secret.deck.length;
    }
    s.current = s.phase === 'play' ? this.current : '';
    super.sync();
  }
  takeDeck() {
    if (!this.secret.deck.length) { const top = this.state.discard.pop(); this.secret.deck = shuffle(this.state.discard.splice(0)); this.state.discard = top === undefined ? [] : [top]; }
    return this.secret.deck.pop();
  }
  endRound() {
    const s = this.state;
    for (const id of s.seats) {
      const a = arrange(this.secret.hands[id], s.wild);
      s.reveal[id] = { melds: a.melds, dead: a.dead };
      s.roundPts[id] = a.pts;
      s.scores[id] += a.pts;
    }
    s.moveN += 1;
    if (s.round >= s.lastRound) {
      const low = Math.min(...s.seats.map((id) => s.scores[id]));
      s.winner = s.seats.filter((id) => s.scores[id] === low);
      s.phase = 'over';
    } else s.phase = 'roundover';
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') { if (s.phase === 'setup' && boss) { s.short = !!p.short; this.sync(); } return; }
    if (type === 'game:begin') {
      if (s.phase !== 'setup' || !boss) return;
      Object.assign(s, s.short ? { firstRound: 1, lastRound: 5 } : { firstRound: 1, lastRound: ROUNDS });
      s.round = 0; this.newRound(); return this.sync();
    }
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) { s.round = 0; this.onGameStart(); } return; }
    if (s.phase !== 'play' || me !== this.current) return;
    const hand = this.secret.hands[me];
    if (type === 'game:draw') {
      if (s.drew) return;
      if (p.from === 'discard' && s.discard.length) { const c = s.discard.pop(); hand.push(c); s.last = { by: me, kind: 'take', card: c, n: s.moveN }; }
      else { const c = this.takeDeck(); if (c === undefined) return; hand.push(c); s.last = { by: me, kind: 'draw', n: s.moveN }; }
      s.drew = true; s.moveN += 1;
    } else if (type === 'game:discard') {
      if (!s.drew) return;
      const id = Number(p.card);
      if (!hand.includes(id)) return;
      const rest = hand.filter((i) => i !== id);
      const out = !s.outBy && !!p.out && arrange(rest, s.wild).pts === 0;
      if (p.out && !out) return;
      this.secret.hands[me] = rest;
      s.discard.push(id);
      s.last = { by: me, kind: out ? 'out' : 'discard', card: id, n: s.moveN };
      if (out) { s.outBy = me; s.finalLeft = s.seats.filter((x) => x !== me); }
      else if (s.outBy) s.finalLeft = s.finalLeft.filter((x) => x !== me);
      if (s.outBy && !s.finalLeft.length) { this.endRound(); return this.sync(); }
      s.drew = false;
      s.turn = (s.turn + 1) % s.seats.length;
      s.moveN += 1;
    } else return;
    this.sync();
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    s.seats.splice(i, 1);
    s.finalLeft = (s.finalLeft || []).filter((x) => x !== id);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    s.drew = false;
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; }
    else if (s.phase === 'play' && s.outBy && !s.finalLeft.length) this.endRound();
    this.sync();
  }
}
