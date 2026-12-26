// Life robots: college about half the time, take the better-paying career, buy a house they can
// afford, and pick a path at the fork (risky if they're behind).
export function soloMove({ state: s, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const pl = s.p[me];
  const wait = 1200 + Math.random() * 800;
  if (s.need === 'start') return ['game:start', { college: Math.random() < (level === 'hard' ? 0.75 : 0.5) }, wait];
  if (s.need === 'career') return ['game:career', { i: level === 'easy' ? Math.floor(Math.random() * 2) : s.offer[0].s >= s.offer[1].s ? 0 : 1 }, wait + 600];
  if (s.need === 'house') {
    const budget = pl.money + (pl.career?.s || 50) * 2;
    let i = -1;
    s.offer.forEach((h, k) => { if (h.c <= budget) i = k; });
    if (i < 0 && Math.random() < 0.5) i = 0;
    return ['game:house', { i }, wait + 600];
  }
  if (s.need === 'fork') {
    const mine = pl.money - pl.loans * 60, best = Math.max(...s.seats.map((id) => s.p[id].money - s.p[id].loans * 60));
    return ['game:fork', { risky: mine < best - 50 ? Math.random() < 0.7 : Math.random() < 0.3 }, wait];
  }
  if (s.need === 'spin') return ['game:spin', {}, wait];
  return null;
}
