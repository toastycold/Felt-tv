// Truly full screen on phones: the browser's own bars (and the phone's status and navigation bars)
// go away on the first tap in a game. If someone swipes back out of full screen, we leave them be
// until the next game.
let wanted = false, optedOut = false, ours = false;

export function autoFullscreen() {
  wanted = true; optedOut = false;
  const el = document.documentElement;
  if (!el.requestFullscreen || window.__feltFs) return;
  window.__feltFs = true;
  const go = () => {
    if (!wanted || optedOut || document.fullscreenElement) return;
    ours = true;
    el.requestFullscreen({ navigationUI: 'hide' }).catch(() => { ours = false; });
  };
  addEventListener('pointerup', go, true);
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) return;
    if (ours) optedOut = true;   // they left on purpose (back gesture): don't fight them
    ours = false;
  });
}

export function stopFullscreen() {
  wanted = false;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

/** A new game: full screen is welcome again even if they swiped out last time. */
export function resetFullscreen() { optedOut = false; }
