// Tetris battle. Each phone runs its own game; the host collects snapshots for the TV
// and passes junk rows between players.
import { BaseGameEngine } from '../../js/engine-base.js';

export const W = 10, H = 20;
const GARBAGE = [0, 0, 1, 2, 4]; // lines cleared at once -> junk rows sent to everyone else

export default class TetrisEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | choose | countdown | play | over
      startAt: 0, round: 0,
      boards: {},       // id -> { cells: 200-char string, score, lines, level }
      junk: {},         // id -> total junk rows landed on them so far (phones apply the difference)
      incoming: {},     // id -> [{ rows, from }] junk waiting on you: your next piece either clears lines to block it, or it lands
      dead: [], places: {}, winner: '', solo: false, log: [],
      fx: null,         // last line clear { id, n, k } so the TV can flash that board
      bestOf: 1, wins: {}, battle: 0, matchOver: false, champ: '',  // a match of 1, 3 or 5 battles
    };
  }

  start() {
    const s = this.state;
    const ids = this.players.map((p) => p.id);
    s.round += 1;
    s.battle += 1;
    s.boards = Object.fromEntries(ids.map((id) => [id, { cells: '.'.repeat(W * H), score: 0, lines: 0, level: 1 }]));
    s.junk = Object.fromEntries(ids.map((id) => [id, 0]));
    s.incoming = {};
    s.placedN = {}; s.blocked = null;
    Object.assign(s, { phase: 'countdown', startAt: Date.now() + 3500, dead: [], places: {}, winner: '', solo: ids.length === 1, log: [] });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'countdown') { s.phase = 'play'; this.sync(); } }, 3500);
  }

  onGameStart() { super.onGameStart(); this.newMatch(); this.sync(); }

  /** Before the first battle: the TV (or VIP) picks single battle, best of 3 or best of 5. Solo skips it. */
  newMatch() {
    const s = this.state;
    Object.assign(s, { wins: {}, battle: 0, matchOver: false, champ: '', winner: '', places: {}, dead: [], boards: {}, log: [] });
    if (this.players.length <= 1) { s.bestOf = 1; this.start(); return; }
    clearTimeout(this.timer);
    s.phase = 'choose';
  }

  need() { return Math.floor(this.state.bestOf / 2) + 1; }

  onPlayerLeave(id) {
    const s = this.state;
    if (s.phase === 'play' && !s.dead.includes(id) && s.boards[id]) { this.knockOut(id); this.sync(); }
  }

  alive() { return Object.keys(this.state.boards).filter((id) => !this.state.dead.includes(id)); }

  knockOut(id) {
    const s = this.state;
    s.dead.push(id);
    s.places[id] = this.alive().length + 1;
    const left = this.alive();
    // Solo against bots: once every person is out, the robots' places go by score and it's over.
    const isBot = (x) => this.players.find((p) => p.id === x)?.bot;
    if (!s.solo && left.length > 1 && left.every(isBot) && Object.keys(s.boards).some((x) => !isBot(x))) {
      const rank = [...left].sort((a, b) => (s.boards[b]?.score || 0) - (s.boards[a]?.score || 0));
      rank.slice(1).reverse().forEach((x) => { s.dead.push(x); s.places[x] = this.alive().length + 1; });
    }
    if (s.solo ? left.length === 0 : this.alive().length <= 1) {
      const left = this.alive();
      s.phase = 'over';
      if (s.solo) s.winner = id;
      else {
        s.winner = left[0] || id; s.places[s.winner] = 1;
        s.wins[s.winner] = (s.wins[s.winner] || 0) + 1;
        if (s.wins[s.winner] >= this.need()) { s.matchOver = true; s.champ = s.winner; }
      }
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
        return;   // no sync: the TV already has the live board, and the next landed piece saves this too
      }
      case 'game:placed': {     // every piece that lands: { lines } it cleared (0 for none)
        if (s.phase !== 'play' || !s.boards[me] || s.dead.includes(me)) return;
        const n = Math.min(4, Math.max(0, p.lines | 0));
        if (n) s.fx = { id: me, n, k: (s.fx?.k || 0) + 1 };
        const name = (id) => this.players.find((x) => x.id === id)?.name || 'someone';
        // Junk waiting on you gets a full piece of warning: it lands when you place the piece AFTER
        // the one that was falling when it arrived. Clearing 2+ lines knocks waiting junk out first
        // (oldest first); a single clears nothing, so it blocks nothing either.
        s.placedN = s.placedN || {};
        const count = s.placedN[me] = (s.placedN[me] || 0) + 1;
        let power = GARBAGE[n];
        let cancelled = 0, lands = 0;
        const queue = [];
        for (const j of s.incoming[me] || []) {
          const cut = Math.min(power, j.rows);
          power -= cut; cancelled += cut;
          const rows = j.rows - cut;
          if (!rows) continue;
          if (count >= (j.at ?? 0) + 2) lands += rows; else queue.push({ ...j, rows });
        }
        s.incoming[me] = queue;
        if (lands) s.junk[me] = (s.junk[me] || 0) + lands;
        if (cancelled) s.log.unshift(`${name(me)} blocked ${cancelled} junk row${cancelled > 1 ? 's' : ''}!`);
        if (cancelled) s.blocked = { id: me, rows: cancelled, k: (s.blocked?.k || 0) + 1 };
        // Anything left over goes to everyone still playing, and waits for their next piece.
        const send = GARBAGE[n] ? power : 0;
        const targets = this.alive().filter((id) => id !== me);
        if (send && targets.length) {
          for (const to of targets) (s.incoming[to] ||= []).push({ rows: send, from: me, at: s.placedN?.[to] || 0 });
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
      case 'game:best-of': {
        const n = [1, 3, 5].includes(p.n) ? p.n : 0;
        if (s.phase !== 'choose' || !n || !(meta.isBoard || meta.isVip)) return;
        s.bestOf = n;
        this.start();
        break;
      }
      case 'game:again':      // next battle in the match, or a new match once it's decided
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip || p?.noTv)) return;   // no TV: any phone can start it
        if (s.solo || !s.matchOver) this.start(); else this.newMatch();
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
