// The Game of Life. Spin 1-10 and drive along the road. Paydays pay your salary when you pass them.
// You always stop at the big moments: graduation, getting married, buying a house, the fork, retiring.
// Most money at the end (after selling houses, paying back loans, counting kids and LIFE tiles) wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { BOARD, CAREERS, COLLEGE_CAREERS, HOUSES, LIFE_VALUES, EVENTS, SPIN_MAX } from './rules.js';

const RETIRE_BONUS = [100, 60, 30, 10];
export default class LifeEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], turn: 0, p: {}, need: '', offer: [], last: null, moveN: 0, retired: [], winner: [], final: null };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 6);
    this.secret.life = shuffle([...LIFE_VALUES, ...LIFE_VALUES, ...LIFE_VALUES, ...LIFE_VALUES]);
    this.secret.tiles = {};
    s.p = Object.fromEntries(s.seats.map((id) => [id, { pos: 0, money: 10, loans: 0, career: null, college: false, kids: 0, married: false, house: null, life: 0, branch: {}, done: false }]));
    for (const id of s.seats) this.secret.tiles[id] = [];
    Object.assign(s, { phase: 'setup', turn: 0, need: '', retired: [], winner: [], final: null, last: null });
    this.sync();
  }
  get current() { return this.state.seats[this.state.turn]; }
  sync() { const s = this.state; s.current = s.phase === 'play' ? this.current : ''; super.sync(); }
  money(id, amt) {
    const pl = this.state.p[id];
    pl.money += amt;
    while (pl.money < 0) { pl.money += 50; pl.loans += 1; }
  }
  lifeTile(id) { const v = this.secret.life.pop() ?? 100; this.secret.tiles[id].push(v); this.state.p[id].life += 1; }
  offerFor(kind, id) {
    if (kind === 'career') return shuffle(this.state.p[id].college ? [...COLLEGE_CAREERS] : [...CAREERS]).slice(0, 2);
    if (kind === 'house') return shuffle([...HOUSES]).slice(0, 2).sort((a, b) => a.c - b.c);
    return [];
  }
  startTurn() {
    const s = this.state, pl = s.p[this.current];
    s.need = pl.pos === 0 && pl.branch[0] === undefined ? 'start' : 'spin';
    s.offer = [];
  }
  nextTurn() {
    const s = this.state;
    if (s.seats.every((id) => s.p[id].done)) return this.finish();
    do s.turn = (s.turn + 1) % s.seats.length; while (s.p[this.current].done);
    this.startTurn();
    s.moveN += 1;
  }
  apply(id, node) {
    const s = this.state, pl = s.p[id];
    const ev = (list) => {
      const [text, raw] = list[Math.floor(Math.random() * list.length)];
      let amt = raw;
      if (typeof raw === 'string') { const [k, f] = raw.split(/[*/]/); const base = k === 'salary' ? (pl.career?.s || 0) : pl.kids; amt = raw.includes('/') ? Math.round(base / Number(f)) : Math.round(base * Number(f)); }
      this.money(id, amt);
      return { text, amt };
    };
    switch (node.t) {
      case 'act': return ev(EVENTS.act);
      case 'big': return ev(EVENTS.big);
      case 'tax': return ev(EVENTS.tax);
      case 'life': this.lifeTile(id); return { text: 'You got a LIFE tile!', life: true };
      case 'baby': pl.kids += 1; this.lifeTile(id); return { text: "It's a baby! 👶 (+ a LIFE tile)", baby: 1 };
      case 'twins': pl.kids += 2; this.lifeTile(id); return { text: 'Twins! 👶👶 (+ a LIFE tile)', baby: 2 };
      case 'pay': return { text: `Payday! +$${pl.career?.s || 0}k`, amt: 0, pay: true };
      default: return null;
    }
  }
  move(id, steps) {
    const s = this.state, pl = s.p[id], path = [];
    let paid = 0;
    for (let k = 0; k < steps; k++) {
      const node = BOARD[pl.pos];
      if (!node.next.length) break;
      const nx = node.next.length > 1 ? node.next[pl.branch[pl.pos] ?? 0] : node.next[0];
      pl.pos = nx; path.push(nx);
      if (BOARD[nx].t === 'pay' && pl.career) { this.money(id, pl.career.s); paid += pl.career.s; }
      if (['grad', 'marry', 'house', 'fork', 'retire'].includes(BOARD[nx].t)) break;
    }
    return { path, paid };
  }
  land(id) {
    const s = this.state, pl = s.p[id], node = BOARD[pl.pos];
    if (node.t === 'grad') { s.need = 'career'; s.offer = this.offerFor('career', id); return { text: 'Graduation day! 🎓 Pick a career.' }; }
    if (node.t === 'marry') {
      pl.married = true; this.lifeTile(id);
      const spin = 1 + Math.floor(Math.random() * SPIN_MAX), each = spin >= 9 ? 20 : spin >= 5 ? 10 : 5;
      let got = 0;
      for (const o of s.seats) if (o !== id) { this.money(o, -each); got += each; }
      this.money(id, got);
      return { text: `Wedding bells! 💍 Everyone gives a $${each}k gift.`, amt: got };
    }
    if (node.t === 'house') { s.need = 'house'; s.offer = this.offerFor('house', id); return { text: 'Time to buy a house! 🏡' }; }
    if (node.t === 'fork') { s.need = 'fork'; return { text: 'A fork in the road!' }; }
    if (node.t === 'retire') {
      pl.done = true; const bonus = RETIRE_BONUS[s.retired.length] || 0; s.retired.push(id); this.money(id, bonus);
      return { text: `Retired! 🏖️ ${s.retired.length === 1 ? 'First one there' : `Number ${s.retired.length}`}: +$${bonus}k`, amt: bonus };
    }
    return this.apply(id, node);
  }
  finish() {
    const s = this.state, final = {};
    for (const id of s.seats) {
      const pl = s.p[id], tiles = this.secret.tiles[id];
      const house = pl.house ? pl.house.v : 0, kids = pl.kids * 50, life = tiles.reduce((a, v) => a + v, 0), loans = pl.loans * 60;
      final[id] = { cash: pl.money, house, kids, life, tiles, loans, total: pl.money + house + kids + life - loans };
    }
    s.final = final; s.phase = 'over';
    const top = Math.max(...s.seats.map((id) => final[id].total));
    s.winner = s.seats.filter((id) => final[id].total === top);
    s.moveN += 1;
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { s.phase = 'play'; s.turn = 0; this.startTurn(); s.moveN += 1; this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) this.onGameStart(); return; }
    if (s.phase !== 'play' || me !== this.current) return;
    const pl = s.p[me];
    if (type === 'game:start' && s.need === 'start') {
      const college = !!p.college;
      pl.branch[0] = college ? 0 : 1; pl.college = college;
      if (college) { this.money(me, -100); s.last = { by: me, text: 'Off to college! 🎓 Tuition: −$100k (loans)', amt: -100, n: s.moveN }; s.need = 'spin'; }
      else { s.need = 'career'; s.offer = this.offerFor('career', me); s.last = { by: me, text: 'Straight to work! Pick a career.', n: s.moveN }; }
    } else if (type === 'game:career' && s.need === 'career') {
      const c = s.offer[Number(p.i)]; if (!c) return;
      pl.career = c; s.last = { by: me, text: `Now a ${c.n} ${c.e}: salary $${c.s}k`, n: s.moveN };
      if (pl.pos === 0) { s.need = 'spin'; s.offer = []; }   // career path: spin right away
      else return this.nextTurn(), this.sync();
    } else if (type === 'game:house' && s.need === 'house') {
      const h = p.i == null || p.i < 0 ? null : s.offer[Number(p.i)];
      if (h) { this.money(me, -h.c); pl.house = h; s.last = { by: me, text: `Bought the ${h.n} ${h.e} for $${h.c}k`, amt: -h.c, n: s.moveN }; }
      else s.last = { by: me, text: 'Decided to keep renting.', n: s.moveN };
      this.nextTurn();
    } else if (type === 'game:fork' && s.need === 'fork') {
      pl.branch[pl.pos] = p.risky ? 1 : 0;
      s.last = { by: me, text: p.risky ? 'Takes the Risky road! 🎲' : 'Takes the Family path 👨‍👩‍👧', n: s.moveN };
      this.nextTurn();
    } else if (type === 'game:spin' && s.need === 'spin') {
      const spin = 1 + Math.floor(Math.random() * SPIN_MAX);
      const { path, paid } = this.move(me, spin);
      const res = this.land(me) || {};
      s.last = { by: me, spin, path, paid, ...res, n: s.moveN };
      if (!['career', 'house', 'fork'].includes(s.need)) { this.nextTurn(); return this.sync(); }
    } else return;
    s.moveN += 1;
    this.sync();
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    s.seats.splice(i, 1); delete s.p[id];
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    if (s.seats.length < 1 || s.seats.every((x) => s.p[x].done)) this.finish();
    else if (s.phase === 'play') { if (s.p[this.current].done) this.nextTurn(); else this.startTurn(); }
    this.sync();
  }
}
