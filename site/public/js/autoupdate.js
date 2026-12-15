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
