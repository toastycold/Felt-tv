// Racko. Turn-based. Take the top discard or draw from the deck, then swap it into one of your ten
// slots (a card from the deck can be thrown away instead). The first to get all ten in order calls
// Rack-O and the round ends: 75 points for Rack-O, 5 for every card in order from the front for
// everyone else. First to 500 wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { SLOTS, deckSize, isRacko, roundScore } from './rules.js';

export default class RackoEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', target: 500, seats: [], turn: 0, starter: 0, discard: [], deckLeft: 0, max: 60, drawn: null, from: '', totals: {}, roundPts: {}, racks: null, last: null, moveN: 0, winner: [] };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 4);
    Object.assign(s, { phase: 'setup', totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [], starter: 0 });
    this.sync();
  }
  newRound() {
    const s = this.state;
    s.max = deckSize(s.seats.length);
    this.secret.deck = shuffle(Array.from({ length: s.max }, (_, i) => i + 1));
    this.secret.racks = {};
    for (const id of s.seats) this.secret.racks[id] = this.secret.deck.splice(0, SLOTS);   // in the order dealt
    Object.assign(s, { phase: 'play', discard: [this.secret.deck.pop()], drawn: null, from: '', roundPts: {}, racks: null, last: null, turn: s.starter % s.seats.length });
    s.starter += 1;
    s.moveN += 1;
  }
  get current() { return this.state.seats[this.state.turn]; }
  sync() {
    const s = this.state;
    if (this.secret.racks) for (const id of s.seats) this.setPrivate(id, { rack: this.secret.racks[id], drawn: id === this.current ? this.secret.drawn ?? null : null });
    s.deckLeft = this.secret.deck?.length || 0;
    s.current = s.phase === 'play' ? this.current : '';
    super.sync();
  }
  takeDeck() {
    if (!this.secret.deck.length) { const top = this.state.discard.pop(); this.secret.deck = shuffle(this.state.discard.splice(0)); this.state.discard = [top]; }
    return this.secret.deck.pop();
  }
  endTurn() {
    const s = this.state, me = this.current;
    s.drawn = null; this.secret.drawn = null; s.from = '';
    if (isRacko(this.secret.racks[me])) return this.endRound(me);
    s.turn = (s.turn + 1) % s.seats.length;
    s.moveN += 1;
  }
  endRound(winner) {
    const s = this.state;
    for (const id of s.seats) { s.roundPts[id] = roundScore(this.secret.racks[id], id === winner); s.totals[id] += s.roundPts[id]; }
    s.racks = { ...this.secret.racks };   // show everyone's rack at the end
    s.roundOut = winner;
    s.moveN += 1;
    const hi = Math.max(...s.seats.map((id) => s.totals[id]));
    if (hi >= s.target) { s.phase = 'over'; s.winner = s.seats.filter((id) => s.totals[id] === hi); } else s.phase = 'roundover';
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') { if (s.phase === 'setup' && boss && [250, 500].includes(p.target)) { s.target = p.target; this.sync(); } return; }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { Object.assign(s, { totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [] }); this.newRound(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) { s.phase = 'setup'; this.sync(); } return; }
    if (s.phase !== 'play' || me !== this.current) return;
    const rack = this.secret.racks[me];
    if (type === 'game:draw') {
      if (s.from) return;
      this.secret.drawn = this.takeDeck(); s.from = 'deck';
      s.last = { by: me, kind: 'draw', n: s.moveN }; s.moveN += 1;
    } else if (type === 'game:take') {
      if (s.from || !s.discard.length) return;
      this.secret.drawn = s.discard.pop(); s.from = 'discard'; s.drawn = this.secret.drawn;   // everyone saw it
      s.last = { by: me, kind: 'take', v: s.drawn, n: s.moveN }; s.moveN += 1;
    } else if (type === 'game:swap') {
      const i = Number(p.slot);
      if (!s.from || !(i >= 0 && i < SLOTS)) return;
      const out = rack[i];
      rack[i] = this.secret.drawn;
      s.discard.push(out);
      s.last = { by: me, kind: 'swap', slot: i, out, n: s.moveN };
      this.endTurn();
    } else if (type === 'game:toss') {
      if (s.from !== 'deck') return;   // a card taken from the discard pile has to go in your rack
      s.discard.push(this.secret.drawn);
      s.last = { by: me, kind: 'toss', v: this.secret.drawn, n: s.moveN };
      this.endTurn();
    } else return;
    this.sync();
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase !== 'play') return;
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    s.from = ''; s.drawn = null; this.secret.drawn = null;
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; }
    this.sync();
  }
}
