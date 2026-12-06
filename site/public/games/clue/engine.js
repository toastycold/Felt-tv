// Clue rules (2–6 players). Runs on the host screen.
//
// One suspect, one weapon and one room go in the envelope; the rest are dealt (cards that don't
// divide evenly go face up for everyone). On your turn: roll and walk toward a room, or take a
// secret passage, or (if someone's suggestion pulled you into a room) stay and suggest there.
// Entering a room lets you suggest who did it, with what, in that room. Going around the table,
// the first player who holds one of those cards secretly shows you one. You may accuse at any
// point in your turn: right and you win, wrong and you're out (you still show cards).
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { SUSPECTS, WEAPONS, ROOMS, PASSAGES, KIND, NAME, startSteps, stepsFrom, walkToward } from './cards.js';

const roll1 = () => 1 + Math.floor(Math.random() * 6);

export default class ClueEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | play | over
      seats: [], as: {}, turn: 0,
      step: 'move',     // move | walk | suggest | show | after
      dice: null, rollN: 0, reach: {},       // reach: rooms you can get to this roll { room: steps }
      pos: {},          // suspect -> position ({ room } or { hall, near })
      weapons: {},      // weapon -> room
      pulled: {},       // player id -> true if a suggestion moved them into a room since their last turn
      out: [], faceUp: [], counts: {},
      suggestion: null, // { by, suspect, weapon, room, asked: [ids who couldn't], shower, k }
      history: [],      // past suggestions: { by, suspect, weapon, room, shower }
      winner: '', answer: null, accusation: null, log: [], error: null,
    };
    this.secret = { envelope: null, hands: {}, shown: {} };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    const ps = this.players.slice(0, 6);
    // Suspects go out in the classic order; Miss Scarlett moves first.
    s.seats = ps.map((p) => p.id);
    s.as = Object.fromEntries(ps.map((p, i) => [p.id, SUSPECTS[i].id]));
    const pick = (list) => list[Math.floor(Math.random() * list.length)].id;
    this.secret.envelope = { suspect: pick(SUSPECTS), weapon: pick(WEAPONS), room: pick(ROOMS) };
    const env = Object.values(this.secret.envelope);
    const rest = shuffle([...SUSPECTS, ...WEAPONS, ...ROOMS].map((x) => x.id).filter((id) => !env.includes(id)));
    const n = s.seats.length, each = Math.floor(rest.length / n);
    s.faceUp = rest.slice(each * n);
    this.secret.hands = Object.fromEntries(s.seats.map((id, i) => [id, rest.slice(i * each, (i + 1) * each)]));
    this.secret.shown = Object.fromEntries(s.seats.map((id) => [id, []]));
    s.pos = Object.fromEntries(SUSPECTS.map((x) => [x.id, { hall: startSteps(x.id), near: null, start: true }]));
    const rooms = shuffle(ROOMS.map((r) => r.id));
    s.weapons = Object.fromEntries(WEAPONS.map((w, i) => [w.id, rooms[i]]));
    Object.assign(s, { phase: 'play', turn: 0, step: 'move', dice: null, rollN: 0, reach: {}, pulled: {}, out: [], suggestion: null, history: [], winner: '', answer: null, accusation: null, log: [], error: null });
    this.log('The envelope is sealed. Who did it?');
    this.pushPrivate();
    this.sync();
  }

  // ---------- helpers ----------
  get current() { return this.state.seats[this.state.turn]; }
  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  log(t) { this.state.log.unshift(t); this.state.log.length = Math.min(this.state.log.length, 6); }
  fail(id, text) { this.state.error = { to: id, text }; }
  roomOf(id) { return this.state.pos[this.state.as[id]]?.room || null; }
  pushPrivate() {
    const s = this.state;
    for (const id of s.seats) {
      this.setPrivate(id, { hand: this.secret.hands[id], shown: this.secret.shown[id], ...(s.suggestion?.shower === id && !s.suggestion.card ? { mustShow: this.canShow(id) } : {}) });
      s.counts[id] = this.secret.hands[id].length;
    }
  }
  canShow(id) {
    const g = this.state.suggestion;
    return g ? this.secret.hands[id].filter((c) => c === g.suspect || c === g.weapon || c === g.room) : [];
  }

  // ---------- actions ----------
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId;
    s.error = null;
    if (type === 'game:again' && (meta.isBoard || meta.isVip) && s.phase === 'over') { this.onGameStart(); return; }
    if (s.phase !== 'play') return;
    if (type === 'game:skip' && meta.isBoard) { this.skip(); this.done(); return; }
    if (type === 'game:show') { this.show(me, p.card); this.done(); return; }
    if (me !== this.current || s.out.includes(me)) return;
    switch (type) {
      case 'game:roll': this.roll(me); break;
      case 'game:passage': this.passage(me); break;
      case 'game:stay': this.stay(me); break;
      case 'game:walk': this.walk(me, p.room); break;
      case 'game:suggest': this.suggest(me, p.suspect, p.weapon); break;
      case 'game:no-suggest': if (s.step === 'suggest') s.step = 'after'; break;
      case 'game:accuse': this.accuse(me, p); break;
      case 'game:end': this.endTurn(me); break;
      default: return;
    }
    this.done();
  }
  done() { this.pushPrivate(); this.sync(); }

  roll(me) {
    const s = this.state;
    if (s.step !== 'move') return;
    s.dice = [roll1(), roll1()];
    s.rollN += 1;
    const total = s.dice[0] + s.dice[1];
    const pos = s.pos[s.as[me]];
    s.reach = stepsFrom(pos);
    s.step = 'walk';
    s.pulled[me] = false;
    this.log(`${this.nameOf(me)} rolled ${total}`);
  }

  walk(me, room) {
    const s = this.state;
    if (s.step !== 'walk' || !(room in s.reach)) return;
    const total = s.dice[0] + s.dice[1];
    const pos = s.pos[s.as[me]];
    if (s.reach[room] <= total) {
      s.pos[s.as[me]] = { room };
      this.log(`${this.nameOf(me)} walked into the ${NAME[room]}`);
      s.step = 'suggest';
    } else {
      s.pos[s.as[me]] = walkToward(pos, room, total);
      this.log(`${this.nameOf(me)} is heading for the ${NAME[room]} (${s.reach[room] - total} more steps)`);
      s.step = 'after';
    }
    s.reach = {};
  }

  passage(me) {
    const s = this.state, here = this.roomOf(me);
    if (s.step !== 'move' || !PASSAGES[here]) return;
    s.pos[s.as[me]] = { room: PASSAGES[here] };
    s.pulled[me] = false;
    this.log(`${this.nameOf(me)} took the secret passage to the ${NAME[PASSAGES[here]]}`);
    s.step = 'suggest';
  }

  stay(me) {
    const s = this.state;
    if (s.step !== 'move' || !s.pulled[me] || !this.roomOf(me)) return;
    s.pulled[me] = false;
    s.step = 'suggest';
  }

  suggest(me, suspect, weapon) {
    const s = this.state, room = this.roomOf(me);
    if (s.step !== 'suggest' || !room || KIND[suspect] !== 'suspect' || KIND[weapon] !== 'weapon') return;
    // Bring the suspect and the weapon into the room.
    s.pos[suspect] = { room };
    s.weapons[weapon] = room;
    const pulledId = s.seats.find((id) => s.as[id] === suspect);
    if (pulledId && pulledId !== me) s.pulled[pulledId] = true;
    s.suggestion = { by: me, suspect, weapon, room, asked: [], shower: null, card: null, k: (s.suggestion?.k || 0) + 1 };
    this.log(`${this.nameOf(me)} suggests ${NAME[suspect]} with the ${NAME[weapon]} in the ${NAME[room]}`);
    this.nextAsk(me);
  }

  /** Go around the table from the suggester to find the first player who can show a card. */
  nextAsk(me) {
    const s = this.state, g = s.suggestion, n = s.seats.length;
    for (let k = 1; k < n; k++) {
      const id = s.seats[(s.seats.indexOf(me) + k) % n];
      if (g.asked.includes(id)) continue;
      if (this.canShow(id).length) { g.shower = id; s.step = 'show'; return; }
      g.asked.push(id);
    }
    g.shower = '';
    this.log('Nobody could show a card! 😮');
    s.history.unshift({ by: me, suspect: g.suspect, weapon: g.weapon, room: g.room, shower: '' });
    s.step = 'after';
  }

  show(me, card) {
    const s = this.state, g = s.suggestion;
    if (s.step !== 'show' || !g || g.shower !== me || !this.canShow(me).includes(card)) return;
    g.card = true;   // public: a card was shown (not which one)
    this.secret.shown[g.by].push({ card, from: me });
    this.log(`${this.nameOf(me)} showed ${this.nameOf(g.by)} a card`);
    s.history.unshift({ by: g.by, suspect: g.suspect, weapon: g.weapon, room: g.room, shower: me });
    s.history.length = Math.min(s.history.length, 30);
    s.step = 'after';
  }

  accuse(me, { suspect, weapon, room }) {
    const s = this.state;
    if (s.step === 'show' || KIND[suspect] !== 'suspect' || KIND[weapon] !== 'weapon' || KIND[room] !== 'room') return;
    const e = this.secret.envelope;
    s.accusation = { by: me, suspect, weapon, room, right: e.suspect === suspect && e.weapon === weapon && e.room === room };
    if (s.accusation.right) {
      s.winner = me; s.answer = { ...e }; s.phase = 'over';
      this.log(`${this.nameOf(me)} solved it! 🔎`);
      return;
    }
    s.out.push(me);
    this.log(`${this.nameOf(me)} accused ${NAME[suspect]} with the ${NAME[weapon]} in the ${NAME[room]}, and was wrong. They're out.`);
    if (s.seats.every((id) => s.out.includes(id))) {
      s.answer = { ...e }; s.phase = 'over'; s.winner = '';
      this.log('Everyone guessed wrong. The culprit got away!');
      return;
    }
    this.nextTurn();
  }

  endTurn(me) {
    const s = this.state;
    if (s.step !== 'after' && s.step !== 'suggest') return;
    this.nextTurn();
  }

  nextTurn() {
    const s = this.state, n = s.seats.length;
    for (let k = 1; k <= n; k++) {
      const t = (s.turn + k) % n;
      if (!s.out.includes(s.seats[t])) { s.turn = t; break; }
    }
    Object.assign(s, { step: 'move', dice: null, reach: {} });
    if (s.suggestion) s.suggestion = { ...s.suggestion, old: true };
  }

  skip() {
    const s = this.state;
    if (s.step === 'show') {
      // Show the first matching card for whoever is stuck.
      const g = s.suggestion;
      this.show(g.shower, this.canShow(g.shower)[0]);
      return;
    }
    this.log(`${this.nameOf(this.current)} was skipped`);
    this.nextTurn();
  }
}
