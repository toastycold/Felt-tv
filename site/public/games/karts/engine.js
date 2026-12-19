// Felt Karts. The race itself runs on the TV (or the hosting phone, or your phone in solo) so it
// never lags; this engine keeps score and runs the menus: mode, cup or track, speed, robots,
// teams, pausing.
import { BaseGameEngine } from '../../js/engine-base.js';
import { TRACKS, ARENAS, POINTS } from './sim.js';

// The menu, Mario Kart style:
//   gp     Grand Prix: pick a cup, race its tracks in order, points add up
//   vs     VS Race: pick any one track
//   battle Balloon Battle: pick an arena (or "Mix"), 3 rounds
//   time   Time Trial: pick a track, 3 rockets, beat the family's best lap
export const MODES = { gp: { sim: 'race' }, vs: { sim: 'race' }, battle: { sim: 'battle' }, time: { sim: 'time' } };
export const CUPS = [
  { name: 'Felt Cup', icon: '🃏', tracks: [0, 1, 2] },
  { name: 'Star Cup', icon: '⭐', tracks: [3, 2, 4] },
  { name: 'Grand Cup', icon: '🏆', tracks: [0, 1, 2, 3, 4] },
];
export const RACES = 3;
const INTRO_MS = 4200, RESULT_MS = 6000;
const CCS = [50, 100, 150];
const LEVELS = ['easy', 'medium', 'hard'];

export default class KartsEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',    // lobby | choose (the menu) | intro | play | result | over
      step: 'mode',      // menu screen: mode | pick (cup, track or arena)
      mode: 'gp', cup: 0, pick: 0, arena: 0, cc: 100, cpu: 'medium',
      view: 'phones', teams: false, team: {},
      round: 0, rid: 0, races: RACES, track: 0, order: [], startAt: 0,
      paused: false, pausedBy: '',
      points: {}, last: null, champ: '', champTeam: -1, colors: {}, racers: [],
    };
  }

  onGameStart() {
    super.onGameStart();
    this.color();
    Object.assign(this.state, { phase: 'choose', step: 'mode' });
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
    let order;
    if (s.mode === 'gp') order = [...(CUPS[s.cup] || CUPS[0]).tracks];
    else if (s.mode === 'battle') order = s.arena >= ARENAS.length ? [-1, -2, -3] : [-(s.arena + 1), -(s.arena + 1), -(s.arena + 1)];
    else order = [Math.max(0, Math.min(TRACKS.length - 1, s.pick))];
    this.pickTeams();
    s.rid += 1; // a fresh race id so screens never keep showing the last cup's track
    Object.assign(s, { round: 0, races: order.length, order, points: {}, last: null, champ: '', champTeam: -1, paused: false, pausedBy: '' });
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
    this.intro();
  }

  intro() {
    const s = this.state;
    s.phase = 'intro';
    s.startAt = Date.now() + INTRO_MS;
    s.last = null; s.paused = false; s.pausedBy = '';
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'intro') { s.phase = 'play'; this.sync(); } }, INTRO_MS);
  }

  soloRun() { return this.players.every((p, i) => i === 0 || p.bot); }

  /**
   * places: { playerId: place in the whole field (robot fillers count, but score nothing) }
   * bests: { playerId: best lap in seconds } (time trials)
   * pops: { playerId: balloons popped or stolen } (battle: that's the points)
   */
  result(places, bests, pops) {
    const s = this.state;
    const clean = {}, best = {}, popped = {};
    for (const id of s.racers) {
      const n = Math.max(1, Math.min(16, Number(places?.[id]) || 16));
      clean[id] = n;
      popped[id] = Math.max(0, Math.min(40, Number(pops?.[id]) || 0));
      s.points[id] = (s.points[id] || 0) + (s.mode === 'battle' ? popped[id] : POINTS[n - 1] || 0);
      const b = Number(bests?.[id]);
      if (b > 0 && b < 600) best[id] = Math.round(b * 1000) / 1000;
    }
    s.last = { places: clean, bests: best, pops: popped };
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
    const player = meta.isBoard || this.players.some((x) => x.id === meta.playerId);
    switch (type) {
      case 'game:result':
        if (!arena || s.phase !== 'play' || p.round !== s.round || (p.rid ?? 0) !== s.rid) return;
        this.result(p.places, p.bests, p.pops);
        break;
      case 'game:set': {
        // The menu: mode, which cup/track/arena, speed, robots, teams, where to watch, which screen.
        if (s.phase !== 'choose' || !boss) return;
        if (p.mode && MODES[p.mode]) s.mode = p.mode;
        if (p.step === 'mode' || p.step === 'pick') s.step = p.step;
        if (p.cup !== undefined) s.cup = Math.max(0, Math.min(CUPS.length - 1, Number(p.cup) || 0));
        if (p.pick !== undefined) s.pick = Math.max(0, Math.min(TRACKS.length - 1, Number(p.pick) || 0));
        if (p.arena !== undefined) s.arena = Math.max(0, Math.min(ARENAS.length, Number(p.arena) || 0));
        if (p.cc !== undefined && CCS.includes(Number(p.cc))) s.cc = Number(p.cc);
        if (p.cpu && LEVELS.includes(p.cpu)) s.cpu = p.cpu;
        if (p.view) s.view = p.view === 'phones' ? 'phones' : 'tv';
        if (p.teams !== undefined) s.teams = !!p.teams && this.players.length >= 2;
        if (s.mode === 'time') s.teams = false;
        break;
      }
      case 'game:go':
        if (s.phase !== 'choose' || !boss) return;
        this.newCup();
        break;
      case 'game:again':
        if (s.phase !== 'over' || !boss) return;
        this.newCup();
        break;
      case 'game:pause':
        // Anyone racing can pause.
        if (s.phase !== 'play' || s.paused || !player) return;
        s.paused = true;
        s.pausedBy = meta.isBoard ? 'TV' : this.players.find((x) => x.id === meta.playerId)?.name || '';
        break;
      case 'game:resume':
        if (!s.paused || !player) return;
        s.paused = false; s.pausedBy = '';
        break;
      case 'game:restart':
        // Start this race over from the grid.
        if (!['play', 'result'].includes(s.phase) || !boss) return;
        s.rid += 1;
        this.intro();
        break;
      case 'game:menu':
        // Back to the Karts main menu (from the pause screen or after the last race).
        if (!['play', 'over', 'result', 'intro'].includes(s.phase) || !boss) return;
        clearTimeout(this.timer);
        Object.assign(s, { phase: 'choose', step: 'mode', paused: false, pausedBy: '' });
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
