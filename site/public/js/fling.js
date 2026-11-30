// Drag-and-throw for card and tile games on the phone (GSAP Draggable + Inertia).
//
// Pick up a card or tile and drag or flick it toward where it goes. When you let go it keeps
// sliding with real momentum, and only then snaps onto the nearest spot it can go (no snapping
// while you drag). Land it on a valid spot and it does exactly what tapping would have done;
// miss, and it glides back home. Tapping still works the same as always.
//
// Each game just keeps drawing its screen as normal: this watches the phone screen and adds
// the dragging to whatever is there. Rules for each game are at the bottom.
import { loadGsap } from './gsap-loader.js';

let G = null;
const wired = new WeakSet();

/** Start watching a phone screen (play.js calls this once). */
export async function watchFling(root) {
  if (!root) return;
  G = await loadGsap();
  if (!G) return;
  const scan = () => RULES.forEach((rule) => {
    if (rule.when && !rule.when(root)) return;
    root.querySelectorAll(rule.item).forEach((el) => { if (!wired.has(el)) { wired.add(el); makeThrowable(el, rule, root); } });
  });
  let queued = false;
  new MutationObserver(() => { if (!queued) { queued = true; queueMicrotask(() => { queued = false; scan(); }); } })
    .observe(root, { childList: true, subtree: true });
  scan();
}

