// Tetris battle. Each phone runs its own game; the host collects snapshots for the TV
// and passes junk rows between players.
import { BaseGameEngine } from '../../js/engine-base.js';

export const W = 10, H = 20;
const GARBAGE = [0, 0, 1, 2, 4]; // lines cleared at once -> junk rows sent to everyone else
const JUNK_DELAY = 3000;          // junk waits this long before landing, so you can cancel it by clearing lines

export default class TetrisEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | countdown | play | over
      startAt: 0, round: 0,
      boards: {},       // id -> { cells: 200-char string, score, lines, level }
      junk: {},         // id -> total junk rows landed on them so far (phones apply the difference)
      incoming: {},     // id -> [{ rows, at }] junk on its way (shown as a warning; clearing lines cancels it)
      dead: [], places: {}, winner: '', solo: false, log: [],
      fx: null,         // last line clear { id, n, k } so the TV can flash that board
    };
  }

  start() {
    const s = this.state;
    const ids = this.players.map((p) => p.id);
    s.round += 1;
    s.boards = Object.fromEntries(ids.map((id) => [id, { cells: '.'.repeat(W * H), score: 0, lines: 0, level: 1 }]));
    s.junk = Object.fromEntries(ids.map((id) => [id, 0]));
    s.incoming = {};
    clearInterval(this.junkTimer);
    this.junkTimer = setInterval(() => this.landJunk(), 400);
    Object.assign(s, { phase: 'countdown', startAt: Date.now() + 3500, dead: [], places: {}, winner: '', solo: ids.length === 1, log: [] });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'countdown') { s.phase = 'play'; this.sync(); } }, 3500);
  }

  onGameStart() { super.onGameStart(); this.start(); this.sync(); }

  onPlayerLeave(id) {
    const s = this.state;
    if (s.phase === 'play' && !s.dead.includes(id) && s.boards[id]) { this.knockOut(id); this.sync(); }
  }

  /** Junk whose 3 seconds are up lands on the board. */
  landJunk() {
    const s = this.state;
    if (s.phase !== 'play') return;
    const now = Date.now();
    let changed = false;
    for (const [id, list] of Object.entries(s.incoming)) {
      const due = list.filter((j) => j.at <= now);
      if (!due.length) continue;
      s.incoming[id] = list.filter((j) => j.at > now);
      if (!s.dead.includes(id)) s.junk[id] = (s.junk[id] || 0) + due.reduce((t, j) => t + j.rows, 0);
      changed = true;
    }
    if (changed) this.sync();
  }

  alive() { return Object.keys(this.state.boards).filter((id) => !this.state.dead.includes(id)); }

  knockOut(id) {
    const s = this.state;
    s.dead.push(id);
    s.places[id] = this.alive().length + 1;
    const left = this.alive();
    if (s.solo ? left.length === 0 : left.length <= 1) {
      s.phase = 'over';
      clearInterval(this.junkTimer);
      if (s.solo) s.winner = id;
      else { s.winner = left[0] || id; s.places[s.winner] = 1; }
    }
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    switch (type) {
      case 'game:snap': {
        if (s.phase !== 'play' || !s.boards[me] || s.dead.includes(me)) return;
        const cells = String(p.cells || '');
        if (cells.length !== W * H) return;
        s.boards[me] = { cells, score: Math.max(0, p.score | 0), lines: Math.max(0, p.lines | 0), level: Math.max(1, p.level | 0) };
        break;
      }
      case 'game:cleared': {
        if (s.phase !== 'play' || !s.boards[me]) return;
        const n = Math.min(4, Math.max(0, p.lines | 0));
        if (n) s.fx = { id: me, n, k: (s.fx?.k || 0) + 1 };
        // A clear first knocks out junk headed your way, then whatever's left goes to everyone still playing.
        let power = n ? Math.max(1, GARBAGE[n]) : 0;
        const mine = s.incoming[me] || [];
        let cancelled = 0;
        while (power > 0 && mine.length) {
          const take = Math.min(power, mine[0].rows);
          mine[0].rows -= take; power -= take; cancelled += take;
          if (!mine[0].rows) mine.shift();
        }
        s.incoming[me] = mine;
        const send = GARBAGE[n] ? power : 0;
        const name = (id) => this.players.find((x) => x.id === id)?.name || 'someone';
        if (cancelled) s.log.unshift(`${name(me)} blocked ${cancelled} junk row${cancelled > 1 ? 's' : ''}!`);
        const targets = this.alive().filter((id) => id !== me);
        if (send && targets.length) {
          for (const to of targets) (s.incoming[to] ||= []).push({ rows: send, at: Date.now() + JUNK_DELAY, from: me });
          s.log.unshift(`${name(me)} sent ${send} junk row${send > 1 ? 's' : ''} to everyone${n === 4 ? ' with a TETRIS!' : '!'}`);
        }
        s.log = s.log.slice(0, 3);
        break;
      }
      case 'game:topout':
        if (s.phase !== 'play' || !s.boards[me] || s.dead.includes(me)) return;
        if (p && typeof p.score === 'number') s.boards[me].score = Math.max(0, p.score | 0);
        this.knockOut(me);
        break;
      case 'game:again':
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip)) return;
        this.start();
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); clearInterval(this.junkTimer); }
}
