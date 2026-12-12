// You Must Be an Idiot! Runs on the host screen.
// Each round one player is the Genius and picks a question. Everyone else gets a secret card:
// Brainiac (try to answer right) or IDIOT! (you must answer wrong). Then everyone accuses the
// wrong answers they think came from Idiots.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { QUESTIONS } from './questions.js';

export const LEVELS = { 1: 'Easy', 2: 'Medium', 3: 'Hard', 4: 'Brutal' };
export const IDIOT_ESCAPE = 3;   // an Idiot nobody accused
export const ACCUSE_PTS = 1;     // per Idiot you catch
export const FRAMED_PTS = 1;     // a Brainiac gets this for each person who wrongly accuses them

export default class IdiotEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',     // lobby | pick | answer | accuse | reveal | over
      round: 0, rounds: 0,
      genius: '', geniusIdx: -1,
      level: 0, question: '', options: [], correct: -1,
      answers: {},        // id -> option index (only shown once answering is over)
      answered: [],       // ids who have answered (safe to show any time)
      accusations: {},    // accuser -> [ids]
      doneAccusing: [],
      idiots: [],         // shown at reveal
      gains: {},          // id -> [{ pts, why }]
      scores: {}, winner: [],
      waiting: [],
    };
  }

  onGameStart() {
    super.onGameStart();
    const n = this.players.length;
    const s = this.state;
    s.scores = Object.fromEntries(this.players.map((p) => [p.id, 0]));
    s.rounds = Math.min(20, n * (n <= 3 ? 3 : 2));
    s.round = 0; s.geniusIdx = -1; s.winner = [];
    this.secret.pools = Object.fromEntries(Object.entries(QUESTIONS).map(([lvl, qs]) => [lvl, shuffle([...qs])]));
    // Approved player suggestions join the Medium pile.
    const extra = this.extraItems('question').filter((x) => x.q && x.a && x.w1 && x.w2 && x.w3)
      .map((x) => ({ q: x.q, a: x.a, wrong: [x.w1, x.w2, x.w3], level: 2 }));
    if (extra.length) this.secret.pools[2] = shuffle([...this.secret.pools[2], ...extra]);
    this.secret.ids = [];
    this.nextRound();
  }

  /** The identity deck: 12 cards, 4 of them IDIOT!. Reshuffled when it runs out, like a real deck. */
  drawIdentity() {
    if (!this.secret.ids.length) this.secret.ids = shuffle([...Array(4).fill('idiot'), ...Array(8).fill('brainiac')]);
    return this.secret.ids.pop();
  }

  get answerers() {
    return this.players.filter((p) => p.id !== this.state.genius);
  }

  nextRound() {
    const s = this.state;
    if (s.round >= s.rounds) return this.finish();
    const players = this.players;
    s.geniusIdx = (s.geniusIdx + 1) % players.length;
    s.genius = players[s.geniusIdx].id;
    s.round += 1;
    const card = {};
    for (const lvl of [1, 2, 3, 4]) {
      const pool = this.secret.pools[lvl];
      if (!pool.length) this.secret.pools[lvl] = shuffle([...QUESTIONS[lvl]]);
      card[lvl] = this.secret.pools[lvl].pop();
    }
    this.secret.card = card;
    this.secret.roles = {};
    for (const p of this.answerers) this.secret.roles[p.id] = this.drawIdentity();
    Object.assign(s, {
      phase: 'pick', level: 0, question: '', options: [], correct: -1,
      answers: {}, answered: [], accusations: {}, doneAccusing: [], idiots: [], gains: {},
    });
    this.sync();
  }

  sync() {
    const s = this.state;
    const card = this.secret.card || {};
    for (const p of this.players) {
      const priv = {};
      if (p.id === s.genius && s.phase === 'pick') {
        priv.card = Object.fromEntries(Object.entries(card).map(([lvl, q]) => [lvl, { q: q.q, a: q.a }]));
      }
      if (p.id === s.genius && s.phase === 'answer') priv.answer = s.options[this.secret.correct];
      if (['pick', 'answer', 'accuse'].includes(s.phase) && this.secret.roles?.[p.id]) priv.role = this.secret.roles[p.id];
      if (['answer', 'accuse'].includes(s.phase) && s.answered.includes(p.id)) priv.mine = this.secret.answers?.[p.id];
      this.setPrivate(p.id, priv);
    }
    s.waiting = s.phase === 'pick' ? [s.genius]
      : s.phase === 'answer' ? this.answerers.map((p) => p.id).filter((id) => !s.answered.includes(id))
      : s.phase === 'accuse' ? this.players.map((p) => p.id).filter((id) => !s.doneAccusing.includes(id))
      : [];
    super.sync();
  }

  pick(level) {
    const s = this.state;
    const q = this.secret.card[level];
    if (!q) return;
    const opts = shuffle([q.a, ...q.wrong]);
    this.secret.correct = opts.indexOf(q.a);
    this.secret.answers = {};
    Object.assign(s, { phase: 'answer', level: Number(level), question: q.q, options: opts });
  }

  startAccuse() {
    const s = this.state;
    s.answers = { ...this.secret.answers };
    s.correct = this.secret.correct;
    s.phase = 'accuse';
    // Nobody can be accused if every answer was right; skip straight to the reveal.
    if (!this.suspects().length) this.reveal();
  }

  /** People who answered wrong (only they can be accused). */
  suspects() {
    const s = this.state;
    return Object.keys(s.answers).filter((id) => s.answers[id] !== s.correct);
  }

  reveal() {
    const s = this.state;
    const roles = this.secret.roles;
    const gains = {};
    const add = (id, pts, why) => { (gains[id] ||= []).push({ pts, why }); s.scores[id] = (s.scores[id] || 0) + pts; };
    const accusedBy = {};
    for (const [who, list] of Object.entries(s.accusations)) for (const id of list) (accusedBy[id] ||= []).push(who);
    let rightBrains = 0, wrongBrains = 0;
    for (const p of this.answerers) {
      const id = p.id, role = roles[id], ans = s.answers[id];
      const answered = ans !== undefined, right = ans === s.correct;
      const by = accusedBy[id] || [];
      if (role === 'brainiac') {
        if (!answered) continue;
        if (right) { rightBrains++; add(id, s.level, `Right answer (${LEVELS[s.level]})`); }
        else {
          wrongBrains++;
          if (by.length) add(id, by.length * FRAMED_PTS, `Fooled ${by.length} into accusing`);
        }
      } else {
        if (right) add(id, 0, 'An Idiot who answered right!');
        else if (answered && !by.length) add(id, IDIOT_ESCAPE, 'Got away with it');
        for (const who of by) if (answered && !right) add(who, ACCUSE_PTS, 'Caught an Idiot');
      }
    }
    // The Genius scores for a question that splits the Brainiacs: some right, some wrong.
    if (rightBrains && wrongBrains) add(s.genius, s.level, 'Perfect question');
    s.idiots = Object.keys(roles).filter((id) => roles[id] === 'idiot');
    s.gains = gains;
    s.phase = 'reveal';
  }

  finish() {
    const s = this.state;
    const top = Math.max(...Object.values(s.scores));
    s.winner = Object.keys(s.scores).filter((id) => s.scores[id] === top);
    s.phase = 'over';
    this.sync();
  }

  maybeAdvance() {
    const s = this.state;
    const live = (id) => this.players.find((p) => p.id === id)?.connected !== false;
    if (s.phase === 'answer' && this.answerers.filter((p) => live(p.id)).every((p) => s.answered.includes(p.id))) this.startAccuse();
    else if (s.phase === 'accuse' && this.players.filter((p) => live(p.id)).every((p) => s.doneAccusing.includes(p.id))) this.reveal();
  }

  onPlayerJoin(id) {
    if (this.hasStarted && this.state.scores[id] === undefined) this.state.scores[id] = 0;
  }

  onPlayerLeave(id) {
    const s = this.state;
    if (!this.hasStarted) return;
    if (id === s.genius && s.phase === 'pick') { s.geniusIdx -= 1; s.round -= 1; this.nextRound(); return; }
    this.maybeAdvance();
    this.sync();
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const boss = meta.isBoard || meta.isVip;
    switch (type) {
      case 'game:pick':
        if (s.phase !== 'pick' || me !== s.genius || !this.secret.card?.[p.level]) return;
        this.pick(p.level);
        break;
      case 'game:answer': {
        if (s.phase !== 'answer' || meta.isBoard || me === s.genius || !this.secret.roles[me]) return;
        const i = Number(p.i);
        if (!(i >= 0 && i < s.options.length)) return;
        this.secret.answers[me] = i;
        if (!s.answered.includes(me)) s.answered.push(me);
        this.maybeAdvance();
        break;
      }
      case 'game:accuse': {
        if (s.phase !== 'accuse' || meta.isBoard || s.doneAccusing.includes(me)) return;
        const list = s.accusations[me] || [];
        const id = p.id;
        if (id === me || !this.suspects().includes(id)) return;
        s.accusations[me] = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
        break;
      }
      case 'game:done-accusing':
        if (s.phase !== 'accuse' || meta.isBoard) return;
        if (!s.doneAccusing.includes(me)) s.doneAccusing.push(me);
        this.maybeAdvance();
        break;
      case 'game:stop-waiting':
        if (!boss) return;
        if (s.phase === 'answer' && s.answered.length) this.startAccuse();
        else if (s.phase === 'accuse') this.reveal();
        else return;
        break;
      case 'game:next':
        if (s.phase !== 'reveal' || !boss) return;
        this.nextRound();
        return;
      case 'game:play-again':
        if (s.phase !== 'over' || !boss) return;
        this.onGameStart();
        return;
      default:
        return;
    }
    this.sync();
  }
}
