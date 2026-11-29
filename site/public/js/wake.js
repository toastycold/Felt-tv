// Keep the screen on while a game is hosted (computers and tablets dim and lock otherwise).
// Uses the browser's Screen Wake Lock. The browser drops the lock whenever the tab is hidden,
// so it's asked for again each time the page comes back.
let lock = null, wanted = false;

async function grab() {
  if (!wanted || lock || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; if (wanted) setTimeout(grab, 1000); });
  } catch { lock = null; }   // not allowed yet (some browsers want a tap first): try again on the next one
}

export function keepAwake() {
  if (wanted) return;
  wanted = true;
  grab();
  document.addEventListener('visibilitychange', grab);
  ['pointerdown', 'keydown'].forEach((t) => addEventListener(t, grab, { passive: true }));
}
