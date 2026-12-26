// Azul. Take every tile of one color from a factory (the rest slide to the middle) or from the middle
// (first one there takes the first-player marker). Put them in one pattern line; extras fall to the
// floor. When the tiles run out, full lines move a tile to the wall and score. A finished row ends it.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { FIRST, emptyBoard, lineOk, wallCol, placePoints, floorPenalty, endBonus, factoriesFor } from './rules.js';

export default class AzulEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], turn: 0, round: 0, factories: [], center: [], boards: {}, scores: {}, starter: 0, last: null, tally: null, moveN: 0, winner: [], bagLeft: 0 };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 4);
    this.secret.bag = shuffle([0, 1, 2, 3, 4].flatMap((c) => Array(20).fill(c)));
    this.secret.lid = [];
    Object.assign(s, { phase: 'setup', round: 0, starter: 0, winner: [], tally: null, boards: Object.fromEntries(s.seats.map((id) => [id, emptyBoard()])), scores: Object.fromEntries(s.seats.map((id) => [id, 0])) });
    this.sync();
  }
  draw() {
    if (!this.secret.bag.length) { this.secret.bag = shuffle(this.secret.lid); this.secret.lid = []; }
    return this.secret.bag.pop();
  }
  newRound() {
    const s = this.state;
    s.factories = Array.from({ length: factoriesFor(s.seats.length) }, () => { const f = []; for (let k = 0; k < 4; k++) { const t = this.draw(); if (t !== undefined) f.push(t); } return f; });
    s.center = [FIRST];
    s.round += 1; s.phase = 'play'; s.turn = s.starter; s.tally = null; s.last = null;
    s.moveN += 1;
  }
  get current() { return this.state.seats[this.state.turn]; }
  sync() { const s = this.state; s.current = s.phase === 'play' ? this.current : ''; s.bagLeft = this.secret.bag ? this.secret.bag.length : 0; super.sync(); }
  tileUp() {
    const s = this.state, tally = {};
    let ends = false;
    for (const id of s.seats) {
      const b = s.boards[id], t = { placed: [], pts: 0, floor: 0 };
      b.lines.forEach((ln, r) => {
        if (ln.c >= 0 && ln.n === r + 1) {
          const c = wallCol(r, ln.c);
          b.wall[r][c] = true;
          const p = placePoints(b.wall, r, c);
          t.placed.push({ r, c, p }); t.pts += p;
          for (let k = 0; k < r; k++) this.secret.lid.push(ln.c);
          b.lines[r] = { c: -1, n: 0 };
        }
      });
      t.floor = floorPenalty(b.floor.length);
      if (b.floor.includes(FIRST)) s.starter = s.seats.indexOf(id);
      for (const x of b.floor) if (x !== FIRST) this.secret.lid.push(x);
      b.floor = [];
      s.scores[id] = Math.max(0, s.scores[id] + t.pts + t.floor);
      if (b.wall.some((row) => row.every(Boolean))) ends = true;
      tally[id] = t;
    }
    s.tally = tally; s.moveN += 1;
    if (ends) {
      for (const id of s.seats) { const eb = endBonus(s.boards[id].wall); tally[id].bonus = eb; s.scores[id] += eb.pts; }
      const top = Math.max(...s.seats.map((id) => s.scores[id]));
      let best = s.seats.filter((id) => s.scores[id] === top);
      if (best.length > 1) { const rows = (id) => s.boards[id].wall.filter((r) => r.every(Boolean)).length; const m = Math.max(...best.map(rows)); best = best.filter((id) => rows(id) === m); }
      s.winner = best; s.phase = 'over';
    } else s.phase = 'roundover';
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) this.onGameStart(); return; }
    if (type !== 'game:take' || s.phase !== 'play' || me !== this.current) return;
    const color = Number(p.color), line = Number(p.line), src = p.from === 'center' ? -1 : Number(p.from);
    const pool = src < 0 ? s.center : s.factories[src];
    if (!pool || !pool.includes(color)) return;
    const b = s.boards[me];
    if (line >= 0 && !(line < 5 && lineOk(b, line, color))) return;
    const got = pool.filter((t) => t === color).length;
    const toFloor = [];
    if (src < 0) { s.center = s.center.filter((t) => t !== color); if (s.center.includes(FIRST)) { s.center = s.center.filter((t) => t !== FIRST); toFloor.push(FIRST); } }
    else { s.center.push(...pool.filter((t) => t !== color)); s.factories[src] = []; }
    let n = got;
    if (line >= 0) { const ln = b.lines[line]; const room = line + 1 - ln.n; const put = Math.min(room, n); b.lines[line] = { c: color, n: ln.n + put }; n -= put; }
    for (let k = 0; k < n; k++) toFloor.push(color);
    for (const t of toFloor) { if (b.floor.length < 7) b.floor.push(t); else if (t !== FIRST) this.secret.lid.push(t); else { if (b.floor[6] !== FIRST) this.secret.lid.push(b.floor[6]); b.floor[6] = FIRST; } }
    s.last = { by: me, color, got, from: src, line, n: s.moveN };
    s.moveN += 1;
    if (s.factories.every((f) => !f.length) && !s.center.filter((t) => t !== FIRST).length) this.tileUp();
    else s.turn = (s.turn + 1) % s.seats.length;
    this.sync();
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    if (s.starter >= s.seats.length) s.starter = 0;
    if (s.seats.length < 2) { s.phase = 'over'; s.winner = [...s.seats]; }
    this.sync();
  }
}
