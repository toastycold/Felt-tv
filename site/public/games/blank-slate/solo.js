// Blank Slate robots: pick one of the common answers for the card, favoring the most common ones.
export function soloMove({ state: s, me, level = 'medium' }) {
  if (s.phase !== 'write' || s.done?.[me] || !s.card) return null;
  const a = s.card.a, pow = level === 'easy' ? 0.3 : level === 'hard' ? 2 : 1.2;
  const w = a.map((_, i) => 1 / Math.pow(i + 1, pow));
  let r = Math.random() * w.reduce((x, y) => x + y, 0), k = 0;
  while (r > w[k] && k < a.length - 1) { r -= w[k]; k++; }
  return ['game:answer', { word: a[k] }, 1500 + Math.random() * 5000];
}
