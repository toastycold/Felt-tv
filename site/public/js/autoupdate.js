// When a new version of Felt goes live, screens that are just sitting there (the home page, a TV
// lobby, the solo setup) reload themselves to pick it up. Nobody gets reloaded in the middle of a game.
let mine = null;
const safe = () => {
  const p = location.pathname;
  if (/\/(index\.html)?$/.test(p)) return true;
  if (/host\.html$/.test(p)) return !document.body.classList.contains('in-game');
  if (/solo\.html$/.test(p)) return !!document.querySelector('#go, .mode-card');
  return false;
};
async function check() {
  try {
    const r = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const { v } = await r.json();
    if (mine === null) { mine = v; return; }
    if (v && v !== mine && safe() && !document.hidden) location.reload();
  } catch { /* offline: try again later */ }
}
check();
setInterval(check, 60_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });

// A Refresh button (the TV's top bar and game bar): grab the newest version right now.
// Firebase serves every file "no-cache", so a reload checks each one; old service-worker copies go first.
export async function refreshNow() {
  try { const keys = await caches?.keys?.(); await Promise.all((keys || []).map((k) => caches.delete(k))); } catch { /* none */ }
  try { const regs = await navigator.serviceWorker?.getRegistrations?.(); await Promise.all((regs || []).map((r) => r.update().catch(() => {}))); } catch { /* none */ }
  location.reload();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-refresh]');
  if (!b) return;
  e.preventDefault(); b.textContent = '↻ Refreshing…'; b.disabled = true;
  refreshNow();
});
