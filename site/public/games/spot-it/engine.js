// Spot It (the Tower): everyone races to find the one symbol their card shares with the middle
// card. First to tap it wins the middle card, which becomes their new card. Most cards wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { CARDS, match } from './deck.js';
import { THEMES } from './themes.js';

const PENALTY_MS = 1500;   // wrong tap: your card freezes for a moment
const COUNT_MS = 3000;

export default class SpotItEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',   // lobby | choose | count | play | over
      theme: 'classic', round: 0, startAt: 0,
      center: -1, cards: {}, counts: {}, frozen: {}, left: 0, flips: 0,
      last: null,       // { id, symbol, k }: who just won the middle card, and with which symbol
      miss: null,       // { id, k }: wrong tap
      places: [],
    };
  }

  onGameStart() { super.onGameStart(); this.state.phase = 'choose'; this.sync(); }

  start(theme) {
    const s = this.state;
    if (THEMES.some((t) => t.id === theme)) s.theme = theme;
    const deck = shuffle(CARDS.map((_, i) => i));
    const ids = this.players.map((p) => p.id);
    s.round += 1;
    s.seed = Math.floor(Math.random() * 2 ** 31);   // which 31 pictures this game uses
    s.cards = Object.fromEntries(ids.map((id) => [id, deck.pop()]));
    s.counts = Object.fromEntries(ids.map((id) => [id, 0]));
    s.frozen = {};
    s.center = deck.pop();
    this.secret = { deck };
    s.left = deck.length;
    Object.assign(s, { phase: 'count', startAt: Date.now() + COUNT_MS, last: null, miss: null, places: [], flips: 0 });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'count') { s.phase = 'play'; this.sync(); } }, COUNT_MS);
  }

  onPlayerJoin(id) {
    // Late joiners get a card from the pile and jump in.
    const s = this.state;
    if (s.phase === 'play' && s.cards[id] === undefined && this.secret.deck?.length > 1) {
      s.cards[id] = this.secret.deck.pop(); s.counts[id] = 0; s.left = this.secret.deck.length; this.sync();
    }
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    switch (type) {
      case 'game:theme':
        if (!['choose', 'over'].includes(s.phase) || !(meta.isBoard || meta.isVip)) return;
        this.start(p.theme);
        break;
      case 'game:tap': {
        if (s.phase !== 'play' || s.cards[me] === undefined) return;
        if (p.center !== s.center) return;                   // too late: someone already took that card
        const now = Date.now();
        if ((s.frozen[me] || 0) > now) return;
        const sym = match(s.cards[me], s.center);
        if (p.symbol !== sym) {
          s.frozen[me] = now + PENALTY_MS;
          s.miss = { id: me, k: (s.miss?.k || 0) + 1 };
          break;
        }
        s.counts[me] += 1;
        s.cards[me] = s.center;
        s.last = { id: me, symbol: sym, k: (s.last?.k || 0) + 1, card: s.center };
        s.flips += 1;
        const deck = this.secret.deck;
        if (!deck.length) { this.finish(); break; }
        s.center = deck.pop();
        s.left = deck.length;
        break;
      }
      case 'game:again':
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip)) return;
        s.phase = 'choose';
        break;
      default:
        return;
    }
    this.sync();
  }

  finish() {
    const s = this.state;
    s.phase = 'over';
    s.center = -1;
    s.places = Object.keys(s.counts).sort((a, b) => s.counts[b] - s.counts[a]);
  }

  destroy() { clearTimeout(this.timer); }
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
