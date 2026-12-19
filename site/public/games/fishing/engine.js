// Fishing Frenzy. The pond itself runs on the TV (or the phone in solo) so it never lags;
// this engine keeps the settings, teams, scoreboard and tournament, and what each phone needs to know.
import { BaseGameEngine } from '../../js/engine-base.js';
import { ROUND_SECONDS, PONDS, POND_ORDER } from './sim.js';

const INTRO_MS = 4500;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export default class FishingEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | setup | intro | play | over
      // Settings, picked on the TV (or by the first player) before each game.
      teams: false, tour: false, pond: 'lake', weather: 'random',
      round: 0, stage: 0, startAt: 0, seconds: ROUND_SECONDS, colors: {}, fishers: [], teamOf: null,
      roundPond: 'lake', roundWeather: 'clear',
      scores: {}, totals: {}, catches: {}, lines: {}, last: null, call: null, standings: null, history: [], games: 0, wins: {},
    };
  }

  onGameStart() {
    super.onGameStart();
    this.color();
    this.state.phase = 'setup';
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

  /** Two teams, as even as can be, shuffled. */
  makeTeams(ids) {
    const order = [...ids].sort(() => Math.random() - 0.5);
    return Object.fromEntries(order.map((id, i) => [id, i % 2]));
  }

  startGame() {
    const s = this.state;
    s.fishers = this.players.map((p) => p.id).slice(0, 8);
    s.teamOf = s.teams && s.fishers.length >= 2 ? this.makeTeams(s.fishers) : null;
    Object.assign(s, { stage: 0, totals: {}, history: [] });
    this.newRound();
  }

  newRound() {
    const s = this.state;
    const pond = s.tour ? POND_ORDER[s.stage] : s.pond;
    const weather = s.weather === 'clear' ? 'clear' : pick(PONDS[pond].weather);
    Object.assign(s, {
      round: s.round + 1, phase: 'intro', startAt: Date.now() + INTRO_MS, roundPond: pond, roundWeather: weather,
      scores: {}, catches: {}, lines: {}, last: null, call: null, standings: null,
    });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (s.phase !== 'intro') return;
      s.phase = 'play'; this.sync();
      this.timer = setTimeout(() => this.finish(null), (s.seconds + 6) * 1000);   // backup end
    }, INTRO_MS);
    this.sync();
  }

  finish(standings) {
    const s = this.state;
    if (s.phase !== 'play') return;
    clearTimeout(this.timer);
    s.standings = standings || s.fishers.map((id) => ({ id, score: s.scores[id] || 0, catches: s.catches[id] || [] })).sort((a, b) => b.score - a.score);
    for (const r of s.standings) s.totals[r.id] = (s.totals[r.id] || 0) + r.score;
    s.history.push({ pond: s.roundPond, weather: s.roundWeather, scores: Object.fromEntries(s.standings.map((r) => [r.id, r.score])) });
    s.phase = 'over'; s.lines = {};
    if (!s.tour || s.stage >= POND_ORDER.length - 1) {
      s.games += 1;
      const ranked = Object.entries(s.totals).sort((a, b) => b[1] - a[1]);
      if (ranked[0] && ranked[0][1] > 0) s.wins[ranked[0][0]] = (s.wins[ranked[0][0]] || 0) + 1;
    }
    this.sync();
  }

  soloRun() { return this.players.every((p, i) => i === 0 || p.bot); }

  processAction(type, p, meta) {
    const s = this.state;
    const pond = meta.isBoard || (meta.playerId === 'me' && this.soloRun());
    const boss = meta.isBoard || meta.isVip || (meta.playerId === 'me' && this.soloRun());
    switch (type) {
      case 'game:set':   // settings on the setup screen
        if (s.phase !== 'setup' || !boss) return;
        if ('teams' in p) s.teams = !!p.teams;
        if ('tour' in p) s.tour = !!p.tour;
        if (PONDS[p.pond]) s.pond = p.pond;
        if (['random', 'clear'].includes(p.weather)) s.weather = p.weather;
        break;
      case 'game:begin':
        if (s.phase !== 'setup' || !boss) return;
        this.startGame();
        return;
      case 'game:catch': {   // from the pond: someone landed something
        if (!pond || s.phase !== 'play' || p.round !== s.round || !s.fishers.includes(p.id)) return;
        s.scores[p.id] = (s.scores[p.id] || 0) + (p.pts | 0);
        (s.catches[p.id] ||= []).push({ kind: p.kind, pts: p.pts | 0, lb: +p.lb || 0, called: !!p.called });
        s.catches[p.id] = s.catches[p.id].slice(-40);
        s.last = { id: p.id, kind: p.kind, pts: p.pts | 0, lb: +p.lb || 0, called: !!p.called, k: (s.last?.k || 0) + 1 };
        if (p.called) s.call = null;
        break;
      }
      case 'game:lines':   // from the pond: what's happening on each line
        if (!pond || s.phase !== 'play' || p.round !== s.round) return;
        s.lines = { ...s.lines, ...(p.lines || {}) };
        if ('call' in p) s.call = p.call;
        break;
      case 'game:over':
        if (!pond || p.round !== s.round) return;
        this.finish(Array.isArray(p.standings) ? p.standings : null);
        return;
      case 'game:next':   // tournament: on to the next pond
        if (s.phase !== 'over' || !boss || !s.tour || s.stage >= POND_ORDER.length - 1) return;
        s.stage += 1;
        this.newRound();
        return;
      case 'game:again':  // back to the settings for a new game
        if (s.phase !== 'over' || !boss) return;
        s.phase = 'setup';
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
