// Felt Karts. The race itself runs on the TV (or the hosting phone, or your phone in solo) so it
// never lags; this engine keeps score: which mode, which track is next, points, colors and teams.
import { BaseGameEngine } from '../../js/engine-base.js';
import { TRACKS, POINTS } from './sim.js';

// cup: 3 races on random tracks | battle: 3 balloon battles | time: a time trial on every track
export const MODES = {
  cup: { races: 3, sim: 'race' },
  battle: { races: 3, sim: 'battle' },
  time: { races: TRACKS.length, sim: 'time' },
};
export const RACES = 3;
const INTRO_MS = 4200, RESULT_MS = 6000;

export default class KartsEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',    // lobby | choose (mode, TV or phones, teams) | intro | play | result | over
      mode: 'cup', view: 'tv', teams: false, team: {},
      round: 0, races: RACES, track: 0, order: [], startAt: 0,
      points: {}, last: null, champ: '', champTeam: -1, colors: {}, racers: [],
    };
  }

  onGameStart() {
    super.onGameStart();
    this.color();
    this.state.phase = 'choose';
    this.sync();
  }

  onPlayerJoin() { this.color(); }

  /** Everyone keeps the same kart color all game, in join order. */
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

  /** Teams: alternate down the player list so they come out even. */
  pickTeams() {
    const s = this.state;
    s.team = {};
    if (!s.teams) return;
    this.players.forEach((p, i) => { s.team[p.id] = i % 2; });
  }

  newCup() {
    const s = this.state;
    const m = MODES[s.mode] || MODES.cup;
    let order = TRACKS.map((_, i) => i);
    if (s.mode !== 'time') for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (s.mode === 'battle') order = Math.random() < 0.5 ? [-1, -2] : [-2, -1];   // the two battle arenas, taking turns
    this.pickTeams();
    Object.assign(s, { round: 0, races: m.races, order, points: {}, last: null, champ: '', champTeam: -1 });
    this.next();
  }

  next() {
    const s = this.state;
    s.round += 1;
    s.track = s.order[(s.round - 1) % s.order.length];
    s.racers = this.players.map((p) => p.id).slice(0, 8);   // late joiners race next time
    if (s.teams) {
      for (const id of s.racers) {
        if (s.team[id] !== undefined) continue;
        const reds = Object.values(s.team).filter((t) => t === 0).length, blues = Object.values(s.team).length - reds;
        s.team[id] = reds > blues ? 1 : 0;
      }
    }
    s.phase = 'intro';
    s.startAt = Date.now() + INTRO_MS;
    s.last = null;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'intro') { s.phase = 'play'; this.sync(); } }, INTRO_MS);
  }

  soloRun() { return this.players.every((p, i) => i === 0 || p.bot); }

  /**
   * places: { playerId: place in the whole field (robot fillers count, but score nothing) }
   * bests: { playerId: best lap in seconds } (time trials)
   */
  result(places, bests) {
    const s = this.state;
    const clean = {}, best = {};
    for (const id of s.racers) {
      const n = Math.max(1, Math.min(16, Number(places?.[id]) || 16));
      clean[id] = n;
      s.points[id] = (s.points[id] || 0) + (POINTS[n - 1] || 0);
      const b = Number(bests?.[id]);
      if (b > 0 && b < 600) best[id] = Math.round(b * 1000) / 1000;
    }
    s.last = { places: clean, bests: best };
    clearTimeout(this.timer);
    if (s.round >= s.races) {
      // Most points wins; a tie goes to whoever did better in the last race.
      const ids = Object.keys(s.points).filter((id) => this.players.some((p) => p.id === id));
      ids.sort((a, b) => (s.points[b] - s.points[a]) || ((clean[a] || 99) - (clean[b] || 99)));
      s.champ = ids[0] || '';
      if (s.teams) {
        const tot = [0, 0];
        for (const id of ids) tot[s.team[id] ?? 0] += s.points[id];
        s.champTeam = tot[0] === tot[1] ? (s.team[s.champ] ?? 0) : tot[0] > tot[1] ? 0 : 1;
      }
      s.phase = 'over';
      return;
    }
    s.phase = 'result';
    this.timer = setTimeout(() => { if (s.phase === 'result') { this.next(); this.sync(); } }, RESULT_MS);
  }

  processAction(type, p, meta) {
    const s = this.state;
    // Only the arena reports results: the TV, or your own phone when it's just you and robots.
    const arena = meta.isBoard || (meta.playerId === 'me' && this.soloRun());
    const boss = meta.isBoard || meta.isVip || arena;
    switch (type) {
      case 'game:result':
        if (!arena || s.phase !== 'play' || p.round !== s.round) return;
        this.result(p.places, p.bests);
        break;
      case 'game:set':
        // The setup screen: mode, where to race, teams.
        if (s.phase !== 'choose' || !boss) return;
        if (p.mode && MODES[p.mode]) s.mode = p.mode;
        if (p.view) s.view = p.view === 'phones' ? 'phones' : 'tv';
        if (p.teams !== undefined) s.teams = !!p.teams && this.players.length >= 2;
        if (s.mode === 'time') s.teams = false;
        break;
      case 'game:view':   // (older phones) pick where to race and go
        if (s.phase !== 'choose' || !boss) return;
        s.view = p.view === 'phones' ? 'phones' : 'tv';
        this.newCup();
        break;
      case 'game:go':
        if (s.phase !== 'choose' || !boss) return;
        this.newCup();
        break;
      case 'game:again':
        if (s.phase !== 'over' || !boss) return;
        this.newCup();
        break;
      case 'game:menu':
        // Back to the setup screen to switch modes.
        if (s.phase !== 'over' || !boss) return;
        s.phase = 'choose';
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
