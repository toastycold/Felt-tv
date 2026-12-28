// Shut the Box. Runs on the host screen (or the phone in solo). Everyone has their own row of tiles.
// Turns go around the table one roll at a time: roll, shut tiles that add up, pass the dice. Roll a
// number you can't make and you're out for the round with whatever's still open as your score.
// Shut every tile and you score zero. Lowest total wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { combos, diceChoices, diceFor, sum } from './rules.js';

export default class ShutEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', rounds: 1, top: 12, seats: [], open: {}, turn: 0, starter: 0, round: 0, dice: [], rolled: false, stuck: false, totals: {}, roundPts: {}, done: {}, shut: {}, moveN: 0, last: null, winner: [] };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 8);
    Object.assign(s, { phase: 'setup', round: 0, totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [], starter: 0 });
    this.sync();
  }

  newRound() {
    const s = this.state;
    const tiles = Array.from({ length: s.top }, (_, i) => i + 1);
    Object.assign(s, {
      phase: 'play', round: s.round + 1, open: Object.fromEntries(s.seats.map((id) => [id, [...tiles]])), done: {}, shut: {}, roundPts: {},
      turn: s.starter % s.seats.length, dice: [], rolled: false, stuck: false, last: null,
    });
    s.starter += 1;
    s.moveN += 1;
  }

  get current() { return this.state.seats[this.state.turn]; }

  sync() { this.state.current = this.state.phase === 'play' ? this.current : ''; super.sync(); }

  /** One roll per turn: pass the dice to the next player still in the round. */
  passTurn() {
    const s = this.state;
    s.dice = []; s.rolled = false; s.stuck = false;
    s.moveN += 1;
    for (let k = 1; k <= s.seats.length; k++) { const i = (s.turn + k) % s.seats.length; if (!s.done[s.seats[i]]) { s.turn = i; return; } }
  }

  /** This player is out of the round (stuck, or shut the box): what's still open is their score. */
  finishTurn() {
    const s = this.state, id = this.current;
    s.roundPts[id] = sum(s.open[id]);
    s.done[id] = true;
    if (!s.open[id].length) s.shut[id] = true;
    s.last = { by: id, kind: s.open[id].length ? 'stuck' : 'shut', pts: s.roundPts[id], n: s.moveN };
    s.dice = []; s.rolled = false; s.stuck = false;
    s.moveN += 1;
    // Next player around the table who hasn't gone yet.
    for (let k = 1; k <= s.seats.length; k++) { const i = (s.turn + k) % s.seats.length; if (!s.done[s.seats[i]]) { s.turn = i; return; } }
    // Everyone's gone: score the round.
    for (const x of s.seats) s.totals[x] += s.roundPts[x] || 0;
    if (s.round >= s.rounds) {
      s.phase = 'over';
      const low = Math.min(...s.seats.map((x) => s.totals[x]));
      s.winner = s.seats.filter((x) => s.totals[x] === low);
    } else s.phase = 'roundover';
  }

  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') {
      if (s.phase !== 'setup' || !boss) return;
      if (p.rounds === 'add') s.rounds = Math.min(20, s.rounds + 1);
      else if (p.rounds === 'less') s.rounds = Math.max(1, s.rounds - 1);
      else if (Number.isInteger(p.rounds) && p.rounds >= 1 && p.rounds <= 20) s.rounds = p.rounds;
      if ([9, 10, 12, 15].includes(p.top)) s.top = p.top;
      return this.sync();
    }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'roundover' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) { Object.assign(s, { phase: 'setup', round: 0, totals: Object.fromEntries(s.seats.map((id) => [id, 0])), winner: [], starter: 0 }); this.sync(); } return; }
    if (s.phase !== 'play' || me !== this.current || s.stuck) return;
    const open = s.open[me];
    if (type === 'game:roll') {
      if (s.rolled) return;
      const want = p.n != null ? Number(p.n) : p.one ? 1 : diceFor(s.top);
      const n = diceChoices(open, s.top).includes(want) ? want : diceFor(s.top);
      s.dice = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
      s.rolled = true;
      s.moveN += 1;
      s.last = { by: me, kind: 'roll', dice: s.dice, n: s.moveN };
      s.rollN = s.moveN;
      if (!combos(open, sum(s.dice)).length) {
        // No way to make it: the turn ends after a moment so everyone sees the roll.
        s.stuck = true;
        const n = s.moveN;
        setTimeout(() => { if (this.state.stuck && this.state.moveN === n) { this.finishTurn(); this.sync(); } }, 2200);
      }
    } else if (type === 'game:shut') {
      if (!s.rolled) return;
      const pick = [...new Set((p.tiles || []).map(Number))];
      if (!pick.length || !pick.every((t) => open.includes(t)) || sum(pick) !== sum(s.dice)) return;
      s.open[me] = open.filter((t) => !pick.includes(t));
      // House rule: doubles roll again.
      const again = s.dice.length > 1 && new Set(s.dice).size < s.dice.length && s.open[me].length > 0;
      s.last = { by: me, kind: 'shut-tiles', tiles: pick, n: s.moveN, again };
      s.flip = { by: me, tiles: pick, n: s.moveN };   // only these tiles animate
      s.moveN += 1;
      if (!s.open[me].length) this.finishTurn();   // shut the box!
      else if (again) { s.rolled = false; }         // same player rolls again
      else this.passTurn();                         // one roll per turn
    } else return;
    this.sync();
  }

  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    const wasTurn = s.phase === 'play' && i === s.turn;
    s.seats.splice(i, 1);
    if (s.turn > i) s.turn -= 1;
    if (s.turn >= s.seats.length) s.turn = 0;
    if (s.seats.length < 1) { s.phase = 'over'; s.winner = []; }
    else if (wasTurn) { s.dice = []; s.rolled = false; s.stuck = false; }
    this.sync();
  }
}
