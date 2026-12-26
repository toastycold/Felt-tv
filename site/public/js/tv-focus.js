// TV remotes move focus from button to button. Whenever the screen changes, put focus on the
// yellow (primary) button, so "OK" on the remote does the obvious thing. Overlays (the end-game
// question, How to play) come first. If someone has moved to another button on purpose and the
// screen hasn't changed, we leave them there.
const LAYERS = ['.end-ask', '.howto', '.switch-ask', '[role="dialog"]'];
export const visible = (el) => {
  if (!el || !el.isConnected || el.disabled || el.closest('[hidden]')) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const st = getComputedStyle(el);
  return st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05;
};
/** The pop-up on top of everything, if one is open. */
export function topLayer() {
  for (const sel of LAYERS) {
    const layer = [...document.querySelectorAll(sel)].reverse().find(visible);
    if (layer) return layer;
  }
  return null;
}
export function best() {
  const layer = topLayer();
  if (layer) {
    return [...layer.querySelectorAll('.btn-primary, [data-tv-primary]')].find(visible)
      || [...layer.querySelectorAll('button, a[href]')].find(visible) || null;
  }
  return [...document.querySelectorAll('[data-tv-primary], .btn-primary')].find((el) => !el.closest('#bots, #me-wrap') && visible(el)) || null;
}
let prev = null, queued = false;
function run() {
  queued = false;
  const want = best();
  const cur = document.activeElement;
  const lost = !cur || cur === document.body || !cur.isConnected || !visible(cur);
  // The yellow button just appeared or became pressable (a new screen, or Start lighting up),
  // or focus got lost in a redraw: go to it. Otherwise leave the remote where it is.
  // Panels marked data-keep-focus (like an in-game settings menu) keep the remote where it is.
  if (!lost && cur.closest?.('[data-keep-focus]')) { prev = want; return; }
  if (want && (want !== prev || lost) && cur !== want) want.focus({ preventScroll: true });
  prev = want;
}
export function startTvFocus() {
  const kick = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  new MutationObserver((recs) => { if (recs.some((r) => !r.target.closest?.('[data-live]'))) kick(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'disabled', 'class'] });
  kick();
}
