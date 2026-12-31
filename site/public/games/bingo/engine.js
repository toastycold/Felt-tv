// Bingo. Runs on the host screen: the TV calls numbers, everyone marks their own card on their phone.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';

export const LETTERS = 'BINGO';
export const letterOf = (n) => LETTERS[Math.floor((n - 1) / 15)];
export const PATTERNS = {
  line: { name: 'Any line', blurb: 'Every new row, column or diagonal wins; a blackout ends the game' },
  corners: { name: 'Four corners', blurb: 'All four corners' },
  x: { name: 'Big X', blurb: 'Both diagonals' },
  frame: { name: 'Picture frame', blurb: 'All the way around the edge' },
  blackout: { name: 'Blackout', blurb: 'Every square on the card' },
};
export const SPEEDS = [0, 5, 8, 12, 20];   // seconds between calls; 0 = the TV/VIP taps Next
const CLAIM_GRACE_MS = 3000;            // others who also had bingo on the same number still win

/** Lines a pattern needs (each line is a list of card cells 0-24, read across). Any one line wins for 'line'. */
const ROWS = [0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c));
const COLS = [0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c));
const D1 = [0, 6, 12, 18, 24], D2 = [4, 8, 12, 16, 20];
export function winningCells(pattern, ok, used = []) {
  const all = (cells) => cells.every((i) => ok[i]);
  // A line you already won with doesn't count again; a new line on the same card does.
  if (pattern === 'line') return [...ROWS, ...COLS, D1, D2].find((l) => all(l) && !used.includes(l.join(','))) || null;
  const need = {
    corners: [0, 4, 20, 24],
    x: [...new Set([...D1, ...D2])],
    frame: [...new Set([...ROWS[0], ...ROWS[4], ...COLS[0], ...COLS[4]])],
    blackout: [...Array(25).keys()],
  }[pattern];
  return need && all(need) && !used.includes(need.join(',')) ? need : null;
}

/** A card: 5 columns, B 1-15, I 16-30, N 31-45, G 46-60, O 61-75, stored row by row. Center (12) is free (0). */
export function newCard() {
  const cols = [0, 1, 2, 3, 4].map((c) => shuffle(Array.from({ length: 15 }, (_, i) => c * 15 + i + 1)).slice(0, 5));
  const card = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) card.push(cols[c][r]);
  card[12] = 0;
  return card;
}

export const defaultTheme = () => {
  const d = new Date();
  return (d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6)) ? 'christmas' : 'classic';
};

