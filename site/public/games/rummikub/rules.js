// Rummikub rules: 1-13 in four colors, two of each, plus 2 jokers (106 tiles). Groups are sets
// (3-4 of a number, all different colors) or runs (3+ in a row, one color). Jokers fill in.
export const COLORS = ['#1f1f1f', '#d32f2f', '#1565c0', '#ef8c00'];
export const COLOR_NAMES = ['black', 'red', 'blue', 'orange'];
export const JOKERS = [104, 105];
export const TILES = Array.from({ length: 106 }, (_, i) => (i >= 104 ? { j: true } : { c: Math.floor(i / 13) % 4, n: (i % 13) + 1 }));
export const isJ = (id) => !!TILES[id].j;
export const tileValue = (id) => (isJ(id) ? 30 : TILES[id].n);

/** Is this a valid group? Returns { ok, kind, value, order } (order = tiles in display order). */
export function groupInfo(ids) {
  const bad = { ok: false, value: 0, order: ids };
  if (ids.length < 3) return bad;
  const nat = ids.filter((i) => !isJ(i)), jk = ids.filter(isJ);
  if (!nat.length) return bad;
  // Set
  if (ids.length <= 4 && nat.every((i) => TILES[i].n === TILES[nat[0]].n) && new Set(nat.map((i) => TILES[i].c)).size === nat.length) {
    const order = [...nat].sort((a, b) => TILES[a].c - TILES[b].c).concat(jk);
    return { ok: true, kind: 'set', value: TILES[nat[0]].n * ids.length, order };
  }
  // Run
  if (ids.length > 13 || !nat.every((i) => TILES[i].c === TILES[nat[0]].c)) return bad;
  const ns = nat.map((i) => TILES[i].n);
  if (new Set(ns).size !== ns.length) return bad;
  const lo = Math.min(...ns), hi = Math.max(...ns);
  if (hi - lo + 1 > ids.length) return bad;
  const extra = ids.length - (hi - lo + 1);
  const top = Math.min(13, hi + extra), start = top - ids.length + 1;
  const order = [], js = [...jk];
  for (let n = start; n <= top; n++) { const t = nat.find((i) => TILES[i].n === n); order.push(t !== undefined ? t : js.shift()); }
  let value = 0; for (let n = start; n <= top; n++) value += n;
  return { ok: true, kind: 'run', value, order };
}
export const rackValue = (rack) => rack.reduce((a, i) => a + tileValue(i), 0);

/** Every group you could make from these tiles alone (for robots). */
export function rackGroups(rack) {
  const out = [];
  const jk = rack.filter(isJ), nat = rack.filter((i) => !isJ(i));
  const pick = (c, n, not) => nat.find((i) => TILES[i].c === c && TILES[i].n === n && !not.includes(i));
  for (let c = 0; c < 4; c++) for (let lo = 1; lo <= 11; lo++) {
    let run = [], used = 0;
    for (let n = lo; n <= 13; n++) {
      const t = pick(c, n, run);
      if (t !== undefined) run = [...run, t];
      else if (used < jk.length && n !== lo) { run = [...run, jk[used]]; used++; }
      else break;
      if (run.length >= 3 && groupInfo(run).ok) out.push(run);
    }
  }
  for (let n = 1; n <= 13; n++) {
    const byC = [0, 1, 2, 3].map((c) => pick(c, n, [])).filter((x) => x !== undefined);
    if (byC.length >= 3) { out.push(byC.slice(0, 3)); if (byC.length === 4) out.push(byC); }
    for (let k = 1; k <= jk.length; k++) if (byC.length + k >= 3 && byC.length >= 1 && byC.length + k <= 4) out.push([...byC.slice(0, Math.min(byC.length, 4 - k)), ...jk.slice(0, k)]);
  }
  return out.filter((g) => groupInfo(g).ok);
}
/** Best set of non-overlapping groups from the rack: most value. Bounded search. */
export function bestPlay(rack) {
  const groups = rackGroups(rack).map((g) => ({ g, v: groupInfo(g).value })).sort((a, b) => b.v - a.v).slice(0, 40);
  let best = { gs: [], v: 0 }, steps = 0;
  const go = (k, used, gs, v) => {
    if (++steps > 20000) return;
    if (v > best.v) best = { gs: [...gs], v };
    for (let i = k; i < groups.length; i++) {
      const g = groups[i].g;
      if (g.some((t) => used.has(t))) continue;
      g.forEach((t) => used.add(t)); gs.push(g);
      go(i + 1, used, gs, v + groups[i].v);
      gs.pop(); g.forEach((t) => used.delete(t));
    }
  };
  go(0, new Set(), [], 0);
  return best;
}
