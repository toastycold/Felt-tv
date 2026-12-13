// Spoons. Runs on the host screen.
// Everyone holds 4 cards and passes cards around the circle as fast as they can, hunting for four of
// a kind. Get one and grab a spoon; once anyone grabs, everyone grabs. There's one spoon fewer than
// players, so somebody's left empty-handed and gets a letter: S, P, O, O, N. Spell SPOON and you're out.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';

export const WORD = 'SPOON';
const HAND = 4;
const FREEZE_MS = 3000;        // tapping Grab without four of a kind (before anyone else has)
const NEXT_MS = 4500;

export const rankOf = (c) => c.slice(0, -1);
export const fourKind = (hand) => {
  const n = {};
  for (const c of hand) n[rankOf(c)] = (n[rankOf(c)] || 0) + 1;
  return Object.values(n).some((v) => v >= 4);
};
const newDeck = () => shuffle(['S', 'H', 'D', 'C'].flatMap((s) => ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map((r) => r + s)));

export default class SpoonsEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | play | roundend | over
      round: 0, active: [], out: [], letters: {}, dealer: '',
      spoons: 0, spoonsTotal: 0, grabbed: [], loser: '', winner: [],
      queues: {}, hands: {}, deckLeft: 0, frozen: {}, falseGrab: null, passN: 0, flash: null,
    };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.active = this.players.map((p) => p.id);
    s.out = []; s.letters = Object.fromEntries(s.active.map((id) => [id, 0]));
    s.round = 0; s.winner = [];
    this.deal();
  }

  deal() {
    const s = this.state;
    clearTimeout(this.timer);
    s.round += 1;
    // The dealer moves one seat each round.
    s.dealer = s.active[(s.round - 1) % s.active.length];
    const deck = newDeck();
    this.secret.hands = {};
    this.secret.queues = {};
    for (const id of s.active) { this.secret.hands[id] = deck.splice(0, HAND); this.secret.queues[id] = []; }
    this.secret.deck = deck;
    this.secret.trash = [];
    s.spoonsTotal = s.active.length - 1;
    s.spoons = s.spoonsTotal;
    s.grabbed = []; s.loser = ''; s.frozen = {}; s.falseGrab = null; s.flash = null;
    s.phase = 'play';
    this.sync();
  }

  /** Seat order starting with the dealer: the dealer draws from the deck, everyone passes to the next. */
  order() {
    const s = this.state;
    const i = s.active.indexOf(s.dealer);
    return [...s.active.slice(i), ...s.active.slice(0, i)];
  }
  nextOf(id) { const o = this.order(); return o[o.indexOf(id) + 1] || null; }   // the last seat passes to the trash

  sync() {
    const s = this.state;
    for (const id of s.active) this.setPrivate(id, { hand: this.secret.hands?.[id] || [] });
    s.queues = Object.fromEntries(s.active.map((id) => [id, this.secret.queues?.[id]?.length || 0]));
    s.hands = Object.fromEntries(s.active.map((id) => [id, this.secret.hands?.[id]?.length || 0]));
    s.deckLeft = (this.secret.deck?.length || 0) + (this.secret.trash?.length || 0);
    super.sync();
  }

  canTake(id) {
    const s = this.state;
    if (s.phase !== 'play' || !s.active.includes(id) || (this.secret.hands[id] || []).length > HAND) return false;
    if (id === s.dealer) return this.secret.deck.length + this.secret.trash.length > 0;
    return this.secret.queues[id].length > 0;
  }

  endRound() {
    const s = this.state;
    const loser = s.active.find((id) => !s.grabbed.includes(id));
    s.loser = loser || '';
    if (loser) {
      s.letters[loser] = (s.letters[loser] || 0) + 1;
      if (s.letters[loser] >= WORD.length) { s.active = s.active.filter((id) => id !== loser); s.out.push(loser); }
    }
    if (s.active.length <= 1) { s.winner = [...s.active]; s.phase = 'over'; return; }
    s.phase = 'roundend';
    this.timer = setTimeout(() => { if (this.state.phase === 'roundend') this.deal(); }, NEXT_MS);
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const now = Date.now();
    const playing = s.phase === 'play' && s.active.includes(me);
    if (playing && (s.frozen[me] || 0) > now && type !== 'game:grab') return;
    switch (type) {
      case 'game:take': {
        if (!this.canTake(me)) return;
        const hand = this.secret.hands[me];
        if (hand.length >= HAND + 1) return;
        if (me === s.dealer) {
          if (!this.secret.deck.length) { this.secret.deck = shuffle(this.secret.trash); this.secret.trash = []; }
          hand.push(this.secret.deck.pop());
        } else hand.push(this.secret.queues[me].shift());
        break;
      }
      case 'game:pass': {
        if (!playing) return;
        const hand = this.secret.hands[me];
        const i = Number(p.i);
        if (hand.length !== HAND + 1 || !(i >= 0 && i < hand.length)) return;
        const [card] = hand.splice(i, 1);
        const to = this.nextOf(me);
        if (to) this.secret.queues[to].push(card); else this.secret.trash.push(card);
        s.passN += 1;
        break;
      }
      case 'game:grab': {
        if (!playing || s.grabbed.includes(me) || s.spoons <= 0) return;
        // The first spoon needs four of a kind. After that, anyone can (and should!) grab.
        if (!s.grabbed.length && !fourKind(this.secret.hands[me])) {
          if ((s.frozen[me] || 0) > now) return;
          s.frozen[me] = now + FREEZE_MS;
          s.falseGrab = { id: me, n: (s.falseGrab?.n || 0) + 1 };
          break;
        }
        s.grabbed.push(me);
        s.spoons -= 1;
        s.flash = { id: me, n: s.grabbed.length, first: s.grabbed.length === 1 };
        if (s.spoons <= 0) this.endRound();
        break;
      }
      case 'game:next':
        if (s.phase !== 'roundend' || !(meta.isBoard || meta.isVip)) return;
        this.deal();
        return;
      case 'game:play-again':
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip)) return;
        this.onGameStart();
        return;
      default:
        return;
    }
    this.sync();
  }

  onPlayerLeave(id) {
    const s = this.state;
    if (!s.active.includes(id) || s.phase === 'lobby' || s.phase === 'over') return;
    s.active = s.active.filter((x) => x !== id);
    if (s.active.length <= 1) { s.winner = [...s.active]; s.phase = 'over'; this.sync(); return; }
    this.deal();
  }

  destroy() { clearTimeout(this.timer); }
}
