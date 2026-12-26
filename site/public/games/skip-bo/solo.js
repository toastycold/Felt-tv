// Skip-Bo robots: play the stockpile whenever they can, use other cards to build toward their stockpile
// card, save wilds for when they help the stockpile, and keep tidy discard piles.
import { fits, WILD } from './rules.js';

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const hand = priv.hand || [], st = s.stock[me], disc = s.discards[me];
  const tops = s.build.map((p) => p.length);
  const stockV = st.top;
  // 1. The stockpile card, if it fits anywhere.
  if (stockV != null) for (let b = 0; b < 4; b++) if (fits(stockV, tops[b])) return ['game:play', { from: 'stock', to: b }];
  // Every card we could play right now.
  const srcs = [...hand.map((v, i) => ({ from: 'hand', i, v })), ...disc.map((d, i) => ({ from: 'disc', i, v: d.length ? d[d.length - 1] : null })).filter((x) => x.v != null)];
  const opp = s.seats.filter((x) => x !== me).map((x) => s.stock[x].top).filter((v) => v != null && v !== WILD);
  const helpsFoe = (b, v) => level === 'hard' && opp.includes(tops[b] + 2) && v !== WILD;
  // 2. A wild that lets the stockpile card go right after it.
  if (stockV !== WILD) for (let b = 0; b < 4; b++) if (tops[b] + 2 === stockV) { const w = srcs.find((x) => x.v === WILD); if (w) return ['game:play', { from: w.from, i: w.i, to: b }]; }
  // 3. Plain cards: discard tops first (they free up cards under them), then hand. Toward the stockpile card when possible.
  const plays = [];
  for (const x of srcs) if (x.v !== WILD) for (let b = 0; b < 4; b++) if (fits(x.v, tops[b])) {
    const toward = stockV != null && stockV !== WILD && stockV > x.v ? 10 - (stockV - x.v) : 0;
    plays.push({ ...x, b, val: (x.from === 'disc' ? 6 : 3) + toward - (helpsFoe(b, x.v) ? 15 : 0) + (level === 'easy' ? Math.random() * 8 : 0) });
  }
  plays.sort((a, c) => c.val - a.val);
  if (plays.length && plays[0].val > -5) return ['game:play', { from: plays[0].from, i: plays[0].i, to: plays[0].b }];
  // 4. Discard to end the turn: keep wilds, put cards where piles count down (same or one higher on top).
  if (!hand.length) return null;
  const cand = hand.map((v, i) => ({ v, i })).filter((x) => x.v !== WILD);
  const pickC = (cand.length ? cand : hand.map((v, i) => ({ v, i }))).sort((a, c) => c.v - a.v)[0];
  let pile = disc.findIndex((d) => d.length && (d[d.length - 1] === pickC.v || d[d.length - 1] === pickC.v + 1));
  if (pile < 0) pile = disc.findIndex((d) => !d.length);
  if (pile < 0) pile = disc.map((d, i) => ({ i, t: d[d.length - 1] })).sort((a, c) => Math.abs(a.t - pickC.v) - Math.abs(c.t - pickC.v))[0].i;
  return ['game:discard', { i: pickC.i, pile }];
}
