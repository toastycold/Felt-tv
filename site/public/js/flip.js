// A real 3D card flip for secret cards on phones (Imposter's word, Mafia's role).
// Uses the browser's own Web Animations, so it needs no library and works in test bots too.
//
//   flipCard(el, swap)            turn edge-on, call swap() to change the face, turn the rest of the way
//   flipCard(el, null, { reveal }) just turn over from face-down to face-up (for a card that just appeared)
const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function flipCard(el, swap, { reveal = false, duration = 520 } = {}) {
  if (!el) return;
  if (reduced || !el.animate) { swap?.(); return; }
  const turn = (a, b, ms, easing) => el.animate(
    [{ transform: `perspective(900px) rotateY(${a}deg) scale(${a ? 1.05 : 1})` }, { transform: `perspective(900px) rotateY(${b}deg) scale(${b ? 1.05 : 1})` }],
    { duration: ms, easing });
  const land = (ms) => turn(-90, 0, ms, 'cubic-bezier(.2,1.45,.4,1)');   // a little overshoot as it settles
  if (reveal) { land(duration * 0.7); return; }
  const half = duration * 0.42;
  turn(0, 90, half, 'cubic-bezier(.55,0,1,.45)').onfinish = () => { swap?.(); land(duration - half); };
}
