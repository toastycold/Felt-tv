// Felt Karts. The race itself runs on the TV (or the hosting phone, or your phone in solo) so it
// never lags; this engine keeps score: which track is next, cup points, colors.
import { BaseGameEngine } from '../../js/engine-base.js';
import { TRACKS, POINTS } from './sim.js';

export const RACES = 3;               // one cup = 3 races, one on each track
const INTRO_MS = 4200, RESULT_MS = 5000;

export default class KartsEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',    // lobby | choose (TV or phones?) | intro | play | result | over
      view: 'tv',        // tv: everyone watches the TV | phones: each phone follows its own kart
      round: 0, races: RACES, track: 0, order: [], startAt: 0,
      points: {}, last: null, champ: '', colors: {}, racers: [],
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

  newCup() {
    const s = this.state;
    const order = TRACKS.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    Object.assign(s, { round: 0, order, points: {}, last: null, champ: '' });
    this.next();
  }

  next() {
    const s = this.state;
    s.round += 1;
    s.track = s.order[(s.round - 1) % s.order.length];
    s.racers = this.players.map((p) => p.id).slice(0, 8);   // late joiners race next time
    s.phase = 'intro';
    s.startAt = Date.now() + INTRO_MS;
    s.last = null;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'intro') { s.phase = 'play'; this.sync(); } }, INTRO_MS);
  }

  soloRun() { return this.players.every((p, i) => i === 0 || p.bot); }

  /** places: { playerId: place in the whole field (robot fillers count, but score nothing) } */
  result(places) {
    const s = this.state;
    const clean = {};
    for (const id of s.racers) {
      const n = Math.max(1, Math.min(16, Number(places?.[id]) || 16));
      clean[id] = n;
      s.points[id] = (s.points[id] || 0) + (POINTS[n - 1] || 0);
    }
    s.last = { places: clean };
    clearTimeout(this.timer);
    if (s.round >= s.races) {
      // Most points wins; a tie goes to whoever did better in the last race.
      const ids = Object.keys(s.points).filter((id) => this.players.some((p) => p.id === id));
      ids.sort((a, b) => (s.points[b] - s.points[a]) || ((clean[a] || 99) - (clean[b] || 99)));
      s.champ = ids[0] || '';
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
    switch (type) {
      case 'game:result':
        if (!arena || s.phase !== 'play' || p.round !== s.round) return;
        this.result(p.places);
        break;
      case 'game:view':
        // Before the first race: race on the TV, or on everyone's phone.
        if (s.phase !== 'choose' || !(meta.isBoard || meta.isVip || arena)) return;
        s.view = p.view === 'phones' ? 'phones' : 'tv';
        this.newCup();
        break;
      case 'game:again':
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip)) return;
        this.newCup();
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
