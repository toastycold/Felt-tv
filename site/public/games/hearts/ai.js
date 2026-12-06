// A Hearts player that plays like a careful human. It only uses what a real player could know:
// its own hand, the cards passed to it, and every card played so far this hand.
//
// Passing: get rid of the Queen/King/Ace of Spades unless well protected by low spades, high hearts,
// and short clubs/diamonds (so it can void them and dump points later).
// Playing: duck under the winning card, dump the Queen of Spades and high hearts on others when void,
// lead low spades to flush out the Queen, win point-free tricks when last (to shed high cards),
// and break up a moon shot when one player has taken every point so far.
import { SUITS, RANKS, QS, suitOf, rankOf, points, legalPlays, REMOVED } from './engine.js';

const ALL = SUITS.flatMap((s) => RANKS.map((r) => `${s}${r}`));
const bySuit = (hand, su) => hand.filter((c) => suitOf(c) === su);
const low = (cards) => cards.reduce((a, b) => (rankOf(b) < rankOf(a) ? b : a));
const high = (cards) => cards.reduce((a, b) => (rankOf(b) > rankOf(a) ? b : a));

// ---------------- passing ----------------
export function choosePass(hand) {
  const spades = bySuit(hand, 'S');
  const lowSpades = spades.filter((c) => rankOf(c) < 12).length;
  const hasQ = hand.includes(QS);
  const score = (c) => {
    const su = suitOf(c), r = rankOf(c);
    let v = r - 7;                                    // high cards are the risky ones
    if (su === 'S') {
      if (c === QS) v = lowSpades >= 4 ? -2 : 40;    // keep the Queen only behind 4+ small spades
      else if (r > 12) v = lowSpades + (hasQ ? 0 : 1) >= 4 ? 1 : 30;
      else v = -6;                                   // small spades protect you; keep them
    } else if (su === 'H') v += r >= 11 ? 6 : 1;
    else {
      const n = bySuit(hand, su).length;
      if (n <= 2) v += 8;                            // short suit: try to void it
      else if (n === 3) v += 3;
    }
    if (c === 'C2') v -= 5;
    return v;
  };
  return [...hand].sort((a, b) => score(b) - score(a)).slice(0, 3);
}

// ---------------- playing ----------------
export function choosePlay(hand, s, me) {
  const legal = legalPlays(hand, s);
  if (legal.length === 1) return legal[0];
  const n = s.seats.length;
  const played = new Set((s.played || []).map((p) => p.card));
  const gone = new Set([...played, ...hand, ...(REMOVED[n] || [])]);
  // Cards other players might still hold.
  const out = ALL.filter((c) => !gone.has(c));
  const qOut = !played.has(QS) && !hand.includes(QS);          // someone else may hold the Queen
  const qLive = !played.has(QS);
  const trick = s.trick;
  const last = trick.length === n - 1;

  // Who has shown out of which suit (they can dump anything there).
  const voids = {};
  for (const p of s.played || []) if (p.led && suitOf(p.card) !== p.led) (voids[p.id] ||= new Set()).add(p.led);

  // Someone going for the moon? (They have every point taken so far, and plenty of them.)
  const taken = s.handPts || {};
  const totalTaken = Object.values(taken).reduce((a, b) => a + b, 0);
  const shooter = totalTaken >= 8 ? s.seats.find((id) => id !== me && taken[id] === totalTaken) : null;
  const iHavePoints = (taken[me] || 0) > 0;

  if (!trick.length) return lead(legal, { out, qOut, qLive, hand, s, voids, me });

  const led = suitOf(trick[0].card);
  const winning = trick.filter((t) => suitOf(t.card) === led).reduce((a, b) => (rankOf(b.card) > rankOf(a.card) ? b : a));
  const winRank = rankOf(winning.card);
  const trickPts = trick.reduce((a, t) => a + points(t.card), 0);
  const following = legal.every((c) => suitOf(c) === led);

  if (following) {
    const under = legal.filter((c) => rankOf(c) < winRank);
    const over = legal.filter((c) => rankOf(c) > winRank);
    // Stop a moon shot: take a trick with points in it if it's cheap to do.
    if (shooter && !iHavePoints && winning.id === shooter && trickPts > 0 && over.length && !(trick.some((t) => t.card === QS))) {
      const pick = over.filter((c) => c !== QS);
      if (pick.length) return low(pick);
    }
    if (s.firstTrick) return high(legal);                          // no points possible: shed a high club
    if (led === 'S') {
      // Dump the Queen under a higher spade.
      if (legal.includes(QS) && winRank > 12) return QS;
      const safe = legal.filter((c) => c !== QS);
      if (last && !trick.some((t) => t.card === QS)) {
        // Last to play with no Queen: win with a high spade or duck, never take the Queen ourselves.
        const notQ = safe.length ? safe : legal;
        if (trickPts === 0) return high(notQ);
      }
      if (under.length) return high(under.filter((c) => c !== QS).length ? under.filter((c) => c !== QS) : under);
      // Can't duck: if the Queen is still out there, don't throw A/K into a trick she can land on.
      if (qOut && !last) {
        const nonHigh = safe.filter((c) => rankOf(c) < 12);
        if (nonHigh.length) return high(nonHigh);
      }
      return low(safe.length ? safe : legal);
    }
    if (last && trickPts === 0) return high(legal.filter((c) => c !== QS).length ? legal.filter((c) => c !== QS) : legal);
    if (under.length) return high(under);                          // duck as high as we safely can
    // We'll take this trick unless someone behind us plays higher. Last to play: shed our highest card.
    // Otherwise play low if someone could still overtake us, high if nobody can.
    if (last) return high(legal);
    const canOvertake = out.some((c) => suitOf(c) === led && rankOf(c) > rankOf(low(legal)));
    if (!canOvertake) return high(legal);
    return low(legal);
  }

  // Can't follow suit: dump our worst card.
  return dump(legal, { hand, qLive, shooter, winning, me });
}

