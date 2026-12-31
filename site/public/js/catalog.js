// Loads the game list and individual game packages from /games.
const GAMES_ROOT = new URL('../games/', import.meta.url);

// Shelf categories for the game picker. A game.config.json "category" wins over this list.
export const CATS = [
  { id: 'all', label: 'All games' },
  { id: 'card', label: '🃏 Card games' },
  { id: 'board', label: '♟️ Board & dice' },
  { id: 'party', label: '🎉 Party games' },
  { id: 'action', label: '⚡ Action games' },
];
const CATEGORY = {};
for (const [cat, ids] of Object.entries({
  card: 'hearts hand-and-foot spoons skyjo monopoly-deal cover-your-assets skip-bo racko phase-10 five-crowns rook sequence poker blackjack',
  party: 'family-feud codenames codenames-duet quiplash meme-it you-must-be-an-idiot babble-on secret-hitler mafia imposter telestrations just-one wavelength scattergories trolley-problem blank-slate bingo hangman boggle',
  action: 'fishing tetris tanks light-cycles boom-town karts snowball-fight spot-it table-flip awesome-antonio',
})) for (const id of ids.split(' ')) CATEGORY[id] = cat;

// Recently played games come first in the pickers. Kept on this device, newest first.
const RECENT_KEY = 'felt-recent';
export function recentIds() {
  try { const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
export function markPlayed(id) {
  if (!id) return;
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...recentIds().filter((x) => x !== id)].slice(0, 12))); } catch { /* private mode */ }
}
/** The same games, recently played first (newest first), the rest in shelf order. Marks them .recent. */
export function recentFirst(list) {
  const r = recentIds();
  const rank = (g) => { const i = r.indexOf(g.id); return i < 0 ? 999 : i; };
  return list.map((g, k) => ({ g, k })).sort((a, b) => rank(a.g) - rank(b.g) || a.k - b.k).map(({ g }) => ({ ...g, recent: r.includes(g.id) }));
}

export async function loadCatalog() {
  // Covers get the deploy number on the end, so a TV that cached an old cover picks up a new one.
  const rev = await fetch('/version.json', { cache: 'no-store' }).then((r) => r.json()).then((x) => x.v).catch(() => '');
  const ids = await fetch(new URL('index.json', GAMES_ROOT)).then((r) => r.json());
  const configs = await Promise.all(
    ids.map((id) =>
      fetch(new URL(`${id}/game.config.json`, GAMES_ROOT))
        .then((r) => r.json())
        .then((cfg) => ({ ...cfg, category: cfg.category || CATEGORY[id] || 'board', coverUrl: new URL(`${id}/${cfg.cover || 'cover.svg'}${rev ? `?v=${rev}` : ''}`, GAMES_ROOT).href }))
        .catch(() => null)
    )
  );
  return configs.filter(Boolean);
}

/** Loads one game's config + code modules. */
export async function loadGame(id) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Bad game id');
  const base = new URL(`${id}/`, GAMES_ROOT);
  const [config, engineMod, boardMod, playerMod] = await Promise.all([
    fetch(new URL('game.config.json', base)).then((r) => {
      if (!r.ok) throw new Error(`Game "${id}" not found`);
      return r.json();
    }),
    import(new URL('engine.js', base).href),
    import(new URL('board.js', base).href),
    import(new URL('player.js', base).href),
  ]);
  return {
    config,
    Engine: engineMod.default,
    renderBoard: boardMod.renderBoard,
    renderPlayer: playerMod.renderPlayer,
    botMove: playerMod.botMove,
    soloMove: playerMod.soloMove,   // solo games: a bot's next move, or nothing
    startBot: playerMod.startBot,   // solo real-time games (Tetris): a bot that runs itself
  };
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
