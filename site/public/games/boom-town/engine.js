// Boom Town. The arena runs on the TV (or a phone) so it never lags; this engine keeps score:
// free-for-all or teams, round wins, colors and who's on which team.
import { BaseGameEngine } from '../../js/engine-base.js';

const INTRO_MS = 3200, RESULT_MS = 3200;

export default class BoomEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | choose | intro | play | result | over
      mode: 'ffa', round: 0, startAt: 0, bestOf: 5, wins: {}, champ: '', result: null,
      colors: {}, teams: {}, fighters: [],
    };
  }

  onGameStart() {
    super.onGameStart();
    this.color();
    this.state.phase = 'choose';
    this.sync();
  }

  onPlayerJoin() { this.color(); }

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

  begin(mode, n) {
    const s = this.state;
    s.mode = mode === 'teams' && this.players.length >= 2 ? 'teams' : 'ffa';
    s.bestOf = [3, 5, 7].includes(n) ? n : 5;
    s.teams = {};
    if (s.mode === 'teams') {
      // People against robots when there are both; otherwise every other player.
      const ids = this.players.map((p) => p.id).slice(0, 8);
      const bots = this.players.filter((p) => p.bot).map((p) => p.id);
      const humans = ids.filter((id) => !bots.includes(id));
      if (bots.length && humans.length) {
        humans.forEach((id) => { s.teams[id] = 0; });
        bots.forEach((id) => { s.teams[id] = 1; });
        // Lopsided (1 person, 3 robots)? Lend the people a robot.
        while (bots.filter((id) => s.teams[id] === 1).length - humans.length > 1) { const b = bots.find((id) => s.teams[id] === 1); s.teams[b] = 0; humans.push(b); }
      } else ids.forEach((id, i) => { s.teams[id] = i % 2; });
    }
    Object.assign(s, { wins: {}, champ: '', result: null, round: 0 });
    this.next();
  }

  next() {
    const s = this.state;
    s.round += 1;
    s.fighters = this.players.map((p) => p.id).slice(0, 8);
    for (const id of s.fighters) if (s.mode === 'teams' && s.teams[id] === undefined) s.teams[id] = Object.values(s.teams).filter((t) => t === 0).length <= Object.values(s.teams).filter((t) => t === 1).length ? 0 : 1;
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
      case 'game:mode':
        if (s.phase !== 'choose' || !(meta.isBoard || meta.isVip)) return;
        this.begin(p.mode, p.n);
        break;
      case 'game:result': {
        if (!arena || s.phase !== 'play' || p.round !== s.round) return;
        // In teams, the round goes to a team ('t0' / 't1'); otherwise to a person.
        let w = '';
        if (s.mode === 'teams') { if (p.team === 0 || p.team === 1) w = `t${p.team}`; }
        else if (s.fighters.includes(p.winner)) w = p.winner;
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
        s.phase = 'choose';
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
