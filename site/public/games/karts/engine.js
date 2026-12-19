// Felt Karts. The race itself runs on the TV (or the hosting phone, or your phone in solo) so it
// never lags; this engine keeps score and runs the menus: mode, cup or track, speed, robots,
// teams, pausing.
import { BaseGameEngine } from '../../js/engine-base.js';
import { TRACKS, ARENAS, POINTS, FIELD, COLORS, KARTS } from './sim.js';
import { pickRobots } from '../../js/people.js';

// The menu, Mario Kart style: mode (with a Teams toggle), then 50/100/150cc (which also sets how
// good the robots are), then the course:
//   gp     Grand Prix: pick a cup (or a random one), race its tracks in order, points add up
//   vs     VS Race: 4 races. Choose each track before its race, race a cup's tracks, or go random
//   battle Balloon Battle: pick an arena (or random), 3 rounds
//   time   Time Trial: pick a track (or random), 3 rockets, beat the family's best lap
export const MODES = { gp: { sim: 'race' }, vs: { sim: 'race' }, battle: { sim: 'battle' }, time: { sim: 'time' } };
export const CUPS = [
  { name: 'Felt Cup', icon: '🃏', tracks: [0, 1, 2] },
  { name: 'Star Cup', icon: '⭐', tracks: [3, 2, 4] },
  { name: 'Game Night Cup', icon: '♟️', tracks: [5, 6, 1] },
  { name: 'Sweet Tooth Cup', icon: '🍭', tracks: [7, 8, 0] },
  { name: 'Adventure Cup', icon: '🌴', tracks: [9, 10, 12] },
  { name: 'Extreme Cup', icon: '🌋', tracks: [11, 13, 14] },
  { name: 'Grand Cup', icon: '🏆', tracks: [0, 1, 2, 3, 5, 6, 7, 8, 4] },
];
export const RACES = 3;
export const VS_RACES = 4;
export const STEPS = ['mode', 'teams', 'cc', 'kart', 'course'];
const CC_CPU = { 50: 'easy', 100: 'medium', 150: 'hard' };   // the speed class also sets how good the robots are
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const INTRO_MS = 4200, RESULT_MS = 6000;
const CCS = [50, 100, 150];
const LEVELS = ['easy', 'medium', 'hard'];

