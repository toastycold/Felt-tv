// Monopoly Deal rules. Runs on the host screen.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { COLORS, COLOR_KEYS, setSize, NO_BUILDINGS, buildDeck, cardName } from './cards.js';

export const PLAYS = 3, HAND_MAX = 7, SETS_TO_WIN = 3;

export const isComplete = (set) => set.cards.length >= setSize(set.color);
/** Rent one set charges: by how many cards it has, plus a house (+3) and hotel (+4) on a full set. */
export function rentOf(set) {
  const n = Math.min(set.cards.length, setSize(set.color));
  if (!n) return 0;
  let r = COLORS[set.color].rent[n - 1];
  if (isComplete(set)) r += (set.house ? 3 : 0) + (set.hotel ? 4 : 0);
  return r;
}
/** Cards a player could hand over as payment (the any-color wild is worth nothing and can't be). */
export function payable(pl) {
  const out = [...pl.bank];
  for (const s of pl.sets) { out.push(...s.cards.filter((c) => !(c.type === 'wild' && c.colors === 'any'))); if (s.house) out.push(s.house); if (s.hotel) out.push(s.hotel); }
  return out;
}
export const worth = (pl) => payable(pl).reduce((a, c) => a + c.value, 0);
export const bankTotal = (pl) => pl.bank.reduce((a, c) => a + c.value, 0);
export function fullColors(pl) { return new Set(pl.sets.filter(isComplete).map((s) => s.color)); }
/** Where a property card sits on a player's table, and whether that set is full. */
export function findOnTable(pl, cardId) {
  for (const s of pl.sets) { const c = s.cards.find((x) => x.id === cardId); if (c) return { set: s, card: c }; }
  return null;
}
export const canBePlayedAsColor = (card, color) => COLORS[color] && (card.type === 'property' ? card.color === color : card.colors === 'any' || card.colors.includes(color));

const ATTACKS = new Set(['dealbreaker', 'slydeal', 'forcedeal', 'debt', 'birthday', 'rent']);

