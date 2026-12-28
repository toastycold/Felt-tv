// Phase 10. Turn-based: draw (deck, or the discard unless it's a Skip), lay down your phase once per
// hand (all of it at once), hit (add cards to laid-down groups) once your phase is down, then discard.
// A Skip discard makes someone lose their next turn. Family rule: once your phase is down you can also
// lay down new sets (3+) and runs (4+), and anyone whose phase is down can add to them. Go out to end the hand; whoever made their phase
// moves up. Cards left count against you. First to finish phase 10 wins (lowest score breaks ties).
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { DECK, PHASES, isSkip, validGroup, points } from './rules.js';

export default class Phase10Engine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], turn: 0, dealer: 0, hand: 0, phases: {}, scores: {}, made: {}, groups: [], discard: [], deckLeft: 0, drew: false, skipped: {}, handCounts: {}, roundPts: {}, last: null, moveN: 0, winner: [] };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 6);
    Object.assign(s, { phase: 'setup', phases: Object.fromEntries(s.seats.map((id) => [id, 0])), scores: Object.fromEntries(s.seats.map((id) => [id, 0])), dealer: 0, hand: 0, winner: [] });
    this.sync();
  }
  newHand() {
    const s = this.state;
    this.secret.deck = shuffle(DECK.map((_, i) => i));
    this.secret.hands = {};
    for (const id of s.seats) this.secret.hands[id] = this.secret.deck.splice(0, 10);
    Object.assign(s, { phase: 'play', hand: s.hand + 1, groups: [], made: {}, discard: [this.secret.deck.pop()], drew: false, skipped: {}, roundPts: {}, last: null, turn: (s.dealer + 1) % s.seats.length });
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
  nextTurn() {
    const s = this.state;
    s.drew = false;
    for (let k = 0; k < s.seats.length; k++) {
      s.turn = (s.turn + 1) % s.seats.length;
      const id = this.current;
      if (s.skipped[id]) { delete s.skipped[id]; s.last = { by: id, kind: 'skipped', n: s.moveN }; continue; }
      break;
    }
    s.moveN += 1;
  }
  endHand(out) {
    const s = this.state;
    for (const id of s.seats) {
      s.roundPts[id] = (this.secret.hands[id] || []).reduce((a, i) => a + points(i), 0);
      s.scores[id] += s.roundPts[id];
      if (s.made[id]) s.phases[id] += 1;
    }
    s.wentOut = out;
    s.moveN += 1;
    const done = s.seats.filter((id) => s.phases[id] >= 10);
    if (done.length) {
      const low = Math.min(...done.map((id) => s.scores[id]));
      s.winner = done.filter((id) => s.scores[id] === low);
      s.phase = 'over';
    } else s.phase = 'handover';
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.newHand(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'handover' && boss) { this.newHand(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) { this.onGameStart(); } return; }
    if (s.phase !== 'play' || me !== this.current) return;
    const hand = this.secret.hands[me];
    const take = (ids) => { const set = [...new Set(ids.map(Number))]; if (!set.every((i) => hand.includes(i))) return null; return set; };
    if (type === 'game:draw') {
      if (s.drew) return;
      if (p.from === 'discard') {
        const top = s.discard[s.discard.length - 1];
        if (top === undefined || isSkip(top)) return;
        hand.push(s.discard.pop());
        s.last = { by: me, kind: 'take', card: top, n: s.moveN };
      } else { const c = this.takeDeck(); if (c === undefined) return; hand.push(c); s.last = { by: me, kind: 'draw', n: s.moveN }; }
      s.drew = true; s.moveN += 1;
    } else if (type === 'game:laydown') {
      if (!s.drew || s.made[me]) return;
      const spec = PHASES[s.phases[me]];
      const groups = (p.groups || []).map((g) => take(g || []));
      if (groups.length !== spec.length || groups.some((g) => !g)) return;
      const all = groups.flat();
      if (new Set(all).size !== all.length) return;
      if (!groups.every((g, k) => validGroup(g, spec[k][0], spec[k][1]))) return;
      this.secret.hands[me] = hand.filter((i) => !all.includes(i));
      groups.forEach((g, k) => s.groups.push({ owner: me, t: spec[k][0], n: spec[k][1], cards: g }));
      s.made[me] = true;
      s.last = { by: me, kind: 'laydown', ph: s.phases[me], n: s.moveN }; s.moveN += 1;
      if (!this.secret.hands[me].length) { this.endHand(me); return this.sync(); }
    } else if (type === 'game:hit') {
      if (!s.drew || !s.made[me]) return;
      const g = s.groups[Number(p.group)], ids = take(p.cards || []);
      if (!g || !ids || !ids.length) return;
      if (!validGroup([...g.cards, ...ids], g.t, g.n)) return;
      g.cards.push(...ids);
      this.secret.hands[me] = hand.filter((i) => !ids.includes(i));
      s.last = { by: me, kind: 'hit', group: Number(p.group), n: s.moveN }; s.moveN += 1;
      if (!this.secret.hands[me].length) { this.endHand(me); return this.sync(); }
    } else if (type === 'game:meld') {
      // House rule: once your phase is down, you can also lay down new sets (3+) and runs (4+).
      if (!s.drew || !s.made[me]) return;
      const ids = take(p.cards || []);
      if (!ids) return;
      const kind = [['set', 3], ['run', 4]].find(([t, n]) => validGroup(ids, t, n));
      if (!kind) return;
      this.secret.hands[me] = hand.filter((i) => !ids.includes(i));
      s.groups.push({ owner: me, t: kind[0], n: kind[1], cards: ids });
      s.last = { by: me, kind: 'meld', n: s.moveN }; s.moveN += 1;
      if (!this.secret.hands[me].length) { this.endHand(me); return this.sync(); }
    } else if (type === 'game:discard') {
      if (!s.drew) return;
      const id = Number(p.card);
      if (!hand.includes(id)) return;
      let target = null;
      if (isSkip(id)) {
        const others = s.seats.filter((x) => x !== me && !s.skipped[x]);
        target = others.includes(p.target) ? p.target : others[0] || null;
        if (target) s.skipped[target] = true;
      }
      this.secret.hands[me] = hand.filter((i) => i !== id);
      s.discard.push(id);
      s.last = { by: me, kind: 'discard', card: id, target, n: s.moveN };
      if (!this.secret.hands[me].length) { this.endHand(me); return this.sync(); }
      this.nextTurn();
    } else return;
    this.sync();
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    s.drew = false;
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; }
    this.sync();
  }
}
