// Show which card you just drew: a card that's new in your hand flies in from the deck and glows for a
// couple of seconds. Only the new card moves; the rest of the hand stays still.
//
// flyNew(root, 'hand', items, els, fromEl)
//   items:  what's in the hand now (ids or values; duplicates are fine), in the same order as els
//   els:    the card elements for those items
//   fromEl: where cards come from (the deck), or null for the top of the screen
let css = false;
function styles() {
  if (css) return; css = true;
  const st = document.createElement('style');
  st.textContent = `
    .fly-new { box-shadow: 0 0 0 3px #ffe27a, 0 0 16px 4px rgba(255,226,122,.75) !important; animation: fly-glow 1s ease-in-out 2 alternate; z-index: 2; position: relative; }
    @keyframes fly-glow { to { box-shadow: 0 0 0 3px #ffe27a, 0 0 4px 1px rgba(255,226,122,.4); } }
    @media (prefers-reduced-motion: reduce) { .fly-new { animation: none; } }
  `;
  document.head.appendChild(st);
}

export function flyNew(root, key, items, els, fromEl = null) {
  styles();
  const store = (root.__fly ||= {});
  const prev = store[key];
  store[key] = items.slice();
  if (!prev) return [];   // the first time we see the hand: nothing was drawn
  const left = new Map();
  for (const v of prev) left.set(String(v), (left.get(String(v)) || 0) + 1);
  const fresh = [];
  items.forEach((v, i) => {
    const k = String(v), n = left.get(k) || 0;
    if (n > 0) left.set(k, n - 1); else fresh.push(i);
  });
  if (!fresh.length || fresh.length > 8) return [];   // a whole new deal isn't a draw
  const from = fromEl?.getBoundingClientRect();
  const fx = from ? from.left + from.width / 2 : innerWidth / 2, fy = from ? from.top + from.height / 2 : -60;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  fresh.forEach((i, k) => {
    const el = els[i];
    if (!el) return;
    el.classList.add('fly-new');
    clearTimeout(el.__flyT);
    el.__flyT = setTimeout(() => el.classList.remove('fly-new'), 2600);
    if (reduce || !el.animate) return;
    const r = el.getBoundingClientRect();
    const dx = fx - (r.left + r.width / 2), dy = fy - (r.top + r.height / 2);
    el.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(.7) rotate(-8deg)`, opacity: 0.6 },
      { transform: 'translate(0, 0) scale(1.08)', opacity: 1, offset: 0.8 },
      { transform: 'none', opacity: 1 },
    ], { duration: 600, delay: k * 120, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  });
  return fresh;
}
