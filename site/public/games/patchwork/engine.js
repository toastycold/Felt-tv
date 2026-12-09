// Patchwork for Felt (2 players; anyone else watches). Runs on the host screen.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { PATCHES, BY_ID, START_PATCH, END, INCOME_AT, LEATHER_AT, N, fits, matchesShape, has7x7, market, score } from './rules.js';

const fresh = () => ({ pos: 0, buttons: 5, income: 0, quilt: Array(N * N).fill(0), bonus: false });

export default class PatchworkEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',     // lobby | play | leather | over
      seats: [], p: {}, ring: [], token: 0, top: '', turn: '',
      leathersLeft: [...LEATHER_AT], leatherFor: '', leatherN: 0, bonusBy: '',
      last: null, k: 0, winner: '', final: null, log: [], error: null,
    };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.slice(0, 2).map((p) => p.id);
    s.p = Object.fromEntries(s.seats.map((id) => [id, fresh()]));
    // Patches in a circle; the little 1x2 sits just before the token, so the next 3 are fresh ones.
    s.ring = [...shuffle(PATCHES.map((p) => p.id).filter((id) => id !== START_PATCH)), START_PATCH];
    Object.assign(s, { token: 0, phase: 'play', leathersLeft: [...LEATHER_AT], leatherFor: '', leatherN: 0, bonusBy: '', last: null, k: 0, winner: '', final: null, log: [], error: null });
    s.top = s.seats[Math.floor(Math.random() * s.seats.length)];   // whoever is "on top" at the start goes first
    this.whoseTurn();
    this.log(`${this.nameOf(s.turn)} goes first`);
    this.sync();
  }

  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  /** Something that just happened, for the "what just happened" feed on the phones and TV. */
  ev(e) { (this.events ||= []).push(e); }
  sync() {
    const s = this.state;
    if (this.events?.length) { s.news = { k: (s.news?.k || 0) + 1, items: this.events }; this.events = []; }
    super.sync();
  }
  log(t) { this.state.log.unshift(t); this.state.log.length = Math.min(this.state.log.length, 4); }
  other(id) { return this.state.seats.find((x) => x !== id); }

  /** The player furthest behind goes; if tied, the one who arrived last (on top). */
  whoseTurn() {
    const s = this.state, [a, b] = s.seats;
    if (!b) { s.turn = a; return; }
    const pa = s.p[a].pos, pb = s.p[b].pos;
    s.turn = pa < pb ? a : pb < pa ? b : s.top;
  }

  /** Move a player forward, paying income and handing out leather patches they pass. */
  moveTo(id, to) {
    const s = this.state, me = s.p[id], from = me.pos;
    to = Math.min(END, to);
    for (const at of INCOME_AT) if (at > from && at <= to && me.income) { me.buttons += me.income; this.ev({ t: 'income', id, n: me.income }); this.log(`${this.nameOf(id)} collected ${me.income} button${me.income === 1 ? '' : 's'} of income`); }
    let leathers = 0;
    s.leathersLeft = s.leathersLeft.filter((at) => { if (at > from && at <= to) { leathers++; return false; } return true; });
    me.pos = to;
    s.top = id;
    if (leathers) { this.ev({ t: 'leather', id }); s.phase = 'leather'; s.leatherFor = id; s.leatherN = leathers; this.log(`${this.nameOf(id)} got a leather patch to sew on`); }
  }

  afterSew(id) {
    const s = this.state, me = s.p[id];
    if (!s.bonusBy && has7x7(me.quilt)) { s.bonusBy = id; me.bonus = true; this.ev({ t: 'bonus', id }); this.log(`${this.nameOf(id)} finished a 7×7 square: +7 bonus! 🏅`); }
  }

  endTurn() {
    const s = this.state;
    if (s.phase === 'leather') { this.sync(); return; }
    if (s.seats.every((id) => s.p[id].pos >= END)) {
      s.phase = 'over';
      s.final = Object.fromEntries(s.seats.map((id) => [id, score(s.p[id])]));
      const [a, b] = s.seats;
      // Ties go to whoever reached the end first (that's the one NOT on top).
      s.winner = !b ? a : s.final[a] > s.final[b] ? a : s.final[b] > s.final[a] ? b : this.other(s.top);
      this.ev({ t: 'end' });
      this.log(`${this.nameOf(s.winner)} wins with ${s.final[s.winner]} points! 🧵`);
      this.sync(); return;
    }
    this.whoseTurn();
    this.sync();
  }

  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId;
    s.error = null;
    if (type === 'game:again' && (meta.isBoard || meta.isVip) && s.phase === 'over') { this.onGameStart(); return; }
    if (!s.seats.includes(me)) return;
    const pl = s.p[me];
    const fail = (text) => { s.error = { to: me, text }; this.sync(); };

    if (type === 'game:leather' && s.phase === 'leather' && s.leatherFor === me) {
      const [r, c] = p.cell || [];
      if (!fits(pl.quilt, [[r, c]])) return fail('Pick an empty square.');
      pl.quilt[r * N + c] = -1;
      this.ev({ t: 'sewleather', id: me });
      s.last = { id: me, cells: [[r, c]], patch: -1, k: ++s.k };
      s.leatherN -= 1;
      this.afterSew(me);
      if (!s.leatherN) { s.phase = 'play'; s.leatherFor = ''; this.endTurn(); } else this.sync();
      return;
    }
    if (s.phase !== 'play' || s.turn !== me) return;

    if (type === 'game:advance') {
      const opp = this.other(me);
      const to = Math.min(END, (opp ? s.p[opp].pos : pl.pos) + 1);
      const gain = to - pl.pos;
      if (gain <= 0) return;
      pl.buttons += gain;
      this.ev({ t: 'advance', id: me, n: gain, spaces: to - pl.pos });
      this.log(`${this.nameOf(me)} skipped ahead and took ${gain} button${gain === 1 ? '' : 's'}`);
      s.last = { id: me, advance: gain, k: ++s.k };
      this.moveTo(me, to);
      this.endTurn();
      return;
    }
    if (type === 'game:buy') {
      const id = p.patch, choices = market(s.ring, s.token);
      if (!choices.includes(id)) return fail('That patch isn’t one of the next three.');
      const patch = BY_ID[id];
      if (patch.cost > pl.buttons) return fail(`That costs ${patch.cost} buttons. You have ${pl.buttons}.`);
      const cells = (p.cells || []).map(([r, c]) => [r | 0, c | 0]);
      if (cells.length !== patch.cells.length || !matchesShape(id, cells) || !fits(pl.quilt, cells)) return fail('It doesn’t fit there.');
      pl.buttons -= patch.cost;
      pl.income += patch.buttons;
      this.ev({ t: 'buy', id: me, patch: id, cost: patch.cost, time: patch.time, plus: patch.buttons });
      for (const [r, c] of cells) pl.quilt[r * N + c] = id;
      const idx = s.ring.indexOf(id);
      s.ring.splice(idx, 1);
      s.token = s.ring.length ? idx % s.ring.length : 0;
      s.last = { id: me, cells, patch: id, k: ++s.k };
      this.log(`${this.nameOf(me)} sewed on a patch (${patch.cost} buttons, ${patch.time} time${patch.buttons ? `, +${patch.buttons} income` : ''})`);
      this.afterSew(me);
      this.moveTo(me, pl.pos + patch.time);
      this.endTurn();
    }
  }
}