function makeThrowable(el, rule, root) {
  const { gsap, Draggable } = G;
  let spots = [];     // [{ el, x, y }] where each target sits, measured from this element's home
  let landed = null;  // the target we snapped to
  let hot = null;     // the spot lit up under the card while dragging
  let moved = false;
  let nativeAt = -1e9, synthetic = false;   // when the browser's own click last arrived

  const center = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, Math.max(r.width, r.height)]; };

  Draggable.create(el, {
    type: 'x,y',
    inertia: true,
    // Land quickly: a throw settles within about a third of a second, not a long glide.
    minDuration: 0.08, maxDuration: 0.3, overshootTolerance: 0,
    dragClickables: true,          // our cards are <button>s
    minimumMovement: 8,            // smaller than this is a tap, and the tap works like it always did
    allowContextMenu: true,
    zIndexBoost: false,           // nothing may change on touch alone (iPhones then skip the tap)
    onPress() {
      const [hx, hy] = center(el);
      const x0 = gsap.getProperty(el, 'x'), y0 = gsap.getProperty(el, 'y');
      spots = rule.targets(root, el).filter((t) => t && t.isConnected && t !== el).map((t) => {
        const [tx, ty, size] = center(t);
        return { el: t, x: x0 + tx - hx, y: y0 + ty - hy, r: Math.max(rule.radius || 0, size * 0.65, 40) };
      });
      landed = null;
      hot = null;
      moved = false;
    },
    onDragStart() {
      moved = true;
      el.style.zIndex = 50;
      el.classList.add('flinging');
      gsap.to(el, { scale: 1.12, rotation: gsap.utils.random(-6, 6), duration: 0.15, overwrite: 'auto' });
      spots.forEach((s) => s.el.classList.add('fling-target'));
    },
    onDrag() {
      // Light up the spot it's heading for (just a hint: nothing snaps until you let go).
      const near = nearest(this.x, this.y);
      hot = near;
      spots.forEach((s) => s.el.classList.toggle('fling-hot', s === near));
    },
    // Snap happens only at the end of the throw: pick the spot nearest to where momentum would
    // carry it. Too far from every spot means it goes back home.
    snap: {
      points(p) {
        // Where momentum carries it; failing that, the spot that was lit up when you let go
        // (a quick flick can carry a card past a small target).
        const near = nearest(p.x, p.y) || hot;
        landed = near;
        return near ? { x: near.x, y: near.y } : { x: 0, y: 0 };
      },
    },
    onRelease() {
      if (moved) gsap.to(el, { scale: 1, rotation: 0, duration: 0.35, ease: 'back.out(2)' });
      if (!this.tween) { landed = landed || hot; finish(); } // no throw (set down slowly): settle right away
    },
    onThrowComplete: finish,
    // A press without a drag is a tap. Some phones (iPhones) lose the normal click under the
    // dragging, so do the tap here, unless the normal click already came through.
    onClick() {
      setTimeout(() => {
        if (el.isConnected && performance.now() - nativeAt > 350) { synthetic = true; el.click(); synthetic = false; }
      }, 60);
    },
  });
  el.addEventListener('click', () => { if (!synthetic) nativeAt = performance.now(); }, true);

  function nearest(x, y) {
    let best = null, bestD = Infinity;
    for (const s of spots) { const d = Math.hypot(s.x - x, s.y - y); if (d < s.r && d < bestD) { best = s; bestD = d; } }
    return best;
  }

  function finish() {
    spots.forEach((s) => s.el.classList.remove('fling-target', 'fling-hot'));
    el.classList.remove('flinging');
    el.style.zIndex = '';
    if (!moved) return;
    moved = false;
    const target = landed;
    landed = null;
    if (target?.el.isConnected) {
      try { navigator.vibrate?.(12); } catch { /* not allowed */ }
      gsap.fromTo(target.el, { scale: 1.12 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', clearProps: 'scale' });
      rule.drop(el, target.el, root);
    } else {
      gsap.to(el, { x: 0, y: 0, duration: 0.3, ease: 'power2.out' });
    }
  }
}

/** Do what a tap would do, finding the element again in case the screen was redrawn in between. */
const tap = (root, sel) => root.querySelector(sel)?.click();

const RULES = [
  // Skyjo: throw the card in your hand onto the grid card you want to swap out (or face-down
  // card to flip when tossing), or onto "Toss it and flip one".
  { item: '.sk-center .sk-hand',
    targets: (root) => [...root.querySelectorAll('.sk-grid button[data-i]'), root.querySelector('#sk-toss')],
    drop: (el, t, root) => (t.id === 'sk-toss' ? tap(root, '#sk-toss') : tap(root, `.sk-grid button[data-i="${t.dataset.i}"]`)) },

  // Scrabble: throw a rack tile onto an empty square.
  { item: '.sc-rack [data-rack]:not(.used)', when: (root) => !!root.querySelector('#sc-play'),
    targets: (root) => [...root.querySelectorAll('.sc-board button[data-pos]:not(.filled)')],
    radius: 30,
    drop: (el, t, root) => {
      const rack = el.dataset.rack, pos = t.dataset.pos;
      if (!el.classList.contains('sel')) tap(root, `[data-rack="${rack}"]`);
      tap(root, `[data-pos="${pos}"]`);
    } },

  // Splendor: flick a gem up into your gems to pick it. (Market cards stay tap-only: the market
  // is what you swipe on to scroll your phone, and dragging would get in the way of that.)
  // Monopoly Deal: drag a card from your hand onto your bank (money and actions), onto one of
  // your sets (a wild takes that set's color; rent charges for it; a house builds on it), or
  // anywhere on your properties to play it. A drop does exactly what tapping there would.
  { item: '.md-fan [data-hand]', when: (root) => !!root.querySelector('#md-propzone.live'),
    targets: (root, el) => [el.classList.contains('prop') ? null : root.querySelector('#md-bankslot'),
      ...root.querySelectorAll('#md-propzone [data-myset]'), root.querySelector('#md-propzone')],
    radius: 50,
    drop: (el, t, root) => {
      const h = root.querySelector(`[data-hand="${el.dataset.hand}"]`);
      if (h) { h.dataset.keep = '1'; h.click(); }
      if (t.id === 'md-bankslot') return tap(root, '#md-bankslot');
      if (t.dataset.myset) return tap(root, `[data-myset="${t.dataset.myset}"]`);
      if (root.querySelector('[data-playsel]')) tap(root, '[data-playsel]'); else tap(root, '#md-propzone');
    } },

  { item: '.sp-picker [data-pick]:not(:disabled)',
    targets: (root) => [root.querySelector('.sp-me')],
    drop: (el, t, root) => tap(root, `[data-pick="${el.dataset.pick}"]`) },
];
