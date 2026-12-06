// Splendor Duel rules (2 players). Runs on the host screen.
//
// Felt house rule: the gold you take when you reserve a card can only be spent on that card.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { COLORS, PEARL, GOLD, TOKENS, SIZE, SPIRAL, bagContents, allCards, ROYALS } from './cards.js';

export const WIN = { points: 20, crowns: 10, color: 10 };
const MAX_TOKENS = 10, MAX_RESERVED = 3, PRIVILEGES = 3;
const SLOTS = { 1: 5, 2: 4, 3: 3 };
const zero = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const rc = (pos) => [Math.floor(pos / SIZE), pos % SIZE];

/** The color a bought card counts as (a joker takes the color it was matched to). */
export const colorOf = (card) => (card.color === 'joker' ? card.as : card.color);

/** What a player would pay for a card, or null if they can't afford it.
 *  A gold only pays for the reserved card it came with (`card.gold`), and always does. */
export function paymentFor(pl, card) {
  const pay = zero(TOKENS);
  let short = 0;
  for (const c of [...COLORS, PEARL]) {
    const need = Math.max(0, (card.cost[c] || 0) - (c === PEARL ? 0 : pl.bonus[c] || 0));
    pay[c] = Math.min(need, pl.tokens[c]);
    short += need - pay[c];
  }
  const goldOk = card.gold ? Math.min(1, pl.tokens[GOLD]) : 0;
  if (short > goldOk) return null;
  pay[GOLD] = short;
  // House rule: the gold you reserved this card with always goes toward it, even if you could
  // pay without it. It replaces a pearl first (the scarcest), otherwise the color you pay most of.
  if (goldOk && !short) {
    const swap = pay[PEARL] > 0 ? PEARL : COLORS.filter((c) => pay[c] > 0).sort((a, b) => pay[b] - pay[a])[0];
    if (swap) { pay[swap] -= 1; pay[GOLD] = 1; }
  }
  return pay;
}

/** Are these board spots 1–3 tokens in a straight, gap-free line (row, column or diagonal)? */
export function isLine(positions) {
  const ps = [...new Set(positions)];
  if (ps.length !== positions.length || ps.length < 1 || ps.length > 3) return false;
  if (ps.length === 1) return true;
  const pts = ps.map(rc).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const dr = pts[1][0] - pts[0][0], dc = pts[1][1] - pts[0][1];
  if (Math.max(Math.abs(dr), Math.abs(dc)) !== 1) return false;
  return pts.every((p, i) => i === 0 || (p[0] - pts[i - 1][0] === dr && p[1] - pts[i - 1][1] === dc));
}

