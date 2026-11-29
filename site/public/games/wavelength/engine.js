// Wavelength rules (co-op). Everyone writes a clue for their own secret spectrum at the same time,
// then the group guesses each clue in turn. Targets and guesses are 0–100 along the spectrum.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { SPECTRUMS } from './spectrums.js';

/** Points for a guess this far from the target. Bands are 8 wide, like the board game's wheel. */
export function pointsFor(distance) {
  if (distance <= 4) return 4;
  if (distance <= 12) return 3;
  if (distance <= 20) return 2;
  return 0;
}

const randTarget = () => 5 + Math.floor(Math.random() * 91);

export const CARDS_EACH = 2;   // everyone writes two clues, both at the start

/** Best and worst a team could score with this many clues. */
export const maxScore = (clues) => clues * 4;

export default class WavelengthEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',     // lobby | clues | guess | reveal | over
      round: 0, total: 0,
      written: [],        // who has written both clues
      queue: [],          // [id, k] clues waiting to be guessed, in order
      psychic: '', spectrum: ['', ''], clue: '', target: null,
      guesses: {},        // playerId -> { value, locked }
      teamGuess: null, points: 0,
      next: '',           // whose clue is up next (shown on the TV)
      score: 0, history: [],
    };
    this.secret = { deck: [], cards: {}, skipped: {}, now: null }; // cards: id -> [{ spectrum, target, clue }]
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    const pool = [...SPECTRUMS, ...this.extraItems('spectrum').filter((x) => x.left && x.right).map((x) => [x.left, x.right])];
    this.secret.deck = shuffle(pool);
    this.secret.skipped = {};
    Object.assign(s, { round: 0, score: 0, history: [] });
    const ids = this.players.map((p) => p.id);
    this.secret.cards = Object.fromEntries(ids.map((id) => [id, this.dealHand()]));
    Object.assign(s, {
      phase: 'clues', written: [], queue: [], psychic: '', spectrum: ['', ''], clue: '', target: null,
      guesses: {}, teamGuess: null, points: 0, next: '', total: ids.length * CARDS_EACH,
    });
    for (const id of ids) this.giveCard(id);
    this.sync();
  }

  draw() {
    if (!this.secret.deck.length) this.secret.deck = shuffle([...SPECTRUMS]);
    return this.secret.deck.pop();
  }

  dealHand() {
    return Array.from({ length: CARDS_EACH }, () => ({ spectrum: this.draw(), target: randTarget(), clue: '' }));
  }

  /** Each phone gets its own cards while writing. Once the clues are in, the targets leave the phone
   *  so nobody can peek at the clue-giver's screen. */
  giveCard(id) {
    const hand = this.secret.cards[id];
    if (!hand || this.state.phase !== 'clues' || this.state.written.includes(id)) { this.setPrivate(id, {}); return; }
    this.setPrivate(id, { cards: hand.map((c) => ({ spectrum: c.spectrum, target: c.target, clue: c.clue })), skipped: !!this.secret.skipped[id] });
  }

  /** Everyone has written (or the TV moved on): line the clues up and start guessing. */
  beginGuessing() {
    const s = this.state;
    const list = s.written.flatMap((id) => (this.secret.cards[id] || []).map((c, k) => [id, k]).filter(([, k]) => this.secret.cards[id][k].clue));
    // Shuffle, then try not to give the same person two clues in a row.
    let q = shuffle(list);
    for (let tries = 0; tries < 30 && q.some((x, i) => i && x[0] === q[i - 1][0]); tries++) q = shuffle(list);
    s.queue = q;
    s.total = q.length;
    if (!q.length) return;
    for (const p of this.players) this.setPrivate(p.id, {});
    this.nextClue();
  }

  nextClue() {
    const s = this.state;
    const item = s.queue.shift();
    if (!item) { s.phase = 'over'; s.next = ''; return; }
    const [id, k] = item;
    const c = this.secret.cards[id]?.[k];
    if (!c) return this.nextClue();
    this.secret.now = c;
    s.round += 1;
    Object.assign(s, { phase: 'guess', psychic: id, spectrum: c.spectrum, clue: c.clue, target: null, guesses: {}, teamGuess: null, points: 0, next: '' });
  }

  guessers() {
    return this.players.filter((p) => p.id !== this.state.psychic && p.connected);
  }

  maybeReveal() {
    const s = this.state;
    const g = this.guessers();
    if (g.length && g.every((p) => s.guesses[p.id]?.locked)) this.reveal();
  }

  reveal() {
    const s = this.state;
    const values = Object.values(s.guesses).map((g) => g.value);
    if (!values.length || !this.secret.now) return;
    s.target = this.secret.now.target;
    s.teamGuess = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
    s.points = pointsFor(Math.abs(s.teamGuess - s.target));
    s.score += s.points;
    s.history.push({ spectrum: s.spectrum, clue: s.clue, points: s.points });
    s.phase = 'reveal';
    s.next = s.queue[0]?.[0] || '';
  }

  onPlayerLeave(id) {
    const s = this.state;
    delete s.guesses[id];
    if (!this.hasStarted) return;
    if (s.phase === 'clues') {
      delete this.secret.cards[id];
      s.written = s.written.filter((x) => x !== id);
      s.total = Object.keys(this.secret.cards).length * CARDS_EACH;
      if (this.players.length && this.players.every((p) => s.written.includes(p.id))) this.beginGuessing();
    } else if (s.phase === 'guess') {
      if (id !== s.psychic) this.maybeReveal();
    }
    this.sync();
  }

  onPlayerJoin(id) {
    const s = this.state;
    if (!this.hasStarted || s.phase !== 'clues' || this.secret.cards[id]) return;
    this.secret.cards[id] = this.dealHand();
    s.total = Object.keys(this.secret.cards).length * CARDS_EACH;
    this.giveCard(id);
    this.sync();
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const host = meta.isBoard;
    switch (type) {
      case 'game:clue': {        // { texts: [clue1, clue2] }
        const hand = this.secret.cards[me];
        if (s.phase !== 'clues' || !hand || s.written.includes(me)) return;
        const texts = (Array.isArray(p.texts) ? p.texts : [p.text]).map((t) => String(t || '').trim().slice(0, 60));
        if (texts.length < hand.length || texts.some((t) => !t)) return;
        hand.forEach((c, k) => { c.clue = texts[k]; });
        s.written.push(me);
        this.giveCard(me);
        if (this.players.every((x) => s.written.includes(x.id))) this.beginGuessing();
        break;
      }
      case 'game:skip-card': {   // { k } swap one card, once a game
        const hand = this.secret.cards[me];
        const k = Number(p.k) || 0;
        if (s.phase !== 'clues' || !hand?.[k] || this.secret.skipped[me] || s.written.includes(me)) return;
        Object.assign(hand[k], { spectrum: this.draw(), target: randTarget() });
        this.secret.skipped[me] = true;
        this.giveCard(me);
        break;
      }
      case 'game:start-guessing': // TV moves on without slow writers
        if (s.phase !== 'clues' || !host || !s.written.length) return;
        this.beginGuessing();
        break;
      case 'game:dial': {
        if (s.phase !== 'guess' || me === s.psychic || meta.isBoard) return;
        const value = Math.max(0, Math.min(100, Math.round(Number(p.value))));
        if (Number.isNaN(value)) return;
        s.guesses[me] = { value, locked: !!p.lock };
        if (p.lock) this.maybeReveal();
        break;
      }
      case 'game:reveal':
        if (s.phase !== 'guess' || !host) return;
        this.reveal();
        break;
      case 'game:next':
        if (s.phase !== 'reveal' || !host) return;   // only the TV moves the game on
        this.nextClue();
        break;
      case 'game:play-again':
        if (s.phase !== 'over' || !host) return;
        this.onGameStart();
        return;
      default:
        return;
    }
    this.sync();
  }
}
