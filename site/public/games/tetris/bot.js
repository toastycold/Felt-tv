// Tetris bots for solo play. Each one runs its own game, like a phone does: it looks at every
// way to drop the falling piece, scores the board each would leave (low, flat, no holes, lines
// cleared), then turns and slides the piece there and drops it. Difficulty sets how fast it
// moves and how often it picks a worse spot.
import { Tetris, W, H, PREVIEW } from './game.js';

const SPEED = {   // ms to think about a piece, ms per turn/slide, chance of a sloppy drop
  easy: { think: 650, step: 170, slop: 0.3 },
  medium: { think: 320, step: 95, slop: 0.07 },
  hard: { think: 130, step: 45, slop: 0 },
};

function rotations(kind) {
  const out = [PREVIEW[kind].map((b) => [...b])];
  if (kind === 'O') return out;
  const size = kind === 'I' ? 4 : 3;
  for (let k = 1; k < 4; k++) out.push(out[k - 1].map(([x, y]) => [size - 1 - y, x]));
  return out;
}

function evaluate(grid) {
  const heights = Array(W).fill(0);
  let holes = 0;
  for (let x = 0; x < W; x++) {
    let seen = false;
    for (let y = 0; y < H; y++) {
      if (grid[y][x]) { if (!seen) { heights[x] = H - y; seen = true; } } else if (seen) holes++;
    }
  }
  const agg = heights.reduce((a, b) => a + b, 0);
  let bump = 0;
  for (let x = 0; x < W - 1; x++) bump += Math.abs(heights[x] - heights[x + 1]);
  const tallest = Math.max(...heights);
  return { agg, holes, bump, tallest };
}

/** Every landing spot for the piece: { rot, x, score }. */
function options(game) {
  const kind = game.piece.kind;
  const res = [];
  rotations(kind).forEach((blocks, rot) => {
    for (let x = -3; x < W; x++) {
      if (!game.fits(blocks, x, game.piece.y) && !game.fits(blocks, x, 0)) continue;
      let y = Math.max(game.piece.y, -2);
      if (!game.fits(blocks, x, y)) continue;
      while (game.fits(blocks, x, y + 1)) y++;
      const g = game.grid.map((r) => [...r]);
      let above = false;
      for (const [bx, by] of blocks) { if (y + by < 0) above = true; else g[y + by][x + bx] = kind; }
      if (above) continue;
      const full = g.filter((r) => r.every(Boolean)).length;
      const left = g.filter((r) => !r.every(Boolean));
      while (left.length < H) left.unshift(Array(W).fill(''));
      const e = evaluate(left);
      const score = -0.51 * e.agg + 0.76 * full * (full >= 2 ? 1.4 : 1) - 0.36 * e.holes * 2 - 0.18 * e.bump - (e.tallest > 14 ? 3 * (e.tallest - 14) : 0);
      res.push({ rot, x, score });
    }
  });
  return res.sort((a, b) => b.score - a.score);
}

export function startBot({ me, level, send, setLive }) {
  let sp = SPEED[level] || SPEED.medium;
  let game = null, round = -1, applied = 0, timer = 0, plan = null, lastFall = 0, cleared = 0, alive = true, lastSnap = 0, s = null;
  const snapData = () => ({ cells: game.snapshot(), score: game.score, lines: game.lines, level: game.level });
  // Robots run inside the TV's own page: only report a board that changed, and not too often.
  let sent = '', sentAt = 0;
  const live = (force) => {
    const d = snapData(), now = performance.now();
    if (d.cells === sent || (!force && now - sentAt < 100)) return;
    sent = d.cells; sentAt = now;
    setLive({ ...d, r: round });
  };

  function tick() {
    if (!alive || !game || game.over || s?.phase !== 'play') return;
    const now = performance.now();
    if (!plan) {
      const opts = options(game);
      if (!opts.length) { game.hardDrop(); return schedule(sp.step); }
      const pick = Math.random() < sp.slop ? opts[Math.min(opts.length - 1, 1 + Math.floor(Math.random() * Math.min(6, opts.length - 1)))] : opts[0];
      plan = { rot: pick.rot, x: pick.x, turned: 0, piece: game.piece, ready: now + sp.think };
    }
    if (plan.piece !== game.piece) plan = null;   // the piece landed by itself
    else if (now >= plan.ready) {
      if (plan.turned < plan.rot) { game.rotate(); plan.turned++; }
      else if (game.piece.x < plan.x) { if (!game.move(1)) game.hardDrop(); }
      else if (game.piece.x > plan.x) { if (!game.move(-1)) game.hardDrop(); }
      else { if (level === 'easy') game.step(); else game.hardDrop(); }
    }
    if (now - lastFall > game.interval) { lastFall = now; game.step(); }
    live();
    if (now - lastSnap > 2000) { lastSnap = now; send('game:snap', snapData()); }
    schedule(sp.step);
  }
  const schedule = (ms) => { clearTimeout(timer); if (alive) timer = setTimeout(tick, ms); };

  return {
    update(state) {
      s = state;
      if (!alive) return;
      if (s.phase === 'play' && s.boards?.[me] && round !== s.round) {
        round = s.round;
        applied = s.junk?.[me] || 0;
        plan = null; sent = '';
        game = new Tetris({
          onClear: (n) => { cleared = n; },
          onLock: () => { plan = null; send('game:placed', { lines: cleared }); cleared = 0; live(true); },
          onTopOut: () => { live(true); send('game:topout', { score: game?.score || 0 }); },
        });
        lastFall = performance.now();
        schedule(sp.think);
      }
      if (game && s.round === round) {
        const owed = (s.junk?.[me] || 0) - applied;
        if (owed > 0) { applied += owed; game.addJunk(owed); plan = null; live(true); }
        if (s.phase === 'play' && !game.over && !timer) schedule(sp.step);
      }
    },
    setLevel(v) { level = v; sp = SPEED[v] || SPEED.medium; },
    stop() { alive = false; clearTimeout(timer); },
  };
}
