// Rook robots. Bid on long colors and high cards, pick the strongest color for trump, pull trump when
// they took the bid, feed points to a partner who's winning, and win tricks as cheaply as they can.
import { DECK, power, points, colorOf, legal, trickWinner, teamOf } from './rules.js';

const strength = (hand, c) => hand.filter((i) => colorOf(i, c) === c).reduce((a, i) => a + 6 + power(i) / 3, 0);
export function bestTrump(hand) {
  let best = 0;
  for (let c = 1; c < 4; c++) if (strength(hand, c) > strength(hand, best)) best = c;
  return best;
}
export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.current !== me) return null;
  const hand = priv.hand || [];
  const seat = s.seats.indexOf(me), team = teamOf(seat);
  if (s.phase === 'bid') {
    const t = bestTrump(hand);
    const highs = hand.reduce((a, i) => a + (DECK[i].rook ? 14 : DECK[i].r === 1 ? 10 : DECK[i].r === 14 ? 5 : 0), 0);
    let est = 45 + strength(hand, t) * 0.9 + highs;
    if (level === 'easy') est += (Math.random() - 0.5) * 30;
    const partnerHigh = s.high && teamOf(s.seats.indexOf(s.high.by)) === team;
    const floor = s.high ? s.high.amt + 5 : s.minBid;
    if (floor <= Math.min(200, Math.floor(est / 5) * 5) && !(partnerHigh && floor > est - 15)) return ['game:bid', { amt: floor }];
    return ['game:bid', { pass: true }];
  }
  if (s.phase === 'nest') {
    const t = bestTrump(hand);
    const cnt = (c) => hand.filter((i) => colorOf(i, t) === c).length;
    const cost = (i) => (colorOf(i, t) === t ? 1000 : 0) + power(i) * 3 + points(i) * 2 + cnt(DECK[i].c) * 4 - (DECK[i].r === 1 ? -60 : 0);
    const out = [...hand].sort((a, b) => cost(a) - cost(b)).slice(0, 5);
    return ['game:nest', { cards: out, trump: t }];
  }
  if (s.phase !== 'play') return null;
  const L = legal(hand, s.trick, s.trump), T = s.trump;
  const isT = (i) => colorOf(i, T) === T;
  const low = (list) => [...list].sort((a, b) => points(a) * 30 + power(a) + (isT(a) ? 40 : 0) - (points(b) * 30 + power(b) + (isT(b) ? 40 : 0)))[0];
  const pick = (c) => ['game:play', { card: c }];
  if (level === 'easy' && Math.random() < 0.25) return pick(L[Math.floor(Math.random() * L.length)]);
  if (!s.trick.length) {
    const trumps = L.filter(isT);
    const bidTeam = teamOf(s.seats.indexOf(s.bidder)) === team;
    if (bidTeam && trumps.length >= 2) return pick(trumps.sort((a, b) => power(b) - power(a))[0]);
    const aces = L.filter((i) => !isT(i) && DECK[i].r === 1);
    if (aces.length) return pick(aces[0]);
    const off = L.filter((i) => !isT(i) && !points(i));
    return pick(low(off.length ? off : L));
  }
  const w = trickWinner(s.trick, T), partnerWins = teamOf(s.seats.indexOf(w)) === team;
  const last = s.trick.length === 3;
  const winners = L.filter((c) => trickWinner([...s.trick, { by: me, card: c }], T) === me);
  const wCard = s.trick.find((t) => t.by === w).card;
  if (partnerWins && (last || isT(wCard) || power(wCard) >= 14)) {
    const pts = L.filter((i) => points(i) && !DECK[i].rook && !(isT(i) && power(i) >= 14));
    return pick(pts.length ? pts.sort((a, b) => points(b) - points(a))[0] : low(L));
  }
  const onTable = s.trick.reduce((a, t) => a + points(t.card), 0);
  if (winners.length && (onTable > 0 || last || !winners.every(isT))) return pick(winners.sort((a, b) => power(a) + (isT(a) ? 50 : 0) - power(b) - (isT(b) ? 50 : 0))[0]);
  return pick(low(L));
}
