// Arrow keys for Samsung TVs. Android TV moves between buttons by itself when you press an arrow;
// Samsung's Tizen apps don't, so without this only OK works. Anything that already handles
// an arrow itself (the game picker, the search row) calls preventDefault, and we stay out of it.
import { best, topLayer, visible } from './tv-focus.js';

const ARROWS = { 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown' };
const CAN_FOCUS = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]';

// Older Chromium (what TVs run) reports sizes inside a zoomed board before the zoom; undo that.
const zoomFixed = 'currentCSSZoom' in Element.prototype;
function rect(el) {
  const r = el.getBoundingClientRect();
  let z = 1;
  if (!zoomFixed) for (let n = el; n; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1;
  return { l: r.left * z, r: r.right * z, t: r.top * z, b: r.bottom * z };
}

/** The nearest button in that direction, or null. Things straight ahead win over things off to the side. */
function nearest(from, els, key) {
  const a = rect(from);
  const across = key === 'ArrowLeft' || key === 'ArrowRight';
  let win = null, low = Infinity;
  for (const el of els) {
    if (el === from) continue;
    const b = rect(el);
    const ahead = key === 'ArrowRight' ? b.l - a.r : key === 'ArrowLeft' ? a.l - b.r : key === 'ArrowDown' ? b.t - a.b : a.t - b.b;
    if (ahead < -4) continue;   // behind us, or level with us (a few px of overlap is fine)
    const side = across ? Math.max(0, b.t - a.b, a.t - b.b) : Math.max(0, b.l - a.r, a.l - b.r);
    const off = across ? Math.abs(b.t + b.b - a.t - a.b) / 2 : Math.abs(b.l + b.r - a.l - a.r) / 2;
    const score = Math.max(0, ahead) + side * 3 + off * 0.2;
    if (score < low) { low = score; win = el; }
  }
  return win;
}

function move(e) {
  const key = e.key;
  if (e.defaultPrevented || !Object.values(ARROWS).includes(key)) return;
  const cur = document.activeElement;
  const across = key === 'ArrowLeft' || key === 'ArrowRight';
  // Left/right inside a text box moves the cursor, and on a slider or list it changes the value.
  if (cur?.matches?.('textarea, select, input:not([type="checkbox"]):not([type="radio"]):not([type="button"])') && !cur.readOnly
    && (across || cur.matches('textarea, select'))) return;
  const layer = topLayer() || document;
  const els = [...layer.querySelectorAll(CAN_FOCUS)].filter((el) => el.tabIndex >= 0 && !el.closest('#bots, #me-wrap, .topbar') && visible(el));
  const here = cur && cur !== document.body && layer.contains(cur) && visible(cur);
  const to = here ? nearest(cur, els, key) : best() || els[0];
  if (!to) return;   // nothing that way: let the page scroll
  e.preventDefault();
  to.focus({ preventScroll: true });
  to.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function startTvKeys() {
  if (!/Tizen/i.test(navigator.userAgent)) return;
  // Samsung's Back button only works for apps that ask for it, and it doesn't go back in the
  // browser's history the way Android TV's does.
  try { window.tizen?.tvinputdevice?.registerKey?.('Back'); } catch { /* registered by default */ }
  addEventListener('keydown', (e) => {
    if (e.keyCode === 10009 || e.key === 'XF86Back') {
      // The how-to screen and other pop-ups close on 'GoBack'. If nothing took it, go back a page:
      // in a game that asks before ending; on the home screen it closes the app.
      Object.defineProperty(e, 'key', { value: 'GoBack' });
      setTimeout(() => {
        if (e.defaultPrevented) return;
        if (history.state?.feltGuard) history.back();
        else if (/\/(index\.html)?$/.test(location.pathname)) { try { window.tizen.application.getCurrentApplication().exit(); } catch { /* not in the app */ } }
        else location.replace('index.html');
      }, 0);
      return;
    }
    // Some TVs only fill in the old key number, not the name the rest of Felt looks at.
    const name = ARROWS[e.keyCode];
    if (name && e.key !== name) Object.defineProperty(e, 'key', { value: name });
    // Re-adding puts us last in line, so the page's own arrow handling always goes first.
    removeEventListener('keydown', move);
    addEventListener('keydown', move);
  }, true);
}
