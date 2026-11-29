// The phone's (or remote's) Back button. In an installed app, Back on the first page closes the
// app, so each page keeps one extra history entry on top and catches Back itself.
export function guardBack(onBack) {
  if (window.top !== window) return;   // bots and the phone-test controller live in iframes
  if (!history.state?.feltGuard) {
    history.replaceState({ ...(history.state || {}), feltBase: true }, '');
    history.pushState({ feltGuard: true }, '');
  }
  const rearm = () => history.pushState({ feltGuard: true }, '');
  addEventListener('popstate', (e) => { if (!e.state?.feltGuard) onBack(rearm); });
}
