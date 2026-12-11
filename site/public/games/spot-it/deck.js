// The Spot It deck: 31 cards with 6 symbols each, where any two cards share exactly one symbol
// (the lines of a projective plane of order 5).
const N = 5;
export const SYMBOLS = N * N + N + 1;   // 31
export const PER_CARD = N + 1;          // 6

function build() {
  const pt = (x, y) => x * N + y;            // the 25 grid points
  const inf = (m) => N * N + m;              // a point at infinity for each slope (m = N is vertical)
  const cards = [];
  for (let m = 0; m < N; m++) for (let b = 0; b < N; b++) {
    const c = [];
    for (let x = 0; x < N; x++) c.push(pt(x, (m * x + b) % N));
    c.push(inf(m));
    cards.push(c);
  }
  for (let x = 0; x < N; x++) { const c = []; for (let y = 0; y < N; y++) c.push(pt(x, y)); c.push(inf(N)); cards.push(c); }
  const last = []; for (let m = 0; m <= N; m++) last.push(inf(m)); cards.push(last);
  return cards;
}
export const CARDS = build();

/** The one symbol two cards share. */
export function match(a, b) {
  const A = CARDS[a], B = CARDS[b];
  return A?.find((s) => B?.includes(s)) ?? -1;
}

/** A card's layout: where each symbol sits, how big, and turned how far. Same on every screen. */
export function layout(card, seed = 0) {
  let r = (card * 9301 + seed * 49297 + 233) % 233280;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  const syms = [...CARDS[card]];
  for (let i = syms.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [syms[i], syms[j]] = [syms[j], syms[i]]; }
  const turn = rnd() * Math.PI * 2;
  return syms.map((s, i) => {
    const center = i === 0;
    const a = turn + (i - 1) * (Math.PI * 2 / 5);
    const d = center ? 0 : 0.32;
    // Sizes vary, but never so much that one picture can cover another.
    return { s, x: 0.5 + Math.cos(a) * d, y: 0.5 + Math.sin(a) * d, size: (center ? 0.26 : 0.22) * (0.85 + rnd() * 0.3), rot: (rnd() - 0.5) * 120 };
  });
}
