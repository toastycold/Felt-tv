// The "TV" for solo games: the game's normal big-screen view, drawn inside a frame on the phone.
// solo.js owns the game and calls render() here whenever something changes.
import { loadGame } from './catalog.js';
import { morphable } from './morph.js';
import { castHtml } from './people.js';

const $ = (s) => document.querySelector(s);
let game = null, motion = null;
const motionReady = import('./motion.js').then((m) => (motion = m)).catch(() => {});

function fit() {
  const g = $('#game');
  g.style.zoom = 1;
  const room = innerHeight - g.getBoundingClientRect().top - 6;
  const need = g.scrollHeight;
  g.style.zoom = need > room ? Math.max(0.4, room / need) : 1;
}
let fitQ = false;
const fitSoon = () => { if (fitQ) return; fitQ = true; requestAnimationFrame(() => { fitQ = false; fit(); }); };
addEventListener('resize', fitSoon);
new MutationObserver((recs) => { if (recs.some((r) => !r.target.closest?.('.fx-layer'))) fitSoon(); })
  .observe(document.documentElement, { subtree: true, childList: true });
document.addEventListener('load', fitSoon, true);

window.__soloTable = {
  async load(id) { game = await loadGame(id); await motionReady; },
  render({ state, players, sendAction, media, onLive }) {
    if (!game) return;
    game.renderBoard(morphable($('#board')), { state, players, sendAction, media, onLive });
    motion?.scan($('#board'), { state });
    const cast = game.config.cast === false ? '' : castHtml(players, state);
    if ($('#cast').dataset.html !== cast) { $('#cast').innerHTML = cast; $('#cast').dataset.html = cast; motion?.scan($('#cast')); }
    fitSoon();
  },
};