export default class MonopolyDealEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',      // lobby | play | discard | over
      seats: [], turn: 0, plays: 0,
      players: {},         // id -> { bank: [], sets: [{ id, color, cards, house, hotel }], hand: count }
      pending: null,       // an action waiting on other players (payments, Just Say No)
      deck: 0, discardTop: null, winner: '', log: [], error: null,
    };
    this.secret = { deck: [], discard: [], hands: {} };
    this.setN = 0;
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    // Seats stay in join order. The first game starts with a random player; every new game
    // after that starts with the next player around the table.
    s.seats = this.players.slice(0, 5).map((p) => p.id);
    this.first = this.first == null ? Math.floor(Math.random() * s.seats.length) : (this.first + 1) % s.seats.length;
    this.secret = { deck: shuffle(buildDeck()), discard: [], hands: {} };
    s.players = {};
    for (const id of s.seats) {
      s.players[id] = { bank: [], sets: [], hand: 0 };
      this.secret.hands[id] = [];
      this.draw(id, 5);
    }
    Object.assign(s, { phase: 'play', turn: this.first, plays: 0, pending: null, discardTop: null, winner: '', log: [], error: null });
    this.log(`${this.nameOf(s.seats[this.first])} goes first`);
    this.startTurn();
    this.sync();
  }

  // ---------- helpers ----------
  get current() { return this.state.seats[this.state.turn]; }
  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  log(t) { this.state.log.unshift(t); this.state.log.length = Math.min(this.state.log.length, 8); }
  fail(id, text) { this.state.error = { to: id, text }; }
  hand(id) { return this.secret.hands[id] || []; }

  draw(id, n) {
    const hand = this.hand(id);
    for (let i = 0; i < n; i++) {
      if (!this.secret.deck.length) {
        if (!this.secret.discard.length) break;
        this.secret.deck = shuffle(this.secret.discard); this.secret.discard = [];
        this.log('The discard pile was shuffled into a new deck');
      }
      hand.push(this.secret.deck.pop());
    }
  }

  toDiscard(card) { this.secret.discard.push(card); this.state.discardTop = card; }

  takeFromHand(id, cardId) {
    const hand = this.hand(id);
    const i = hand.findIndex((c) => c.id === cardId);
    return i < 0 ? null : hand.splice(i, 1)[0];
  }

  /** Put a property on a player's table: into an unfinished set of that color, or a new set. */
  addProperty(pl, card, color) {
    if (card.type === 'wild') card.color = color;
    let set = pl.sets.find((x) => x.color === color && !isComplete(x));
    if (!set) { set = { id: `s${this.setN++}`, color, cards: [], house: null, hotel: null }; pl.sets.push(set); }
    set.cards.push(card);
  }

  /** Take one card off a player's table (property, house or hotel). */
  removeFromTable(pl, cardId) {
    for (const set of pl.sets) {
      if (set.house?.id === cardId) { const c = set.house; set.house = null; if (set.hotel) { pl.bank.push(set.hotel); set.hotel = null; } return c; }
      if (set.hotel?.id === cardId) { const c = set.hotel; set.hotel = null; return c; }
      const i = set.cards.findIndex((c) => c.id === cardId);
      if (i >= 0) {
        const [c] = set.cards.splice(i, 1);
        this.tidy(pl);
        return c;
      }
    }
    const b = pl.bank.findIndex((c) => c.id === cardId);
    return b >= 0 ? pl.bank.splice(b, 1)[0] : null;
  }

  /** Broken sets lose their buildings (they go to the bank as money); empty sets vanish; leftover cards regroup. */
  tidy(pl) {
    for (const set of pl.sets) if (!isComplete(set) && (set.house || set.hotel)) {
      if (set.house) pl.bank.push(set.house); if (set.hotel) pl.bank.push(set.hotel);
      set.house = null; set.hotel = null;
    }
    pl.sets = pl.sets.filter((x) => x.cards.length);
    // Merge unfinished sets of the same color.
    for (const color of COLOR_KEYS) {
      const open = pl.sets.filter((x) => x.color === color && !isComplete(x));
      while (open.length > 1) {
        const a = open[0], b = open.pop();
        while (b.cards.length && !isComplete(a)) a.cards.push(b.cards.shift());
        if (!b.cards.length) pl.sets = pl.sets.filter((x) => x !== b);
        if (isComplete(a)) open.shift();
      }
    }
  }

  checkWin() {
    const s = this.state;
    for (const id of s.seats) if (fullColors(s.players[id]).size >= SETS_TO_WIN) {
      s.winner = id; s.phase = 'over'; s.pending = null;
      this.log(`${this.nameOf(id)} has ${SETS_TO_WIN} full sets and wins!`);
      return true;
    }
    return false;
  }

  publish() {
    const s = this.state;
    for (const id of s.seats) { s.players[id].hand = this.hand(id).length; this.setPrivate(id, { hand: this.hand(id) }); }
    s.deck = this.secret.deck.length;
  }

  sync() { this.publish(); super.sync(); }

  // ---------- turns ----------
  startTurn() {
    const s = this.state;
    const id = this.current;
    this.draw(id, this.hand(id).length ? 2 : 5);
    Object.assign(s, { phase: 'play', plays: 0, pending: null });
  }

  endTurn() {
    const s = this.state;
    if (this.hand(this.current).length > HAND_MAX) { s.phase = 'discard'; return; }
    s.turn = (s.turn + 1) % s.seats.length;
    this.startTurn();
  }

  used(n = 1) {
    this.state.plays += n;
    if (this.state.plays >= PLAYS && !this.state.pending && this.state.phase === 'play') this.endTurn();
  }

  // ---------- actions ----------
  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    s.error = null;
    if (type === 'game:play-again') { if (s.phase === 'over' && (meta.isBoard || meta.isVip)) this.onGameStart(); return; }
    if (type === 'game:skip' && meta.isBoard) { this.skip(); this.sync(); return; }
    if (s.phase === 'over' || s.phase === 'lobby' || !s.players[me]) return;

    if (s.pending) {
      if (type === 'game:respond') this.respond(me, p);
      else if (type === 'game:pay') this.pay(me, p.cards || []);
      else return;
      this.finishPending();
      this.sync();
      return;
    }
    if (me !== this.current) return;
    const pl = s.players[me];
    if (s.phase === 'discard') {
      if (type !== 'game:discard') return;
      const extra = this.hand(me).length - HAND_MAX;
      const ids = [...new Set(p.cards || [])];
      if (ids.length !== extra || ids.some((x) => !this.hand(me).some((c) => c.id === x))) { this.fail(me, `Discard exactly ${extra} card${extra === 1 ? '' : 's'}.`); this.sync(); return; }
      ids.forEach((x) => this.toDiscard(this.takeFromHand(me, x)));
      this.log(`${this.nameOf(me)} discarded ${extra} card${extra === 1 ? '' : 's'}`);
      s.phase = 'play'; s.turn = (s.turn + 1) % s.seats.length; this.startTurn();
      this.sync();
      return;
    }
    if (s.phase !== 'play') return;
    switch (type) {
      case 'game:end-turn': this.endTurn(); break;
      case 'game:move-wild': this.moveWild(me, pl, p); break;
      case 'game:bank': this.bank(me, pl, p.cardId); break;
      case 'game:property': this.playProperty(me, pl, p); break;
      case 'game:action': this.playAction(me, pl, p); break;
      default: return;
    }
    this.checkWin();
    this.sync();
  }

  bank(me, pl, cardId) {
    const s = this.state;
    if (s.plays >= PLAYS) return;
    const c = this.hand(me).find((x) => x.id === cardId);
    if (!c) return;
    if (c.type === 'property' || c.type === 'wild') { this.fail(me, 'Properties go on the table, not in the bank.'); return; }
    this.takeFromHand(me, cardId); pl.bank.push(c);
    this.log(`${this.nameOf(me)} banked ${c.type === 'money' ? `$${c.value}M` : `${cardName(c)} as $${c.value}M`}`);
    this.used();
  }

  playProperty(me, pl, { cardId, color }) {
    const s = this.state;
    if (s.plays >= PLAYS) return;
    const c = this.hand(me).find((x) => x.id === cardId);
    if (!c || (c.type !== 'property' && c.type !== 'wild')) return;
    const col = c.type === 'property' ? c.color : color;
    if (!canBePlayedAsColor(c, col)) { this.fail(me, 'Pick a color this card can be.'); return; }
    this.takeFromHand(me, cardId); this.addProperty(pl, c, col);
    this.log(`${this.nameOf(me)} played ${c.type === 'property' ? c.name : `a wild as ${COLORS[col].name}`}`);
    if (!this.checkWin()) this.used();
  }

  /** Recolor a wild already on your table (free, your turn only). */
  moveWild(me, pl, { cardId, color }) {
    const f = findOnTable(pl, cardId);
    if (!f || f.card.type !== 'wild' || !canBePlayedAsColor(f.card, color) || f.card.color === color) return;
    this.removeFromTable(pl, cardId);
    this.addProperty(pl, f.card, color);
    this.tidy(pl);
    this.log(`${this.nameOf(me)} moved a wild to ${COLORS[color].name}`);
  }

  playAction(me, pl, p) {
    const s = this.state;
    const c = this.hand(me).find((x) => x.id === p.cardId);
    if (!c || (c.type !== 'action' && c.type !== 'rent')) return;
    const left = PLAYS - s.plays;
    if (left < 1) return;
    const others = s.seats.filter((x) => x !== me);
    const target = others.includes(p.target) ? p.target : null;
    const tp = target ? s.players[target] : null;
    const name = this.nameOf(me);

    if (c.type === 'rent') {
      const color = p.color;
      if (!(c.colors === 'any' ? COLORS[color] : c.colors.includes(color))) return;
      const sets = pl.sets.filter((x) => x.color === color);
      if (!sets.length) { this.fail(me, `You need ${COLORS[color].name} properties to charge that rent.`); return; }
      if (c.colors === 'any' && !target) { this.fail(me, 'Pick who pays.'); return; }
      const doubles = [...new Set(p.doubles || [])].filter((x) => this.hand(me).some((h) => h.id === x && h.action === 'double'));
      if (doubles.length + 1 > left) { this.fail(me, 'Not enough plays left for that many Double the Rents.'); return; }
      let amount = Math.max(...sets.map(rentOf)) * 2 ** doubles.length;
      this.toDiscard(this.takeFromHand(me, c.id));
      doubles.forEach((x) => this.toDiscard(this.takeFromHand(me, x)));
      s.plays += 1 + doubles.length;
      this.log(`${name} charged ${c.colors === 'any' ? this.nameOf(target) : 'everyone'} $${amount}M rent for ${COLORS[color].name}${doubles.length ? ` (doubled${doubles.length > 1 ? ' twice' : ''})` : ''}`);
      this.attack({ kind: 'pay', actor: me, amount, label: `${COLORS[color].name} rent`, card: c }, c.colors === 'any' ? [target] : others);
      return;
    }

    switch (c.action) {
      case 'passgo':
        this.toDiscard(this.takeFromHand(me, c.id)); this.draw(me, 2);
        this.log(`${name} played Pass Go and drew 2`); this.used(); return;
      case 'house': case 'hotel': {
        const set = pl.sets.find((x) => x.id === p.setId);
        if (!set || !isComplete(set) || NO_BUILDINGS.has(set.color)) { this.fail(me, 'Put it on a full set (not railroads or utilities).'); return; }
        if (c.action === 'house' && set.house) { this.fail(me, 'That set already has a house.'); return; }
        if (c.action === 'hotel' && (!set.house || set.hotel)) { this.fail(me, 'A hotel needs a set with a house (and no hotel yet).'); return; }
        set[c.action] = this.takeFromHand(me, c.id);
        this.log(`${name} built a ${c.action} on ${COLORS[set.color].name}`); this.used(); return;
      }
      case 'birthday':
        this.toDiscard(this.takeFromHand(me, c.id)); s.plays += 1;
        this.log(`${name}: It's my birthday! Everyone pays $2M`);
        this.attack({ kind: 'pay', actor: me, amount: 2, label: 'a birthday present', card: c }, others); return;
      case 'debt':
        if (!target) { this.fail(me, 'Pick who pays.'); return; }
        this.toDiscard(this.takeFromHand(me, c.id)); s.plays += 1;
        this.log(`${name} sent the Debt Collector to ${this.nameOf(target)} ($5M)`);
        this.attack({ kind: 'pay', actor: me, amount: 5, label: 'a debt', card: c }, [target]); return;
      case 'slydeal': {
        const f = tp && findOnTable(tp, p.takeId);
        if (!f || isComplete(f.set)) { this.fail(me, 'Pick a property that isn\'t part of a full set.'); return; }
        this.toDiscard(this.takeFromHand(me, c.id)); s.plays += 1;
        this.log(`${name} played Sly Deal on ${this.nameOf(target)}'s ${cardName(f.card)}`);
        this.attack({ kind: 'sly', actor: me, takeId: p.takeId, card: c }, [target]); return;
      }
      case 'forcedeal': {
        const f = tp && findOnTable(tp, p.takeId), mine = findOnTable(pl, p.giveId);
        if (!f || isComplete(f.set) || !mine || isComplete(mine.set)) { this.fail(me, 'Pick one of theirs and one of yours, neither from a full set.'); return; }
        this.toDiscard(this.takeFromHand(me, c.id)); s.plays += 1;
        this.log(`${name} played Forced Deal: their ${cardName(f.card)} for ${cardName(mine.card)}`);
        this.attack({ kind: 'force', actor: me, takeId: p.takeId, giveId: p.giveId, card: c }, [target]); return;
      }
      case 'dealbreaker': {
        const set = tp?.sets.find((x) => x.id === p.setId);
        if (!set || !isComplete(set)) { this.fail(me, 'Pick a full set to take.'); return; }
        this.toDiscard(this.takeFromHand(me, c.id)); s.plays += 1;
        this.log(`${name} played Deal Breaker on ${this.nameOf(target)}'s ${COLORS[set.color].name} set`);
        this.attack({ kind: 'breaker', actor: me, setId: p.setId, card: c }, [target]); return;
      }
      default:
        this.fail(me, c.action === 'justsayno' ? 'Save Just Say No for when someone plays against you, or bank it.' : 'Play Double the Rent together with a rent card.');
    }
  }

  // ---------- actions against other players ----------
  hasJsn(id) { return this.hand(id).some((c) => c.action === 'justsayno'); }

  attack(pending, targets) {
    const s = this.state;
    pending.targets = {};
    s.pending = pending;
    for (const t of targets) { pending.targets[t] = { stage: 'respond', said: 0 }; this.advanceTarget(t); }
    this.finishPending();
  }

  /** Move one target along: wait for Just Say No if they hold one, otherwise go ahead. */
  advanceTarget(t) {
    const pd = this.state.pending, st = pd.targets[t];
    if (st.stage === 'respond' && !this.hasJsn(t)) this.goAhead(t);
    else if (st.stage === 'counter' && !this.hasJsn(pd.actor)) { st.stage = 'done'; st.blocked = true; }
  }

  goAhead(t) {
    const s = this.state, pd = s.pending, st = pd.targets[t];
    if (pd.kind === 'pay') {
      const tp = s.players[t];
      if (worth(tp) <= pd.amount) { this.transfer(t, pd.actor, payable(tp).map((c) => c.id), pd.amount); st.stage = 'done'; }
      else st.stage = 'pay';
      return;
    }
    const tp = s.players[t], ap = s.players[pd.actor];
    if (pd.kind === 'sly') {
      const c = this.removeFromTable(tp, pd.takeId);
      if (c) { this.addProperty(ap, c, c.color); this.tidy(ap); this.log(`${this.nameOf(pd.actor)} took ${cardName(c)}`); }
    } else if (pd.kind === 'force') {
      const a = this.removeFromTable(tp, pd.takeId), b = this.removeFromTable(ap, pd.giveId);
      if (a) this.addProperty(ap, a, a.color);
      if (b) this.addProperty(tp, b, b.color);
      this.tidy(ap); this.tidy(tp);
      this.log(`${this.nameOf(pd.actor)} swapped with ${this.nameOf(t)}`);
    } else if (pd.kind === 'breaker') {
      const i = tp.sets.findIndex((x) => x.id === pd.setId);
      if (i >= 0) { const [set] = tp.sets.splice(i, 1); ap.sets.push(set); this.log(`${this.nameOf(pd.actor)} took the whole ${COLORS[set.color].name} set!`); }
    }
    st.stage = 'done';
  }

  respond(me, { jsn, for: forId }) {
    const pd = this.state.pending;
    // The target answering the action.
    if (pd.targets[me]?.stage === 'respond') {
      const st = pd.targets[me];
      if (jsn) {
        const card = this.hand(me).find((c) => c.action === 'justsayno');
        if (!card) return;
        this.toDiscard(this.takeFromHand(me, card.id)); st.said += 1;
        this.log(`${this.nameOf(me)} said Just Say No!`);
        st.stage = 'counter';
        this.advanceTarget(me);
      } else this.goAhead(me);
      return;
    }
    // The player who played the action answering a Just Say No.
    if (me === pd.actor && pd.targets[forId]?.stage === 'counter') {
      const st = pd.targets[forId];
      if (jsn) {
        const card = this.hand(me).find((c) => c.action === 'justsayno');
        if (!card) return;
        this.toDiscard(this.takeFromHand(me, card.id));
        this.log(`${this.nameOf(me)} said Just Say No right back!`);
        st.stage = 'respond';
        this.advanceTarget(forId);
      } else { st.stage = 'done'; st.blocked = true; this.log(`${this.nameOf(forId)} blocked it`); }
    }
  }

  pay(me, ids) {
    const s = this.state, pd = s.pending, st = pd.targets[me];
    if (!st || st.stage !== 'pay') return;
    const can = payable(s.players[me]);
    const pick = [...new Set(ids)].map((x) => can.find((c) => c.id === x)).filter(Boolean);
    const sum = pick.reduce((a, c) => a + c.value, 0);
    if (sum < pd.amount && pick.length < can.length) { this.fail(me, `That's $${sum}M. You owe $${pd.amount}M.`); return; }
    this.transfer(me, pd.actor, pick.map((c) => c.id), pd.amount);
    st.stage = 'done';
  }

  /** Hand cards over: money to the receiver's bank, properties to their table. */
  transfer(from, to, ids, owed) {
    const s = this.state, fp = s.players[from], tp = s.players[to];
    const got = [];
    for (const id of ids) {
      const c = this.removeFromTable(fp, id);
      if (!c) continue;
      got.push(c);
      if (c.type === 'property' || c.type === 'wild') this.addProperty(tp, c, c.color);
      else tp.bank.push(c);
    }
    this.tidy(fp); this.tidy(tp);
    const total = got.reduce((a, c) => a + c.value, 0);
    this.log(got.length ? `${this.nameOf(from)} paid ${this.nameOf(to)} $${total}M${total < owed ? ' (all they had)' : ''}` : `${this.nameOf(from)} had nothing to pay`);
  }

  /** When every target is done, the turn carries on. */
  finishPending() {
    const s = this.state, pd = s.pending;
    if (!pd || Object.values(pd.targets).some((t) => t.stage !== 'done')) return;
    s.pending = null;
    if (this.checkWin()) return;
    if (s.plays >= PLAYS && s.phase === 'play') this.endTurn();
  }

  /** The TV unsticks the game: anyone still deciding accepts and pays the cheapest way; otherwise the turn ends. */
  skip() {
    const s = this.state;
    if (s.phase === 'over' || s.phase === 'lobby') return;
    if (s.pending) {
      const pd = s.pending;
      for (const [t, st] of Object.entries(pd.targets)) {
        if (st.stage === 'counter') { st.stage = 'done'; st.blocked = true; continue; }
        if (st.stage === 'respond') this.goAhead(t);
        if (st.stage === 'pay') {
          const cards = [...payable(s.players[t])].sort((a, b) => a.value - b.value);
          const pick = []; let sum = 0;
          for (const c of cards.reverse()) { if (sum >= pd.amount) break; pick.push(c.id); sum += c.value; }
          this.transfer(t, pd.actor, pick, pd.amount); st.stage = 'done';
        }
      }
      this.log('The TV moved things along');
      this.finishPending();
      return;
    }
    const id = this.current;
    while (this.hand(id).length > HAND_MAX) this.toDiscard(this.hand(id).pop());
    this.log(`${this.nameOf(id)}'s turn was skipped`);
    s.phase = 'play'; s.turn = (s.turn + 1) % s.seats.length; this.startTurn();
  }

  onPlayerLeave() { this.sync(); }
}

export { ATTACKS };
