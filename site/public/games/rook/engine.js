// Rook, partners across the table (4 seats; robots fill any empty seats). Bid for the nest, name
// trump, then play ten tricks. The bidding team needs at least its bid or loses that much.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { DECK, ROOK, points, legal, trickWinner, teamOf } from './rules.js';
import { soloMove } from './solo.js';
import { pickRobots } from '../../js/people.js';

export default class RookEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], bots: {}, dealer: 0, turn: 0, bids: {}, high: null, bidder: '', trump: -1, trick: [], trickDone: false, lastTrick: null, taken: [0, 0], tricks: [0, 0], handCounts: {}, scores: [0, 0], handPts: [0, 0], target: 500, minBid: 70, moveN: 0, winnerTeam: -1, made: false, nestShown: [] };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    const humans = this.players.map((p) => p.id).slice(0, 4);
    // Empty seats get robots from Felt's robot cast (never one with the same name as a player).
    const seats = [...humans]; const bots = {};
    const cast = pickRobots(4 - seats.length, this.players.map((p) => p.name));
    for (let k = 0; seats.length < 4; k++) { const id = `rookbot${k}`; seats.push(id); bots[id] = cast[k]?.name || `Robot ${k + 1}`; }
    // Spread humans so partners mix: with 2 humans, put them on the same team? Keep join order; seats 0/2 vs 1/3.
    Object.assign(s, { phase: 'setup', seats, bots, scores: [0, 0], winnerTeam: -1, dealer: 0 });
    this.sync();
  }
  newHand() {
    const s = this.state;
    this.secret.deck = shuffle(DECK.map((_, i) => i));
    this.secret.hands = {};
    s.seats.forEach((id, k) => { this.secret.hands[id] = this.secret.deck.slice(k * 10, k * 10 + 10); });
    this.secret.nest = this.secret.deck.slice(40);
    this.secret.discards = [];
    Object.assign(s, { phase: 'bid', bids: {}, high: null, bidder: '', trump: -1, trick: [], trickDone: false, lastTrick: null, taken: [0, 0], tricks: [0, 0], handPts: [0, 0], made: false, nestShown: [], turn: (s.dealer + 1) % 4 });
    s.moveN += 1;
  }
  get current() { return this.state.seats[this.state.turn]; }
  sync() {
    const s = this.state;
    if (this.secret.hands) {
      for (const id of s.seats) if (!s.bots[id]) this.setPrivate(id, { hand: this.secret.hands[id] || [] });
      s.handCounts = Object.fromEntries(s.seats.map((id) => [id, (this.secret.hands[id] || []).length]));
    }
    s.current = ['bid', 'nest', 'play'].includes(s.phase) && !s.trickDone ? this.current : '';
    super.sync();
    this.botTurn();
  }
  botTurn() {
    const s = this.state, id = s.current;
    if (!id || !s.bots[id]) return;
    const n = s.moveN;
    clearTimeout(this._bt);
    this._bt = setTimeout(() => {
      if (this.state.moveN !== n || this.state.current !== id) return;
      const mv = soloMove({ state: this.state, priv: { hand: this.secret.hands[id] }, me: id, level: 'medium' });
      if (mv) this.processAction(mv[0], mv[1], { playerId: id });
    }, s.phase === 'nest' ? 1500 : 1000);
  }
  destroy() { clearTimeout(this._bt); clearTimeout(this._tt); }
  nextBidder() {
    const s = this.state;
    const live = s.seats.filter((id) => s.bids[id] !== 'pass');
    if (live.length === 1 && s.high) return this.toNest(live[0]);
    do s.turn = (s.turn + 1) % 4; while (s.bids[this.current] === 'pass');
  }
  toNest(id) {
    const s = this.state;
    s.bidder = id; s.phase = 'nest'; s.turn = s.seats.indexOf(id);
    this.secret.hands[id].push(...this.secret.nest);
    s.nestShown = [...this.secret.nest];
  }
  finishTrick() {
    const s = this.state;
    const w = trickWinner(s.trick, s.trump), team = teamOf(s.seats.indexOf(w));
    s.taken[team] += s.trick.reduce((a, t) => a + points(t.card), 0);
    s.tricks[team] += 1;
    s.lastTrick = { cards: s.trick, winner: w };
    s.trick = []; s.trickDone = false;
    s.turn = s.seats.indexOf(w);
    if (s.tricks[0] + s.tricks[1] === 10) {
      s.taken[team] += 20 + this.secret.discards.reduce((a, i) => a + points(i), 0);
      s.nestTo = team;
      const bt = teamOf(s.seats.indexOf(s.bidder));
      s.made = s.taken[bt] >= s.high.amt;
      s.handPts = [0, 1].map((t) => (t === bt ? (s.made ? s.taken[t] : -s.high.amt) : s.taken[t]));
      s.scores = s.scores.map((v, t) => v + s.handPts[t]);
      s.discardsShown = [...this.secret.discards];
      s.dealer = (s.dealer + 1) % 4;
      const over = s.scores.some((v) => v >= s.target) || s.scores.some((v) => v <= -s.target);
      if (over) { s.winnerTeam = s.scores[0] === s.scores[1] ? bt : s.scores[0] > s.scores[1] ? 0 : 1; s.phase = 'over'; }
      else s.phase = 'handover';
    }
    s.moveN += 1;
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') { if (s.phase === 'setup' && boss) { if ([300, 500].includes(p.target)) s.target = p.target; if ([70, 100].includes(p.minBid)) s.minBid = p.minBid; this.sync(); } return; }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.newHand(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'handover' && boss) { this.newHand(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) this.onGameStart(); return; }
    if (me !== this.current || s.trickDone) return;
    const hand = this.secret.hands[me];
    if (s.phase === 'bid' && type === 'game:bid') {
      const forced = p.pass && !s.high && s.seats.every((x) => x === me || s.bids[x] === 'pass');
      if (p.pass && !forced) s.bids[me] = 'pass';
      else {
        const amt = forced ? s.minBid : Number(p.amt), floor = s.high ? s.high.amt + 5 : s.minBid;
        if (!(amt >= floor && amt <= 200 && amt % 5 === 0)) return;
        s.bids[me] = amt; s.high = { by: me, amt };
      }
      if (s.high && s.high.amt === 200) this.toNest(me);
      else this.nextBidder();
    } else if (s.phase === 'nest' && type === 'game:nest') {
      const out = [...new Set((p.cards || []).map(Number))];
      if (out.length !== 5 || !out.every((i) => hand.includes(i)) || ![0, 1, 2, 3].includes(p.trump)) return;
      this.secret.discards = out;
      this.secret.hands[me] = hand.filter((i) => !out.includes(i));
      s.trump = p.trump; s.phase = 'play'; s.nestShown = [];
      s.turn = s.seats.indexOf(me);   // the bidder leads
    } else if (s.phase === 'play' && type === 'game:play') {
      const id = Number(p.card);
      if (!legal(hand, s.trick, s.trump).includes(id)) return;
      this.secret.hands[me] = hand.filter((i) => i !== id);
      s.trick.push({ by: me, card: id });
      if (s.trick.length === 4) {
        s.trickDone = true; s.moveN += 1;
        clearTimeout(this._tt);
        this._tt = setTimeout(() => { this.finishTrick(); this.sync(); }, 1600);
        return this.sync();
      }
      s.turn = (s.turn + 1) % 4;
    } else return;
    s.moveN += 1;
    this.sync();
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    // A robot takes over the empty seat.
    s.bots[id] = pickRobots(1, [...this.players.map((p) => p.name), ...Object.values(s.bots)])[0]?.name || 'Robot';
    this.sync();
  }
}
void ROOK;
