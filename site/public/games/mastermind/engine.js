// Mastermind race. Everyone cracks the same hidden code at the same time on their own phone. The TV
// shows only everyone's black/white pegs until the round ends. Fewest guesses wins the round.
import { BaseGameEngine } from '../../js/engine-base.js';
import { score, makeCode } from './rules.js';

export default class MastermindEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', len: 4, colors: 6, dupes: true, max: 10, rounds: 3, round: 0, seats: [], boards: {}, done: {}, totals: {}, roundPts: {}, reveal: null, winner: [], moveN: 0, startedAt: 0 };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id);
    Object.assign(s, { phase: 'setup', round: 0, totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [] });
    this.sync();
  }
  newRound() {
    const s = this.state;
    this.secret.code = makeCode(s.len, s.colors, s.dupes);
    this.secret.guesses = Object.fromEntries(s.seats.map((id) => [id, []]));
    Object.assign(s, { phase: 'play', round: s.round + 1, boards: Object.fromEntries(s.seats.map((id) => [id, []])), done: {}, roundPts: {}, reveal: null, startedAt: Date.now() });
    s.moveN += 1;
  }
  sync() {
    const s = this.state;
    for (const id of s.seats) this.setPrivate(id, { guesses: this.secret.guesses?.[id] || [] });
    super.sync();
  }
  endRound() {
    const s = this.state;
    // Points = guesses used (lowest is best); not cracking it costs 2 more than the most guesses allowed.
    for (const id of s.seats) {
      const d = s.done[id];
      s.roundPts[id] = d?.solved ? d.n : s.max + 2;
      s.totals[id] += s.roundPts[id];
    }
    s.reveal = { code: this.secret.code, guesses: this.secret.guesses };
    s.moveN += 1;
    if (s.round >= s.rounds) {
      s.phase = 'over';
      const low = Math.min(...s.seats.map((id) => s.totals[id]));
      s.winner = s.seats.filter((id) => s.totals[id] === low);
    } else s.phase = 'roundover';
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') {
      if (s.phase !== 'setup' || !boss) return;
      if ([4, 5].includes(p.len)) s.len = p.len;
      if ([6, 8].includes(p.colors)) s.colors = p.colors;
      if (typeof p.dupes === 'boolean') s.dupes = p.dupes;
      if ([1, 3, 5].includes(p.rounds)) s.rounds = p.rounds;
      return this.sync();
    }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:end-round') { if (s.phase === 'play' && boss) { this.endRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) { Object.assign(s, { phase: 'setup', round: 0, totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [] }); this.sync(); } return; }
    if (type !== 'game:guess' || s.phase !== 'play' || !s.seats.includes(me) || s.done[me]) return;
    const g = (p.guess || []).map(Number);
    if (g.length !== s.len || g.some((c) => !(c >= 0 && c < s.colors))) return;
    if (!s.dupes && new Set(g).size < g.length) return;
    const fb = score(this.secret.code, g);
    this.secret.guesses[me].push({ g, fb });
    s.boards[me].push(fb);
    s.moveN += 1;
    if (fb[0] === s.len) s.done[me] = { solved: true, n: s.boards[me].length, t: Date.now() - s.startedAt };
    else if (s.boards[me].length >= s.max) s.done[me] = { solved: false, n: s.max, t: Date.now() - s.startedAt };
    if (s.seats.every((id) => s.done[id])) this.endRound();
    this.sync();
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    s.seats.splice(i, 1);
    if (s.phase === 'play' && s.seats.length && s.seats.every((x) => s.done[x])) this.endRound();
    this.sync();
  }
}
