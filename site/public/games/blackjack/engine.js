// Blackjack against the house, 1–7 players, for chips only. Runs on the host screen.
//
// Six-deck shoe. Everyone bets, gets two cards face up; the dealer has one up and one hidden.
// Hit, stand, double down on your first two cards, or split a pair (up to four hands; split aces
// get one card each). The dealer checks for blackjack, then draws to 17 and stands on all 17s.
// Blackjack pays 3 to 2. Run out of chips and the bank lends you more (it keeps track).
import { BaseGameEngine } from '../../js/engine-base.js';
import { handValue, isBlackjack, cardValue, newShoe } from './rules.js';

export const START = 1000;
export const MIN_BET = 10;
export const LOAN = 500;

export default class BlackjackEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | bet | play | dealer | done
      seats: [], chips: {}, loans: {}, bets: {}, ready: [], round: 0,
      hands: {}, dealer: [], turn: null, results: {}, log: [], error: null, shoeLeft: 0, shuffled: false,
    };
    this.secret = { shoe: [], hole: null };
    this.timer = null;
  }

  destroy() { clearTimeout(this.timer); }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    clearTimeout(this.timer);
    s.seats = this.players.slice(0, 7).map((p) => p.id);
    s.chips = Object.fromEntries(s.seats.map((id) => [id, START]));
    s.loans = {};
    s.round = 0;
    s.log = [];
    this.secret.shoe = newShoe();
    this.startBetting();
  }

  onPlayerJoin(id) {
    // Late arrivals take an empty seat at the next round.
    const s = this.state;
    if (!this.hasStarted || s.seats.includes(id) || s.seats.length >= 7) return;
    s.seats.push(id);
    s.chips[id] = START;
    this.sync();
  }

  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  log(t) { this.state.log.unshift(t); this.state.log.length = Math.min(this.state.log.length, 6); }
  draw() {
    if (!this.secret.shoe.length) { this.secret.shoe = newShoe(); this.state.shuffled = true; }
    return this.secret.shoe.pop();
  }

  startBetting() {
    const s = this.state;
    clearTimeout(this.timer);
    s.phase = 'bet';
    s.round += 1;
    s.ready = [];
    s.hands = {};
    s.dealer = [];
    s.results = {};
    s.turn = null;
    s.shuffled = false;
    if (this.secret.shoe.length < 75) { this.secret.shoe = newShoe(); s.shuffled = true; this.log('New shoe, freshly shuffled'); }
    s.shoeLeft = this.secret.shoe.length;
    // Keep last round's bet, as long as you can still cover it.
    for (const id of s.seats) {
      const last = s.bets[id] || MIN_BET * 2;
      s.bets[id] = s.chips[id] >= MIN_BET ? Math.min(last, s.chips[id]) : 0;
    }
    this.sync();
  }

  // ---------- actions ----------
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId;
    s.error = null;
    const boss = meta.isBoard || meta.isVip;
    if (type === 'game:next' && boss && s.phase === 'done') { this.startBetting(); return; }
    if (type === 'game:deal' && boss && s.phase === 'bet') { this.deal(); return; }
    if (type === 'game:skip' && meta.isBoard && s.phase === 'play' && s.turn) { this.move(s.turn.id, 'stand'); return; }
    if (!s.seats.includes(me)) return;
    if (s.phase === 'bet') {
      if (type === 'game:bet') {
        const amt = Math.round(Number(p.amount) || 0);
        s.bets[me] = Math.max(0, Math.min(amt, s.chips[me]));
        s.ready = s.ready.filter((x) => x !== me);
        this.sync();
      } else if (type === 'game:ready') {
        if ((s.bets[me] || 0) < MIN_BET) { s.error = { to: me, text: `The smallest bet is ${MIN_BET}.` }; this.sync(); return; }
        if (!s.ready.includes(me)) s.ready.push(me);
        if (s.seats.every((id) => s.ready.includes(id) || s.chips[id] < MIN_BET)) this.deal();
        else this.sync();
      } else if (type === 'game:sitout') {
        s.ready = s.ready.filter((x) => x !== me);
        s.bets[me] = 0;
        this.sync();
      } else if (type === 'game:loan' && s.chips[me] < MIN_BET) {
        s.chips[me] += LOAN;
        s.loans[me] = (s.loans[me] || 0) + LOAN;
        s.bets[me] = Math.min(MIN_BET * 2, s.chips[me]);
        this.log(`${this.nameOf(me)} borrowed ${LOAN} from the bank`);
        this.sync();
      }
      return;
    }
    if (type === 'game:move' && s.phase === 'play') this.move(me, p.move);
  }

  deal() {
    const s = this.state;
    const playing = s.seats.filter((id) => s.ready.includes(id) && s.bets[id] >= MIN_BET && s.chips[id] >= s.bets[id]);
    if (!playing.length) { this.sync(); return; }
    s.phase = 'play';
    s.hands = {};
    for (const id of playing) {
      s.chips[id] -= s.bets[id];
      s.hands[id] = [{ cards: [], bet: s.bets[id], done: false, doubled: false, fromSplit: false }];
    }
    for (let k = 0; k < 2; k++) {
      for (const id of playing) s.hands[id][0].cards.push(this.draw());
      if (k === 0) s.dealer = [this.draw()];
      else this.secret.hole = this.draw();
    }
    s.dealer.push(null);   // the hidden card
    for (const id of playing) if (isBlackjack(s.hands[id][0].cards)) s.hands[id][0].done = true;
    // The dealer peeks: with an ace or a ten showing, a dealer blackjack ends the round right away.
    if (cardValue(s.dealer[0]) >= 10 && isBlackjack([s.dealer[0], this.secret.hole])) {
      s.dealer[1] = this.secret.hole;
      this.log('Dealer has blackjack');
      this.settle();
      return;
    }
    this.advance();
  }

  /** Point the turn at the next hand that still needs to act, or go to the dealer. */
  advance() {
    const s = this.state;
    for (const id of s.seats) {
      const hs = s.hands[id];
      if (!hs) continue;
      const i = hs.findIndex((h) => !h.done);
      if (i >= 0) { s.turn = { id, i }; this.sync(); return; }
    }
    s.turn = null;
    this.dealerPlay();
  }

  move(id, move) {
    const s = this.state;
    if (!s.turn || s.turn.id !== id) return;
    const hs = s.hands[id], h = hs[s.turn.i];
    const two = h.cards.length === 2;
    if (move === 'hit') {
      h.cards.push(this.draw());
      if (handValue(h.cards).total >= 21) h.done = true;
    } else if (move === 'stand') {
      h.done = true;
    } else if (move === 'double') {
      if (!two || s.chips[id] < h.bet) { s.error = { to: id, text: two ? 'Not enough chips to double.' : 'You can only double on your first two cards.' }; this.sync(); return; }
      s.chips[id] -= h.bet;
      h.bet *= 2;
      h.doubled = true;
      h.cards.push(this.draw());
      h.done = true;
    } else if (move === 'split') {
      if (!two || cardValue(h.cards[0]) !== cardValue(h.cards[1]) || hs.length >= 4 || s.chips[id] < h.bet) {
        s.error = { to: id, text: s.chips[id] < h.bet ? 'Not enough chips to split.' : 'You can only split a pair.' }; this.sync(); return;
      }
      s.chips[id] -= h.bet;
      const aces = h.cards[0].endsWith('14') && h.cards[1].endsWith('14');
      const second = { cards: [h.cards.pop(), this.draw()], bet: h.bet, done: false, doubled: false, fromSplit: true };
      h.cards.push(this.draw());
      h.fromSplit = true;
      hs.splice(s.turn.i + 1, 0, second);
      if (aces) { h.done = true; second.done = true; }   // split aces get one card each
      for (const x of [h, second]) if (handValue(x.cards).total === 21) x.done = true;
    } else return;
    this.advance();
  }

  dealerPlay() {
    const s = this.state;
    s.phase = 'dealer';
    s.dealer[1] = this.secret.hole;
    const live = Object.values(s.hands).flat().some((h) => handValue(h.cards).total <= 21 && !(isBlackjack(h.cards) && !h.fromSplit));
    this.sync();
    const step = () => {
      const v = handValue(s.dealer);
      if (live && v.total < 17) {
        s.dealer.push(this.draw());
        this.sync();
        this.timer = setTimeout(step, 900);
      } else this.timer = setTimeout(() => this.settle(), 700);
    };
    clearTimeout(this.timer);
    this.timer = setTimeout(step, 900);
  }

  settle() {
    const s = this.state;
    clearTimeout(this.timer);
    if (s.dealer[1] === null) s.dealer[1] = this.secret.hole;
    const d = handValue(s.dealer).total, dBJ = isBlackjack(s.dealer);
    const results = {};
    for (const [id, hs] of Object.entries(s.hands)) {
      let net = 0;
      results[id] = hs.map((h) => {
        const v = handValue(h.cards).total, bj = isBlackjack(h.cards) && !h.fromSplit;
        let res, pay;
        if (v > 21) { res = 'bust'; pay = 0; }
        else if (bj && !dBJ) { res = 'blackjack'; pay = h.bet + Math.floor(h.bet * 1.5); }
        else if (dBJ) { res = bj ? 'push' : 'lose'; pay = bj ? h.bet : 0; }
        else if (d > 21 || v > d) { res = 'win'; pay = h.bet * 2; }
        else if (v === d) { res = 'push'; pay = h.bet; }
        else { res = 'lose'; pay = 0; }
        s.chips[id] += pay;
        net += pay - h.bet;
        return { res, net: pay - h.bet };
      });
      if (net > 0) this.log(`${this.nameOf(id)} won ${net}`);
    }
    s.results = results;
    s.phase = 'done';
    s.turn = null;
    s.shoeLeft = this.secret.shoe.length;
    this.sync();
  }
}
