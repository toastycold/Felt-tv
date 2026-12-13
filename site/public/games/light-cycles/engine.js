// Light Cycles. The race itself runs on the TV (or your phone in solo) so it never lags;
// this engine keeps score: rounds, wins and colors.
import { BaseGameEngine } from '../../js/engine-base.js';

const INTRO_MS = 3200, RESULT_MS = 3000;

export default class CyclesEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | intro | play | result | over
      round: 0, startAt: 0, bestOf: 5, wins: {}, champ: '', result: null, colors: {}, riders: [],
    };
  }

  onGameStart() {
    super.onGameStart();
    this.color();
    this.newMatch();
    this.sync();
  }

  onPlayerJoin() { this.color(); }

  /** Everyone keeps the same color all game, in join order. */
  color() {
    const s = this.state;
    const used = new Set(Object.values(s.colors));
    for (const p of this.players) {
      if (s.colors[p.id] !== undefined) continue;
      let i = 0;
      while (used.has(i)) i++;
      s.colors[p.id] = i; used.add(i);
    }
  }

  need() { return Math.floor(this.state.bestOf / 2) + 1; }

  newMatch() {
    Object.assign(this.state, { wins: {}, champ: '', result: null, round: 0 });
    this.next();
  }

  next() {
    const s = this.state;
    s.round += 1;
    s.riders = this.players.map((p) => p.id).slice(0, 8);
    s.phase = 'intro';
    s.startAt = Date.now() + INTRO_MS;
    s.result = null;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'intro') { s.phase = 'play'; this.sync(); } }, INTRO_MS);
  }

  soloRun() { return this.players.every((p, i) => i === 0 || p.bot); }

  processAction(type, p, meta) {
    const s = this.state;
    const arena = meta.isBoard || (meta.playerId === 'me' && this.soloRun());
    switch (type) {
      case 'game:result': {
        if (!arena || s.phase !== 'play' || p.round !== s.round) return;
        const w = s.riders.includes(p.winner) ? p.winner : '';
        if (w) s.wins[w] = (s.wins[w] || 0) + 1;
        s.result = { winner: w };
        clearTimeout(this.timer);
        if (w && s.wins[w] >= this.need()) { s.champ = w; s.phase = 'over'; break; }
        s.phase = 'result';
        this.timer = setTimeout(() => { if (s.phase === 'result') { this.next(); this.sync(); } }, RESULT_MS);
        break;
      }
      case 'game:again':
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip)) return;
        this.newMatch();
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