export default class SplendorDuelEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',     // lobby | rps | turn | pick | steal | royal | discard | over
      rps: { in: [], show: null, ties: 0 },   // rock-paper-scissors for who goes first
      seats: [], turn: 0, mainDone: false, didRefill: false,
      board: Array(SIZE * SIZE).fill(null), bag: 0,
      pyramid: { 1: [], 2: [], 3: [] }, decks: { 1: 0, 2: 0, 3: 0 },
      royals: [], scrolls: PRIVILEGES, players: {},
      pending: [],        // steps the current player still has to finish: { kind: 'pick', color } | { kind: 'steal' } | { kind: 'royal' }
      again: false,       // the current player takes another turn after this one
      winner: '', winBy: '', log: [], error: null,
    };
    this.secret = { bag: [], decks: { 1: [], 2: [], 3: [] }, rps: {} };
  }

  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = shuffle(this.players.slice(0, 2).map((p) => p.id));
    this.secret.bag = shuffle(bagContents());
    s.board = Array(SIZE * SIZE).fill(null);
    this.fillBoard();
    const cards = allCards();
    for (const t of [1, 2, 3]) {
      this.secret.decks[t] = shuffle(cards.filter((c) => c.tier === t));
      s.pyramid[t] = this.secret.decks[t].splice(0, SLOTS[t]);
    }
    s.royals = ROYALS.map((r) => ({ ...r }));
    s.players = Object.fromEntries(s.seats.map((id) => [id, {
      tokens: zero(TOKENS), bonus: zero(COLORS), colorPoints: zero(COLORS),
      points: 0, crowns: 0, privileges: 0, cards: [], reserved: [], royals: [],
    }]));
    // Rock, paper, scissors decides who goes first; the loser gets the starting privilege.
    s.scrolls = PRIVILEGES;
    this.secret.rps = {};
    s.rps = { in: [], show: null, ties: 0 };
    Object.assign(s, { phase: 'rps', turn: 0, mainDone: false, didRefill: false, pending: [], again: false, winner: '', winBy: '', log: [], error: null });
    this.counts();
    this.sync();
  }

  // ---------- helpers ----------
  get current() { return this.state.seats[this.state.turn]; }
  opponentOf(id) { return this.state.seats.find((x) => x !== id); }
  log(text) { this.state.log.unshift(text); this.state.log.length = Math.min(this.state.log.length, 6); }
  fail(id, text) { this.state.error = { to: id, text }; }
  nameOf(id) { return this.players.find((p) => p.id === id)?.name || 'Someone'; }
  counts() {
    const s = this.state;
    s.bag = this.secret.bag.length;
    for (const t of [1, 2, 3]) s.decks[t] = this.secret.decks[t].length;
  }

  fillBoard() {
    const s = this.state;
    for (const pos of SPIRAL) if (!s.board[pos] && this.secret.bag.length) s.board[pos] = this.secret.bag.shift();
  }

  /** Give a privilege: from the supply, or from the opponent if the supply is empty. */
  givePrivilege(id) {
    const s = this.state;
    const pl = s.players[id], opp = s.players[this.opponentOf(id)];
    if (s.scrolls > 0) { s.scrolls -= 1; pl.privileges += 1; return true; }
    if (opp?.privileges > 0) { opp.privileges -= 1; pl.privileges += 1; return true; }
    return false;
  }

  findPyramid(cardId) {
    for (const t of [1, 2, 3]) {
      const i = this.state.pyramid[t].findIndex((c) => c?.id === cardId);
      if (i !== -1) return { tier: t, index: i, card: this.state.pyramid[t][i] };
    }
    return null;
  }

  refillSlot(tier, index) {
    const next = this.secret.decks[tier].shift();
    this.state.pyramid[tier][index] = next || null;
  }

  toBag(color, n = 1) { for (let i = 0; i < n; i++) this.secret.bag.push(color); }

  // ---------- actions ----------
  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    s.error = null;

    if (type === 'game:play-again') {
      if (s.phase === 'over' && (meta.isBoard || meta.isVip)) this.onGameStart();
      return;
    }
    if (type === 'game:skip' && meta.isBoard && s.phase !== 'over' && s.phase !== 'lobby') {
      const pl = s.players[this.current];
      while (sum(pl.tokens) > MAX_TOKENS) {
        const c = TOKENS.filter((x) => x !== GOLD).reduce((best, x) => (pl.tokens[x] > pl.tokens[best] ? x : best), COLORS[0]);
        pl.tokens[c] -= 1; this.toBag(c);
      }
      this.log(`${this.nameOf(this.current)} was skipped`);
      s.pending = []; s.again = false;
      this.nextPlayer();
      this.counts(); this.sync();
      return;
    }
    if (type === 'game:rps') { this.rpsPick(me, p.pick); this.sync(); return; }
    if (me !== this.current || s.phase === 'over' || s.phase === 'lobby' || s.phase === 'rps') return;
    const pl = s.players[me];

    switch (s.phase) {
      case 'turn': this.turnAction(type, p, me, pl); break;
      case 'pick': if (type === 'game:pick') this.pickSame(me, pl, p.pos); break;
      case 'steal': if (type === 'game:steal') this.steal(me, pl, p.color); break;
      case 'royal': if (type === 'game:royal') this.takeRoyal(me, pl, p.id); break;
      case 'discard': if (type === 'game:discard') this.discard(me, pl, p.tokens || {}); break;
      default: return;
    }
    this.counts();
    this.sync();
  }

  turnAction(type, p, me, pl) {
    const s = this.state;
    switch (type) {
      case 'game:privilege': {     // optional, before your main action: spend a privilege on 1 token
        const pos = p.pos | 0;
        if (s.mainDone || pl.privileges < 1) return;
        const t = s.board[pos];
        if (!t || t === GOLD) { this.fail(me, 'Privileges can take any token except gold.'); return; }
        s.board[pos] = null; pl.tokens[t] += 1; pl.privileges -= 1; s.scrolls += 1;
        this.log(`${this.nameOf(me)} used a privilege for a ${t}`);
        return;
      }
      case 'game:refill': {        // optional: refill the board, but your opponent gets a privilege
        if (s.mainDone || !this.secret.bag.length || s.didRefill) return;
        this.fillBoard();
        s.didRefill = true;
        const got = this.givePrivilege(this.opponentOf(me));
        this.log(`${this.nameOf(me)} refilled the board${got ? `, so ${this.nameOf(this.opponentOf(me))} gets a privilege` : ''}`);
        return;
      }
      case 'game:take': {
        const ps = (p.positions || []).map((x) => x | 0);
        if (!isLine(ps) || ps.some((x) => !s.board[x] || s.board[x] === GOLD)) {
          this.fail(me, 'Take 1 to 3 tokens next to each other in a straight line (no gold).'); return;
        }
        const got = ps.map((x) => s.board[x]);
        ps.forEach((x) => { s.board[x] = null; });
        got.forEach((t) => { pl.tokens[t] += 1; });
        let text = `${this.nameOf(me)} took ${got.join(', ')}`;
        const three = got.length === 3 && got.every((t) => t === got[0]);
        const pearls = got.filter((t) => t === PEARL).length >= 2;
        if ((three || pearls) && this.givePrivilege(this.opponentOf(me))) text += `, so ${this.nameOf(this.opponentOf(me))} gets a privilege`;
        this.log(text);
        this.afterMain(me);
        return;
      }
      case 'game:reserve': {
        if (pl.reserved.length >= MAX_RESERVED) { this.fail(me, 'You can only hold 3 reserved cards.'); return; }
        const goldAt = Number.isInteger(p.goldPos) ? p.goldPos : s.board.findIndex((t) => t === GOLD);
        if (goldAt < 0 || s.board[goldAt] !== GOLD) { this.fail(me, 'You need a gold on the board to reserve.'); return; }
        let card;
        if (p.cardId) {
          const f = this.findPyramid(p.cardId);
          if (!f) return;
          card = f.card; this.refillSlot(f.tier, f.index);
        } else if ([1, 2, 3].includes(p.tier) && this.secret.decks[p.tier].length) {
          card = this.secret.decks[p.tier].shift(); card.hidden = true;   // from the deck: your opponent doesn't see it
        } else return;
        s.board[goldAt] = null; pl.tokens[GOLD] += 1;
        card.gold = true;          // house rule: this gold is for this card only
        pl.reserved.push(card);
        this.log(`${this.nameOf(me)} took a gold and reserved a ${p.cardId ? `${card.color === 'joker' ? 'joker' : card.color === 'none' ? 'points' : card.color} card` : `level ${card.tier} card`}`);
        this.afterMain(me);
        return;
      }
      case 'game:buy': {
        const f = this.findPyramid(p.cardId);
        const ri = pl.reserved.findIndex((c) => c.id === p.cardId);
        const card = f?.card || pl.reserved[ri];
        if (!card) return;
        if (card.color === 'joker') {
          if (!COLORS.includes(p.as) || !pl.bonus[p.as]) { this.fail(me, 'Pick one of your card colors for the joker to copy.'); return; }
        }
        const pay = paymentFor(pl, card);
        if (!pay) { this.fail(me, "You can't afford that card yet."); return; }
        for (const c of TOKENS) { pl.tokens[c] -= pay[c]; this.toBag(c, pay[c]); }
        if (card.gold && !pay[GOLD] && pl.tokens[GOLD] > 0) { pl.tokens[GOLD] -= 1; this.toBag(GOLD); }   // its gold can't go anywhere else
        delete card.gold; delete card.hidden;
        if (f) this.refillSlot(f.tier, f.index); else pl.reserved.splice(ri, 1);
        if (card.color === 'joker') card.as = p.as;
        const color = colorOf(card);
        if (COLORS.includes(color)) { pl.bonus[color] += card.bonus; pl.colorPoints[color] += card.points; }
        pl.points += card.points;
        const crownsBefore = pl.crowns;
        pl.crowns += card.crowns;
        pl.cards.push(card);
        this.log(`${this.nameOf(me)} bought a ${card.color === 'none' ? '' : `${color} `}card${card.points ? ` (+${card.points})` : ''}${card.crowns ? ` with ${card.crowns} crown${card.crowns > 1 ? 's' : ''}` : ''}`);
        this.ability(me, pl, card.ability, color);
        if (s.royals.length && [3, 6].some((n) => crownsBefore < n && pl.crowns >= n)) s.pending.push({ kind: 'royal' });
        this.afterMain(me);
        return;
      }
      default:
    }
  }

  /** Queue (or do right away) what a card or royal card's ability does. */
  ability(me, pl, ability, color) {
    const s = this.state;
    const opp = s.players[this.opponentOf(me)];
    if (ability === 'again') s.again = true;
    else if (ability === 'scroll') { if (this.givePrivilege(me)) this.log(`${this.nameOf(me)} takes a privilege`); }
    else if (ability === 'same') { if (s.board.some((t) => t === color)) s.pending.push({ kind: 'pick', color }); }
    else if (ability === 'steal') { if (TOKENS.some((t) => t !== GOLD && opp.tokens[t] > 0)) s.pending.push({ kind: 'steal' }); }
  }

  afterMain() {
    this.state.mainDone = true;
    this.advance();
  }

  /** Work through anything still to do this turn, then end it. */
  advance() {
    const s = this.state;
    const me = this.current, pl = s.players[me];
    while (s.pending.length) {
      const step = s.pending[0];
      if (step.kind === 'pick' && !s.board.some((t) => t === step.color)) { s.pending.shift(); continue; }
      if (step.kind === 'royal' && !s.royals.length) { s.pending.shift(); continue; }
      s.phase = step.kind;
      return;
    }
    if (sum(pl.tokens) > MAX_TOKENS) { s.phase = 'discard'; return; }
    this.endTurn();
  }

  pickSame(me, pl, pos) {
    const s = this.state;
    const step = s.pending[0];
    if (s.board[pos] !== step.color) { this.fail(me, `Tap a ${step.color} token.`); return; }
    s.board[pos] = null; pl.tokens[step.color] += 1;
    this.log(`${this.nameOf(me)} also took a ${step.color}`);
    s.pending.shift(); this.advance();
  }

  steal(me, pl, color) {
    const s = this.state;
    const opp = s.players[this.opponentOf(me)];
    if (color === GOLD || !TOKENS.includes(color) || !opp.tokens[color]) return;
    opp.tokens[color] -= 1; pl.tokens[color] += 1;
    // A stolen gold can't happen, but keep any tied gold flags honest on the opponent's side.
    this.log(`${this.nameOf(me)} took a ${color} from ${this.nameOf(this.opponentOf(me))}`);
    s.pending.shift(); this.advance();
  }

  takeRoyal(me, pl, id) {
    const s = this.state;
    const i = s.royals.findIndex((r) => r.id === id);
    if (i < 0) return;
    const [royal] = s.royals.splice(i, 1);
    pl.royals.push(royal); pl.points += royal.points;
    this.log(`${this.nameOf(me)} won a royal card (+${royal.points})`);
    s.pending.shift();
    this.ability(me, pl, royal.ability, null);
    this.advance();
  }

  discard(me, pl, give) {
    const s = this.state;
    const excess = sum(pl.tokens) - MAX_TOKENS;
    const total = TOKENS.reduce((a, c) => a + Math.max(0, give[c] | 0), 0);
    if (total !== excess || TOKENS.some((c) => (give[c] | 0) > pl.tokens[c] || (give[c] | 0) < 0)) {
      this.fail(me, `Put back exactly ${excess} token${excess === 1 ? '' : 's'}.`); return;
    }
    for (const c of TOKENS) { pl.tokens[c] -= give[c] | 0; this.toBag(c, give[c] | 0); }
    // Gave back a gold: the newest reserved card that had one loses it.
    let extra = pl.reserved.filter((c) => c.gold).length - pl.tokens[GOLD];
    for (let i = pl.reserved.length - 1; i >= 0 && extra > 0; i--) if (pl.reserved[i].gold) { delete pl.reserved[i].gold; extra--; }
    this.endTurn();
  }

  endTurn() {
    const s = this.state;
    const me = this.current, pl = s.players[me];
    const best = Math.max(...COLORS.map((c) => pl.colorPoints[c]));
    const by = pl.points >= WIN.points ? 'points' : pl.crowns >= WIN.crowns ? 'crowns' : best >= WIN.color ? 'color' : '';
    if (by) {
      s.winner = me; s.winBy = by; s.phase = 'over';
      this.log(`${this.nameOf(me)} wins!`);
      return;
    }
    if (s.again) { s.again = false; this.log(`${this.nameOf(me)} takes another turn`); this.startTurn(); return; }
    this.nextPlayer();
  }

  nextPlayer() {
    const s = this.state;
    s.turn = (s.turn + 1) % s.seats.length;
    this.startTurn();
  }

  startTurn() {
    Object.assign(this.state, { phase: 'turn', mainDone: false, didRefill: false, pending: [] });
  }

  rpsPick(me, pick) {
    const s = this.state;
    if (s.phase !== 'rps' || s.rps.show || !s.seats.includes(me) || !['rock', 'paper', 'scissors'].includes(pick)) return;
    this.secret.rps[me] = pick;
    if (!s.rps.in.includes(me)) s.rps.in.push(me);
    if (s.rps.in.length < 2) return;
    const [a, b] = s.seats;
    const pa = this.secret.rps[a], pb = this.secret.rps[b];
    s.rps.show = { [a]: pa, [b]: pb };
    const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
    const winner = pa === pb ? '' : BEATS[pa] === pb ? a : b;
    s.rps.winner = winner;
    clearTimeout(this.rpsTimer);
    this.rpsTimer = setTimeout(() => { this.rpsDone(); this.sync(); }, winner ? 3500 : 2500);
  }

  /** After the reveal has been on screen a moment: a tie goes again, otherwise the game starts. */
  rpsDone() {
    const s = this.state;
    clearTimeout(this.rpsTimer);
    if (s.phase !== 'rps' || !s.rps.show) return;
    const winner = s.rps.winner;
    if (!winner) {
      this.secret.rps = {};
      s.rps = { in: [], show: null, ties: s.rps.ties + 1 };
      return;
    }
    const loser = s.seats.find((x) => x !== winner);
    s.seats = [winner, loser];
    s.turn = 0;
    this.givePrivilege(loser);
    this.log(`${this.nameOf(winner)} won rock, paper, scissors and goes first. ${this.nameOf(loser)} gets a privilege.`);
    this.startTurn();
  }

  destroy() { clearTimeout(this.rpsTimer); }

  onPlayerLeave() { this.sync(); }
}
