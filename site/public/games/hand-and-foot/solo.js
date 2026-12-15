// Hand and Foot robots: one step per call (draw, a pile, then a discard).
import { isWild, isThree, isRedThree, rankOf, validPile, canAdd, pileDone, pileClean, canGoOut, books, value, cardsPoints, PILE } from './rules.js';

const SMART = { easy: 0.45, medium: 0.8, hard: 1 };

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const hand = priv.hand || [];
  const stage = priv.stage || [];
  const team = s.teamOf[me];
  const smart = () => Math.random() < (SMART[level] ?? 0.8);
  const wait = 500 + Math.random() * 700;

  if (s.step === 'draw') {
    const top = s.discard[s.discard.length - 1];
    const pair = top && !isWild(top) && !isThree(top) && hand.filter((c) => rankOf(c) === rankOf(top)).length >= 2;
    return [pair && smart() ? 'game:pickup' : 'game:draw', {}, wait];
  }
  if (s.step !== 'play') return null;

  const inFoot = s.inFoot[me];
  const piles = s.piles[team];
  const down = s.down[team];
  const idxOf = (pred) => hand.map((c, i) => (pred(c) ? i : -1)).filter((i) => i >= 0);
  const wilds = idxOf(isWild);
  const byRank = {};
  hand.forEach((c, i) => { if (!isWild(c) && !isThree(c)) (byRank[rankOf(c)] ||= []).push(i); });
  // In your foot you must keep a card to discard (unless you're going out).
  const keep = inFoot ? 2 : 0;
  const canSpend = (n) => hand.length - n >= keep || hand.length - n >= 1;

  if (!down) {
    const cands = [];
    for (const [r, ids] of Object.entries(byRank)) {
      if (ids.length >= 3) cands.push(ids.slice(0, PILE));
      else if (ids.length === 2 && wilds.length > cands.filter((c) => c.wild).length) {
        const w = wilds[cands.filter((c) => c.wild).length];
        const c = [...ids, w]; c.wild = true; cands.push(c);
      }
    }
    const pts = (ids) => cardsPoints(ids.map((i) => hand[i]));
    const staged = stage.reduce((a, p) => a + cardsPoints(p.cards), 0);
    if (stage.length && staged >= s.minimum) return ['game:laydown', {}, wait];
    const total = staged + cands.reduce((a, c) => a + pts(c), 0);
    if (cands.length && total >= s.minimum) {
      const c = cands[0];
      if (hand.length - c.length >= (inFoot ? 1 : 0)) return ['game:meld', { cards: c, pile: -1 }, wait];
    }
    if (stage.length) return ['game:unstage', {}, 200];
  } else {
    const goingOut = (n, after) => inFoot && hand.length === n && canGoOut(after);
    // 1. Add naturals to our unfinished piles (up to 7). Leftover naturals that can't start a new
    //    pile (fewer than 3) go on a finished pile of their rank, since piles can keep growing.
    const order = piles.map((p, i) => i).sort((a, b) => Number(pileDone(piles[a])) - Number(pileDone(piles[b])));
    for (const pi of order) {
      const p = piles[pi];
      const all = byRank[p.rank] || [];
      if (!all.length) continue;
      const done = pileDone(p);
      if (done && all.length >= 3 && !piles.some((q) => q.rank === p.rank && !pileDone(q))) continue;
      const ids = done ? all : all.slice(0, Math.max(0, PILE - p.cards.length));
      if (!ids.length) continue;
      const after = piles.map((x, i) => (i === pi ? { ...x, cards: [...x.cards, ...ids.map((i2) => hand[i2])] } : x));
      if (hand.length - ids.length >= keep || goingOut(ids.length, after) || (!inFoot && hand.length === ids.length)) {
        return ['game:meld', { cards: ids, pile: pi }, wait];
      }
    }
    // 2. New piles from three or more of a kind (a rank we don't already have an open pile of).
    for (const [r, ids] of Object.entries(byRank)) {
      if (ids.length < 3 || piles.some((p) => p.rank === r && !pileDone(p))) continue;
      const use = ids.slice(0, PILE);
      const after = [...piles, { rank: r, cards: use.map((i) => hand[i]) }];
      if (hand.length - use.length >= keep || goingOut(use.length, after) || (!inFoot && hand.length === use.length)) {
        return ['game:meld', { cards: use, pile: -1 }, wait];
      }
    }
    // 2b. Once our piles are done (or with wilds to spare): pairs plus a wild make a new pile.
    const ready = canGoOut(piles);
    if (wilds.length && (ready || wilds.length >= 2)) {
      for (const [r, ids] of Object.entries(byRank)) {
        if (ids.length !== 2 || piles.some((p) => p.rank === r && !pileDone(p))) continue;
        const use = [...ids, wilds[0]];
        const after = [...piles, { rank: r, cards: use.map((i) => hand[i]) }];
        if (hand.length - 3 >= keep || goingOut(3, after) || (!inFoot && hand.length === 3)) return ['game:meld', { cards: use, pile: -1 }, wait];
      }
    }
    // 2c. Ready to go out: wilds go on any open pile they fit. A finished clean pile is only dirtied
    //     when it's the way out (nothing left but wilds and one card to discard): clean piles score more.
    if (ready && wilds.length) {
      const onlyWildsLeft = inFoot && hand.length - wilds.length <= 1;
      const order2 = piles.map((p, i) => i).sort((a, b) => Number(pileDone(piles[a])) - Number(pileDone(piles[b])));
      for (const pi of order2) {
        const p = piles[pi];
        if (pileDone(p) && pileClean(p) && !onlyWildsLeft) continue;
        if (!canAdd(p, [hand[wilds[0]]], piles)) continue;
        const after = piles.map((x, i) => (i === pi ? { ...x, cards: [...x.cards, hand[wilds[0]]] } : x));
        if (hand.length - 1 >= keep || goingOut(1, after) || (inFoot && hand.length === 2 && canGoOut(after))) return ['game:meld', { cards: [wilds[0]], pile: pi }, wait];
      }
    }
    // 3. Wilds finish dirty piles (only when we still need dirty ones, or when it ends the round).
    const b = books(piles);
    if (wilds.length && smart()) {
      for (let pi = 0; pi < piles.length; pi++) {
        const p = piles[pi];
        if (pileDone(p) || p.cards.length < 5) continue;
        const cleanSoFar = pileClean(p);
        if (cleanSoFar && b.clean < 3) continue;   // don't spoil a pile that could be clean
        const w = [wilds[0]];
        if (!validPile(p.rank, [...p.cards, hand[w[0]]])) continue;
        const after = piles.map((x, i) => (i === pi ? { ...x, cards: [...x.cards, hand[w[0]]] } : x));
        if (hand.length - 1 >= keep || goingOut(1, after)) return ['game:meld', { cards: w, pile: pi }, wait];
      }
    }
  }

  // Discard: red 3s, then black 3s, then a lone card nobody's collecting, never a wild if we can help it.
  const score = (c, i) => {
    if (isRedThree(c)) return -1000;
    if (isThree(c)) return -500;
    if (isWild(c)) return 1000;
    const r = rankOf(c);
    const n = (byRank[r] || []).length;
    const open = piles.some((p) => p.rank === r);
    let v = (open ? 300 : 0) + n * 50 + value(c);
    if (level === 'hard' && !open && n <= 1) v += feedRisk(r);
    return v;
  };
  // Hard robots watch the other team: don't hand them a pickup, throw what they've been throwing away,
  // and count what's already in sight.
  const opps = s.seats.filter((id) => s.teamOf[id] !== team);
  const nextUp = s.seats[(s.seats.indexOf(me) + 1) % s.seats.length];
  const pileSize = s.discard.length + 1;
  // Cards of a rank already in sight (our hand, every pile, the discard pile) can't be in their hands.
  const seen = {};
  for (const c of [...hand, ...s.discard, ...s.piles.flat().flatMap((p) => p.cards)]) seen[rankOf(c)] = (seen[rankOf(c)] || 0) + 1;
  const mostSeen = Math.max(1, ...Object.values(seen));
  function feedRisk(r) {
    let risk = 120 * (1 - (seen[r] || 0) / mostSeen);
    for (const id of opps) {
      // A rank they just threw away (or already have a pile of) is one they aren't holding a pair of.
      if ((s.tossed?.[id] || []).includes(r)) risk -= 90;
      if ((s.piles[s.teamOf[id]] || []).some((p) => p.rank === r && !pileDone(p))) risk -= 60;
    }
    return risk * Math.min(1.5, pileSize / 5);
  }
  let best = 0, bestScore = Infinity;
  hand.forEach((c, i) => { const v = score(c, i) + (smart() ? 0 : Math.random() * 120); if (v < bestScore) { bestScore = v; best = i; } });
  return ['game:discard', { i: best }, wait];
}
