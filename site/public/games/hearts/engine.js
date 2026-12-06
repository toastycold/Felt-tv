// Hearts rules (2–6 players, 4 is the classic game). Runs on the host screen.
//
// Pass 3 cards (left, right, across, then keep), follow suit, no points on the first trick,
// hearts can't be led until one has been played, the Queen of Spades is 13 points, and taking
// every point card ("shooting the moon") gives everyone else 26 instead. Lowest score when
// someone reaches the target wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';

export const SUITS = ['C', 'D', 'S', 'H'];               // sort order in a hand
export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
export const QS = 'S12';
export const TARGETS = [50, 100];
const PASS_N = 3;
export const card = (suit, rank) => `${suit}${rank}`;
export const suitOf = (c) => c[0];
export const rankOf = (c) => Number(c.slice(1));
export const points = (c) => (suitOf(c) === 'H' ? 1 : c === QS ? 13 : 0);
export const sortHand = (h) => [...h].sort((a, b) => SUITS.indexOf(suitOf(a)) - SUITS.indexOf(suitOf(b)) || rankOf(a) - rankOf(b));

/** Cards left out so the deck deals evenly (2 players: 13 each from a full deck, the rest unused). */
export const REMOVED = { 2: [], 3: ['D2'], 4: [], 5: ['D2', 'S2'], 6: ['D2', 'S2', 'D3', 'S3'] };
export const handSize = (n) => (n === 2 ? 13 : (52 - REMOVED[n].length) / n);

/** Pass directions for a hand number: offset to the left, or 0 to keep. */
export function passOffset(n, hand) {
  const cycle = n === 4 ? [1, -1, 2, 0] : n === 2 ? [1, 0] : [1, -1, 0];
  return cycle[hand % cycle.length];
}
export const passWord = (n, hand) => ({ 1: 'left', [-1]: 'right', 2: 'across', 0: '' })[passOffset(n, hand)] || (n === 2 ? 'across' : '');

/** Which cards in `hand` may be played right now. */
export function legalPlays(hand, { trick, firstTrick, broken }) {
  if (!hand.length) return [];
  if (!trick.length) {
    // Leading: the very first lead must be the starting club.
    if (firstTrick) {
      const clubs = sortHand(hand.filter((c) => suitOf(c) === 'C'));
      return clubs.length ? [clubs[0]] : nonPoint(hand);
    }
    if (broken) return hand;
    const safe = hand.filter((c) => suitOf(c) !== 'H');
    return safe.length ? safe : hand;
  }
  const led = suitOf(trick[0].card);
  const follow = hand.filter((c) => suitOf(c) === led);
  if (follow.length) return follow;
  return firstTrick ? nonPoint(hand) : hand;
}
// No hearts or Queen of Spades on the first trick, unless that's all you have.
function nonPoint(hand) {
  const ok = hand.filter((c) => !points(c));
  return ok.length ? ok : hand;
}

/** Who takes a finished trick: highest card of the suit that was led. */
export function trickWinner(trick) {
  const led = suitOf(trick[0].card);
  return trick.filter((t) => suitOf(t.card) === led).reduce((a, b) => (rankOf(b.card) > rankOf(a.card) ? b : a)).id;
}

