// Qwirkle. Runs on the host screen. 2-4 players take turns laying tiles or swapping them.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { newBag, HAND, toMap, evaluate, allMoves } from './rules.js';

export default class QwirkleEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], turn: 0, cells: [], scores: {}, last: null, bagLeft: 0, handCounts: {}, moveN: 0, passes: 0, winner: [], qwirkles: {} };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 4);
    this.secret.bag = shuffle(newBag());
    this.secret.hands = {};
    for (const id of s.seats) this.secret.hands[id] = this.secret.bag.splice(0, HAND);
    // Whoever holds the biggest matching group starts (the real rule), ties go to the first seat.
    const best = (h) => Math.max(...[0, 1, 2, 3, 4, 5].flatMap((k) => [new Set(h.filter((t) => Math.floor(t / 6) === k)).size, new Set(h.filter((t) => t % 6 === k)).size]));
    let start = 0;
    s.seats.forEach((id, i) => { if (best(this.secret.hands[id]) > best(this.secret.hands[s.seats[start]])) start = i; });
    Object.assign(s, { phase: 'play', turn: start, cells: [], scores: Object.fromEntries(s.seats.map((id) => [id, 0])), last: null, moveN: 0, passes: 0, winner: [], qwirkles: {} });
    this.sync();
  }

  get current() { return this.state.seats[this.state.turn]; }

  sync() {
    const s = this.state;
    for (const id of s.seats) this.setPrivate(id, { hand: this.secret.hands?.[id] || [] });
    s.handCounts = Object.fromEntries(s.seats.map((id) => [id, (this.secret.hands?.[id] || []).length]));
    s.bagLeft = this.secret.bag?.length || 0;
    s.current = s.phase === 'play' ? this.current : '';
    super.sync();
  }

  next() {
    const s = this.state;
    s.turn = (s.turn + 1) % s.seats.length;
    s.moveN += 1;
  }

  finish() {
    const s = this.state;
    s.phase = 'over';
    const top = Math.max(...s.seats.map((id) => s.scores[id]));
    s.winner = s.seats.filter((id) => s.scores[id] === top);
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    if (type === 'game:play-again') {
      if (s.phase === 'over' && (meta.isBoard || meta.isVip)) this.onGameStart();
      return;
    }
    if (s.phase !== 'play' || me !== this.current) return;
    const hand = this.secret.hands[me];
    if (type === 'game:place') {
      const list = Array.isArray(p.place) ? p.place : [];
      const idx = list.map((q) => Number(q.i));
      if (!list.length || new Set(idx).size !== idx.length || idx.some((i) => !(i >= 0 && i < hand.length))) return;
      const place = list.map((q) => ({ x: Math.round(q.x), y: Math.round(q.y), t: hand[Number(q.i)] }));
      const ev = evaluate(toMap(s.cells), place);
      if (!ev.ok) return;
      for (const q of place) s.cells.push([q.x, q.y, q.t]);
      this.secret.hands[me] = hand.filter((_, i) => !idx.includes(i));
      this.secret.hands[me].push(...this.secret.bag.splice(0, idx.length));
      let score = ev.score;
      const out = !this.secret.hands[me].length;
      if (out) score += 6;
      s.scores[me] += score;
      if (ev.qwirkles) s.qwirkles[me] = (s.qwirkles[me] || 0) + ev.qwirkles;
      s.last = { by: me, cells: place.map((q) => [q.x, q.y]), score, qwirkles: ev.qwirkles, out, n: s.moveN };
      s.passes = 0;
      if (out) { this.finish(); this.sync(); return; }
      this.next();
    } else if (type === 'game:swap') {
      const idx = [...new Set((p.idx || []).map(Number))].filter((i) => i >= 0 && i < hand.length);
      if (!idx.length || idx.length > this.secret.bag.length) return;
      const back = idx.map((i) => hand[i]);
      this.secret.hands[me] = hand.filter((_, i) => !idx.includes(i));
      this.secret.hands[me].push(...this.secret.bag.splice(0, idx.length));
      this.secret.bag = shuffle([...this.secret.bag, ...back]);
      s.last = { by: me, swapped: idx.length, n: s.moveN };
      s.passes = 0;
      this.next();
    } else if (type === 'game:pass') {
      // Only when nothing fits and the bag is empty.
      if (this.secret.bag.length || allMoves(toMap(s.cells), hand, 50).length) return;
      s.last = { by: me, passed: true, n: s.moveN };
      s.passes += 1;
      if (s.passes >= s.seats.length) { this.finish(); this.sync(); return; }
      this.next();
    } else return;
    this.sync();
  }

  onPlayerLeave(id) {
    const s = this.state;
    if (s.phase !== 'play') return;
    const i = s.seats.indexOf(id);
    if (i < 0) return;
    this.secret.bag.push(...(this.secret.hands[id] || []));
    delete this.secret.hands[id];
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    if (s.seats.length < 2) this.finish();
    this.sync();
  }
}