function dump(legal, { hand, qLive, shooter, winning }) {
  // Don't feed points to someone shooting the moon.
  const givingToShooter = shooter && winning.id === shooter;
  if (!givingToShooter) {
    if (legal.includes(QS)) return QS;
    if (qLive) { const big = legal.filter((c) => suitOf(c) === 'S' && rankOf(c) > 12); if (big.length) return high(big); }
    const hearts = legal.filter((c) => suitOf(c) === 'H');
    if (hearts.length && rankOf(high(hearts)) >= 10) return high(hearts);
  } else {
    const noPts = legal.filter((c) => !points(c));
    if (noPts.length) return high(noPts);
  }
  // Highest card, preferring short suits (to void them) and hearts.
  const score = (c) => rankOf(c) + (suitOf(c) === 'H' ? 3 : 0) - bySuit(hand, suitOf(c)).length * 0.7 + (suitOf(c) === 'S' && rankOf(c) < 12 ? -6 : 0);
  return legal.reduce((a, b) => (score(b) > score(a) ? b : a));
}

function lead(legal, { out, qOut, qLive, hand, s }) {
  const spades = bySuit(legal, 'S');
  // Flush out the Queen with small spades while we're safe (we hold nothing that catches her).
  if (qOut && spades.length && !hand.some((c) => suitOf(c) === 'S' && rankOf(c) > 12)) {
    const small = spades.filter((c) => rankOf(c) < 12);
    if (small.length) return high(small);
  }
  // Otherwise lead the card least likely to win: lots of outstanding higher cards in its suit,
  // and plenty of that suit still around so no one dumps points on us.
  const score = (c) => {
    const su = suitOf(c), r = rankOf(c);
    const outSuit = out.filter((x) => suitOf(x) === su);
    const higher = outSuit.filter((x) => rankOf(x) > r).length;
    const lower = outSuit.filter((x) => rankOf(x) < r).length;
    let v = higher * 2 - lower - (outSuit.length < 3 ? 6 : 0);
    if (su === 'H') v -= 3;                                       // leading hearts tends to give us points
    if (su === 'S' && qLive && r >= 12) v -= 20;                  // never lead into the Queen with A/K/Q
    return v;
  };
  return legal.reduce((a, b) => (score(b) > score(a) ? b : a));
}

