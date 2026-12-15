// Hand and Foot rules (Hayden's family version), shared by the engine, views and robots.
//
// Cards are strings: rank + suit, e.g. 'KH', 'TS' (ten), '2C'. Jokers are 'XJ'.
// Wild cards: 2s and Jokers. 3s can never go in a pile: black 3s are -5, red 3s are -500.
export const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4'];   // ranks you can make piles of
export const SUIT_ICON = { S: '♠', H: '♥', D: '♦', C: '♣', J: '★' };
export const MINIMUMS = [50, 90, 120, 150];     // points needed to first lay down, by round
export const PILE = 7;                          // a full pile (book)
export const CLEAN_NEEDED = 3, DIRTY_NEEDED = 2;
export const CLEAN_BONUS = 500, DIRTY_BONUS = 300, OUT_BONUS = 100;
export const HAND_SIZE = 11;
export const PICKUP = 5;                        // cards taken from the discard pile

export const rankOf = (c) => c[0];
export const suitOf = (c) => c[1];
export const isJoker = (c) => c[0] === 'X';
export const isWild = (c) => c[0] === '2' || isJoker(c);
export const isThree = (c) => c[0] === '3';
export const isRed = (c) => c[1] === 'H' || c[1] === 'D';
export const isRedThree = (c) => isThree(c) && isRed(c);
export const rankLabel = (r) => (r === 'T' ? '10' : r === 'X' ? 'Joker' : r);

/** What a card is worth (in a pile it counts for you; left in your hand it counts against you). */
export function value(c) {
  if (isJoker(c)) return 50;
  const r = c[0];
  if (r === '2' || r === 'A') return 20;
  if (r === '3') return isRed(c) ? 500 : 5;
  if ('KQJT98'.includes(r)) return 10;
  return 5;
}

export function newShoe(players) {
  const decks = players + 1;
  const out = [];
  for (let d = 0; d < decks; d++) {
    for (const s of 'SHDC') for (const r of 'A23456789TJQK') out.push(r + s);
    out.push('XJ', 'XJ');
  }
  return out;
}

/** Natural and wild counts of a pile's cards. */
export function counts(cards, rank) {
  let nat = 0, wild = 0;
  for (const c of cards) { if (isWild(c)) wild++; else if (c[0] === rank) nat++; else return null; }
  return { nat, wild };
}

/**
 * Can these cards be a pile of `rank`? At least 3 cards (no top limit: a finished pile of 7 can
 * keep growing), more naturals than wilds, no more than 3 wilds, and never 3s or wilds as the rank.
 */
export function validPile(rank, cards) {
  if (!RANKS.includes(rank)) return false;
  const c = counts(cards, rank);
  if (!c) return false;
  const n = c.nat + c.wild;
  return n >= 3 && c.nat > c.wild && c.wild <= 3;
}

/** The rank a set of cards would make a pile of (the one natural rank in it), or null. */
export function rankFor(cards) {
  const nats = [...new Set(cards.filter((c) => !isWild(c)).map(rankOf))];
  return nats.length === 1 ? nats[0] : null;
}

export const pileDone = (p) => p.cards.length >= PILE;

/** Can these cards go on this pile? Finished piles only take more real cards, except that once a team
 *  has its 3 clean piles, an extra finished clean pile may be dirtied (so leftover wilds can go out). */
export function canAdd(pile, cards, teamPiles = []) {
  if (pileDone(pile) && cards.some(isWild)) {
    if (!pileClean(pile)) return false;
    const otherClean = teamPiles.filter((q) => q !== pile && pileDone(q) && pileClean(q)).length;
    if (otherClean < CLEAN_NEEDED) return false;
  }
  return validPile(pile.rank, [...pile.cards, ...cards]);
}
export const pileClean = (p) => p.cards.every((c) => !isWild(c));
export const pilePoints = (p) => p.cards.reduce((a, c) => a + value(c), 0);

export function books(piles) {
  const done = piles.filter(pileDone);
  return { clean: done.filter(pileClean).length, dirty: done.filter((p) => !pileClean(p)).length };
}

/** Has this team made the piles it needs to go out? */
export function canGoOut(piles) {
  const b = books(piles);
  // A clean pile can stand in for a dirty one, but not the other way round.
  return b.clean >= CLEAN_NEEDED && b.clean + b.dirty >= CLEAN_NEEDED + DIRTY_NEEDED;
}

/** Points a list of cards is worth. */
export const cardsPoints = (cards) => cards.reduce((a, c) => a + value(c), 0);

/** Sort a hand: by rank (A K Q … 4), then wilds, then 3s. */
const ORDER = 'AKQJT98765432X';
export function sortHand(hand) {
  return [...hand].sort((a, b) => {
    const ka = isThree(a) ? 20 : isWild(a) ? 15 + (isJoker(a) ? 1 : 0) : ORDER.indexOf(a[0]);
    const kb = isThree(b) ? 20 : isWild(b) ? 15 + (isJoker(b) ? 1 : 0) : ORDER.indexOf(b[0]);
    return ka - kb || a.localeCompare(b);
  });
}
