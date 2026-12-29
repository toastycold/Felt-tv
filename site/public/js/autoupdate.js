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
// Firebase serves every file "no-cache", so a reload checks each one. The service worker always asks the
// network first, so its offline copies never hold an update back and are kept.
export async function refreshNow() {
  try { const keys = await caches?.keys?.(); await Promise.all((keys || []).filter((k) => !k.startsWith('felt-files')).map((k) => caches.delete(k))); } catch { /* none */ }   // keep the offline copies
  try { const regs = await navigator.serviceWorker?.getRegistrations?.(); await Promise.all((regs || []).map((r) => r.update().catch(() => {}))); } catch { /* none */ }
  try { sessionStorage.setItem('felt-refreshed', '1'); } catch { /* fine */ }
  // A fresh address so nothing in between (the TV app's web view included) hands back an old page.
  const u = new URL(location.href); u.searchParams.set('fresh', Date.now().toString(36));
  location.replace(u.href);
}
// After a refresh: say so, with when this version went live, so it's clear it worked.
try {
  if (sessionStorage.getItem('felt-refreshed')) {
    sessionStorage.removeItem('felt-refreshed');
    const u = new URL(location.href);
    if (u.searchParams.has('fresh')) { u.searchParams.delete('fresh'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
    fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json()).then(({ v }) => {
      const when = new Date(Number(v) * 1000);
      const t = document.createElement('div');
      t.textContent = `✓ Up to date: newest version from ${when.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
      t.style.cssText = 'position:fixed;left:50%;bottom:4%;transform:translateX(-50%);z-index:5000;background:#1f6f43;color:#fff;font:700 1.2rem system-ui,sans-serif;padding:.7rem 1.4rem;border-radius:999px;box-shadow:0 8px 30px rgba(0,0,0,.4)';
      document.body.appendChild(t); setTimeout(() => t.remove(), 4500);
    }).catch(() => {});
  }
} catch { /* fine */ }
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-refresh]');
  if (!b) return;
  e.preventDefault(); b.textContent = '↻ Refreshing…';
  refreshNow();
});
