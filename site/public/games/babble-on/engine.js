// Babble On. Runs on the host screen.
// Teams take turns. The TV shows a card of real words that, said out loud, sound like a common
// phrase. The team on the clock says it over and over until someone hears the phrase.
// The other team's phones show the answer, so they judge. Type a guess to be checked automatically.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { PHRASES } from './phrases.js';

export const TEAMS = ['red', 'blue'];
export const TEAM_NAME = { red: 'Red', blue: 'Blue', all: 'Everyone' };
const TURN_MS = 60_000;
const TURNS_EACH = 3;

export const norm = (t) => String(t || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');

function dist(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return d[b.length];
}

/** Close enough? Ignores spaces, punctuation, a leading "a"/"the", and a typo or two in long phrases. */
export function matches(guess, answer) {
  const strip = (x) => norm(String(x).replace(/^(a|an|the)\s+/i, ''));
  const g = strip(guess), a = strip(answer);
  if (!g) return false;
  if (g === a || norm(guess) === norm(answer)) return true;
  return a.length >= 8 && dist(g, a) <= (a.length >= 14 ? 2 : 1);
}

export default class BabbleEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',       // lobby | teams | ready | play | turnover | over
      coop: false,
      teams: { red: [], blue: [] },
      scores: { red: 0, blue: 0, all: 0 },
      turn: '', turnNo: 0, turnsTotal: 0,
      card: '', hint: '', deadline: 0,
      got: [],              // cards solved this turn: { card, answer, by }
      missed: null,         // the card on screen when time ran out { card, answer }
      passed: [],           // { card, answer }
      flash: null,          // { kind: 'got' | 'pass', answer, by, n } last thing that happened
      winner: '',
    };
  }

  teamOf(id) {
    return TEAMS.find((t) => this.state.teams[t].includes(id)) || '';
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    const n = this.players.length;
    s.coop = n < 4;
    s.teams = { red: [], blue: [] };
    if (!s.coop) this.players.forEach((p, i) => s.teams[TEAMS[i % 2]].push(p.id));
    s.scores = { red: 0, blue: 0, all: 0 };
    s.turnNo = 0;
    s.turnsTotal = s.coop ? TURNS_EACH : TURNS_EACH * 2;
    s.winner = '';
    const extra = this.extraItems('phrase').filter((x) => x.card && x.answer).map((x) => ({ hint: x.hint || 'Phrase', card: x.card, answer: x.answer }));
    this.secret.deck = shuffle([...PHRASES, ...extra]);
    s.phase = s.coop ? 'ready' : 'teams';
    if (s.coop) s.turn = 'all';
    this.sync();
  }

  /** The answer goes to the judges (the other team), and to the team on the clock once a card is over. */
  sync() {
    const s = this.state;
    for (const p of this.players) {
      const judge = s.phase === 'play' && !s.coop && this.teamOf(p.id) && this.teamOf(p.id) !== s.turn;
      this.setPrivate(p.id, judge ? { answer: this.secret.current?.answer } : {});
    }
    s.waiting = s.phase === 'play' ? (s.coop ? this.players.map((p) => p.id) : s.teams[s.turn] || []) : [];
    super.sync();
  }

  drawCard() {
    const s = this.state;
    if (!this.secret.deck.length) this.secret.deck = shuffle([...PHRASES]);
    this.secret.current = this.secret.deck.pop();
    s.card = this.secret.current.card;
    s.hint = this.secret.current.hint;
  }

  startTurn() {
    const s = this.state;
    s.turnNo += 1;
    Object.assign(s, { phase: 'play', got: [], passed: [], missed: null, flash: null, deadline: Date.now() + TURN_MS });
    this.drawCard();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.endTurn(); this.sync(); }, TURN_MS + 300);
  }

  endTurn() {
    const s = this.state;
    if (s.phase !== 'play') return;
    clearTimeout(this.timer);
    s.missed = { card: s.card, answer: this.secret.current.answer };
    // The unsolved card goes back in the deck for later.
    this.secret.deck.unshift(this.secret.current);
    s.card = ''; s.hint = ''; s.deadline = 0;
    s.phase = s.turnNo >= s.turnsTotal ? 'over' : 'turnover';
    if (s.phase === 'over') {
      s.winner = s.coop ? 'all' : s.scores.red === s.scores.blue ? 'tie' : s.scores.red > s.scores.blue ? 'red' : 'blue';
    }
  }

  solved(by) {
    const s = this.state;
    const answer = this.secret.current.answer;
    s.got.push({ card: s.card, answer, by });
    s.scores[s.turn] = (s.scores[s.turn] || 0) + 1;
    s.flash = { kind: 'got', answer, by, n: (s.flash?.n || 0) + 1 };
    this.drawCard();
  }

  onPlayerJoin(id) {
    const s = this.state;
    if (!this.hasStarted || s.coop || this.teamOf(id)) return;
    s.teams[s.teams.red.length <= s.teams.blue.length ? 'red' : 'blue'].push(id);
    this.sync();
  }

  onPlayerLeave(id) {
    const s = this.state;
    for (const t of TEAMS) s.teams[t] = s.teams[t].filter((x) => x !== id);
    if (this.hasStarted) this.sync();
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const boss = meta.isBoard || meta.isVip;
    const mine = s.coop ? 'all' : this.teamOf(me);
    // The host screen reloaded mid-turn and lost its timer: end the turn on the next tap.
    if (s.phase === 'play' && Date.now() > s.deadline + 1000) { this.endTurn(); this.sync(); return; }
    switch (type) {
      case 'game:join-team':
        if (s.phase !== 'teams' || !TEAMS.includes(p.team) || meta.isBoard || mine === p.team) return;
        for (const t of TEAMS) s.teams[t] = s.teams[t].filter((x) => x !== me);
        s.teams[p.team].push(me);
        break;
      case 'game:begin':
        if (s.phase !== 'teams' || !boss) return;
        if (!s.teams.red.length || !s.teams.blue.length) return;
        s.turn = Math.random() < 0.5 ? 'red' : 'blue';
        s.phase = 'ready';
        break;
      case 'game:go':
        if (s.phase !== 'ready' || !boss) return;
        this.startTurn();
        break;
      case 'game:guess': {
        if (s.phase !== 'play' || meta.isBoard || mine !== s.turn) return;
        const guess = String(p.text || '').slice(0, 60);
        if (matches(guess, this.secret.current.answer)) this.solved(me);
        else s.flash = { kind: 'miss', by: me, guess, n: (s.flash?.n || 0) + 1 };
        break;
      }
      case 'game:got':
        // A judge (the other team) heard the right phrase out loud.
        if (s.phase !== 'play' || s.coop || !mine || mine === s.turn) return;
        this.solved('');
        break;
      case 'game:pass':
        if (s.phase !== 'play' || !(mine === s.turn || (!s.coop && mine) || meta.isBoard)) return;
        s.passed.push({ card: s.card, answer: this.secret.current.answer });
        s.flash = { kind: 'pass', answer: this.secret.current.answer, n: (s.flash?.n || 0) + 1 };
        this.drawCard();
        break;
      case 'game:next-turn':
        if (s.phase !== 'turnover' || !boss) return;
        if (!s.coop) s.turn = s.turn === 'red' ? 'blue' : 'red';
        s.phase = 'ready';
        break;
      case 'game:play-again':
        if (s.phase !== 'over' || !boss) return;
        this.onGameStart();
        return;
      default:
        return;
    }
    this.sync();
  }

  /** The host screen reloaded: restart the turn clock (or end the turn if time already ran out). */
  onResume() {
    const s = this.state;
    if (s.phase !== 'play') return;
    clearTimeout(this.timer);
    const left = s.deadline - Date.now();
    if (left <= 0) { this.endTurn(); this.sync(); return; }
    this.timer = setTimeout(() => { this.endTurn(); this.sync(); }, left + 300);
  }

  destroy() { clearTimeout(this.timer); }
}
