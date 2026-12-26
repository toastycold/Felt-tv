// Rummikub robots: make the best groups they can from their own rack (30+ for the first play), then
// add single tiles onto the ends of runs and into sets on the table. No fancy rearranging.
import { groupInfo, bestPlay, isJ } from './rules.js';

export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  let rack = [...(priv.rack || [])];
  const table = s.table.map((g) => [...g]);
  let added = 0;
  const bp = bestPlay(rack);
  if (!s.melded[me]) {
    if (bp.v < 30 || (level === 'easy' && Math.random() < 0.3)) return ['game:draw', {}];
  }
  // Easy robots sometimes hold back.
  const gs = level === 'easy' ? bp.gs.slice(0, 1) : bp.gs;
  for (const g of gs) { table.push(g); rack = rack.filter((t) => !g.includes(t)); added += g.length; }
  if (s.melded[me] || added) {
    // Lay off single tiles (not jokers) wherever they fit.
    let again = s.melded[me];
    while (again) {
      again = false;
      for (const t of rack) {
        if (isJ(t) && rack.length > 1) continue;
        const k = table.findIndex((g) => groupInfo([...g, t]).ok);
        if (k >= 0) { table[k] = [...table[k], t]; rack = rack.filter((x) => x !== t); added += 1; again = true; break; }
      }
    }
  }
  if (!added) return ['game:draw', {}];
  return ['game:play', { table }];
}
