// Codenames Duet (2 players, or two sides that share a key). Runs on the host screen.
//
// Co-op: both sides see their own side of the key. Together, find all 15 agents.
// Sides take turns giving a one-word clue; the other side guesses. A guess is checked against the
// CLUE-GIVER's key: an agent keeps you going, a bystander ends the turn (and is marked for that
// side only: it can still be an agent for the other side), and an assassin loses the game.
// Every turn uses one timer token. When they run out it's sudden death: no more clues, both sides
// pick words they think are agents for their partner, and any miss loses.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { WORDS } from '../codenames/words.js';

export const TURNS = { normal: 9, easy: 11 };
const OTHER = { A: 'B', B: 'A' };

/** The Duet key: what each card is on side A and side B ('G' agent, 'N' bystander, 'X' assassin). */
export function makeKey() {
  const pairs = [
    ...Array(3).fill('GG'), 'GX', 'XG', 'XX', ...Array(5).fill('GN'), ...Array(5).fill('NG'), 'NX', 'XN', ...Array(7).fill('NN'),
  ];
  const s = shuffle(pairs);
  return { A: s.map((p) => p[0]).join(''), B: s.map((p) => p[1]).join('') };
}

export default class DuetEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',        // lobby | clue | guess | sudden | over
      sides: { A: [], B: [] }, words: [], found: [], neutral: {}, // neutral: index -> ['A'] / ['A','B'] (bystander for that clue-giver)
      giver: 'A', clue: null, guessed: 0, tokens: 9, mode: 'normal', turnN: 0,
      win: null, reason: '', lastPick: null, log: [], error: null, revealKey: null,
    };
    this.secret = { key: null };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    const ids = this.players.map((p) => p.id);
    // Alternate sides by join order; with 2 people it's one each.
    s.sides = { A: ids.filter((_, i) => i % 2 === 0), B: ids.filter((_, i) => i % 2 === 1) };
    this.newGame();
  }

  newGame() {
    const s = this.state;
    const extra = this.extraItems ? this.extraItems('word').map((x) => x.text.split(/\s+/)[0].toLowerCase()) : [];
    s.words = shuffle([...new Set([...WORDS, ...extra])]).slice(0, 25).map((w) => w.toUpperCase());
    this.secret.key = makeKey();
    Object.assign(s, {
      phase: 'clue', found: [], neutral: {}, giver: Math.random() < 0.5 ? 'A' : 'B', clue: null, guessed: 0,
      tokens: TURNS[s.mode] || 9, turnN: 0, win: null, reason: '', lastPick: null, log: [], error: null, revealKey: null,
    });
    this.pushKeys();
    this.sync();
  }

  sideOf(id) { return this.state.sides.A.includes(id) ? 'A' : this.state.sides.B.includes(id) ? 'B' : null; }
  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  sideName(side) { return this.state.sides[side].map((id) => this.nameOf(id)).join(' & ') || `Side ${side}`; }
  log(t) { this.state.log.unshift(t); this.state.log.length = Math.min(this.state.log.length, 4); }
  pushKeys() { for (const side of ['A', 'B']) for (const id of this.state.sides[side]) this.setPrivate(id, { side, key: this.secret.key[side] }); }
  greensLeft(side) { const k = this.secret.key[side]; let n = 0; for (let i = 0; i < 25; i++) if (k[i] === 'G' && !this.state.found.includes(i)) n++; return n; }

  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, side = this.sideOf(me);
    s.error = null;
    if (type === 'game:again' && (meta.isBoard || meta.isVip) && s.phase === 'over') { this.newGame(); return; }
    if (type === 'game:mode' && (meta.isBoard || meta.isVip) && TURNS[p.mode] && s.phase === 'clue' && s.turnN === 0) { s.mode = p.mode; s.tokens = TURNS[p.mode]; this.sync(); return; }
    if (!side) return;
    if (type === 'game:clue' && s.phase === 'clue' && side === s.giver) {
      const word = String(p.word || '').trim().split(/\s+/)[0].toUpperCase().slice(0, 24);
      const number = Math.max(0, Math.min(9, p.number | 0));
      if (!word) { s.error = { to: me, text: 'Type a one-word clue.' }; this.sync(); return; }
      if (s.words.some((w, i) => w === word && !s.found.includes(i))) { s.error = { to: me, text: "Your clue can't be a word on the board." }; this.sync(); return; }
      s.clue = { word, number, by: s.giver };
      s.guessed = 0; s.phase = 'guess';
      this.log(`${this.sideName(s.giver)}: “${word}” ${number}`);
      this.sync(); return;
    }
    if (type === 'game:pick' && s.phase === 'guess' && side === OTHER[s.giver]) { this.pick(p.i, s.giver, side); return; }
    if (type === 'game:pick' && s.phase === 'sudden') { this.pick(p.i, OTHER[side], side, true); return; }
    if (type === 'game:stop' && s.phase === 'guess' && side === OTHER[s.giver] && s.guessed > 0) { this.log(`${this.sideName(side)} stopped guessing`); this.endTurn(); }
  }

  /** `keySide` is whose key the pick is checked against; `by` is who tapped. */
  pick(i, keySide, by, sudden = false) {
    const s = this.state;
    i |= 0;
    if (i < 0 || i > 24 || s.found.includes(i) || (s.neutral[i] || []).includes(keySide)) return;
    const what = this.secret.key[keySide][i];
    s.lastPick = { i, what, by, k: (s.lastPick?.k || 0) + 1 };
    if (what === 'G') {
      s.found.push(i); s.guessed += 1;
      this.log(`${s.words[i]} is an agent! 🟢`);
      if (s.found.length === 15) return this.finish(true, 'All 15 agents found!');
      // If the guesser just found the last agent the clue-giver had, the turn ends.
      if (!sudden && this.greensLeft(keySide) === 0) { this.log(`${this.sideName(keySide)} has no agents left`); this.endTurn(); return; }
      this.sync(); return;
    }
    if (what === 'X') return this.finish(false, `${s.words[i]} was an assassin 💀`);
    // Bystander.
    if (sudden) return this.finish(false, `${s.words[i]} was a bystander in sudden death`);
    (s.neutral[i] ||= []).push(keySide);
    this.log(`${s.words[i]} is a bystander`);
    this.endTurn();
  }

  endTurn() {
    const s = this.state;
    s.tokens -= 1; s.turnN += 1; s.clue = null; s.guessed = 0;
    if (s.tokens <= 0) {
      s.phase = 'sudden';
      this.log('Out of time! Sudden death: pick agents for your partner. One miss loses.');
      this.sync(); return;
    }
    // Sides swap, unless the next side has no agents left to point at.
    const next = OTHER[s.giver];
    s.giver = this.greensLeft(next) ? next : s.giver;
    s.phase = 'clue';
    this.sync();
  }

  finish(won, reason) {
    const s = this.state;
    s.phase = 'over'; s.win = won; s.reason = reason; s.revealKey = this.secret.key;
    this.log(won ? '🎉 Mission complete!' : 'Mission failed');
    this.sync();
  }
}