export default class BingoEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',     // lobby | setup | play | won
      pattern: 'line', speed: 12, theme: defaultTheme(), paused: false,
      calls: [], current: 0, nextAt: 0, gameNo: 0,
      winners: [],        // { id, cells, card }
      bingos: {},         // how many bingos (lines, blackouts, wins) each person has had in this room
      lines: [],          // Any line mode: every line someone got this game { id, cells, card, n }
      flash: null,        // the newest line, for the TV's banner
      wonAt: 0, bad: null,
    };
  }

  onGameStart() {
    super.onGameStart();
    this.state.phase = 'setup';
    this.sync();
  }

  onPlayerJoin(id) {
    // Someone joining mid-game gets a card straight away.
    if (this.secret.cards && !this.secret.cards[id]) { this.secret.cards[id] = newCard(); this.secret.marks[id] = []; this.sync(); }
  }

  newGame() {
    const s = this.state;
    this.secret.cards = Object.fromEntries(this.players.map((p) => [p.id, newCard()]));
    this.secret.marks = Object.fromEntries(this.players.map((p) => [p.id, []]));
    this.secret.bag = shuffle(Array.from({ length: 75 }, (_, i) => i + 1));
    this.secret.used = {};
    Object.assign(s, { phase: 'play', calls: [], current: 0, winners: [], lines: [], flash: null, wonAt: 0, bad: null, paused: false });
    s.gameNo += 1;
    this.schedule(3000);
  }

  sync() {
    const s = this.state;
    for (const p of this.players) {
      this.setPrivate(p.id, { card: this.secret.cards?.[p.id] || null, marks: this.secret.marks?.[p.id] || [] });
    }
    super.sync();
  }

  /** Call the next number in `ms` (auto mode), or just wait for Next (manual). */
  schedule(ms) {
    const s = this.state;
    clearTimeout(this.timer);
    if (s.phase !== 'play' || s.paused || !s.speed) { s.nextAt = 0; return; }
    const wait = ms ?? s.speed * 1000;
    s.nextAt = Date.now() + wait;
    this.timer = setTimeout(() => { this.call(); this.sync(); }, wait);
  }

  call() {
    const s = this.state;
    if (s.phase !== 'play' || !this.secret.bag.length) return;
    const n = this.secret.bag.pop();
    s.calls.push(n);
    s.current = n;
    this.schedule();
  }

  onResume() { if (this.state.phase === 'play') this.schedule(Math.max(1000, this.state.nextAt - Date.now())); }

  claim(id) {
    const s = this.state;
    const card = this.secret.cards[id];
    if (!card || s.winners.some((w) => w.id === id)) return;
    const used = ((this.secret.used ||= {})[id] ||= []);
    const called = new Set(s.calls);
    const marks = new Set(this.secret.marks[id]);
    // A square counts if you marked it and its number has really been called (the free center always counts).
    const ok = card.map((n, i) => n === 0 || (marks.has(i) && called.has(n)));
    if (s.pattern === 'line') {
      // Any line: every new line wins (and the calling goes on), until someone blacks out the card.
      const full = winningCells('blackout', ok, used);
      if (full) {
        used.push(full.join(','));
        s.winners.push({ id, cells: full, card });
        (s.bingos ||= {})[id] = (s.bingos[id] || 0) + 1;
        if (s.phase === 'play') { s.phase = 'won'; s.wonAt = Date.now(); clearTimeout(this.timer); s.nextAt = 0; }
        return;
      }
      if (s.phase !== 'play') return;
      let got = 0, line;
      while ((line = winningCells('line', ok, used))) { used.push(line.join(',')); s.lines.push({ id, cells: line, card, n: s.calls.length }); s.flash = { id, cells: line, card, n: s.calls.length, at: Date.now() }; got++; (s.bingos ||= {})[id] = (s.bingos[id] || 0) + 1; }
      if (!got) { s.bad = { id, n: (s.bad?.n || 0) + 1 }; return; }
      // Give everyone a moment to see it on the TV before the next number.
      if (s.speed && !s.paused) this.schedule(Math.max(5000, s.nextAt - Date.now()));
      return;
    }
    const cells = winningCells(s.pattern, ok, used);
    if (!cells) { s.bad = { id, n: (s.bad?.n || 0) + 1 }; return; }
    used.push(cells.join(','));
    s.winners.push({ id, cells, card });
    (s.bingos ||= {})[id] = (s.bingos[id] || 0) + 1;
    if (s.phase === 'play') { s.phase = 'won'; s.wonAt = Date.now(); clearTimeout(this.timer); s.nextAt = 0; }
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const boss = meta.isBoard || meta.isVip;
    switch (type) {
      case 'game:setup':
        // Settings can change any time, even mid-game (the speed restarts the clock).
        if (!boss || !['setup', 'won', 'play'].includes(s.phase)) return;
        if (p.pattern && PATTERNS[p.pattern]) s.pattern = p.pattern;
        if (p.speed !== undefined && SPEEDS.includes(Number(p.speed))) {
          s.speed = Number(p.speed);
          if (s.phase === 'play') this.schedule(s.speed ? 2000 : 0);
        }
        if (p.theme === 'christmas' || p.theme === 'classic') s.theme = p.theme;
        break;
      case 'game:start':
        if (!boss || !['setup', 'won'].includes(s.phase)) return;
        this.newGame();
        break;
      case 'game:next':
        // Manual calling, or skipping the wait in auto mode.
        if (!boss || s.phase !== 'play') return;
        this.call();
        break;
      case 'game:pause':
        if (!boss || s.phase !== 'play') return;
        s.paused = !s.paused;
        this.schedule(s.paused ? undefined : 2000);
        break;
      case 'game:speed':
        if (!boss || !SPEEDS.includes(Number(p.speed))) return;
        s.speed = Number(p.speed);
        if (s.phase === 'play') this.schedule(s.speed ? 2000 : 0);
        break;
      case 'game:theme':
        if (!boss || !['christmas', 'classic'].includes(p.theme)) return;
        s.theme = p.theme;
        break;
      case 'game:mark': {
        const i = Number(p.i);
        const marks = this.secret.marks?.[me];
        if (!marks || !(i >= 0 && i < 25) || i === 12) return;
        const k = marks.indexOf(i);
        if (k >= 0) marks.splice(k, 1); else marks.push(i);
        break;
      }
      case 'game:bingo':
        if (!this.secret.cards?.[me]) return;
        if (s.phase === 'play' || (s.phase === 'won' && Date.now() - s.wonAt < CLAIM_GRACE_MS)) this.claim(me);
        else return;
        break;
      case 'game:keep-going':
        // Same cards, keep calling for the next winner.
        if (!boss || s.phase !== 'won' || s.pattern === 'line') return;
        // Winners can win again with a different line; this round's winners list starts fresh.
        s.phase = 'play';
        s.winners = [];
        this.schedule(2500);
        break;
      case 'game:new':
        // From the winner screen, or mid-game to change the pattern or speed.
        if (!boss || !['won', 'play'].includes(s.phase)) return;
        s.phase = 'setup';
        clearTimeout(this.timer);
        break;
      default:
        return;
    }
    this.sync();
  }

  destroy() { clearTimeout(this.timer); }
}
