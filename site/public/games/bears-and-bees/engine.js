// The Bears and the Bees. Runs on the host screen. 2-5 players, 3 rounds, lowest score wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { DECK, QUEEN, kindOf, toMap, check, plays, handPoints, handSize } from './rules.js';

export const ROUNDS = 3;

export default class BeesEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], turn: 0, round: 0, cells: [], totals: {}, roundPts: {}, played: false, bonus: false, passes: 0, last: null, moveN: 0, winner: [], deckLeft: 0, handCounts: {}, discardN: 0 };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 5);
    Object.assign(s, { round: 0, totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [] });
    this.newRound();
    this.sync();
  }

  newRound() {
    const s = this.state;
    const deck = shuffle(DECK.filter((c) => c.id !== QUEEN).map((c) => c.id));
    // The first card is a Honeycomb from the top of the deck, placed on top of the Queen.
    const firstAt = deck.findIndex((id) => kindOf(id) === 'comb');
    const first = deck.splice(firstAt, 1)[0];
    this.secret.deck = deck;
    this.secret.discard = [];
    this.secret.hands = {};
    const k = handSize(s.seats.length);
    for (const id of s.seats) this.secret.hands[id] = this.secret.deck.splice(0, k);
    Object.assign(s, {
      phase: 'play', round: s.round + 1, turn: s.round % s.seats.length, played: false, bonus: false, passes: 0, last: null, roundPts: {},
      cells: [[0, 0, QUEEN, 0], [0, -1, first, 0]],
    });
  }

  get current() { return this.state.seats[this.state.turn]; }
  hand(id) { return (this.secret.hands[id] ||= []); }

  sync() {
    const s = this.state;
    for (const id of s.seats) this.setPrivate(id, { hand: this.secret.hands?.[id] || [] });
    s.handCounts = Object.fromEntries(s.seats.map((id) => [id, (this.secret.hands?.[id] || []).length]));
    s.deckLeft = this.secret.deck?.length || 0;
    s.discardN = this.secret.discard?.length || 0;
    s.current = s.phase === 'play' ? this.current : '';
    super.sync();
  }

  draw(id, n = 1) {
    for (let k = 0; k < n; k++) {
      if (!this.secret.deck.length && this.secret.discard.length) this.secret.deck = shuffle(this.secret.discard.splice(0));
      const c = this.secret.deck.pop();
      if (c === undefined) return;
      this.hand(id).push(c);
    }
  }

  endTurn() {
    const s = this.state;
    s.played = false; s.bonus = false;
    s.turn = (s.turn + 1) % s.seats.length;
    s.moveN += 1;
  }

  endRound(out) {
    const s = this.state;
    s.roundPts = Object.fromEntries(s.seats.map((id) => [id, handPoints(this.hand(id))]));
    for (const id of s.seats) s.totals[id] += s.roundPts[id];
    s.roundOut = out || '';
    if (s.round >= ROUNDS) {
      s.phase = 'over';
      const low = Math.min(...s.seats.map((id) => s.totals[id]));
      s.winner = s.seats.filter((id) => s.totals[id] === low);
    } else s.phase = 'roundover';
    s.moveN += 1;
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const boss = meta.isBoard || meta.isVip;
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) this.onGameStart(); return; }
    if (s.phase !== 'play' || me !== this.current) return;
    const h = this.hand(me);
    const others = s.seats.filter((x) => x !== me);
    if (type === 'game:play') {
      if (s.played && !s.bonus) return;
      const i = Number(p.card), id = h[i];
      if (id === undefined) return;
      const q = Math.round(p.q), r = Math.round(p.r), rot = ((Math.round(p.rot) % 6) + 6) % 6;
      const c = check(toMap(s.cells), id, q, r, rot);
      if (!c.ok) return;
      const kind = kindOf(id);
      const target = others.includes(p.target) ? p.target : null;
      if ((kind === 'worker') && !target) return;
      if (kind === 'bear' && h.length > 1 && (!target || !(Number(p.give) >= 0 && Number(p.give) < h.length && Number(p.give) !== i))) return;
      const give = kind === 'bear' && h.length > 1 ? h[Number(p.give)] : undefined;
      this.secret.hands[me] = h.filter((_, j) => j !== i && !(give !== undefined && j === Number(p.give)));
      s.cells.push([q, r, id, rot]);
      s.last = { by: me, kind, cell: [q, r], touch: c.touch, n: s.moveN, target };
      if (kind === 'worker') this.draw(target, 1);
      if (kind === 'flower') for (const o of others) this.draw(o, others.length === 1 ? 2 : 1);
      if (kind === 'bear' && give !== undefined) this.hand(target).push(give);
      s.passes = 0;
      s.played = true;
      s.moveN += 1;
      if (!this.hand(me).length) { this.endRound(me); this.sync(); return; }
      s.bonus = c.touch >= 3 && kind !== 'bear';
      s.last.bonus = s.bonus;
      if (!s.bonus) this.endTurn();
    } else if (type === 'game:done') {
      if (!s.played) return;
      this.endTurn();
    } else if (type === 'game:draw') {
      if (s.played || !(s.deckLeft || s.discardN)) return;
      this.draw(me, 1);
      s.last = { by: me, kind: 'draw', n: s.moveN };
      s.passes = 0;
      this.endTurn();
    } else if (type === 'game:swap') {
      if (s.played || !(s.deckLeft || s.discardN)) return;
      const i = Number(p.card);
      if (h[i] === undefined) return;
      this.secret.discard.push(...h.splice(i, 1));
      this.draw(me, 2);
      s.last = { by: me, kind: 'swap', n: s.moveN };
      s.passes = 0;
      this.endTurn();
    } else if (type === 'game:pass') {
      // Only when the deck and discards are gone and nothing fits.
      if (s.played || this.secret.deck.length || this.secret.discard.length || plays(toMap(s.cells), h).length) return;
      s.last = { by: me, kind: 'pass', n: s.moveN };
      s.passes += 1;
      this.endTurn();
      if (s.passes >= s.seats.length) this.endRound('');
    } else return;
    this.sync();
  }

  onPlayerLeave(id) {
    const s = this.state;
    if (s.phase !== 'play') return;
    const i = s.seats.indexOf(id);
    if (i < 0) return;
    this.secret.deck.unshift(...this.hand(id));
    delete this.secret.hands[id];
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) { s.turn = 0; s.played = false; s.bonus = false; }
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; }
    this.sync();
  }
}
