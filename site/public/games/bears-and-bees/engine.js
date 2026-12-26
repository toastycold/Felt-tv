// The Bears and the Bees. Runs on the host screen. 2-5 players, 3 rounds, lowest score wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { DECK, QUEEN, kindOf, toMap, check, plays, handPoints, handSize, adjacent } from './rules.js';

export const ROUNDS = 3;
// Options from the rulebook: a quick one-round game, and the three advanced rules.
export const OPTS = {
  addBonus: { name: 'Added Bonuses', text: 'Each side touched past 3 earns another bonus play. Touch all 6 to go out.' },
  addSting: { name: 'Added Stings', text: 'Worker Bees and Flowers make others draw one more card for each side past 2.' },
  connected: { name: 'Connected Play', text: 'Play a second card each turn if it touches your first one (not on your first turn).' },
};

export default class BeesEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', rounds: 3, opts: { addBonus: false, addSting: false, connected: false }, bonusN: 0, connAvail: false, firstCell: null, hadTurn: {}, seats: [], turn: 0, round: 0, cells: [], totals: {}, roundPts: {}, played: false, bonus: false, passes: 0, last: null, moveN: 0, winner: [], deckLeft: 0, handCounts: {}, discardN: 0 };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 5);
    Object.assign(s, { phase: 'setup', round: 0, totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [] });
    this.sync();
  }

  begin() {
    const s = this.state;
    Object.assign(s, { round: 0, totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [] });
    this.newRound();
  }

  newRound() {
    const s = this.state;
    const deck = shuffle(DECK.filter((c) => c.id !== QUEEN).map((c) => c.id));
    this.secret.deck = deck;
    this.secret.discard = [];
    this.secret.hands = {};
    const k = handSize(s.seats.length);
    for (const id of s.seats) this.secret.hands[id] = this.secret.deck.splice(0, k);
    // The first card comes off the top of the draw pile: specials go to the discard pile until a Honeycomb
    // turns up, and it goes on top of the Queen.
    let first = this.secret.deck.pop();
    while (kindOf(first) !== 'comb') { this.secret.discard.push(first); first = this.secret.deck.pop(); }
    Object.assign(s, {
      phase: 'play', round: s.round + 1, turn: s.round % s.seats.length, played: false, bonus: false, bonusN: 0, connAvail: false, firstCell: null, hadTurn: {}, passes: 0, last: null, roundPts: {},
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
    s.hadTurn[this.current] = true;
    s.played = false; s.bonus = false; s.bonusN = 0; s.connAvail = false; s.firstCell = null;
    s.turn = (s.turn + 1) % s.seats.length;
    s.moveN += 1;
  }

  endRound(out) {
    const s = this.state;
    s.roundPts = Object.fromEntries(s.seats.map((id) => [id, handPoints(this.hand(id))]));
    for (const id of s.seats) s.totals[id] += s.roundPts[id];
    s.roundOut = out || '';
    if (s.round >= (s.rounds || ROUNDS)) {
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
    if (type === 'game:set') {
      if (s.phase !== 'setup' || !boss) return;
      if (p.rounds === 1 || p.rounds === 3) s.rounds = p.rounds;
      if (p.opt in OPTS) s.opts = { ...s.opts, [p.opt]: !s.opts[p.opt] };
      this.sync(); return;
    }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.begin(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) this.onGameStart(); return; }
    if (s.phase !== 'play' || me !== this.current) return;
    const h = this.hand(me);
    const others = s.seats.filter((x) => x !== me);
    if (type === 'game:play') {
      const i = Number(p.card), id = h[i];
      if (id === undefined) return;
      const q = Math.round(p.q), r = Math.round(p.r), rot = ((Math.round(p.rot) % 6) + 6) % 6;
      // Which play is this: the turn's first card, the Connected Play (touching the first), or a bonus play.
      let use = '';
      if (!s.played) use = 'first';
      else if (s.connAvail && s.firstCell && adjacent([q, r], s.firstCell)) use = 'conn';
      else if ((s.bonusN || 0) > 0) use = 'bonus';
      else return;
      const c = check(toMap(s.cells), id, q, r, rot);
      if (!c.ok) return;
      const kind = kindOf(id);
      const target = others.includes(p.target) ? p.target : null;
      if ((kind === 'worker') && !target) return;
      if (kind === 'bear' && h.length > 1 && (!target || !(Number(p.give) >= 0 && Number(p.give) < h.length && Number(p.give) !== i))) return;
      const give = kind === 'bear' && h.length > 1 ? h[Number(p.give)] : undefined;
      this.secret.hands[me] = h.filter((_, j) => j !== i && !(give !== undefined && j === Number(p.give)));
      s.cells.push([q, r, id, rot]);
      // Stings: Added Stings makes each side past 2 cost one more card.
      const extra = s.opts?.addSting ? Math.max(0, c.touch - 2) : 0;
      const drawN = kind === 'worker' ? 1 + extra : kind === 'flower' ? (others.length === 1 ? 2 : 1) + extra : 0;
      s.last = { by: me, kind, cell: [q, r], touch: c.touch, n: s.moveN, target, drawN, conn: use === 'conn' };
      if (kind === 'worker') this.draw(target, drawN);
      if (kind === 'flower') for (const o of others) this.draw(o, drawN);
      if (kind === 'bear' && give !== undefined) this.hand(target).push(give);
      s.passes = 0;
      s.moveN += 1;
      if (use === 'first') { s.played = true; s.firstCell = [q, r]; s.connAvail = !!s.opts?.connected && !!s.hadTurn[me]; }
      else if (use === 'conn') s.connAvail = false;
      else { s.bonusN -= 1; s.connAvail = false; }   // the Connected Play has to come before any bonus play
      // Bonus plays: touching 3 or more earns one (Added Bonuses: one more for each side past 3). Never for a Bear.
      const earned = kind === 'bear' || c.touch < 3 ? 0 : s.opts?.addBonus ? c.touch - 2 : 1;
      s.bonusN = (s.bonusN || 0) + earned;
      s.last.earned = earned;
      // Added Bonuses: all 6 sides connected (not a Bear) means you throw your hand away and go out.
      if (s.opts?.addBonus && c.touch >= 6 && kind !== 'bear') { this.secret.discard.push(...this.hand(me)); this.secret.hands[me] = []; s.last.six = true; }
      if (!this.hand(me).length) { this.endRound(me); this.sync(); return; }
      s.bonus = s.bonusN > 0 || s.connAvail;
      s.last.bonus = s.bonusN > 0;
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
