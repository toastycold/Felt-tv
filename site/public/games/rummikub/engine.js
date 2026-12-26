// Rummikub. Play tiles from your rack onto the table, rearranging the table however you like, as
// long as every group is valid when you finish. Your first play has to be 30+ points from your own
// tiles. Can't (or won't) play? Draw a tile. First to empty their rack wins the round.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { TILES, groupInfo, rackValue } from './rules.js';

const sameGroup = (a, b) => a.length === b.length && a.every((t) => b.includes(t));
export default class RummikubEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], turn: 0, table: [], melded: {}, rackCounts: {}, poolLeft: 0, scores: {}, roundPts: {}, rounds: 1, round: 0, first: 0, passes: 0, last: null, moveN: 0, winner: [], outBy: '' };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 4);
    Object.assign(s, { phase: 'setup', scores: Object.fromEntries(s.seats.map((id) => [id, 0])), round: 0, first: 0, winner: [] });
    this.sync();
  }
  newRound() {
    const s = this.state;
    this.secret.pool = shuffle(TILES.map((_, i) => i));
    this.secret.racks = {};
    for (const id of s.seats) this.secret.racks[id] = this.secret.pool.splice(0, 14);
    Object.assign(s, { phase: 'play', round: s.round + 1, table: [], melded: {}, roundPts: {}, passes: 0, last: null, outBy: '', turn: s.first % s.seats.length });
    s.first += 1; s.moveN += 1;
  }
  get current() { return this.state.seats[this.state.turn]; }
  sync() {
    const s = this.state;
    if (this.secret.racks) {
      for (const id of s.seats) this.setPrivate(id, { rack: this.secret.racks[id] || [] });
      s.rackCounts = Object.fromEntries(s.seats.map((id) => [id, (this.secret.racks[id] || []).length]));
      s.poolLeft = this.secret.pool.length;
    }
    s.current = s.phase === 'play' ? this.current : '';
    super.sync();
  }
  endRound(out) {
    const s = this.state;
    s.outBy = out || '';
    let pot = 0;
    const vals = Object.fromEntries(s.seats.map((id) => [id, rackValue(this.secret.racks[id])]));
    const low = Math.min(...Object.values(vals));
    const winner = out || s.seats.find((id) => vals[id] === low);
    for (const id of s.seats) if (id !== winner) { s.roundPts[id] = -(vals[id] - (out ? 0 : low)); pot -= s.roundPts[id]; }
    s.roundPts[winner] = pot;
    for (const id of s.seats) s.scores[id] += s.roundPts[id];
    s.revealRacks = Object.fromEntries(s.seats.map((id) => [id, [...this.secret.racks[id]]]));
    s.moveN += 1;
    if (s.round >= s.rounds) { const top = Math.max(...s.seats.map((id) => s.scores[id])); s.winner = s.seats.filter((id) => s.scores[id] === top); s.phase = 'over'; }
    else s.phase = 'roundover';
  }
  nextTurn() { const s = this.state; s.turn = (s.turn + 1) % s.seats.length; s.moveN += 1; }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') { if (s.phase === 'setup' && boss && [1, 3, 5].includes(p.rounds)) { s.rounds = p.rounds; this.sync(); } return; }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) this.onGameStart(); return; }
    if (s.phase !== 'play' || me !== this.current) return;
    const rack = this.secret.racks[me];
    if (type === 'game:draw') {
      if (this.secret.pool.length) { rack.push(this.secret.pool.pop()); s.passes = 0; s.last = { by: me, kind: 'draw', n: s.moveN }; }
      else {
        s.passes += 1; s.last = { by: me, kind: 'pass', n: s.moveN };
        if (s.passes >= s.seats.length) { this.endRound(''); return this.sync(); }
      }
      this.nextTurn();
    } else if (type === 'game:play') {
      const table = (p.table || []).map((g) => (g || []).map(Number)).filter((g) => g.length);
      const all = table.flat();
      if (new Set(all).size !== all.length) return;
      const old = s.table.flat();
      if (!old.every((t) => all.includes(t))) return;
      const added = all.filter((t) => !old.includes(t));
      if (!added.length || !added.every((t) => rack.includes(t))) return;
      if (!table.every((g) => groupInfo(g).ok)) return;
      if (!s.melded[me]) {
        // First play: the table stays as it was, and the new groups use only your tiles, 30+ points.
        if (!s.table.every((g) => table.some((h) => sameGroup(g, h)))) return;
        const fresh = table.filter((g) => !s.table.some((h) => sameGroup(g, h)));
        if (!fresh.every((g) => g.every((t) => added.includes(t)))) return;
        if (fresh.reduce((a, g) => a + groupInfo(g).value, 0) < 30) return;
        s.melded[me] = true;
      }
      s.table = table.map((g) => groupInfo(g).order);
      this.secret.racks[me] = rack.filter((t) => !added.includes(t));
      s.passes = 0;
      s.last = { by: me, kind: 'play', tiles: added, n: s.moveN };
      if (!this.secret.racks[me].length) { this.endRound(me); return this.sync(); }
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
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; }
    this.sync();
  }
}
