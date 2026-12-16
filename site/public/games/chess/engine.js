// Chess for Felt (2 players; anyone else watches). Runs on the host screen.
import { BaseGameEngine } from '../../js/engine-base.js';
import { fromFen, toFen, legalMoves, makeMove, gameStatus, repKey, san, other } from './rules.js';
import { openingFor } from './openings.js';
import { lessonById, sanWords } from './lessons.js';

export const CLOCKS = {
  none: { label: 'No clock', ms: 0, inc: 0 },
  rapid: { label: '10 min', ms: 600000, inc: 0 },
  blitz: { label: '5 min', ms: 300000, inc: 0 },
  bullet: { label: '3 + 2', ms: 180000, inc: 2000 },
};

export default class ChessEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',        // lobby | setup | play | over
      w: '', b: '',          // player ids
      clock: 'none',
      lessonId: '',          // setup: '' = a normal game, else the opening to learn
      lesson: null,          // during a lesson: { id, ply, done, learner }
      error: null,
      fen: '', turn: 'w', moves: [], last: null, check: false, moveN: 0,
      time: null,            // { w: ms left, b: ms left, inc, at: ms left for the mover when the turn started, k }
      drawOffer: '',         // color offering a draw
      result: '', reason: '', wins: {}, games: 0,
    };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    if (!s.w || !this.players.some((p) => p.id === s.w)) {
      const two = this.players.slice(0, 2).map((p) => p.id);
      if (Math.random() < 0.5) two.reverse();
      [s.w, s.b] = two;
      s.wins = Object.fromEntries(two.map((id) => [id, 0]));
    }
    s.phase = 'setup';
    this.sync();
  }

  newGame() {
    const s = this.state;
    const lesson = lessonById(s.lessonId);
    if (lesson) {
      // The one who picked the lesson (the first player) plays the side it teaches.
      const learner = this.players[0]?.id;
      const other = [s.w, s.b].find((id) => id !== learner) || s.b;
      if (lesson.side === 'w') { s.w = learner; s.b = other; } else { s.b = learner; s.w = other; }
    }
    const c = lesson ? CLOCKS.none : CLOCKS[s.clock] || CLOCKS.none;
    this.pos = fromFen(lesson?.fen);   // some lessons start from a set-up position
    this.seen = { [repKey(this.pos)]: 1 };
    Object.assign(s, {
      phase: 'play', fen: toFen(this.pos), turn: this.pos.turn, moves: [], last: null, check: false, moveN: 0,
      time: c.ms ? { w: c.ms, b: c.ms, inc: c.inc, startedAt: Date.now() } : null,
      drawOffer: '', result: '', reason: '', opening: '', openingK: 0, error: null,
      lesson: lesson ? { id: lesson.id, ply: 0, done: false } : null,
    });
    this.armClock();
    this.sync();
  }

  name(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  colorOf(id) { return this.state.w === id ? 'w' : this.state.b === id ? 'b' : ''; }

  /** Chess clock: the side to move loses on time when theirs hits zero. */
  armClock() {
    clearTimeout(this.flagTimer);
    const s = this.state;
    if (s.phase !== 'play' || !s.time) return;
    const left = s.time[s.turn] - (Date.now() - s.time.startedAt);
    this.flagTimer = setTimeout(() => this.flag(), Math.max(0, left) + 50);
  }
  flag() {
    const s = this.state;
    if (s.phase !== 'play' || !s.time) return;
    const left = s.time[s.turn] - (Date.now() - s.time.startedAt);
    if (left > 0) { this.armClock(); return; }
    s.time[s.turn] = 0;
    this.finish(other(s.turn), 'time');
  }
  onResume() { this.armClock(); }

  finish(result, reason) {
    const s = this.state;
    clearTimeout(this.flagTimer);
    if (s.time && s.phase === 'play') {   // freeze both clocks where they are
      s.time[s.turn] = Math.max(0, s.time[s.turn] - (Date.now() - s.time.startedAt));
      s.time.startedAt = 0;
    }
    Object.assign(s, { phase: 'over', result, reason, drawOffer: '' });
    s.games += 1;
    if (result !== 'draw') s.wins[s[result]] = (s.wins[s[result]] || 0) + 1;
    this.sync();
  }

  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId;
    const boss = meta.isBoard || meta.isVip;
    const color = this.colorOf(me);

    if (type === 'game:clock' && s.phase === 'setup' && (boss || color) && CLOCKS[p?.clock]) { s.clock = p.clock; this.sync(); return; }
    if (type === 'game:lesson' && s.phase === 'setup' && (boss || color)) { s.lessonId = lessonById(p?.id) ? p.id : ''; this.sync(); return; }
    if (type === 'game:begin' && s.phase === 'setup' && (boss || color)) { this.newGame(); return; }
    s.error = null;
    if (type === 'game:again' && s.phase === 'over' && (boss || color)) {
      [s.w, s.b] = [s.b, s.w];          // swap colors every game
      s.phase = 'setup'; this.sync(); return;
    }
    if (s.phase !== 'play' || !color) return;

    if (type === 'game:resign') { this.finish(other(color), 'resign'); return; }
    if (type === 'game:draw') {
      if (s.drawOffer && s.drawOffer !== color) { this.finish('draw', 'agreed'); return; }
      s.drawOffer = color; this.sync(); return;
    }
    if (type === 'game:decline' && s.drawOffer && s.drawOffer !== color) { s.drawOffer = ''; this.sync(); return; }
    if (type !== 'game:move' || color !== s.turn) return;

    const pos = (this.pos ||= fromFen(s.fen));
    this.seen ||= {};
    const m = legalMoves(pos).find((x) => x.from === p.from && x.to === p.to && (!x.promo || x.promo === (p.promo || 'Q')));
    if (!m) return;
    const note = san(pos, m);
    // In a lesson, only the book move counts (until the lesson's moves run out).
    const lesson = s.lesson && !s.lesson.done ? lessonById(s.lesson.id) : null;
    if (lesson) {
      const want = lesson.moves[s.lesson.ply][0];
      if (note !== want) { s.error = { to: me, text: `In this lesson, play ${sanWords(want)}.` }; this.sync(); return; }
      s.lesson.ply += 1;
      if (s.lesson.ply >= lesson.moves.length) s.lesson.done = true;
    }
    this.pos = makeMove(pos, m);
    const key = repKey(this.pos);
    this.seen[key] = (this.seen[key] || 0) + 1;
    if (s.time) {
      const used = Date.now() - s.time.startedAt;
      s.time[color] = Math.max(0, s.time[color] - used) + s.time.inc;
      s.time.startedAt = Date.now();
    }
    s.moveN += 1;
    s.moves.push(note);
    s.last = { from: m.from, to: m.to, flag: m.flag || '', cap: m.cap || '', k: s.moveN, color };
    s.fen = toFen(this.pos);
    s.turn = this.pos.turn;
    // A named opening (or famous mate) reached by any move order: show its name.
    const named = openingFor(this.pos);
    if (named && named !== s.opening) { s.opening = named; s.openingK = s.moveN; }
    if (s.drawOffer === s.turn) s.drawOffer = '';   // moving instead of answering turns the offer down
    const st = gameStatus(this.pos, this.seen);
    s.check = !!st.check || (st.over && st.reason === 'checkmate');
    if (st.over) { this.finish(st.result, st.reason); return; }
    this.armClock();
    this.sync();
  }

  destroy() { clearTimeout(this.flagTimer); }
}
