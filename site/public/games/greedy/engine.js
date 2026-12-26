// Greedy (Farkle). Turn-based push-your-luck with six dice. Roll, set aside scoring dice, then roll the
// rest or bank. Roll nothing that scores and you Farkle: the turn's points are gone. Use all six and you
// get "hot dice": roll all six again. First to the target (10,000) and everyone else gets one last turn.
import { BaseGameEngine } from '../../js/engine-base.js';
import { scoreSet, canScore } from './rules.js';

export default class GreedyEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', target: 10000, entry: 0, seats: [], totals: {}, turn: 0, dice: [], kept: [], turnPts: 0, left: 6, rolled: false, farkle: false, last: null, moveN: 0, rollN: 0, endsAt: null, winner: [] };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id);
    Object.assign(s, { phase: 'setup', totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [], endsAt: null });
    this.sync();
  }
  begin() {
    const s = this.state;
    Object.assign(s, { phase: 'play', totals: Object.fromEntries(s.seats.map((id) => [id, 0])), turn: 0, winner: [], endsAt: null, last: null, final: false });
    this.freshTurn();
  }
  freshTurn() { Object.assign(this.state, { dice: [], kept: [], turnPts: 0, left: 6, rolled: false, farkle: false }); this.state.moveN += 1; }
  get current() { return this.state.seats[this.state.turn]; }
  sync() { this.state.current = this.state.phase === 'play' ? this.current : ''; super.sync(); }

  nextPlayer() {
    const s = this.state;
    s.turn = (s.turn + 1) % s.seats.length;
    // Last turns: once someone reaches the target, everyone else gets one more turn.
    if (s.endsAt != null && s.turn === s.endsAt) {
      s.phase = 'over';
      const hi = Math.max(...s.seats.map((id) => s.totals[id]));
      s.winner = s.seats.filter((id) => s.totals[id] === hi);
      s.moveN += 1;
      return;
    }
    this.freshTurn();
  }

  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') {
      if (s.phase !== 'setup' || !boss) return;
      if ([2500, 5000, 10000].includes(p.target)) s.target = p.target;
      if ([0, 500].includes(p.entry)) s.entry = p.entry;
      return this.sync();
    }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.begin(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) { s.phase = 'setup'; this.sync(); } return; }
    if (s.phase !== 'play' || me !== this.current || s.farkle) return;
    if (type === 'game:roll') {
      // Roll the dice still in play. Before rolling again you have to set aside at least one scoring die.
      if (s.rolled) {
        const pick = this.takePick(p.keep);
        if (pick == null) return;
        if (!s.left) s.left = 6;   // hot dice: all six again
      }
      s.dice = Array.from({ length: s.left }, () => 1 + Math.floor(Math.random() * 6));
      s.rolled = true; s.rollN = (s.rollN || 0) + 1; s.moveN += 1;
      s.last = { by: me, kind: 'roll', dice: s.dice, n: s.moveN };
      if (!canScore(s.dice)) {
        s.farkle = true;
        s.last = { by: me, kind: 'farkle', lost: s.turnPts, dice: s.dice, n: s.moveN };
        const n = s.moveN;
        setTimeout(() => { if (this.state.farkle && this.state.moveN === n) { this.nextPlayer(); this.sync(); } }, 2400);
      }
    } else if (type === 'game:bank') {
      if (!s.rolled) return;
      const pick = this.takePick(p.keep);
      if (pick == null) return;
      // Getting on the board can need a big first turn.
      if (s.totals[me] === 0 && s.turnPts < s.entry) { s.last = { by: me, kind: 'short', pts: s.turnPts, n: s.moveN }; this.nextPlayer(); return this.sync(); }
      s.totals[me] += s.turnPts;
      s.last = { by: me, kind: 'bank', pts: s.turnPts, n: s.moveN };
      if (s.endsAt == null && s.totals[me] >= s.target) { s.endsAt = s.turn; s.last.reached = true; }
      this.nextPlayer();
    } else return;
    this.sync();
  }

  /** Set aside the chosen dice (indexes into the roll). They all have to count. Returns points or null. */
  takePick(keep) {
    const s = this.state;
    const idx = [...new Set((keep || []).map(Number))].filter((i) => i >= 0 && i < s.dice.length);
    if (!idx.length) return null;
    const vals = idx.map((i) => s.dice[i]);
    const pts = scoreSet(vals);
    if (!pts) return null;
    s.turnPts += pts;
    s.kept = [...s.kept, ...vals];
    s.left -= idx.length;
    s.dice = [];
    return pts;
  }

  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    const was = s.phase === 'play' && i === s.turn;
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.endsAt != null && s.endsAt > i) s.endsAt -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    if (!s.seats.length) s.phase = 'over';
    else if (was) this.freshTurn();
    this.sync();
  }
}
