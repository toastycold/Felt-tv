// Phase 10 rules: the deck, the ten phases, and checking groups (sets, runs, one color).
export const COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835'];
export const COLOR_NAMES = ['red', 'blue', 'green', 'yellow'];
// Deck: 1-12 in four colors, two of each (96), 8 Wilds, 4 Skips. Card ids index into DECK.
export const DECK = (() => {
  const d = [];
  for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) for (let v = 1; v <= 12; v++) d.push({ k: 'n', v, c });
  for (let k = 0; k < 8; k++) d.push({ k: 'w' });
  for (let k = 0; k < 4; k++) d.push({ k: 's' });
  return d;
})();
export const isWild = (id) => DECK[id].k === 'w';
export const isSkip = (id) => DECK[id].k === 's';
export const PHASES = [
  [['set', 3], ['set', 3]],
  [['set', 3], ['run', 4]],
  [['set', 4], ['run', 4]],
  [['run', 7]],
  [['run', 8]],
  [['run', 9]],
  [['set', 4], ['set', 4]],
  [['color', 7]],
  [['set', 5], ['set', 2]],
  [['set', 5], ['set', 3]],
];
const WORD = { set: 'set', run: 'run', color: 'cards of one color' };
export const groupName = ([t, n]) => (t === 'color' ? `${n} of one color` : `${t === 'set' ? 'set' : 'run'} of ${n}`);
export const phaseName = (i) => PHASES[i].map(groupName).join(' + ');
export const points = (id) => (isWild(id) ? 25 : isSkip(id) ? 15 : DECK[id].v >= 10 ? 10 : 5);
void WORD;

/** Is this list of card ids a valid group of type t with at least n cards? Skips never count. */
export function validGroup(ids, t, n) {
  if (ids.length < n || ids.some(isSkip)) return false;
  const nat = ids.filter((i) => !isWild(i)).map((i) => DECK[i]);
  if (!nat.length) return false;   // a group needs at least one real card
  if (t === 'set') return nat.every((c) => c.v === nat[0].v);
  if (t === 'color') return nat.every((c) => c.c === nat[0].c);
  // Run: different numbers, wilds fill the gaps, and it has to fit between 1 and 12.
  const vals = nat.map((c) => c.v);
  if (new Set(vals).size !== vals.length) return false;
  const span = Math.max(...vals) - Math.min(...vals) + 1;
  return span <= ids.length && ids.length <= 12;
}

/** Find a way to make the phase from these cards: returns groups of ids, or null. */
export function findPhase(hand, phase) {
  const spec = PHASES[phase];
  const go = (k, left) => {
    if (k === spec.length) return [];
    for (const g of candidates(left, spec[k])) {
      const rest = [...left]; for (const i of g) rest.splice(rest.indexOf(i), 1);
      const more = go(k + 1, rest);
      if (more) return [g, ...more];
    }
    return null;
  };
  return go(0, hand.filter((i) => !isSkip(i)));
}
/** Possible groups of type t / size n from these cards (real cards first, wilds to fill). */
export function candidates(cards, [t, n]) {
  const wild = cards.filter(isWild), nat = cards.filter((i) => !isWild(i));
  const out = [];
  if (t === 'set' || t === 'color') {
    const key = (i) => (t === 'set' ? DECK[i].v : DECK[i].c);
    const by = {};
    for (const i of nat) (by[key(i)] ||= []).push(i);
    for (const list of Object.values(by).sort((a, b) => b.length - a.length)) {
      const take = list.slice(0, n), need = n - take.length;
      if (need <= wild.length) out.push([...take, ...wild.slice(0, need)]);
    }
  } else {
    for (let lo = 1; lo + n - 1 <= 12; lo++) {
      const take = [];
      for (let v = lo; v < lo + n; v++) { const c = nat.find((i) => DECK[i].v === v && !take.includes(i)); if (c !== undefined) take.push(c); }
      const need = n - take.length;
      if (take.length && need <= wild.length) out.push([...take, ...wild.slice(0, need)]);
    }
    out.sort((a, b) => a.filter(isWild).length - b.filter(isWild).length);
  }
  return out;
}
/** How many more cards the phase still needs (0 = you can lay it down). */
export function missing(hand, phase) {
  for (let extra = 0; extra < 10; extra++) {
    const fake = [...hand.filter((i) => !isSkip(i)), ...Array.from({ length: extra }, (_, k) => 96 + (k % 8))];   // pretend wilds
    if (findPhase(fake, phase)) return extra;
  }
  return 10;
}

/** A laid-down group in reading order: runs low to high with Wilds in the gaps they fill, sets and
 *  color groups with the real cards first (by number) and Wilds last. */
export function orderGroup(cards, t) {
  const wild = cards.filter(isWild), nat = cards.filter((i) => !isWild(i)).sort((a, b) => DECK[a].v - DECK[b].v || DECK[a].c - DECK[b].c);
  if (t !== 'run' || !nat.length) return [...nat, ...wild];
  const lo = DECK[nat[0]].v, hi = DECK[nat[nat.length - 1]].v;
  const top = Math.min(12, hi + (cards.length - (hi - lo + 1)));
  const start = top - cards.length + 1;
  const out = [], w = [...wild];
  for (let v = start; v <= top; v++) { const n = nat.find((i) => DECK[i].v === v && !out.includes(i)); out.push(n !== undefined ? n : w.shift()); }
  return out.filter((x) => x !== undefined).concat(w);
}
