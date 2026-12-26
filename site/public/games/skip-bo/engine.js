// Skip-Bo. Turn-based. Draw up to 5, play cards onto the shared building piles (1 up to 12) from your
// hand, the top of your stockpile, or the tops of your discard piles. Discard one card to end your turn.
// First to empty their stockpile wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { makeDeck, fits, WILD } from './rules.js';

export default class SkipBoEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', stockSize: 20, seats: [], turn: 0, build: [[], [], [], []], stock: {}, discards: {}, handCounts: {}, deckLeft: 0, last: null, moveN: 0, winner: [] };
  }
  onGameStart() {
    super.onGameStart();
    this.state.seats = this.players.map((p) => p.id).slice(0, 6);
    this.state.phase = 'setup';
    this.sync();
  }
  begin() {
    const s = this.state;
    this.secret.deck = shuffle(makeDeck());
    this.secret.stock = {}; this.secret.hands = {};
    const n = s.seats.length > 4 ? Math.min(s.stockSize, 20) : s.stockSize;
    for (const id of s.seats) { this.secret.stock[id] = this.secret.deck.splice(0, n); this.secret.hands[id] = []; }
    Object.assign(s, { phase: 'play', turn: Math.floor(Math.random() * s.seats.length), build: [[], [], [], []], discards: Object.fromEntries(s.seats.map((id) => [id, [[], [], [], []]])), last: null, winner: [] });
    this.secret.done = [];
    for (const id of s.seats) this.draw(id, 5);   // everyone starts with five
    this.startTurn();
  }
  get current() { return this.state.seats[this.state.turn]; }
  draw(id, n) {
    const h = this.secret.hands[id];
    for (let k = 0; k < n; k++) {
      if (!this.secret.deck.length) this.secret.deck = shuffle(this.secret.done.splice(0));
      const c = this.secret.deck.pop(); if (c === undefined) return; h.push(c);
    }
  }
  startTurn() { const id = this.current; this.draw(id, 5 - this.secret.hands[id].length); this.state.moveN += 1; }
  sync() {
    const s = this.state;
    if (this.secret.hands) {
      for (const id of s.seats) this.setPrivate(id, { hand: this.secret.hands[id] || [] });
      s.stock = Object.fromEntries(s.seats.map((id) => { const st = this.secret.stock[id] || []; return [id, { n: st.length, top: st.length ? st[st.length - 1] : null }]; }));
      s.handCounts = Object.fromEntries(s.seats.map((id) => [id, (this.secret.hands[id] || []).length]));
      s.deckLeft = this.secret.deck.length;
    }
    s.current = s.phase === 'play' ? this.current : '';
    super.sync();
  }
  /** Put card v on building pile b. A finished pile (12) goes back into the deck. */
  place(v, b) {
    const s = this.state, pile = s.build[b];
    pile.push(v === WILD ? -(pile.length + 1) : v);   // a wild remembers the number it stands for (negative)
    if (pile.length === 12) { this.secret.done.push(...pile.map((x) => (x < 0 ? WILD : x))); s.build[b] = []; s.last = { ...s.last, cleared: b }; }
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') { if (s.phase === 'setup' && boss && [10, 20, 30].includes(p.stock)) { s.stockSize = p.stock; this.sync(); } return; }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.begin(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) { s.phase = 'setup'; this.sync(); } return; }
    if (s.phase !== 'play' || me !== this.current) return;
    const hand = this.secret.hands[me], stock = this.secret.stock[me], disc = s.discards[me];
    if (type === 'game:play') {
      const b = Number(p.to);
      if (!(b >= 0 && b < 4)) return;
      const top = s.build[b].length;
      let v;
      if (p.from === 'hand') { v = hand[Number(p.i)]; if (v === undefined || !fits(v, top)) return; hand.splice(Number(p.i), 1); }
      else if (p.from === 'stock') { v = stock[stock.length - 1]; if (v === undefined || !fits(v, top)) return; stock.pop(); }
      else if (p.from === 'disc') { const d = disc[Number(p.i)]; v = d?.[d.length - 1]; if (v === undefined || !fits(v, top)) return; d.pop(); }
      else return;
      s.last = { by: me, kind: 'play', from: p.from, v, to: b, n: s.moveN };
      this.place(v, b);
      s.moveN += 1;
      if (!stock.length) { s.phase = 'over'; s.winner = [me]; return this.sync(); }
      if (!hand.length) this.draw(me, 5);   // played your whole hand: draw five more
    } else if (type === 'game:discard') {
      const i = Number(p.i), d = Number(p.pile);
      if (hand[i] === undefined || !(d >= 0 && d < 4)) return;
      disc[d].push(hand.splice(i, 1)[0]);
      s.last = { by: me, kind: 'discard', n: s.moveN };
      s.turn = (s.turn + 1) % s.seats.length;
      this.startTurn();
    } else return;
    this.sync();
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase !== 'play') return;
    const was = i === s.turn;
    this.secret.deck.unshift(...this.secret.hands[id], ...this.secret.stock[id], ...s.discards[id].flat());
    s.seats.splice(i, 1); delete s.discards[id];
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; }
    else if (was) this.startTurn();
    this.sync();
  }
}