export default class KartsEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',    // lobby | choose (the menu) | intro | play | result | over
      step: 'mode',      // menu screen: mode | cc | course
      mode: 'gp', cup: 0, pick: 0, arena: 0, cc: 100, cpu: 'medium',
      how: 'each',       // VS course choice: each (pick before every race) | cup | random
      picking: false,    // VS "each": between races, choosing the next track
      view: 'phones', teams: false, team: {},
      round: 0, rid: 0, races: RACES, track: 0, order: [], startAt: 0,
      paused: false, pausedBy: '',
      points: {}, last: null, champ: '', champTeam: -1, colors: {}, racers: [], cpus: [], kartOf: {},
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
  /** Teams: people keep the side they picked on the teams screen; anyone without one is put on the smaller side. */
  pickTeams() {
    const s = this.state;
    if (!s.teams) { s.team = {}; return; }
    const team = {};
    for (const p of this.players) if (s.team?.[p.id] === 0 || s.team?.[p.id] === 1) team[p.id] = s.team[p.id];
    for (const p of this.players) {
      if (team[p.id] !== undefined) continue;
      const reds = Object.values(team).filter((t) => t === 0).length, blues = Object.values(team).length - reds;
      team[p.id] = reds > blues ? 1 : 0;
    }
    s.team = team;
  }

  /** Robots fill out the teams so both sides end up the same size. */
  teamCpus() {
    const s = this.state;
    if (!s.teams) return;
    for (const c of s.cpus || []) {
      const reds = Object.values(s.team).filter((t) => t === 0).length, blues = Object.values(s.team).length - reds;
      s.team[c.id] = reds > blues ? 1 : 0;
    }
  }

  /** Start a cup from the course screen. p: { cup } | { track } | { arena } | { random: true } */
  newCup(p = {}) {
    const s = this.state;
    const T = TRACKS.length, track = (v) => Math.max(0, Math.min(T - 1, Number(v) || 0));
    let order, races;
    if (s.mode === 'battle') {
      const a = p.random ? ARENAS.length : Math.max(0, Math.min(ARENAS.length, Number(p.arena ?? s.arena) || 0));
      s.arena = a;
      order = a >= ARENAS.length ? shuffle(ARENAS.map((_, j) => -(j + 1))).slice(0, 3) : [-(a + 1), -(a + 1), -(a + 1)];
    } else if (s.mode === 'time') {
      s.pick = p.random ? Math.floor(Math.random() * T) : track(p.track ?? s.pick);
      order = [s.pick];
    } else if (p.random) {
      order = shuffle([...Array(T).keys()]).slice(0, s.mode === 'gp' ? RACES : VS_RACES);
      if (order.length < VS_RACES && s.mode === 'vs') order.push(...shuffle([...Array(T).keys()]).slice(0, VS_RACES - order.length));
      s.how = 'random';
    } else if (p.cup !== undefined) {
      s.cup = Math.max(0, Math.min(CUPS.length - 1, Number(p.cup) || 0));
      order = [...CUPS[s.cup].tracks];
      s.how = 'cup';
    } else {
      // VS, choose each: this is race 1; the next ones get picked between races.
      s.pick = track(p.track ?? s.pick);
      order = [s.pick]; races = VS_RACES; s.how = 'each';
    }
    this.pickTeams();
    // The robot karts for this whole cup: same robots every race, and they score points like everyone else.
    const humans = this.players.slice(0, 8);
    const n = s.mode === 'time' ? 0 : Math.max(0, FIELD - humans.length);
    const used = new Set(humans.map((p) => s.colors[p.id]));
    const free = [...COLORS.keys()].filter((i) => !used.has(i));
    s.cpus = pickRobots(n, humans.map((p) => p.name)).map((rb, i) => ({ id: `cpu${i}`, name: rb.name, person: rb.person, c: free.length ? free[i % free.length] : i % COLORS.length, kart: Math.floor(Math.random() * KARTS.length) }));
    this.teamCpus();
    s.tally = {};   // this cup: races, wins and podiums per person (saved to their record at the end)
    s.rid += 1; // a fresh race id so screens never keep showing the last cup's track
    Object.assign(s, { round: 0, races: races || order.length, order, points: {}, last: null, champ: '', champTeam: -1, paused: false, pausedBy: '', picking: false });
    this.next();
  }

  /** VS, choose each: the next race's track. */
  nextPick(t) {
    const s = this.state;
    s.order.push(Math.max(0, Math.min(TRACKS.length - 1, Number(t) || 0)));
    s.picking = false;
    this.next();
  }

  next() {
    const s = this.state;
    s.round += 1;
    s.track = s.order[Math.min(s.round - 1, s.order.length - 1)];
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
    for (const id of [...s.racers, ...(s.cpus || []).map((c) => c.id)]) {
      if (places?.[id] === undefined && id.startsWith('cpu')) continue;
      const n = Math.max(1, Math.min(16, Number(places?.[id]) || 16));
      clean[id] = n;
      popped[id] = Math.max(0, Math.min(40, Number(pops?.[id]) || 0));
      s.points[id] = (s.points[id] || 0) + (s.mode === 'battle' ? popped[id] : POINTS[n - 1] || 0);
      if (!id.startsWith('cpu')) {
        const t = (s.tally ||= {})[id] ||= { races: 0, wins: 0, podiums: 0 };
        t.races++; if (n === 1) t.wins++; if (n <= 3) t.podiums++;
      }
      const b = Number(bests?.[id]);
      if (b > 0 && b < 600) best[id] = Math.round(b * 1000) / 1000;
    }
    s.last = { places: clean, bests: best, pops: popped };
    clearTimeout(this.timer);
    if (s.round >= s.races) {
      // Most points wins; a tie goes to whoever did better in the last race.
      const ids = Object.keys(s.points).filter((id) => this.players.some((p) => p.id === id) || (s.cpus || []).some((c) => c.id === id));
      ids.sort((a, b) => (s.points[b] - s.points[a]) || ((clean[a] || 99) - (clean[b] || 99)));
      s.champ = ids[0] || '';
      if (s.teams) s.champ = ids.find((id) => s.team[id] !== undefined) || s.champ;
      if (s.teams) {
        const tot = [0, 0];
        for (const id of ids) if (s.team[id] !== undefined) tot[s.team[id]] += s.points[id];
        s.champTeam = tot[0] === tot[1] ? (s.team[s.champ] ?? 0) : tot[0] > tot[1] ? 0 : 1;
      }
      s.phase = 'over';
      return;
    }
    s.phase = 'result';
    this.timer = setTimeout(() => {
      if (s.phase !== 'result') return;
      // VS, choose each: back to the course screen to pick the next track.
      if (s.mode === 'vs' && s.how === 'each' && s.order.length <= s.round) Object.assign(s, { phase: 'choose', step: 'course', picking: true });
      else this.next();
      this.sync();
    }, RESULT_MS);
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
        if (s.picking) return;   // between VS races only the next track can be chosen
        if (p.mode && MODES[p.mode]) s.mode = p.mode;
        if (STEPS.includes(p.step)) s.step = p.step;
        if (s.step === 'teams') this.pickTeams();
        if (p.how && ['each', 'cup', 'random'].includes(p.how)) s.how = p.how;
        if (p.cc !== undefined && CCS.includes(Number(p.cc))) { s.cc = Number(p.cc); s.cpu = CC_CPU[s.cc]; }
        if (p.cpu && LEVELS.includes(p.cpu)) s.cpu = p.cpu;
        if (p.teams !== undefined) s.teams = !!p.teams && this.players.length >= 2;
        if (s.mode === 'time') s.teams = false;
        break;
      }
      case 'game:team': {
        // Each person picks their own side on the teams screen; the host can shuffle everyone.
        if (s.phase !== 'choose' || !s.teams || !meta.playerId) return;
        if (p.team === 0 || p.team === 1) s.team = { ...s.team, [meta.playerId]: p.team };
        break;
      }
      case 'game:shuffle': {
        if (s.phase !== 'choose' || !s.teams || !boss) return;
        const ids = this.players.map((x) => x.id).sort(() => Math.random() - 0.5);
        s.team = {}; ids.forEach((id, i) => { s.team[id] = i % 2; });
        break;
      }
      case 'game:kart': {
        // Everyone picks their own kart on their own phone.
        if (s.phase !== 'choose' || !meta.playerId) return;
        const n = Number(p.kart);
        if (!(n >= 0 && n < KARTS.length)) return;
        s.kartOf = { ...s.kartOf, [meta.playerId]: n };
        break;
      }
      case 'game:go':
        if (s.phase !== 'choose' || !boss) return;
        if (s.picking) this.nextPick(p.random ? Math.floor(Math.random() * TRACKS.length) : p.track);
        else this.newCup(p);
        break;
      case 'game:again':
        if (s.phase !== 'over' || !boss) return;
        // Same mode and course choice again (VS "each" starts on the same first track).
        this.newCup(s.mode === 'battle' ? { arena: s.arena } : s.how === 'random' ? { random: true } : s.how === 'cup' || s.mode === 'gp' ? { cup: s.cup } : { track: s.order[0] });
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
        Object.assign(s, { phase: 'choose', step: 'mode', paused: false, pausedBy: '', picking: false });
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
