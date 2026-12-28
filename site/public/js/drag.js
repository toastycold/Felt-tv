// Drag a card into place. A short tap still works as a tap; once the finger moves a little, a copy
// of the card follows it, the places it can go light up, and letting go on one of them plays it.
//
// dragCards(root, {
//   from: '[data-h], [data-src]',          // what can be picked up
//   what: (el) => payload,                  // what that element is (null = can't drag it now)
//   targets: (payload) => [element, ...],   // where it may go
//   drop: (payload, targetEl) => {},        // it was let go on a target
// })
const SLOP = 8;
let css = false;
function styles() {
  if (css) return; css = true;
  const st = document.createElement('style');
  st.textContent = `
    .fd-ghost { position: fixed; z-index: 9999; pointer-events: none; margin: 0; transform: translate(-50%, -60%) rotate(-4deg) scale(1.08); filter: drop-shadow(0 10px 14px rgba(0,0,0,.45)); transition: none; }
    .fd-lift { opacity: .3; }
    .fd-ok { outline: 3px dashed rgba(255,226,122,.85); outline-offset: 3px; border-radius: 10px; }
    .fd-over { outline: 4px solid #ffe27a; outline-offset: 3px; box-shadow: 0 0 18px rgba(255,226,122,.7); }
    .fd-src { touch-action: none; -webkit-user-select: none; user-select: none; }
  `;
  document.head.appendChild(st);
}

export function dragCards(root, opts) {
  styles();
  root.querySelectorAll(opts.from).forEach((n) => n.classList.add('fd-src'));
  opts.gen = root.__felt_gen;   // only for this drawing: the next screen (or next game) sets its own
  if (root.__fdOpts) { root.__fdOpts = opts; return; }   // already listening; just use the newest rules
  root.__fdOpts = opts;
  let d = null;
  const clear = () => {
    if (!d) return;
    d.ghost?.remove();
    d.src.classList.remove('fd-lift');
    d.ok?.forEach((t) => t.classList.remove('fd-ok', 'fd-over'));
    d = null;
  };
  root.addEventListener('pointerdown', (e) => {
    const o = root.__fdOpts;
    if (o.gen !== root.__felt_gen) return;
    const src = e.target.closest(o.from);
    if (!src || !root.contains(src) || e.button > 0) return;
    const payload = o.what(src);
    if (payload == null) return;
    d = { src, payload, x: e.clientX, y: e.clientY, id: e.pointerId, live: false };
  });
  addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.live) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < SLOP) return;
      const o = root.__fdOpts;
      d.live = true;
      d.ok = (o.targets(d.payload) || []).filter(Boolean);
      d.ok.forEach((t) => t.classList.add('fd-ok'));
      const r = d.src.getBoundingClientRect();
      const custom = o.ghost?.(d.payload, d.src);
      if (custom) {   // e.g. a pair of cards dragged together
        d.ghost = document.createElement('div');
        d.ghost.className = 'fd-ghost'; d.ghost.style.display = 'flex'; d.ghost.innerHTML = custom;
      } else {
        d.ghost = d.src.cloneNode(true);
        d.ghost.classList.add('fd-ghost'); d.ghost.classList.remove('sel', 'fd-src');
        d.ghost.style.width = `${r.width}px`; d.ghost.style.height = `${r.height}px`;
      }
      document.body.appendChild(d.ghost);
      d.src.classList.add('fd-lift');
      navigator.vibrate?.(8);
    }
    e.preventDefault();
    d.ghost.style.left = `${e.clientX}px`; d.ghost.style.top = `${e.clientY}px`;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const hit = d.ok.find((t) => t.contains(under)) || null;
    if (hit !== d.over) { d.over?.classList.remove('fd-over'); hit?.classList.add('fd-over'); d.over = hit; }
  }, { passive: false });
  const up = (e) => {
    if (!d || e.pointerId !== d.id) return;
    const was = d;
    if (!was.live) { d = null; return; }   // a tap: let the normal click happen
    const target = was.over;
    clear();
    // The click that follows a drag isn't a tap.
    const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', eat, { capture: true }), 400);
    if (target) { navigator.vibrate?.(12); root.__fdOpts.drop(was.payload, target); }
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', (e) => { if (d && e.pointerId === d.id) clear(); });
}
