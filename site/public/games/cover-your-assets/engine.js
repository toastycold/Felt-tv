// Cover Your Assets. Runs on the host screen. 2-6 players, rounds until someone has a million.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { newDeck, pairType, fits, handSize, stackValue, setValue, canBeStolen, GOAL } from './rules.js';

export default class CyaEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', goal: 'million', seats: [], turn: 0, round: 0, stacks: {}, discard: [], totals: {}, roundScores: {}, last: null, challenge: null, moveN: 0, winner: [], deckLeft: 0, handCounts: {} };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 6);
    Object.assign(s, { phase: 'setup', totals: Object.fromEntries(s.seats.map((id) => [id, 0])), round: 0, winner: [] });
    this.sync();
  }

  newRound() {
    const s = this.state;
    this.secret.deck = shuffle(newDeck());
    this.secret.hands = {};
    const k = handSize(s.seats.length);
    for (const id of s.seats) this.secret.hands[id] = this.secret.deck.splice(0, k);
    Object.assign(s, {
      phase: 'play', round: s.round + 1, turn: (s.round) % s.seats.length, stacks: Object.fromEntries(s.seats.map((id) => [id, []])),
      discard: [this.secret.deck.pop()], last: null, challenge: null, roundScores: {},
    });
  }

  get current() { return this.state.seats[this.state.turn]; }
  hand(id) { return (this.secret.hands[id] ||= []); }

  sync() {
    const s = this.state;
    for (const id of s.seats) this.setPrivate(id, { hand: this.secret.hands?.[id] || [] });
    s.handCounts = Object.fromEntries(s.seats.map((id) => [id, (this.secret.hands?.[id] || []).length]));
    s.deckLeft = this.secret.deck?.length || 0;
    s.current = s.phase === 'play' ? this.current : '';
    s.values = Object.fromEntries(s.seats.map((id) => [id, stackValue(s.stacks[id])]));
    super.sync();
  }

  refill(id) {
    const k = handSize(this.state.seats.length);
    const h = this.hand(id);
    while (h.length < k && this.secret.deck.length) h.push(this.secret.deck.pop());
  }

  endTurn() {
    const s = this.state;
    s.moveN += 1;
    if (!this.secret.deck.length && s.seats.every((id) => !this.hand(id).length)) return this.endRound();
    for (let k = 0; k < s.seats.length; k++) {
      s.turn = (s.turn + 1) % s.seats.length;
      if (this.hand(this.current).length) return;
    }
    this.endRound();
  }

  endRound() {
    const s = this.state;
    s.roundScores = Object.fromEntries(s.seats.map((id) => [id, stackValue(s.stacks[id])]));
    for (const id of s.seats) s.totals[id] += s.roundScores[id];
    const top = Math.max(...s.seats.map((id) => s.totals[id]));
    if (s.goal === 'round' || top >= GOAL) {
      s.phase = 'over';
      s.winner = s.seats.filter((id) => s.totals[id] === top);
    } else s.phase = 'roundover';
  }

  take(id, i) { return this.hand(id).splice(i, 1)[0]; }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const boss = meta.isBoard || meta.isVip;
    if (type === 'game:goal') { if (s.phase === 'setup' && boss && ['million', 'round'].includes(p.goal)) s.goal = p.goal; this.sync(); return; }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) { this.onGameStart(); } return; }

    // A steal in progress: only the player whose turn it is to answer can act.
    if (s.phase === 'challenge') {
      const ch = s.challenge;
      if (me !== ch.to) return;
      if (type === 'game:fight') {
        const i = Number(p.card), card = this.hand(me)[i];
        if (!card || !fits(card, ch.type)) return;
        this.take(me, i);
        ch.cards.push({ by: me, card });
        ch.to = me === ch.attacker ? ch.defender : ch.attacker;
        ch.n += 1;
      } else if (type === 'game:fold') {
        this.resolve(me === ch.attacker ? ch.defender : ch.attacker);
      } else return;
      this.sync();
      return;
    }

    if (s.phase !== 'play' || me !== this.current) return;
    const h = this.hand(me);
    if (type === 'game:pair') {
      const a = Number(p.a), b = Number(p.b);
      if (a === b || !h[a] || !h[b]) return;
      const t = pairType(h[a], h[b]);
      if (!t) return;
      const cards = [h[a], h[b]];
      this.secret.hands[me] = h.filter((_, i) => i !== a && i !== b);
      s.stacks[me].push({ type: t, cards });
      s.last = { kind: 'pair', by: me, type: t, n: s.moveN };
    } else if (type === 'game:match') {
      const a = Number(p.a), top = s.discard[s.discard.length - 1];
      const t = pairType(h[a], top);
      if (!h[a] || !t) return;
      const card = this.take(me, a);
      s.discard.pop();
      s.stacks[me].push({ type: t, cards: [card, top] });
      s.last = { kind: 'match', by: me, type: t, n: s.moveN };
    } else if (type === 'game:discard') {
      const a = Number(p.a);
      if (!h[a]) return;
      s.discard.push(this.take(me, a));
      s.last = { kind: 'discard', by: me, card: s.discard[s.discard.length - 1], n: s.moveN };
    } else if (type === 'game:steal') {
      const a = Number(p.a), target = p.target;
      if (!h[a] || target === me || !s.seats.includes(target) || !s.stacks[me].length || !canBeStolen(s.stacks, target)) return;
      const set = s.stacks[target][s.stacks[target].length - 1];
      if (!fits(h[a], set.type)) return;
      const card = this.take(me, a);
      s.challenge = { attacker: me, defender: target, type: set.type, cards: [{ by: me, card }], to: target, n: 1 };
      s.phase = 'challenge';
      s.last = { kind: 'steal', by: me, target, type: set.type, n: s.moveN };
      this.sync();
      return;
    } else return;
    this.refill(me);
    this.endTurn();
    this.sync();
  }

  /** The challenge is over: the last player to play a card takes the set and every card played for it. */
  resolve(winner) {
    const s = this.state;
    const ch = s.challenge;
    const set = s.stacks[ch.defender].pop();
    const won = { type: set.type, cards: [...set.cards, ...ch.cards.map((x) => x.card)] };
    s.stacks[winner].push(won);
    s.last = { kind: winner === ch.attacker ? 'stole' : 'defended', by: ch.attacker, target: ch.defender, winner, type: set.type, value: setValue(won), n: s.moveN };
    s.challenge = null;
    s.phase = 'play';
    this.refill(ch.attacker);
    this.refill(ch.defender);
    // The turn carries on from the attacker.
    s.turn = s.seats.indexOf(ch.attacker);
    this.endTurn();
  }

  onPlayerLeave(id) {
    const s = this.state;
    if (!['play', 'challenge'].includes(s.phase)) return;
    if (s.phase === 'challenge' && (s.challenge.attacker === id || s.challenge.defender === id)) {
      this.resolve(s.challenge.attacker === id ? s.challenge.defender : s.challenge.attacker);
    }
    const i = s.seats.indexOf(id);
    if (i < 0) return;
    this.secret.deck.unshift(...this.hand(id));
    delete this.secret.hands[id];
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; }
    this.sync();
  }
}
