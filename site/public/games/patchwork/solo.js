// Patchwork bots for solo play. Hard uses the full patch evaluation (ai.js); medium picks one of
// its top few patches; easy buys any patch it can afford and fits about half the time.
import { BY_ID, allPlacements, market, N } from './rules.js';
import { chooseMove, chooseLeather, bestPlacement } from './ai.js';

const any = (list) => list[Math.floor(Math.random() * list.length)];

export function soloMove({ state: s, me, level }) {
  if (!s.seats?.includes(me)) return null;
  if (s.phase === 'leather' && s.leatherFor === me) {
    const q = s.p[me].quilt;
    const empty = [];
    for (let i = 0; i < N * N; i++) if (!q[i]) empty.push([Math.floor(i / N), i % N]);
    return ['game:leather', { cell: level === 'easy' && empty.length ? any(empty) : chooseLeather(q) }];
  }
  if (s.phase !== 'play' || s.turn !== me) return null;
  const p = s.p[me];
  const buyable = market(s.ring, s.token).filter((id) => BY_ID[id].cost <= p.buttons && allPlacements(p.quilt, id).length);
  if (level === 'easy') {
    if (!buyable.length || Math.random() < 0.4) return ['game:advance'];
    const id = any(buyable);
    return ['game:buy', { patch: id, cells: any(allPlacements(p.quilt, id)).cells }];
  }
  if (level === 'medium' && buyable.length && Math.random() < 0.35) {
    const id = any(buyable);
    return ['game:buy', { patch: id, cells: bestPlacement(p.quilt, id).cells }];
  }
  const mv = chooseMove(s, me);
  return mv.type === 'buy' ? ['game:buy', { patch: mv.patch, cells: mv.cells }] : ['game:advance'];
}
