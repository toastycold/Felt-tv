// Hand and Foot. Runs on the host screen.
// 4 rounds; the points you need to first lay down go 50, 90, 120, 150. Teams of 2 with 4, 6 or 8
// players (partners share piles); otherwise everyone plays for themselves.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import {
  MINIMUMS, HAND_SIZE, PICKUP, PILE, CLEAN_BONUS, DIRTY_BONUS, OUT_BONUS,
  newShoe, canAdd, isWild, isThree, rankOf, validPile, rankFor, pileDone, pileClean, cardsPoints, canGoOut, sortHand, value,
} from './rules.js';

export default class HandFootEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',       // lobby | play | roundover | over
      round: 0, rounds: MINIMUMS.length, minimum: MINIMUMS[0],
      seats: [], teamOf: {}, teams: 0, teamMode: false,
      turn: 0, step: 'draw', current: '',
      piles: [], down: [],   // per team
      discard: [], deckLeft: 0,
      handCounts: {}, footCounts: {}, inFoot: {},
      log: [], scores: [], roundScores: [], outBy: '', winner: [], moveN: 0,
    };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    const ids = this.players.map((p) => p.id);
    const n = ids.length;
    s.teamMode = n >= 4 && n % 2 === 0;
    s.teams = s.teamMode ? n / 2 : n;
    s.seats = ids;
    // Partners sit across from each other, so turns go team 1, team 2, … then back to team 1's other player.
    s.teamOf = Object.fromEntries(ids.map((id, i) => [id, i % s.teams]));
    s.scores = Array(s.teams).fill(0);
    s.roundScores = [];
    s.round = 0; s.winner = [];
    this.startRound();
  }

  /** Forget this turn's plays (nothing left to undo). */
  clearUndo() { this.secret.plays = []; this.state.undo = 0; }

  startRound() {
    const s = this.state;
    this.clearUndo();
    s.minimum = MINIMUMS[s.round];
    s.tossed = {}; s.took = {}; s.lastAct = {};
    const deck = shuffle(newShoe(s.seats.length));
    this.secret.deck = deck;
    this.secret.hands = {}; this.secret.feet = {}; this.secret.stage = {};
    for (const id of s.seats) {
      this.secret.hands[id] = deck.splice(0, HAND_SIZE);
      this.secret.feet[id] = deck.splice(0, HAND_SIZE);
      this.secret.stage[id] = [];
    }
    // Start the discard pile with one card that isn't a wild or a 3.
    let k = deck.findIndex((c) => !isWild(c) && !isThree(c));
    s.discard = deck.splice(k, 1);
    s.piles = Array.from({ length: s.teams }, () => []);
    s.down = Array(s.teams).fill(false);
    s.inFoot = Object.fromEntries(s.seats.map((id) => [id, false]));
    s.turn = s.round % s.seats.length;
    s.step = 'draw';
    s.outBy = '';
    s.log = [`Round ${s.round + 1}: you need ${s.minimum} points to lay down.`];
    s.phase = 'play';
    this.sync();
  }

  get hands() { return this.secret.hands || {}; }
  get cur() { return this.state.seats[this.state.turn]; }

  sync() {
    const s = this.state;
    for (const id of s.seats) {
      this.setPrivate(id, { hand: sortHand(this.hands[id] || []), stage: this.secret.stage?.[id] || [] });
    }
    s.handCounts = Object.fromEntries(s.seats.map((id) => [id, (this.hands[id] || []).length + (this.secret.stage?.[id] || []).reduce((a, p) => a + p.cards.length, 0)]));
    s.footCounts = Object.fromEntries(s.seats.map((id) => [id, (this.secret.feet?.[id] || []).length]));
    s.deckLeft = this.secret.deck?.length || 0;
    s.current = s.phase === 'play' ? this.cur : '';
    s.waiting = s.current ? [s.current] : [];
    super.sync();
  }

  name(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  say(t) { const s = this.state; s.log = [t, ...s.log].slice(0, 6); }

  /** Take cards out of a hand by index (returns them), or null if any index is bad. */
  takeFromHand(id, idx) {
    const hand = sortHand(this.hands[id]);
    const uniq = [...new Set(idx.map(Number))];
    if (!uniq.length || uniq.some((i) => !(i >= 0 && i < hand.length))) return null;
    const cards = uniq.map((i) => hand[i]);
    this.secret.hands[id] = hand.filter((_, i) => !uniq.includes(i));
    return cards;
  }

  /** When a hand runs out (and the player wasn't already in their foot), pick up the foot. */
  toFoot(id) {
    const s = this.state;
    if (this.hands[id].length || s.inFoot[id]) return;
    this.secret.hands[id] = this.secret.feet[id];
    this.secret.feet[id] = [];
    s.inFoot[id] = true;
    this.say(`${this.name(id)} picked up their foot.`);
  }

  endRound(outBy) {
    const s = this.state;
    s.outBy = outBy || '';
    const res = Array.from({ length: s.teams }, () => ({ books: 0, cards: 0, minus: 0, out: 0, total: 0 }));
    s.piles.forEach((piles, t) => {
      for (const p of piles) {
        if (pileDone(p)) res[t].books += pileClean(p) ? CLEAN_BONUS : DIRTY_BONUS;
        res[t].cards += cardsPoints(p.cards);
      }
    });
    for (const id of s.seats) {
      const t = s.teamOf[id];
      const left = [...this.hands[id], ...this.secret.feet[id], ...this.secret.stage[id].flatMap((p) => p.cards)];
      res[t].minus -= cardsPoints(left);
    }
    if (outBy) res[s.teamOf[outBy]].out = OUT_BONUS;
    res.forEach((r, t) => { r.total = r.books + r.cards + r.minus + r.out; s.scores[t] += r.total; });
    s.roundScores.push(res);
    s.round += 1;
    if (s.round >= s.rounds) {
      const top = Math.max(...s.scores);
      s.winner = s.seats.filter((id) => s.scores[s.teamOf[id]] === top);
      s.phase = 'over';
    } else s.phase = 'roundover';
    s.step = '';
  }

  nextTurn() {
    const s = this.state;
    this.clearUndo();
    s.turn = (s.turn + 1) % s.seats.length;
    s.step = 'draw';
  }

  /** Can this player pick up the discard pile right now? (two of the top card's rank in hand) */
  canPickUp(id) {
    const s = this.state;
    const top = s.discard[s.discard.length - 1];
    if (!top || isWild(top) || isThree(top)) return false;
    return this.hands[id].filter((c) => rankOf(c) === rankOf(top)).length >= 2;
  }

  /** Would emptying this player's cards end the round (they're in their foot and their team has its piles)? */
  outAllowed(id, extraPiles = []) {
    const s = this.state;
    return s.inFoot[id] && canGoOut([...s.piles[s.teamOf[id]], ...extraPiles]);
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const boss = meta.isBoard || meta.isVip;
    const mine = s.phase === 'play' && me === this.cur;
    const team = s.teamOf[me];
    switch (type) {
      case 'game:draw': {
        if (!mine || s.step !== 'draw') return;
        if (this.secret.deck.length < 2) { this.say('The deck ran out.'); this.endRound(''); break; }
        this.hands[me].push(...this.secret.deck.splice(0, 2));
        s.step = 'play'; s.moveN++;
        break;
      }
      case 'game:pickup': {
        if (!mine || s.step !== 'draw' || !this.canPickUp(me)) return;
        const n = Math.min(PICKUP, s.discard.length);
        const took = s.discard.splice(s.discard.length - n, n);
        s.took ||= {};
        s.took[me] = [rankOf(took[took.length - 1]), ...(s.took[me] || [])].slice(0, 4);
        (s.lastAct ||= {})[me] = { t: 'pick', c: took[took.length - 1], n };
        this.hands[me].push(...took);
        this.say(`${this.name(me)} picked up ${n} from the discard pile.`);
        s.step = 'play'; s.moveN++;
        break;
      }
      case 'game:meld': {
        // p.cards: hand indexes. p.pile: index of one of the team's piles to add to, or -1 for a new pile.
        if (!mine || s.step !== 'play') return;
        const hand = sortHand(this.hands[me]);
        const idx = [...new Set((p.cards || []).map(Number))];
        const cards = idx.map((i) => hand[i]);
        if (!cards.length || cards.some((c) => !c)) return;
        const pileIdx = Number(p.pile ?? -1);
        const left = hand.length - cards.length;
        if (s.down[team]) {
          let newPile = null;
          if (pileIdx >= 0) {
            const pile = s.piles[team][pileIdx];
            if (!pile || !canAdd(pile, cards, s.piles[team])) return;
          } else {
            const rank = rankFor(cards);
            if (!rank || !validPile(rank, cards)) return;
            newPile = { rank, cards };
          }
          // Playing your last card: only to go out (from your foot), or to move on to your foot.
          if (left === 0 && s.inFoot[me]) {
            const after = pileIdx >= 0
              ? s.piles[team].map((x, i) => (i === pileIdx ? { ...x, cards: [...x.cards, ...cards] } : x))
              : [...s.piles[team], newPile];
            if (!canGoOut(after)) return;
          }
          this.takeFromHand(me, idx);
          if (pileIdx >= 0) s.piles[team][pileIdx].cards.push(...cards);
          else s.piles[team].push(newPile);
          s.moveN++;
          // Remember it so it can be taken back this turn (e.g. you played down to a last card you can't get rid of).
          (this.secret.plays ||= []).push({ pile: pileIdx >= 0 ? pileIdx : s.piles[team].length - 1, n: cards.length, isNew: pileIdx < 0 });
          s.undo = this.secret.plays.length;
          if (left === 0) {
            this.clearUndo();
            if (s.inFoot[me]) { this.say(`${this.name(me)} went out!`); this.endRound(me); break; }
            this.toFoot(me);
          }
        } else {
          // Not down yet: piles wait in your staging area until they add up to the minimum.
          const rank = rankFor(cards);
          if (!rank || !validPile(rank, cards) || (left === 0 && s.inFoot[me])) return;
          this.takeFromHand(me, idx);
          this.secret.stage[me].push({ rank, cards });
        }
        break;
      }
      case 'game:undo': {
        // Take back the last card(s) played to a pile this turn.
        if (!mine || s.step !== 'play') return;
        const last = (this.secret.plays || []).pop();
        if (!last) return;
        const pile = s.piles[team][last.pile];
        if (!pile) { this.clearUndo(); return; }
        this.hands[me].push(...pile.cards.splice(-last.n));
        if (last.isNew && !pile.cards.length) s.piles[team].splice(last.pile, 1);
        s.undo = this.secret.plays.length;
        s.moveN++;
        break;
      }
      case 'game:unstage':
        if (!mine) return;
        for (const pile of this.secret.stage[me]) this.hands[me].push(...pile.cards);
        this.secret.stage[me] = [];
        break;
      case 'game:laydown': {
        if (!mine || s.step !== 'play' || s.down[team]) return;
        const stage = this.secret.stage[me];
        const pts = stage.reduce((a, pl) => a + cardsPoints(pl.cards), 0);
        if (!stage.length || pts < s.minimum) return;
        s.piles[team].push(...stage);
        this.secret.stage[me] = [];
        s.down[team] = true;
        this.say(`${this.name(me)} laid down ${pts} points${s.teamMode ? ' for their team' : ''}.`);
        s.moveN++;
        this.toFoot(me);
        break;
      }
      case 'game:discard': {
        if (!mine || s.step !== 'play') return;
        // Anything still waiting to be laid down goes back in the hand first.
        for (const pile of this.secret.stage[me]) this.hands[me].push(...pile.cards);
        this.secret.stage[me] = [];
        const hand = sortHand(this.hands[me]);
        const i = Number(p.i);
        if (!(i >= 0 && i < hand.length)) return;
        if (hand.length === 1 && s.inFoot[me] && !this.outAllowed(me)) return;
        const [card] = this.takeFromHand(me, [i]);
        s.discard.push(card);
        // Who threw what (public, like the real table): the robots use it to avoid feeding a pickup.
        s.tossed ||= {};
        s.tossed[me] = [rankOf(card), ...(s.tossed[me] || [])].slice(0, 8);
        (s.lastAct ||= {})[me] = { t: 'toss', c: card };
        s.moveN++;
        if (!this.hands[me].length) {
          if (s.inFoot[me]) { this.say(`${this.name(me)} went out!`); this.endRound(me); break; }
          this.toFoot(me);
        }
        this.nextTurn();
        break;
      }
      case 'game:next-round':
        if (s.phase !== 'roundover' || !boss) return;
        this.startRound();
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

  onPlayerLeave(id) {
    const s = this.state;
    if (s.phase !== 'play' || !s.seats.includes(id) || s.seats.length <= 2) return;
    // Their cards leave with them; the seat is skipped from now on.
    const i = s.seats.indexOf(id);
    for (const pile of this.secret.stage[id] || []) this.secret.deck.push(...pile.cards);
    this.secret.deck.push(...(this.hands[id] || []), ...(this.secret.feet[id] || []));
    delete this.secret.hands[id]; delete this.secret.feet[id]; delete this.secret.stage[id];
    const wasTurn = s.turn === i;
    s.seats.splice(i, 1);
    if (s.turn > i || s.turn >= s.seats.length) s.turn = (s.turn - (s.turn > i ? 1 : 0)) % s.seats.length;
    if (wasTurn) s.step = 'draw';
    this.sync();
  }
}

export { value, PILE };
