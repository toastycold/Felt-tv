// Snowball Fight. On the TV: Snow day (everyone builds together) or Fort Fight (two teams).
// The snow itself runs on the TV (fight-sim.js); this engine keeps the teams, timers and score.
// Solo on a phone is still the quiet snow field in snow.html.
import { BaseGameEngine } from '../../js/engine-base.js';
import { SCARVES } from './fight-sim.js';

const BUILD_MS = 45000, FIGHT_MS = 180000, FORT_MS = 240000;

export default class SnowballFightEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', mode: 'knock', robots: true, round: 0, deadline: 0, teams: {}, scarf: {}, bots: [], score: [0, 0], kos: {}, map: null, winner: -1, last: null };
  }

  onGameStart() {
    super.onGameStart();
    this.state.phase = 'setup';
    this.sync();
  }

  soloRun() { return this.players.length === 1 && /solo\.html$/.test(globalThis.location?.pathname || ''); }

  timer(ms, fn) {
    clearTimeout(this.t);
    this.state.deadline = Date.now() + ms;
    this.t = setTimeout(() => { fn(); this.sync(); }, ms);
  }

  begin() {
    const s = this.state;
    const ids = this.players.map((p) => p.id).slice(0, 8);
    // Two teams, as even as possible; robots fill the short side (and give a lone player someone to fight).
    const order = [...ids].sort(() => Math.random() - 0.5);
    s.teams = {}; order.forEach((id, i) => { s.teams[id] = i % 2; });
    s.bots = [];
    if (s.mode !== 'snowday' && s.robots) {
      const count = [0, 1].map((t) => Object.values(s.teams).filter((x) => x === t).length);
      const want = Math.max(count[0], count[1], 1);
      let n = 1;
      for (const t of [0, 1]) while (count[t] < want) { s.bots.push({ id: `robot${n}`, name: `Robot ${n}`, team: t, level: 'medium' }); count[t]++; n++; }
    } else if (s.mode !== 'snowday' && Object.values(s.teams).every((t) => t === 0)) s.bots.push({ id: 'robot1', name: 'Robot 1', team: 1, level: 'medium' });
    s.scarf = {}; [...order, ...s.bots.map((b) => b.id)].forEach((id, i) => { s.scarf[id] = SCARVES[i % SCARVES.length]; });
    Object.assign(s, { round: s.round + 1, score: [0, 0], kos: {}, map: null, winner: -1, last: null });
    if (s.mode === 'snowday') { s.phase = 'play'; s.deadline = 0; clearTimeout(this.t); }
    else { s.phase = 'build'; this.timer(globalThis.__sfFast ? 4000 : BUILD_MS, () => this.fight()); }
  }

  fight() {
    const s = this.state;
    s.phase = 'fight';
    this.timer(s.mode === 'fort' ? FORT_MS : FIGHT_MS, () => this.finish(-1));
  }

  /** Over. loser: the team that got wiped out (last fort standing), or -1 when time ran out. */
  finish(loser) {
    const s = this.state;
    if (!['fight', 'build'].includes(s.phase)) return;
    clearTimeout(this.t);
    s.deadline = 0;
    if (loser >= 0) s.winner = 1 - loser;
    else if (s.mode === 'fort') {
      const up = [0, 1].map((t) => (s.map?.heads ? Object.entries(s.map.heads).filter(([id, v]) => v && this.teamOf(id) === t).length : 0));
      s.winner = up[0] === up[1] ? -1 : up[0] > up[1] ? 0 : 1;
    } else s.winner = s.score[0] === s.score[1] ? -1 : s.score[0] > s.score[1] ? 0 : 1;
    s.phase = 'over';
  }

  teamOf(id) { return this.state.teams[id] ?? this.state.bots.find((b) => b.id === id)?.team; }

  processAction(type, p, meta) {
    const s = this.state;
    const boss = meta.isBoard || meta.isVip || this.soloRun();
    switch (type) {
      case 'game:set':
        if (s.phase !== 'setup' || !boss) return;
        if (['snowday', 'knock', 'fort'].includes(p.mode)) s.mode = p.mode;
        if ('robots' in p) s.robots = !!p.robots;
        break;
      case 'game:begin':
        if (s.phase !== 'setup' || !boss) return;
        this.begin();
        break;
      case 'game:ko':   // from the TV's snow
        if (!meta.isBoard || p.round !== s.round || s.phase !== 'fight') return;
        if (s.mode === 'knock') s.score[p.team] = (s.score[p.team] || 0) + 1;
        s.kos[p.by] = (s.kos[p.by] || 0) + 1;
        s.last = { victim: p.victim, by: p.by, team: p.team, n: (s.last?.n || 0) + 1 };
        break;
      case 'game:wipe':
        if (!meta.isBoard || p.round !== s.round || s.mode !== 'fort') return;
        this.finish(p.loser);
        break;
      case 'game:map':   // a rough picture of the snow for the phones
        if (!meta.isBoard || p.round !== s.round) return;
        s.map = p.map;
        break;
      case 'game:end':   // ending Snow day (or a fight early)
        if (!boss || !['play', 'build', 'fight'].includes(s.phase)) return;
        if (s.phase === 'play') { s.phase = 'setup'; break; }
        this.finish(-1);
        break;
      case 'game:again':
        if (s.phase !== 'over' || !boss) return;
        s.phase = 'setup';
        break;
      default: return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.t); }
}