export default class HeartsEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | pass | play | handover | over
      seats: [], target: 100, hand: 0, dealer: 0,
      turn: 0, leader: 0, trick: [], lastTrick: null, firstTrick: true, broken: false, played: [],
      passed: [], counts: {}, taken: {}, handPts: {}, scores: {}, history: [],
      moon: '', winner: [], log: [], error: null,
    };
    this.secret = { hands: {}, passes: {} };
    this.timer = null;
  }

  destroy() { clearTimeout(this.timer); }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.slice(0, 6).map((p) => p.id);
    s.scores = Object.fromEntries(s.seats.map((id) => [id, 0]));
    Object.assign(s, { hand: 0, history: [], winner: [], moon: '', log: [] });
    this.deal();
  }

  // ---------- helpers ----------
  get n() { return this.state.seats.length; }
  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  log(t) { this.state.log.unshift(t); this.state.log.length = Math.min(this.state.log.length, 5); }
  fail(id, text) { this.state.error = { to: id, text }; }
  pushHands() {
    const s = this.state;
    for (const id of s.seats) {
      const h = sortHand(this.secret.hands[id] || []);
      this.secret.hands[id] = h;
      s.counts[id] = h.length;
      this.setPrivate(id, { hand: h, passed: this.secret.passes[id] || null });
    }
  }

  deal() {
    clearTimeout(this.timer);
    const s = this.state, n = this.n;
    const deck = shuffle(SUITS.flatMap((su) => RANKS.map((r) => card(su, r))).filter((c) => !REMOVED[n].includes(c)));
    const size = handSize(n);
    this.secret.hands = Object.fromEntries(s.seats.map((id, i) => [id, deck.slice(i * size, (i + 1) * size)]));
    this.secret.passes = {};
    // With 2 players some cards stay out, so "shooting the moon" means taking every point card that was dealt.
    this.secret.inPlay = s.seats.reduce((t, id) => t + this.secret.hands[id].reduce((a, c) => a + points(c), 0), 0);
    Object.assign(s, {
      trick: [], lastTrick: null, firstTrick: true, broken: false, passed: [], moon: '', played: [],
      taken: Object.fromEntries(s.seats.map((id) => [id, 0])), handPts: Object.fromEntries(s.seats.map((id) => [id, 0])),
    });
    s.phase = passOffset(n, s.hand) ? 'pass' : 'play';
    if (s.phase === 'play') this.startPlay();
    this.pushHands();
    this.sync();
  }

  startPlay() {
    const s = this.state;
    s.phase = 'play';
    // Whoever holds the lowest club leads (the 2 of clubs whenever it was dealt).
    let best = null;
    for (const [i, id] of s.seats.entries()) {
      for (const c of this.secret.hands[id]) if (suitOf(c) === 'C' && (!best || rankOf(c) < rankOf(best.c))) best = { i, c };
    }
    s.leader = s.turn = best ? best.i : 0;
    s.firstTrick = true;
  }

  // ---------- actions ----------
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId;
    s.error = null;
    if (type === 'game:target' && (meta.isBoard || meta.isVip) && s.phase !== 'over') {
      if (TARGETS.includes(p.target)) { s.target = p.target; this.sync(); }
      return;
    }
    if (type === 'game:next' && (meta.isBoard || meta.isVip)) {
      if (s.phase === 'handover') { s.hand += 1; this.deal(); }
      else if (s.phase === 'over') this.onGameStart();
      return;
    }
    if (type === 'game:skip' && meta.isBoard && s.phase === 'play') {
      // Play the lowest legal card for whoever is stuck.
      const id = s.seats[s.turn];
      const legal = sortHand(legalPlays(this.secret.hands[id], s));
      if (legal.length) this.play(id, legal[0]);
      return;
    }
    if (!s.seats.includes(me)) return;
    if (type === 'game:pass' && s.phase === 'pass') this.pass(me, p.cards || []);
    else if (type === 'game:play' && s.phase === 'play') this.play(me, p.card);
    else return;
  }

  pass(me, cards) {
    const s = this.state, hand = this.secret.hands[me];
    if (s.passed.includes(me)) return;
    const picks = [...new Set(cards)];
    if (picks.length !== PASS_N || picks.some((c) => !hand.includes(c))) { this.fail(me, `Pick ${PASS_N} cards to pass.`); this.sync(); return; }
    this.secret.passes[me] = picks;
    s.passed.push(me);
    if (s.passed.length === this.n) {
      const off = passOffset(this.n, s.hand);
      const got = {};
      s.seats.forEach((id, i) => { got[s.seats[(i + off + this.n * 2) % this.n]] = this.secret.passes[id]; });
      for (const id of s.seats) {
        this.secret.hands[id] = this.secret.hands[id].filter((c) => !this.secret.passes[id].includes(c)).concat(got[id]);
      }
      // Each phone gets to see what it was passed.
      this.secret.passes = Object.fromEntries(s.seats.map((id) => [id, got[id]]));
      this.startPlay();
      this.log(`Cards passed ${passWord(this.n, s.hand)}`);
    }
    this.pushHands();
    this.sync();
  }

  play(me, c) {
    const s = this.state;
    if (s.seats[s.turn] !== me || s.trick.length >= this.n) return;
    const hand = this.secret.hands[me];
    if (!hand.includes(c)) return;
    if (!legalPlays(hand, s).includes(c)) {
      const why = !s.trick.length && suitOf(c) === 'H' ? "Hearts haven't been broken yet."
        : s.trick.length && suitOf(c) !== suitOf(s.trick[0].card) ? 'You have to follow suit.'
        : s.firstTrick ? (s.trick.length ? 'No points on the first trick.' : 'Lead the lowest club.') : "You can't play that.";
      this.fail(me, why); this.sync(); return;
    }
    this.secret.hands[me] = hand.filter((x) => x !== c);
    if (s.passed.length) { s.passed = []; this.secret.passes = {}; }   // stop showing what was passed once play starts
    s.trick.push({ id: me, card: c });
    s.played.push({ id: me, card: c, led: s.trick[0].card[0] });
    if (suitOf(c) === 'H' && !s.broken) { s.broken = true; this.log(`${this.nameOf(me)} broke hearts! 💔`); }
    if (s.trick.length < this.n) {
      s.turn = (s.turn + 1) % this.n;
    } else {
      // Leave the full trick on the table for a moment so everyone sees it.
      s.turn = -1;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.finishTrick(), 1600);
    }
    this.pushHands();
    this.sync();
  }

  finishTrick() {
    const s = this.state;
    const win = trickWinner(s.trick);
    const pts = s.trick.reduce((a, t) => a + points(t.card), 0);
    s.handPts[win] += pts;
    s.taken[win] += 1;
    s.lastTrick = { winner: win, cards: s.trick, pts };
    if (pts) this.log(`${this.nameOf(win)} took ${pts} point${pts === 1 ? '' : 's'}${s.trick.some((t) => t.card === QS) ? ' (the Queen of Spades! 👑)' : ''}`);
    s.trick = [];
    s.firstTrick = false;
    const wi = s.seats.indexOf(win);
    if (this.secret.hands[win].length) {
      s.leader = s.turn = wi;
      this.pushHands();
      this.sync();
      return;
    }
    this.scoreHand();
  }

  scoreHand() {
    const s = this.state;
    const total = Object.values(s.handPts).reduce((a, b) => a + b, 0);
    const all = this.secret.inPlay ?? 26;
    const shooter = all > 0 && total === all ? s.seats.find((id) => s.handPts[id] === all) : '';
    const add = {};
    for (const id of s.seats) add[id] = shooter ? (id === shooter ? 0 : 26) : s.handPts[id];
    s.moon = shooter || '';
    if (shooter) this.log(`🌙 ${this.nameOf(shooter)} shot the moon! Everyone else gets 26.`);
    for (const id of s.seats) s.scores[id] += add[id];
    s.history.push(add);
    const top = Math.max(...Object.values(s.scores));
    if (top >= s.target) {
      const low = Math.min(...Object.values(s.scores));
      s.winner = s.seats.filter((id) => s.scores[id] === low);
      s.phase = 'over';
    } else s.phase = 'handover';
    s.turn = -1;
    this.pushHands();
    this.sync();
  }
}
