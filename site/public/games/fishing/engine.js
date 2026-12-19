// Fishing Frenzy. The pond itself runs on the TV (or the phone in solo) so it never lags;
// this engine keeps the scoreboard, the colors, and what each phone needs to know about its line.
import { BaseGameEngine } from '../../js/engine-base.js';
import { ROUND_SECONDS } from './sim.js';

const INTRO_MS = 3500;

export default class FishingEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | intro | play | over
      round: 0, startAt: 0, seconds: ROUND_SECONDS, colors: {}, fishers: [],
      scores: {}, catches: {}, lines: {}, last: null, call: null, standings: null, games: 0, wins: {},
    };
  }

  onGameStart() {
    super.onGameStart();
    this.color();
    this.newRound();
    this.sync();
  }

  onPlayerJoin() { this.color(); }

  /** Everyone keeps the same bobber color all game, in join order. */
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

  newRound() {
    const s = this.state;
    Object.assign(s, {
      round: s.round + 1, phase: 'intro', startAt: Date.now() + INTRO_MS,
      fishers: this.players.map((p) => p.id).slice(0, 8),
      scores: {}, catches: {}, lines: {}, last: null, call: null, standings: null,
    });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (s.phase !== 'intro') return;
      s.phase = 'play'; this.sync();
      // Backup end, in case the screen running the pond went away.
      this.timer = setTimeout(() => this.finish(null), (s.seconds + 6) * 1000);
    }, INTRO_MS);
  }

  finish(standings) {
    const s = this.state;
    if (s.phase !== 'play') return;
    clearTimeout(this.timer);
    s.standings = standings || s.fishers.map((id) => ({ id, score: s.scores[id] || 0 })).sort((a, b) => b.score - a.score);
    s.phase = 'over'; s.games += 1; s.lines = {};
    const top = s.standings[0];
    if (top && top.score > 0) s.wins[top.id] = (s.wins[top.id] || 0) + 1;
    this.sync();
  }

  soloRun() { return this.players.every((p, i) => i === 0 || p.bot); }

  processAction(type, p, meta) {
    const s = this.state;
    const pond = meta.isBoard || (meta.playerId === 'me' && this.soloRun());
    switch (type) {
      case 'game:catch': {   // from the pond: someone landed something
        if (!pond || s.phase !== 'play' || p.round !== s.round || !s.fishers.includes(p.id)) return;
        s.scores[p.id] = (s.scores[p.id] || 0) + (p.pts | 0);
        (s.catches[p.id] ||= []).push({ kind: p.kind, pts: p.pts | 0, called: !!p.called });
        s.catches[p.id] = s.catches[p.id].slice(-30);
        s.last = { id: p.id, kind: p.kind, pts: p.pts | 0, called: !!p.called, k: (s.last?.k || 0) + 1 };
        if (p.called) s.call = null;
        break;
      }
      case 'game:lines':   // from the pond: what's happening on each line (nibble, bite, reeling...)
        if (!pond || s.phase !== 'play' || p.round !== s.round) return;
        s.lines = { ...s.lines, ...(p.lines || {}) };
        if ('call' in p) s.call = p.call;
        break;
      case 'game:over':
        if (!pond || p.round !== s.round) return;
        this.finish(Array.isArray(p.standings) ? p.standings : null);
        return;
      case 'game:again':
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip)) return;
        this.newRound();
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
