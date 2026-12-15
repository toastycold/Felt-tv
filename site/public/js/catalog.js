// Loads the game list and individual game packages from /games.
const GAMES_ROOT = new URL('../games/', import.meta.url);

export async function loadCatalog() {
  // Covers get the deploy number on the end, so a TV that cached an old cover picks up a new one.
  const rev = await fetch('/version.json', { cache: 'no-store' }).then((r) => r.json()).then((x) => x.v).catch(() => '');
  const ids = await fetch(new URL('index.json', GAMES_ROOT)).then((r) => r.json());
  const configs = await Promise.all(
    ids.map((id) =>
      fetch(new URL(`${id}/game.config.json`, GAMES_ROOT))
        .then((r) => r.json())
        .then((cfg) => ({ ...cfg, coverUrl: new URL(`${id}/${cfg.cover || 'cover.svg'}${rev ? `?v=${rev}` : ''}`, GAMES_ROOT).href }))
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
