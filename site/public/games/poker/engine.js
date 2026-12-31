// Texas Hold'em (no limit), 2–8 players, for chips only. Runs on the host screen.
//
// Everyone starts with the same stack. Blinds, two hole cards each, four betting rounds (before the
// flop, flop, turn, river), side pots when someone is all in, and a showdown. Busted players sit
// out; the last one with chips wins. Blinds can double every 10 hands so the game finishes.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { newDeck, best, cmp, sidePots } from './rules.js';

export const STACKS = [500, 1000, 2000];
export const SPEEDS = { off: 0, slow: 15, normal: 10, fast: 6 };   // double the blinds every N hands
export const STREETS = ['Before the flop', 'Flop', 'Turn', 'River'];

export default class PokerEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | setup | play | showdown | over
      seats: [], stacks: {}, start: 1000, speed: 'normal', blinds: [10, 20],
      hand: 0, button: -1, sb: -1, bb: -1, street: 0, board: [],
      bets: {}, committed: {}, folded: [], out: [], acted: [], turn: -1, minRaise: 20,
      lastMove: {}, result: null, winner: '', log: [], error: null, runout: false,
    };
    this.secret = { deck: [], hands: {} };
    this.timer = null;
  }

  destroy() { clearTimeout(this.timer); }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    clearTimeout(this.timer);
    s.seats = this.players.slice(0, 8).map((p) => p.id);
    Object.assign(s, { phase: 'setup', hand: 0, button: -1, result: null, winner: '', log: [], out: [], board: [] });
    s.stacks = Object.fromEntries(s.seats.map((id) => [id, s.start]));
    this.sync();
  }

  // ---------- helpers ----------
  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  log(t) { this.state.log.unshift(t); this.state.log.length = Math.min(this.state.log.length, 6); }
  get live() { return this.state.seats.filter((id) => !this.state.out.includes(id)); }
  inHand(id) { const s = this.state; return !s.out.includes(id) && !s.folded.includes(id); }
  canAct(id) { return this.inHand(id) && this.state.stacks[id] > 0; }
  maxBet() { return Math.max(0, ...Object.values(this.state.bets)); }
  nextFrom(i, ok) {
    const s = this.state, n = s.seats.length;
    for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (ok(s.seats[j])) return j; }
    return -1;
  }
  put(id, amt) {
    const s = this.state;
    const x = Math.max(0, Math.min(amt, s.stacks[id]));
    s.stacks[id] -= x;
    s.bets[id] = (s.bets[id] || 0) + x;
    s.committed[id] = (s.committed[id] || 0) + x;
    return x;
  }
  pushHands() {
    for (const id of this.state.seats) this.setPrivate(id, { hole: this.secret.hands[id] || [] });
  }

  // ---------- a hand ----------
  startHand() {
    clearTimeout(this.timer);
    const s = this.state;
    for (const id of s.seats) if (s.stacks[id] <= 0 && !s.out.includes(id)) s.out.push(id);
    const live = this.live;
    if (live.length < 2) { s.phase = 'over'; s.winner = live[0] || ''; s.turn = -1; this.sync(); return; }
    s.hand += 1;
    const every = SPEEDS[s.speed] || 0;
    if (every && s.hand > 1 && (s.hand - 1) % every === 0) {
      s.blinds = [s.blinds[0] * 2, s.blinds[1] * 2];
      this.log(`Blinds go up to ${s.blinds[0]}/${s.blinds[1]}`);
    }
    Object.assign(s, { phase: 'play', street: 0, board: [], bets: {}, committed: {}, folded: [], acted: [], result: null, lastMove: {}, runout: false, shown: {} });
    s.button = this.nextFrom(s.button < 0 ? s.seats.length - 1 : s.button, (id) => !s.out.includes(id));
    const heads = live.length === 2;
    s.sb = heads ? s.button : this.nextFrom(s.button, (id) => !s.out.includes(id));
    s.bb = this.nextFrom(s.sb, (id) => !s.out.includes(id));
    this.put(s.seats[s.sb], s.blinds[0]);
    this.put(s.seats[s.bb], s.blinds[1]);
    s.minRaise = s.blinds[1];
    this.secret.deck = shuffle(newDeck());
    this.secret.hands = {};
    for (const id of live) this.secret.hands[id] = [this.secret.deck.pop(), this.secret.deck.pop()];
    s.turn = this.nextFrom(s.bb, (id) => this.canAct(id));
    this.pushHands();
    this.afterMove(true);
  }

  // ---------- actions ----------
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId;
    s.error = null;
    const boss = meta.isBoard || meta.isVip;
    if (type === 'game:setup' && boss && s.phase === 'setup') {
      if (STACKS.includes(p.start)) { s.start = p.start; s.stacks = Object.fromEntries(s.seats.map((id) => [id, s.start])); }
      if (p.speed in SPEEDS) s.speed = p.speed;
      this.sync();
      return;
    }
    if (type === 'game:deal' && boss && s.phase === 'setup') {
      const b = Math.max(5, Math.round(s.start / 100));
      s.blinds = [Math.round(b / 2), b];
      this.startHand();
      return;
    }
    if (type === 'game:next' && boss) {
      if (s.phase === 'showdown') this.startHand();
      else if (s.phase === 'over') this.onGameStart();
      return;
    }
    if (type === 'game:skip' && meta.isBoard && s.phase === 'play' && s.turn >= 0) {
      const id = s.seats[s.turn];
      this.act(id, this.maxBet() > (s.bets[id] || 0) ? 'fold' : 'check');
      return;
    }
    if (type === 'game:act' && s.phase === 'play') this.act(me, p.move, Number(p.to) || 0);
  }

  act(id, move, to = 0) {
    const s = this.state;
    if (s.turn < 0 || s.seats[s.turn] !== id || !this.canAct(id)) return;
    const mine = s.bets[id] || 0, top = this.maxBet(), owe = top - mine;
    if (move === 'fold') {
      s.folded.push(id);
      s.lastMove[id] = 'Fold';
    } else if (move === 'check') {
      if (owe > 0) { s.error = { to: id, text: `You have to call ${owe} or fold.` }; this.sync(); return; }
      s.lastMove[id] = 'Check';
    } else if (move === 'call') {
      const x = this.put(id, owe);
      s.lastMove[id] = s.stacks[id] === 0 ? 'All in' : x ? `Call ${x}` : 'Check';
    } else if (move === 'raise') {
      const allIn = mine + s.stacks[id];
      let target = Math.min(Math.max(to, top + s.minRaise), allIn);
      if (target <= top) { this.act(id, 'call'); return; }
      const raiseBy = target - top;
      this.put(id, target - mine);
      if (raiseBy >= s.minRaise) s.minRaise = raiseBy;
      s.acted = [];   // everyone else gets to answer the raise
      s.lastMove[id] = s.stacks[id] === 0 ? 'All in' : top ? `Raise to ${target}` : `Bet ${target}`;
      this.log(`${this.nameOf(id)}: ${s.lastMove[id].toLowerCase()}`);
    } else return;
    s.acted.push(id);
    this.afterMove();
  }

  /** After a bet or a deal: is the betting round over, and who's next? */
  afterMove(fresh = false) {
    const s = this.state;
    const left = s.seats.filter((id) => this.inHand(id));
    if (left.length === 1) { this.winByFold(left[0]); return; }
    const top = this.maxBet();
    const actors = left.filter((id) => s.stacks[id] > 0);
    const done = actors.every((id) => s.acted.includes(id) && (s.bets[id] || 0) === top);
    // Nobody left who can bet against anyone (everyone else all in, and the last one has matched).
    const settled = actors.length === 0 || (actors.length === 1 && (s.bets[actors[0]] || 0) >= top);
    if (!fresh && (done || settled)) { this.nextStreet(); return; }
    if (fresh && settled) { this.nextStreet(); return; }
    if (!fresh) s.turn = this.nextFrom(s.turn, (id) => this.canAct(id) && !(s.acted.includes(id) && (s.bets[id] || 0) === top));
    if (s.turn < 0) { this.nextStreet(); return; }
    this.sync();
  }

  nextStreet() {
    const s = this.state;
    s.bets = {};
    s.acted = [];
    s.minRaise = s.blinds[1];
    if (s.street === 3) { this.showdown(); return; }
    s.street += 1;
    const deck = this.secret.deck;
    deck.pop();   // burn
    if (s.street === 1) s.board.push(deck.pop(), deck.pop(), deck.pop());
    else s.board.push(deck.pop());
    s.lastMove = Object.fromEntries(Object.entries(s.lastMove).filter(([, m]) => m === 'Fold' || m === 'All in'));
    const left = s.seats.filter((id) => this.inHand(id));
    const actors = left.filter((id) => s.stacks[id] > 0);
    if (actors.length <= 1) {
      // All in: show everyone's cards and deal the rest of the board slowly.
      s.runout = true;
      s.turn = -1;
      s.shown = Object.fromEntries(left.map((id) => [id, this.secret.hands[id]]));
      this.sync();
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.nextStreet(), 1500);
      return;
    }
    s.turn = this.nextFrom(s.button, (id) => this.canAct(id));
    this.sync();
  }

  winByFold(id) {
    const s = this.state;
    const pot = Object.values(s.committed).reduce((a, b) => a + b, 0);
    s.stacks[id] += pot;
    s.result = { pots: [{ amount: pot, winners: [id], name: '' }], shown: {}, fold: true };
    this.log(`${this.nameOf(id)} wins ${pot}`);
    this.endHand();
  }

  showdown() {
    const s = this.state;
    const left = s.seats.filter((id) => this.inHand(id));
    const hands = Object.fromEntries(left.map((id) => [id, best(this.secret.hands[id].concat(s.board))]));
    const pots = sidePots(s.committed, s.folded.concat(s.out)).map((pot) => {
      const elig = pot.eligible.filter((id) => hands[id]);
      let top = null;
      for (const id of elig) if (!top || cmp(hands[id].score, hands[top].score) > 0) top = id;
      const winners = elig.filter((id) => cmp(hands[id].score, hands[top].score) === 0);
      // Split evenly; odd chips go to the first winner after the button.
      const share = Math.floor(pot.amount / winners.length);
      let odd = pot.amount - share * winners.length;
      const order = [...winners].sort((a, b) => ((s.seats.indexOf(a) - s.button + 99) % s.seats.length) - ((s.seats.indexOf(b) - s.button + 99) % s.seats.length));
      for (const w of order) { s.stacks[w] += share + (odd > 0 ? 1 : 0); odd--; }
      return { amount: pot.amount, winners, name: hands[top].name, cards: hands[top].cards };
    });
    s.result = { pots, shown: Object.fromEntries(left.map((id) => [id, this.secret.hands[id]])), names: Object.fromEntries(left.map((id) => [id, hands[id].name])) };
    const main = pots[0];
    if (main) this.log(`${main.winners.map((w) => this.nameOf(w)).join(' & ')} win${main.winners.length > 1 ? '' : 's'} ${main.amount} with ${main.name.toLowerCase()}`);
    this.endHand();
  }

  endHand() {
    const s = this.state;
    clearTimeout(this.timer);
    s.turn = -1;
    s.runout = false;
    s.shown = s.result?.shown || {};
    for (const id of s.seats) if (s.stacks[id] <= 0 && !s.out.includes(id)) { s.out.push(id); this.log(`${this.nameOf(id)} is out of chips`); }
    const live = this.live;
    if (live.length < 2) { s.phase = 'over'; s.winner = live[0] || ''; }
    else s.phase = 'showdown';
    this.sync();
  }
}
