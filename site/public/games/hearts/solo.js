// Hearts bots for solo play. Hard plays the full careful strategy (ai.js); medium slips up now
// and then; easy mostly plays any card it's allowed to.
import { legalPlays } from './engine.js';
import { choosePass, choosePlay } from './ai.js';

const any = (list) => list[Math.floor(Math.random() * list.length)];
const SMART = { easy: 0.25, medium: 0.75, hard: 1 };

export function soloMove({ state: s, priv = {}, me, level }) {
  if (!s.seats?.includes(me)) return null;
  const hand = priv.hand || [];
  const smart = () => Math.random() < (SMART[level] ?? 0.75);
  if (s.phase === 'pass' && !s.passed?.includes(me) && hand.length >= 3) {
    const cards = smart() ? choosePass(hand) : [...hand].sort(() => Math.random() - 0.5).slice(0, 3);
    return ['game:pass', { cards }, 400 + Math.random() * 900];
  }
  if (s.phase === 'play' && s.turn >= 0 && s.seats[s.turn] === me && hand.length) {
    const legal = legalPlays(hand, s);
    if (!legal.length) return null;
    return ['game:play', { card: smart() ? choosePlay(hand, s, me) : any(legal) }];
  }
  return null;
}
