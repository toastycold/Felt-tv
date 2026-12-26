// Racko robots: every slot has a target number (spread evenly from 1 to the top card). A card goes in
// the slot whose target it's closest to, if it's a better fit than what's there.
import { SLOTS } from './rules.js';

function bestSlot(rack, v, max) {
  const target = (i) => ((i + 0.5) / SLOTS) * max;
  let best = -1, gain = 0;
  for (let i = 0; i < SLOTS; i++) {
    const g = Math.abs(rack[i] - target(i)) - Math.abs(v - target(i));
    // Keep the order from the front intact when we can.
    const ok = (i === 0 || v > rack[i - 1] || Math.abs(rack[i - 1] - target(i - 1)) > max / 10) && (i === SLOTS - 1 || v < rack[i + 1] || Math.abs(rack[i + 1] - target(i + 1)) > max / 10);
    const score = g + (ok ? max / 20 : 0);
    if (score > gain) { gain = score; best = i; }
  }
  return { slot: best, gain };
}
export function soloMove({ state: s, priv = {}, me, level = 'medium' }) {
  if (s.phase !== 'play' || s.current !== me) return null;
  const rack = priv.rack || [], max = s.max;
  if (!s.from) {
    const top = s.discard[s.discard.length - 1];
    const b = top != null ? bestSlot(rack, top, max) : { slot: -1, gain: 0 };
    const need = level === 'easy' ? max / 4 : level === 'hard' ? max / 12 : max / 8;
    return [b.slot >= 0 && b.gain > need ? 'game:take' : 'game:draw', {}];
  }
  const v = priv.drawn;
  const b = bestSlot(rack, v, max);
  if (s.from === 'discard') return ['game:swap', { slot: b.slot >= 0 ? b.slot : 0 }];
  const need = level === 'easy' ? 0 : max / 30;
  if (b.slot >= 0 && b.gain > need) return ['game:swap', { slot: b.slot }];
  return ['game:toss', {}];
}
