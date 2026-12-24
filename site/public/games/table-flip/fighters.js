// Table Flip: the twelve fighters. All numbers and special moves live here; sim.js runs them.
//
// Normal moves are rows: [limb, startup, active, recover, x, h, r, dmg, angle, base, grow, extra]
//   limb   R front hand, L back hand, K kick, B whole body, H head, 2 both hands
//   x, h   where the hit lands: how far in front, how high off the floor (r is how big it is)
//   angle  0 straight ahead, 90 up, 270 down, 180 behind.   base/grow: launch power, and how much
//          more of it you take per 100 wobble.
// Keys: jab side up down dash | power ones: ps pu pd | in the air: nair fair bair uair dair
// Special moves: n (neutral), s (side), u (up), d (down), flip (the big one, needs a full meter).

const row = (r) => {
  const [limb, a, act, rec, x, h, rad, dmg, ang, b, g, ex = {}] = r;
  return { limb, dur: a + act + rec, a, act, hits: [{ t0: a, t1: a + act, x, h, r: rad, dmg, ang, b, g }], ...ex };
};
const kit = (rows) => Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, row(r)]));
const multi = (n, gap, hit, last) => [...Array(n)].map((_, i) => (i === n - 1 && last ? { ...hit, ...last, t0: hit.t0 + i * gap, t1: hit.t0 + i * gap + 4 } : { ...hit, t0: hit.t0 + i * gap, t1: hit.t0 + i * gap + 3 }));
const D = Math.PI / 180;
/** Where the stick points, or a default when it's resting. */
const aim = (f, dx, dy) => { const m = Math.hypot(f.ctl.x, f.ctl.y); return m > 0.35 ? [f.ctl.x / m, f.ctl.y / m] : [dx, dy]; };

export const FIGHTERS = {
  // -------------------------------------------------------------------------------------------
  rookwell: {
    name: 'Sir Rookwell', tag: 'The castle that hits back', from: 'Chess set', style: 'Heavy', stats: [5, 2, 3],
    bio: 'Has not lost a corner square in ninety years. Will tell you about each one.',
    weight: 126, run: 6.4, air: 4.5, jump: 13.2, dj: 12.6, grav: 0.66, fall: 13, h: 104, w: 30,
    pals: [['#d9cfb8', '#8d2f3c', '#6f6452'], ['#4b4f5c', '#d9a531', '#2b2d36'], ['#a9c4b0', '#2f6148', '#5e7a68'], ['#e3b7a2', '#4a3f7a', '#8d6554']],
    normals: kit({
      jab: ['R', 4, 4, 9, 52, 58, 22, 5, 35, 4, 3], side: ['R', 7, 4, 14, 64, 52, 27, 10, 32, 6, 9], up: ['H', 8, 5, 16, 6, 112, 34, 9, 88, 7, 8], down: ['K', 7, 3, 14, 50, 14, 24, 8, 70, 5, 6],
      dash: ['B', 7, 10, 20, 34, 48, 36, 11, 48, 7, 7], ps: ['R', 17, 5, 24, 78, 52, 36, 19, 36, 8, 18], pu: ['H', 17, 6, 27, 0, 122, 44, 18, 90, 8, 17], pd: ['2', 16, 4, 28, 0, 16, 78, 16, 28, 8, 15],
      nair: ['B', 6, 16, 12, 0, 50, 44, 9, 45, 5, 7], fair: ['R', 13, 4, 20, 56, 50, 32, 13, 34, 6, 12], bair: ['K', 10, 4, 19, -54, 48, 30, 14, 142, 6, 13], uair: ['H', 9, 5, 18, 0, 116, 36, 11, 86, 6, 11], dair: ['K', 15, 8, 22, 4, 2, 34, 14, 275, 6, 11],
    }),
    moves: {
      n: { n: 'Cannonade', d: 'Lobs a stone ball from his battlements. Hold to throw it farther.', dur: 38, limb: 'H', hold: 40, a: 12,
        on: { 12: (f, w) => w.shoot(f, { k: 'stone', x: 20, h: 108, vx: 6 + f.chg * 0.17, vy: -7 - f.chg * 0.06, g: 0.36, r: 18, dmg: 9 + f.chg * 0.15, ang: 45, b: 6, gr: 8, life: 150, bounce: 1 }) } },
      s: { n: 'Castle March', d: 'Shoves forward in a dead straight line, like a rook should. Shrugs off weak hits.', dur: 46, limb: 'B', a: 14, armor: [8, 34],
        tick: (f, w, t) => { if (t > 12 && t < 34) { f.vx = f.face * 10.5; f.vy = Math.min(f.vy, 0); } }, hits: [{ t0: 14, t1: 34, x: 30, h: 48, r: 40, dmg: 13, ang: 40, b: 7, g: 11 }] },
      u: { n: 'Drawbridge', d: 'Hoists himself straight up on a stone tower that shoves people off the top.', dur: 44, limb: 'H', a: 8, helpless: 1,
        on: { 8: (f, w) => { f.vy = -20; f.vx *= 0.3; w.ev('dust', f.x, f.y); } }, hits: [{ t0: 8, t1: 24, x: 4, h: 104, r: 40, dmg: 10, ang: 82, b: 8, g: 7 }] },
      d: { n: 'Hold the Wall', d: 'A counter. Get hit while his gate is down and the hit goes back, harder.', dur: 42, limb: '2', a: 5, counter: [5, 28, 1.35] },
      flip: { n: 'Checkmate', d: 'Four giant towers slam down across the board, one after another.', dur: 100, limb: '2', a: 14, big: 1,
        tick: (f, w, t) => { if (t >= 16 && t % 16 === 0 && t <= 64) { const i = t / 16 - 1; const tx = f.x + f.face * (90 + i * 170); w.shoot(f, { k: 'tower', wx: tx, wy: -620, vx: 0, vy: 24, r: 62, dmg: 20, ang: 62, b: 10, gr: 14, life: 60, pierce: 1, thru: 1 }); } } },
    },
  },
  // -------------------------------------------------------------------------------------------
  tumble: {
    name: 'Tumble', tag: 'Never plays the odds', from: 'Any game with dice', style: 'Wild card', stats: [3, 3, 3],
    bio: 'Every move is a gamble and every gamble is somebody else’s fault.',
    weight: 100, run: 6.9, air: 4.7, jump: 13.4, dj: 13, grav: 0.58, fall: 11.5, h: 82, w: 28,
    pals: [['#f4f0e4', '#d8453c', '#2a2622'], ['#d8453c', '#f4f0e4', '#5b1a18'], ['#2f7f86', '#ffd45e', '#123f43'], ['#38343f', '#7fe0c0', '#17151b']],
    normals: kit({
      jab: ['R', 3, 3, 9, 46, 44, 20, 4, 40, 3, 3], side: ['K', 7, 4, 13, 58, 34, 24, 8, 34, 5, 9], up: ['H', 6, 5, 13, 0, 92, 30, 7, 92, 6, 8], down: ['K', 5, 3, 12, 46, 10, 22, 6, 76, 5, 5],
      dash: ['B', 5, 12, 15, 22, 34, 32, 8, 62, 6, 6], ps: ['B', 15, 6, 22, 56, 40, 36, 16, 38, 7, 17], pu: ['H', 13, 6, 22, 0, 104, 38, 15, 90, 7, 17], pd: ['K', 11, 5, 22, 0, 14, 62, 13, 24, 6, 15],
      nair: ['B', 5, 14, 10, 0, 40, 38, 8, 48, 5, 7], fair: ['K', 8, 5, 15, 48, 40, 27, 10, 38, 5, 11], bair: ['K', 7, 4, 15, -48, 38, 27, 11, 145, 5, 12], uair: ['B', 7, 6, 14, 0, 88, 32, 9, 88, 5, 10], dair: ['K', 11, 10, 17, 0, 0, 28, 11, 280, 5, 9],
    }),
    moves: {
      n: { n: 'Lucky Roll', d: 'Rolls a number and throws that many pips. Roll a 1 and it’s one enormous pip.', dur: 32, limb: 'R', a: 11,
        on: { 11: (f, w) => { const n = f.loaded || 1 + w.rnd(6); f.loaded = 0; w.ev('roll', f.x, f.y - 110, n);
          if (n === 1) w.shoot(f, { k: 'pip', x: 34, h: 44, vx: 7, vy: -1, g: 0.02, r: 34, dmg: 17, ang: 42, b: 8, gr: 12, life: 90 });
          else for (let i = 0; i < n; i++) w.shoot(f, { k: 'pip', x: 30, h: 44, vx: 9 + i * 0.7, vy: -3.4 + i * 1.1, g: 0.09, r: 11, dmg: 3.6, ang: 40, b: 4, gr: 3, life: 60, rehitAll: 1 }); } } },
      s: { n: 'Tumbledown', d: 'Balls up and bowls along. Press Jump to hop out of it.', dur: 48, limb: 'B', a: 8, spin: 1, jumpOut: 12,
        tick: (f, w, t) => { if (t > 7 && t < 40) f.vx = f.face * (11 - t * 0.09); }, hits: multi(4, 8, { t0: 8, x: 8, h: 34, r: 36, dmg: 2.6, ang: 55, b: 4, g: 1 }, { dmg: 6, ang: 48, b: 7, g: 9 }) },
      u: { n: 'High Roller', d: 'Flings himself up and spins. The number on top is how hard it hits.', dur: 40, limb: 'B', a: 6, spin: 1, helpless: 1,
        on: { 6: (f, w) => { const [ax] = aim(f, 0, -1); f.vy = -17.5; f.vx = ax * 6; f.num = 1 + w.rnd(6); w.ev('roll', f.x, f.y - 110, f.num); } }, hits: [{ t0: 6, t1: 26, x: 0, h: 42, r: 42, dmg: 9, ang: 75, b: 7, g: 8, scale: (f) => 0.7 + (f.num || 3) * 0.13 }] },
      d: { n: 'Load the Dice', d: 'Rolls and keeps it. His next hit lands with that much extra behind it.', dur: 34, limb: '2', a: 14, on: { 14: (f, w) => { f.loaded = 1 + w.rnd(6); f.boost = 1 + f.loaded * 0.13; w.ev('roll', f.x, f.y - 110, f.loaded); } } },
      flip: { n: 'Jackpot', d: 'It rains dice. Very large dice.', dur: 96, limb: '2', a: 10, big: 1,
        tick: (f, w, t) => { if (t > 8 && t % 6 === 0 && t < 90) w.shoot(f, { k: 'die', wx: f.x + (w.rand() - 0.5) * 900, wy: -640, vx: (w.rand() - 0.5) * 4, vy: 9, g: 0.3, r: 34, dmg: 12, ang: 70, b: 8, gr: 11, life: 110, bounce: 1, n: 1 + w.rnd(6) }); } },
    },
  },
  // -------------------------------------------------------------------------------------------
  slyver: {
    name: 'Slyver', tag: 'Thin. Quick. Up someone’s sleeve.', from: 'The bottom of the deck', style: 'Speedy', stats: [2, 5, 4],
    bio: 'A fifth suit nobody printed. Turns sideways and you lose sight of her.',
    weight: 82, run: 8.9, air: 5.7, jump: 14, dj: 13.4, grav: 0.62, fall: 13, h: 92, w: 20, jumps: 2,
    pals: [['#faf6ea', '#6a3fa0', '#241a35'], ['#231f2b', '#e84b6a', '#f3e9dd'], ['#dff0f4', '#1c7a94', '#123743'], ['#f7e3b0', '#b2562a', '#4a2410']],
    normals: kit({
      jab: ['R', 2, 3, 7, 44, 54, 18, 3, 40, 3, 2], side: ['R', 5, 4, 10, 62, 50, 22, 7, 34, 4, 8], up: ['K', 5, 5, 10, 14, 96, 28, 6, 86, 5, 7], down: ['K', 4, 3, 9, 50, 8, 20, 5, 80, 5, 4],
      dash: ['K', 4, 8, 12, 40, 22, 26, 7, 68, 6, 5], ps: ['R', 12, 4, 20, 74, 50, 28, 13, 36, 6, 16], pu: ['K', 10, 7, 20, 6, 106, 34, 13, 90, 7, 15], pd: ['K', 9, 5, 19, 0, 10, 64, 11, 22, 6, 14],
      nair: ['B', 4, 10, 9, 0, 46, 36, 6, 50, 4, 7], fair: ['R', 6, 4, 11, 54, 50, 25, 8, 36, 4, 10], bair: ['K', 6, 4, 12, -52, 48, 25, 9, 146, 5, 12], uair: ['K', 5, 5, 11, 6, 98, 28, 7, 84, 5, 9], dair: ['K', 9, 12, 14, 14, 6, 25, 9, 290, 4, 8, { tick: (f, w, t) => { if (t > 8 && t < 20) { f.vy = 11; f.vx = f.face * 5; } } }],
    }),
    moves: {
      n: { n: 'Cut the Deck', d: 'Throws a card that sails out and comes back. It hits both ways.', dur: 24, limb: 'R', a: 8,
        on: { 8: (f, w) => { const [, ay] = aim(f, f.face, 0); w.shoot(f, { k: 'card', x: 30, h: 54, vx: 15, vy: ay * 5, r: 13, dmg: 5, ang: 50, b: 4, gr: 4, life: 74, pierce: 1, rehit: 30, thru: 1, tick: (s) => { s.vx -= s.dir * 0.44; } }); } } },
      s: { n: 'Slip Shuffle', d: 'Vanishes and reappears behind whoever was in front, cutting on the way through.', dur: 30, limb: 'R', a: 9, once: 1,
        tick: (f, w, t) => { if (t === 5) w.ev('poof', f.x, f.y - 46); if (t >= 6 && t <= 14) { f.vx = f.face * 25; f.vy = 0; f.ghost = 2; f.inv = Math.max(f.inv, 2); } if (t === 15) { f.vx *= 0.15; w.ev('poof', f.x, f.y - 46); } }, hits: [{ t0: 6, t1: 15, x: 0, h: 46, r: 36, dmg: 8, ang: 78, b: 6, g: 6 }] },
      u: { n: 'Vanishing Act', d: 'Gone, then back again wherever the stick points.', dur: 34, limb: 'B', a: 8, helpless: 1,
        tick: (f, w, t) => { if (t === 7) { f.dirv = aim(f, 0, -1); w.ev('poof', f.x, f.y - 46); } if (t >= 8 && t <= 17 && f.dirv) { f.vx = f.dirv[0] * 25; f.vy = f.dirv[1] * 25; f.ghost = 2; f.inv = Math.max(f.inv, 2); } if (t === 18) { f.vx *= 0.2; f.vy *= 0.2; w.ev('poof', f.x, f.y - 46); } }, hits: [{ t0: 18, t1: 23, x: 0, h: 46, r: 46, dmg: 7, ang: 70, b: 6, g: 7 }] },
      d: { n: 'Bluff', d: 'Leaves a cardboard copy of herself behind. It pops when touched.', dur: 24, limb: 'B', a: 6,
        on: { 6: (f, w) => { w.limit(f, 'decoy', 1); w.shoot(f, { k: 'decoy', x: 0, h: 46, vx: 0, vy: 0, g: 0.6, r: 34, dmg: 12, ang: 65, b: 7, gr: 9, life: 260, arm: 14, stick: 1, boom: 1 }); f.vx = -f.face * 13; f.vy = -4; f.inv = Math.max(f.inv, 14); w.ev('poof', f.x, f.y - 46); } } },
      flip: { n: 'Fifty-Two at Once', d: 'The whole deck, all at once, in a cone in front of her.', dur: 92, limb: '2', a: 10, big: 1,
        tick: (f, w, t) => { if (t > 10 && t < 78 && t % 2 === 0) { const a = (w.rand() - 0.5) * 0.75; w.shoot(f, { k: 'card', x: 30, h: 54, vx: Math.cos(a) * 21, vy: Math.sin(a) * 21, r: 15, dmg: 2.4, ang: 32, b: 4.5, gr: 2.6, life: 52, thru: 1, rehitAll: 1 }); } } },
    },
  },
  // -------------------------------------------------------------------------------------------
  domino: {
    name: 'Duke Domino', tag: 'One push is all it takes', from: 'The double-six set', style: 'Trapper', stats: [4, 2, 2],
    bio: 'Plans eleven steps ahead. Extremely upset if you bump the table.',
    weight: 112, run: 6.2, air: 4.1, jump: 12.8, dj: 12.4, grav: 0.6, fall: 12, h: 106, w: 26,
    pals: [['#23222a', '#f0ead8', '#c9a24a'], ['#f0ead8', '#23222a', '#a33a34'], ['#234a7c', '#f4e7bf', '#10253f'], ['#6d2338', '#f3d9c4', '#34101a']],
    normals: kit({
      jab: ['R', 5, 3, 10, 50, 58, 20, 5, 38, 3, 3], side: ['R', 9, 4, 15, 78, 54, 23, 9, 32, 5, 9], up: ['R', 8, 6, 15, 10, 116, 32, 8, 88, 6, 8], down: ['K', 6, 3, 13, 54, 10, 22, 7, 74, 5, 5],
      dash: ['K', 7, 9, 17, 42, 26, 28, 9, 56, 6, 7], ps: ['R', 18, 4, 25, 94, 54, 30, 17, 36, 7, 17], pu: ['R', 15, 6, 25, 4, 128, 40, 16, 90, 7, 17], pd: ['2', 14, 4, 25, 0, 12, 82, 14, 26, 7, 14],
      nair: ['B', 7, 12, 12, 0, 54, 42, 8, 45, 5, 7], fair: ['R', 11, 4, 17, 70, 54, 26, 11, 36, 5, 11], bair: ['L', 9, 4, 17, -64, 54, 26, 12, 144, 5, 12], uair: ['R', 9, 6, 16, 4, 120, 32, 10, 86, 5, 10], dair: ['K', 14, 6, 21, 0, -4, 32, 13, 272, 5, 11],
    }),
    moves: {
      n: { n: 'Tile Toss', d: 'Slings a heavy tile. Slow, but it goes through more than one person.', dur: 36, limb: 'R', a: 13,
        on: { 13: (f, w) => w.shoot(f, { k: 'tile', x: 40, h: 58, vx: 9.5, vy: -2.4, g: 0.16, r: 20, dmg: 10, ang: 42, b: 6, gr: 8, life: 80, pierce: 1, spin: 1 }) } },
      s: { n: 'Chain Reaction', d: 'A line of dominoes springs up in front of him and topples away.', dur: 44, limb: 'R', a: 12,
        tick: (f, w, t) => { if (t >= 12 && t <= 32 && t % 5 === 2) { const i = (t - 12) / 5; w.shoot(f, { k: 'topple', x: 50 + i * 46, h: 34, vx: 0, vy: 0, r: 32, dmg: 5.5, ang: 38, b: 6, gr: 6, life: 16, thru: 1, pierce: 1, fixed: 1 }); } } },
      u: { n: 'Stack Up', d: 'A tall stack shoots up under his feet. The top tile stays as a platform for a bit.', dur: 34, limb: '2', a: 7, helpless: 1,
        on: { 7: (f, w) => { f.vy = -18.6; f.vx = f.ctl.x * 5; w.addPlat({ x: f.x, y: Math.min(f.y - 6, 130), w: 104, life: 200, k: 'tile', o: f.id }); } }, hits: [{ t0: 7, t1: 20, x: 0, h: 112, r: 40, dmg: 9, ang: 84, b: 7, g: 7 }] },
      d: { n: 'Set Piece', d: 'Stands a big tile on its end. It blocks shots, and falls hard on whoever knocks it.', dur: 28, limb: '2', a: 10,
        on: { 10: (f, w) => { w.limit(f, 'wall', 2); w.shoot(f, { k: 'wall', x: 56, h: 50, vx: 0, vy: 0, g: 0.8, r: 36, dmg: 13, ang: 40, b: 7, gr: 9, life: 420, arm: 20, stick: 1, blocks: 1, boom: 1 }); } } },
      flip: { n: 'The Grand Topple', d: 'Towering dominoes fall from him to both edges of the stage.', dur: 90, limb: '2', a: 14, big: 1,
        tick: (f, w, t) => { if (t >= 14 && t <= 62 && t % 6 === 2) { const i = (t - 14) / 6; for (const s of [-1, 1]) w.shoot(f, { k: 'bigtopple', wx: f.x + s * (70 + i * 78), wy: f.y - 100, dirw: s, vx: 0, vy: 0, r: 74, dmg: 16, ang: 58, b: 9, gr: 13, life: 20, thru: 1, pierce: 1, fixed: 1 }); } } },
    },
  },
  // -------------------------------------------------------------------------------------------
  marbella: {
    name: 'Marbella', tag: 'All momentum, no brakes', from: 'The marble bag', style: 'Speedy', stats: [3, 5, 2],
    bio: 'Was a prima ballerina until she discovered stairs.',
    weight: 86, run: 8.2, air: 5.3, jump: 13.6, dj: 13, grav: 0.56, fall: 11.5, h: 80, w: 27,
    pals: [['#4fb0c9', '#f7a8c4', '#1d5b73'], ['#e0683f', '#ffe08a', '#7a2a16'], ['#7bbf5a', '#e8f6c8', '#2f5c26'], ['#8a63c9', '#8fe8e0', '#3f2a6b']],
    normals: kit({
      jab: ['K', 3, 3, 8, 44, 44, 19, 4, 40, 3, 3], side: ['K', 6, 5, 11, 58, 38, 23, 7, 36, 5, 8], up: ['K', 5, 6, 11, 6, 92, 28, 6, 88, 6, 7], down: ['K', 5, 5, 11, 0, 8, 46, 6, 72, 5, 5],
      dash: ['B', 4, 14, 14, 18, 32, 32, 8, 58, 6, 7], ps: ['K', 14, 5, 20, 68, 42, 30, 14, 38, 6, 17], pu: ['K', 12, 8, 20, 0, 100, 36, 14, 90, 7, 16], pd: ['K', 9, 10, 20, 0, 12, 58, 12, 26, 6, 14],
      nair: ['B', 4, 20, 8, 0, 40, 35, 7, 50, 5, 7], fair: ['K', 7, 5, 13, 50, 40, 25, 9, 36, 5, 10], bair: ['K', 7, 4, 13, -50, 40, 25, 10, 145, 5, 12], uair: ['K', 6, 7, 12, 0, 92, 30, 8, 87, 5, 9], dair: ['B', 9, 14, 15, 0, 6, 30, 9, 285, 5, 9],
    }),
    moves: {
      n: { n: 'Ricochet', d: 'Fires a marble that bounces off everything four times and speeds up as it goes.', dur: 26, limb: 'K', a: 9,
        on: { 9: (f, w) => { const [ax, ay] = aim(f, f.face, -0.25); w.limit(f, 'marble', 3); w.shoot(f, { k: 'marble', x: 26, h: 34, abs: 1, vx: (Math.abs(ax) < 0.2 ? f.face * 0.4 : ax) * 9.5, vy: ay * 9.5, g: 0.22, r: 12, dmg: 6, ang: 45, b: 5, gr: 6, life: 220, bounce: 4, zip: 1.12 }); } } },
      s: { n: 'Roll With It', d: 'Turns to glass and rolls. Steer it with the stick. Faster means harder.', dur: 70, limb: 'B', a: 6, spin: 1, jumpOut: 10,
        tick: (f, w, t) => { if (t === 5) f.vx = f.face * 9; if (t > 5 && t < 62) { f.vx = Math.max(-15, Math.min(15, f.vx + f.ctl.x * 0.75)); if (Math.abs(f.vx) > 1) f.face = Math.sign(f.vx); } }, hits: [6, 20, 34, 48].map((t0) => ({ t0, t1: t0 + 13, x: 0, h: 36, r: 34, dmg: 5, ang: 52, b: 5, g: 6, scale: (f) => 0.5 + Math.abs(f.vx) / 12 })) },
      u: { n: 'Cat’s-Eye Comet', d: 'Shoots off like a comet in whatever direction the stick points.', dur: 40, limb: 'B', a: 10, spin: 1, helpless: 1,
        tick: (f, w, t) => { if (t < 10) { f.vx *= 0.7; f.vy = 0; } if (t === 9) f.dirv = aim(f, 0, -1); if (t >= 10 && t < 27 && f.dirv) { f.vx = f.dirv[0] * 18; f.vy = f.dirv[1] * 18; if (t % 3 === 0) w.ev('spark', f.x, f.y - 40); } if (t === 27) { f.vx *= 0.35; f.vy *= 0.35; } }, hits: [{ t0: 10, t1: 27, x: 0, h: 40, r: 40, dmg: 10, ang: 60, b: 7, g: 8 }] },
      d: { n: 'Down the Drain', d: 'Spins so fast that everyone close gets pulled in, then out.', dur: 46, limb: 'B', a: 8, spin: 1,
        tick: (f, w, t) => { if (t > 6 && t < 32) { w.pull(f, 230, 1.15); f.vx *= 0.85; f.vy = Math.min(f.vy, 1.2); } }, hits: [{ t0: 32, t1: 36, x: 0, h: 40, r: 66, dmg: 11, ang: 55, b: 7, g: 10 }] },
      flip: { n: 'Lost Her Marbles', d: 'A stampede of marbles pours across the stage.', dur: 96, limb: 'K', a: 10, big: 1,
        tick: (f, w, t) => { if (t > 10 && t % 3 === 0 && t < 86) w.shoot(f, { k: 'marble', wx: f.x - f.face * 620, wy: f.y - 30 - w.rand() * 240, vx: 15 + w.rand() * 7, vy: 0, g: 0.35, r: 17, dmg: 6, ang: 40, b: 6, gr: 6, life: 120, bounce: 9, rehitAll: 1, keepv: 1 }); } },
    },
  },
  // -------------------------------------------------------------------------------------------
  cork: {
    name: 'Captain Cork', tag: 'Unsinkable, technically', from: 'The kitchen drawer', style: 'Zoner', stats: [3, 3, 4],
    bio: 'Sailed a sink full of dishes and came back with stories. Mostly about dishes.',
    weight: 97, run: 6.6, air: 4.9, jump: 13.4, dj: 13, grav: 0.55, fall: 11, h: 92, w: 27,
    pals: [['#c99a63', '#2f5f9e', '#6b4726'], ['#b98a55', '#a5303a', '#4c2f18'], ['#d8b27e', '#2f7a55', '#6b4d2c'], ['#8d6a49', '#e2b13c', '#3b2818']],
    normals: kit({
      jab: ['R', 4, 3, 9, 54, 54, 18, 4, 38, 3, 3], side: ['R', 7, 4, 13, 76, 50, 20, 8, 34, 5, 8], up: ['R', 7, 6, 13, 10, 106, 30, 7, 86, 6, 8], down: ['R', 5, 3, 12, 62, 12, 20, 6, 74, 5, 5],
      dash: ['R', 6, 8, 16, 66, 42, 24, 9, 44, 6, 7], ps: ['R', 15, 4, 23, 90, 50, 27, 15, 36, 7, 16], pu: ['R', 14, 7, 23, 6, 116, 38, 15, 90, 7, 16], pd: ['R', 11, 6, 22, 0, 14, 74, 12, 28, 6, 14],
      nair: ['R', 6, 14, 11, 0, 48, 44, 8, 48, 5, 7], fair: ['R', 9, 5, 14, 66, 50, 24, 10, 38, 5, 10], bair: ['K', 8, 4, 15, -52, 48, 26, 11, 144, 5, 12], uair: ['R', 8, 6, 14, 6, 108, 30, 9, 86, 5, 10], dair: ['R', 12, 9, 18, 6, -10, 24, 12, 274, 5, 10],
    }),
    moves: {
      n: { n: 'Pop Gun', d: 'Fires a cork. In the air the kick pushes him back, so aim it down to float.', dur: 26, limb: 'R', a: 7, hold: 34,
        on: { 7: (f, w) => { const [ax, ay] = aim(f, f.face, 0); const big = f.chg > 24; const dx = Math.abs(ax) < 0.15 && ay > 0.5 ? 0 : (ax || f.face); w.shoot(f, { k: 'cork', x: dx ? 46 : 0, h: dx ? 52 : 16, abs: 1, vx: dx * (13 + f.chg * 0.1), vy: ay * 13, g: 0.05, r: big ? 21 : 12, dmg: 5 + f.chg * 0.16, ang: 38, b: 5, gr: 5 + f.chg * 0.12, life: 58 }); if (!f.gnd) { f.vx -= dx * (3 + f.chg * 0.07); f.vy -= ay * (6 + f.chg * 0.1); } w.ev('muzzle', f.x + dx * 46, f.y - 52); } } },
      s: { n: 'Boarding Party', d: 'Skewers forward with the toothpick and keeps going.', dur: 38, limb: 'R', a: 11, once: 1,
        tick: (f, w, t) => { if (t >= 11 && t < 23) { f.vx = f.face * 16; f.vy = 0; } if (t === 23) f.vx *= 0.35; }, hits: [{ t0: 11, t1: 24, x: 56, h: 46, r: 28, dmg: 10, ang: 42, b: 6, g: 9 }] },
      u: { n: 'Fizz Rocket', d: 'Rides a shaken bottle. Steer it for a second or so, then bail out.', dur: 62, limb: 'B', a: 9, helpless: 1, ride: 1,
        tick: (f, w, t) => { if (t >= 9 && t < 48) { f.vy = -9.2; f.vx = Math.max(-7.5, Math.min(7.5, f.vx + f.ctl.x * 0.7)); if (t % 3 === 0) w.ev('fizz', f.x, f.y); } }, hits: multi(3, 13, { t0: 9, x: 0, h: 60, r: 34, dmg: 3, ang: 80, b: 5, g: 2 }, { dmg: 6, ang: 75, b: 7, g: 8 }) },
      d: { n: 'Powder Thimble', d: 'Sets down a thimble of trouble. It goes off by itself, or as soon as anyone hits it.', dur: 26, limb: '2', a: 9,
        on: { 9: (f, w) => { w.limit(f, 'keg', 1); w.shoot(f, { k: 'keg', x: 30, h: 22, vx: 1.5, vy: -2, g: 0.6, r: 20, blast: 84, dmg: 14, ang: 68, b: 8, gr: 10, life: 170, arm: 170, stick: 1, boom: 1, popable: 1, fuse: 1 }); } } },
      flip: { n: 'All Hands Broadside', d: 'His whole fleet opens fire, three rows deep.', dur: 100, limb: 'R', a: 10, big: 1,
        tick: (f, w, t) => { if (t > 10 && t % 7 === 0 && t < 92) for (const i of [0, 1, 2]) w.shoot(f, { k: 'cork', wx: f.x - f.face * 700, wy: f.y - 34 - i * 105 - (t % 14 ? 40 : 0), vx: 22, vy: 0, r: 20, dmg: 6, ang: 38, b: 6, gr: 6, life: 80, thru: 1, rehitAll: 1 }); } },
    },
  },
  // -------------------------------------------------------------------------------------------
  betty: {
    name: 'Betty Bobbin', tag: 'She will mend you or end you', from: 'The sewing basket', style: 'Long reach', stats: [3, 3, 3],
    bio: 'Knits a sweater for everyone she beats. The whole family has sweaters.',
    weight: 112, run: 7, air: 5, jump: 13, dj: 12.8, grav: 0.52, fall: 10.5, h: 86, w: 29,
    pals: [['#e58a9b', '#7a4a9c', '#8d3f52'], ['#6fa8c9', '#d85a4a', '#2f5872'], ['#a9b75a', '#c9683a', '#56602a'], ['#d9c7e8', '#3f8a7a', '#7b6496']],
    normals: kit({
      jab: ['R', 3, 4, 8, 54, 50, 22, 5, 38, 3, 3], side: ['R', 7, 4, 13, 84, 48, 25, 10, 34, 5, 8], up: ['2', 7, 6, 13, 0, 106, 34, 7, 88, 6, 8], down: ['R', 7, 3, 13, 78, 8, 18, 6, 70, 5, 5],
      dash: ['B', 6, 11, 16, 26, 36, 34, 8, 56, 6, 7], ps: ['R', 15, 5, 22, 112, 48, 30, 17, 36, 7, 18], pu: ['2', 14, 7, 23, 0, 120, 40, 14, 90, 7, 16], pd: ['2', 13, 5, 24, 0, 12, 84, 12, 26, 6, 14],
      nair: ['B', 5, 16, 10, 0, 44, 44, 9, 48, 5, 7], fair: ['R', 9, 5, 14, 74, 48, 27, 12, 36, 5, 10], bair: ['L', 10, 4, 15, -82, 48, 21, 11, 144, 5, 11], uair: ['R', 9, 5, 15, 0, 122, 26, 9, 88, 5, 10], dair: ['2', 13, 7, 19, 0, -10, 28, 11, 275, 5, 10],
    }),
    moves: {
      n: { n: 'Pins and Needles', d: 'Flicks three pins in a fan.', dur: 27, limb: 'R', a: 9,
        on: { 9: (f, w) => { for (const a of [-14, 0, 14]) w.shoot(f, { k: 'pin', x: 34, h: 52, vx: Math.cos(a * D) * 14, vy: Math.sin(a * D) * 14, r: 11, dmg: 4.6, ang: 40, b: 4, gr: 4, life: 40, rehitAll: 1 }); } } },
      s: { n: 'Cast On', d: 'Throws a line of yarn. If it catches someone, she reels them in for a smack.', dur: 42, limb: 'R', a: 10, line: 1,
        on: { 10: (f, w) => w.shoot(f, { k: 'hook', x: 34, h: 50, vx: 23, vy: 0, r: 16, dmg: 4, ang: 0, b: 0, gr: 0, life: 14, reel: 1 }) }, hits: [{ t0: 27, t1: 32, x: 44, h: 46, r: 36, dmg: 7, ang: 62, b: 7, g: 8 }] },
      u: { n: 'Skyhook Stitch', d: 'Threads the air and yanks herself up it. Anyone on the way gets stitched in.', dur: 40, limb: 'R', a: 9, helpless: 1, thread: 1,
        on: { 9: (f, w) => { const [ax] = aim(f, 0, -1); f.vy = -19.4; f.vx = ax * 6.5; w.ev('thread', f.x, f.y - 60, f.x + ax * 170, f.y - 330); } }, hits: [{ t0: 9, t1: 27, x: 4, h: 70, r: 38, dmg: 8, ang: 84, b: 7, g: 7 }] },
      d: { n: 'Tangle', d: 'Leaves a snarl of yarn on the floor. Step in it and you’re stuck for a moment.', dur: 30, limb: '2', a: 12,
        on: { 12: (f, w) => { w.limit(f, 'tangle', 2); w.shoot(f, { k: 'tangle', x: 52, h: 14, vx: 0, vy: 0, g: 0.8, r: 34, dmg: 3, ang: 90, b: 0, gr: 0, life: 480, arm: 12, stick: 1, root: 70 }); } } },
      flip: { n: 'Blanket Statement', d: 'Drops a quilt over the whole stage and beats the dust out of it.', dur: 104, limb: '2', a: 12, big: 1,
        tick: (f, w, t) => { if (t === 14) w.ev('quilt', f.x, f.y); if (t >= 34 && t < 90 && t % 11 === 0) w.burst(f, { x: 0, h: 60, r: 560, ry: 300, dmg: t > 80 ? 14 : 4, ang: t > 80 ? 72 : 90, b: t > 80 ? 11 : 2, gr: t > 80 ? 14 : 0, soft: t <= 80 }); } },
    },
  },
  // -------------------------------------------------------------------------------------------
  wick: {
    name: 'Wick', tag: 'Handle with oven mitts', from: 'The birthday drawer', style: 'Magic', stats: [4, 3, 4],
    bio: 'Two hundred birthdays old. Has been blown out at every single one and remembers who did it.',
    weight: 80, run: 6.1, air: 5, jump: 12.8, dj: 12.6, grav: 0.46, fall: 9.4, h: 96, w: 24,
    pals: [['#f3e4bd', '#e8622c', '#8a5a2b'], ['#b9d7ea', '#3a7be0', '#3f5f7d'], ['#d7c0ea', '#57c28a', '#6c4f86'], ['#3a3340', '#f2b83a', '#1b1820']],
    normals: kit({
      jab: ['R', 4, 3, 9, 48, 54, 20, 4, 40, 3, 3], side: ['R', 7, 5, 14, 64, 50, 25, 8, 36, 5, 9], up: ['H', 6, 7, 13, 0, 112, 32, 8, 88, 6, 8], down: ['R', 6, 4, 13, 52, 12, 24, 6, 74, 5, 6],
      dash: ['B', 6, 10, 16, 30, 44, 32, 9, 54, 6, 7], ps: ['R', 17, 6, 24, 76, 52, 34, 16, 38, 6, 18], pu: ['H', 14, 8, 24, 0, 122, 42, 16, 90, 7, 17], pd: ['2', 12, 6, 23, 0, 14, 72, 13, 32, 6, 15],
      nair: ['B', 6, 15, 11, 0, 50, 42, 8, 50, 5, 7], fair: ['R', 9, 6, 15, 54, 52, 28, 10, 38, 5, 11], bair: ['L', 9, 5, 15, -54, 52, 28, 11, 144, 5, 12], uair: ['H', 7, 7, 14, 0, 114, 34, 10, 88, 5, 10], dair: ['K', 12, 9, 18, 0, 0, 30, 11, 278, 5, 10],
    }),
    moves: {
      n: { n: 'Make a Wish', d: 'Hold to grow a fireball, let go to throw it. Full size takes a while and is worth it.', dur: 30, limb: '2', a: 8, hold: 66,
        on: { 8: (f, w) => { const c = f.chg / 66; w.shoot(f, { k: 'fire', x: 38, h: 54, vx: 8 + c * 5, vy: 0, r: 13 + c * 25, dmg: 5 + c * 17, ang: 40, b: 5 + c * 3, gr: 5 + c * 11, life: 80, burn: 1 }); } } },
      s: { n: 'Drip Trail', d: 'Slides ahead and leaves hot wax burning behind.', dur: 38, limb: 'B', a: 8, once: 1,
        tick: (f, w, t) => { if (t >= 7 && t < 25) { f.vx = f.face * 11.5; f.vy = Math.min(f.vy, 0.5); if (t % 5 === 0) w.shoot(f, { k: 'wax', x: -14, h: 12, vx: 0, vy: 0, g: 0.5, r: 18, dmg: 3, ang: 85, b: 5, gr: 2, life: 95, stick: 1, pierce: 1, rehit: 28, burn: 1 }); } }, hits: [{ t0: 8, t1: 24, x: 26, h: 44, r: 32, dmg: 7, ang: 60, b: 6, g: 6 }] },
      u: { n: 'Updraft', d: 'A pillar of flame carries him up. He can drift while it burns.', dur: 46, limb: '2', a: 8, helpless: 1,
        tick: (f, w, t) => { if (t >= 8 && t < 32) { f.vy = -13 + (t - 8) * 0.25; f.vx = Math.max(-5, Math.min(5, f.vx + f.ctl.x * 0.6)); if (t % 2 === 0) w.ev('flame', f.x, f.y); } }, hits: multi(4, 7, { t0: 8, x: 0, h: 34, r: 40, dmg: 2.6, ang: 86, b: 6, g: 1 }, { dmg: 5, ang: 78, b: 8, g: 8 }) },
      d: { n: 'Snuffed Out', d: 'Goes dark: a puff of smoke, a moment unseen, then he relights with a bang.', dur: 48, limb: 'B', a: 6,
        tick: (f, w, t) => { if (t === 6) { w.ev('smoke', f.x, f.y - 50); w.ev('smoke', f.x, f.y - 20); } if (t >= 6 && t < 30) { f.ghost = 2; f.inv = Math.max(f.inv, 2); f.vx = f.ctl.x * 9.5; if (f.vy > 0) f.vy *= 0.6; } if (t === 30) { f.vx *= 0.3; w.ev('burst', f.x, f.y - 48, 70); } }, hits: [{ t0: 31, t1: 36, x: 0, h: 48, r: 64, dmg: 11, ang: 62, b: 7, g: 10 }] },
      flip: { n: 'Every Candle Lit', d: 'All his birthdays at once: rings of fire roll out from him.', dur: 100, limb: '2', a: 12, big: 1,
        tick: (f, w, t) => { f.vy = Math.min(f.vy, 0.4); if (t >= 14 && t < 88 && t % 9 === 0) for (let i = 0; i < 10; i++) { const a = i * 36 * D + t * 0.05; w.shoot(f, { k: 'fire', x: 0, h: 52, abs: 1, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10, r: 20, dmg: 5, ang: 50, b: 6, gr: 6, life: 54, thru: 1, burn: 1, rehitAll: 1 }); } } },
    },
  },
  // -------------------------------------------------------------------------------------------
  glass: {
    name: 'Professor Sandglass', tag: 'Knows exactly how this ends', from: 'Whichever game has the timer', style: 'Tricky', stats: [2, 3, 5],
    bio: 'Has already seen you lose. Is prepared to watch it again.',
    weight: 103, run: 6.7, air: 4.8, jump: 13.2, dj: 12.8, grav: 0.54, fall: 11, h: 98, w: 25,
    pals: [['#b9803f', '#f1d79a', '#5a3a1a'], ['#5f6f86', '#a8e0f0', '#2b3546'], ['#7a3f5c', '#f3b6c8', '#3d1c2d'], ['#3f6b52', '#ffe07a', '#1d3528']],
    normals: kit({
      jab: ['R', 3, 4, 8, 50, 56, 22, 5, 38, 3, 3], side: ['R', 6, 5, 12, 72, 54, 26, 10, 34, 5, 8], up: ['R', 7, 7, 13, 0, 110, 32, 7, 88, 6, 8], down: ['K', 5, 3, 13, 50, 10, 21, 6, 76, 5, 5],
      dash: ['R', 6, 8, 17, 62, 46, 25, 8, 48, 6, 7], ps: ['R', 15, 5, 22, 86, 54, 32, 17, 36, 7, 18], pu: ['R', 14, 8, 23, 0, 122, 38, 14, 90, 7, 16], pd: ['R', 12, 9, 23, 0, 12, 76, 12, 28, 6, 14],
      nair: ['R', 6, 16, 11, 0, 50, 45, 8, 48, 5, 7], fair: ['R', 8, 5, 13, 64, 54, 27, 11, 36, 5, 10], bair: ['L', 9, 5, 15, -64, 54, 24, 10, 144, 5, 11], uair: ['R', 8, 7, 14, 0, 116, 32, 9, 88, 5, 10], dair: ['R', 13, 7, 19, 4, -8, 27, 11, 275, 5, 10],
    }),
    moves: {
      n: { n: 'Slow Sand', d: 'A drifting cloud of sand. Everything it touches runs at half speed for a bit.', dur: 34, limb: 'R', a: 12,
        on: { 12: (f, w) => { w.limit(f, 'sand', 1); w.shoot(f, { k: 'sand', x: 44, h: 54, vx: 4.2, vy: 0, r: 34, dmg: 5, ang: 60, b: 3, gr: 2, life: 130, thru: 1, slow: 130 }); } } },
      s: { n: 'Second Hand', d: 'A clock hand sweeps out, over and down. Long reach, best at the very tip.', dur: 40, limb: 'R', a: 11, clock: 1,
        tick: (f, w, t) => { if (t === 9) f.vx = f.face * 7; }, hits: [{ t0: 11, t1: 14, x: 28, h: 128, r: 28, dmg: 9, ang: 60, b: 6, g: 9, grp: 1 }, { t0: 14, t1: 17, x: 88, h: 100, r: 28, dmg: 9, ang: 45, b: 6, g: 9, grp: 1 }, { t0: 17, t1: 21, x: 112, h: 48, r: 28, dmg: 12, ang: 38, b: 6, g: 12, grp: 1 }] },
      u: { n: 'Rewind', d: 'Snaps back to where he was two seconds ago, and shakes off a little wobble.', dur: 36, limb: 'B', a: 12, helpless: 1,
        tick: (f, w, t) => { f.vy = t < 14 ? 0 : f.vy; if (t < 14) f.vx = 0; if (t === 12) { let p = f.past[0] || [f.x, f.y]; for (const q of f.past) if (q[1] < p[1] - 40 && Math.abs(q[0]) < 520) p = q; w.ev('rewind', f.x, f.y - 50, p[0], p[1] - 50); f.x = p[0]; f.y = Math.min(p[1], f.y) - 8; f.gnd = null; f.vy = -13; f.wob = Math.max(0, f.wob - 4); f.inv = Math.max(f.inv, 8); } }, hits: [{ t0: 13, t1: 20, x: 0, h: 50, r: 52, dmg: 7, ang: 75, b: 6, g: 7 }] },
      d: { n: 'Turn the Glass', d: 'Flips himself over. For four seconds he moves faster and hits quicker.', dur: 36, limb: 'B', a: 14, upside: 1, on: { 18: (f, w) => { f.fast = 240; w.ev('burst', f.x, f.y - 50, 40); } } },
      flip: { n: 'Time’s Up', d: 'Everybody else stops. He doesn’t. Three seconds is plenty.', dur: 26, limb: '2', a: 10, big: 1, on: { 14: (f, w) => { for (const o of w.f) if (w.foe(f, o) && o.st !== 'out' && o.inv < 5) o.frozen = 185; w.ev('timestop', f.x, f.y - 50); f.fast = 185; } } },
    },
  },
  // -------------------------------------------------------------------------------------------
  springo: {
    name: 'Springo', tag: 'You knew it was coming', from: 'The toy chest', style: 'Bouncy', stats: [4, 3, 3],
    bio: 'Waited eleven years in that box. Has a lot of energy to get out.',
    weight: 102, run: 6, air: 5.2, jump: 15.2, dj: 14.6, grav: 0.6, fall: 12, h: 98, w: 29,
    pals: [['#d63f5c', '#f6c944', '#3a5fc4'], ['#3fae7c', '#f49ac1', '#6a3f8d'], ['#5a4fcf', '#ff8a3c', '#2a2470'], ['#f0a02c', '#2fa7c9', '#8a3a1c']],
    normals: kit({
      jab: ['R', 5, 3, 11, 54, 58, 20, 4, 38, 3, 3], side: ['R', 9, 4, 18, 82, 54, 22, 8, 34, 5, 9], up: ['R', 7, 6, 14, 4, 120, 30, 8, 90, 6, 8], down: ['K', 6, 4, 14, 56, 12, 23, 7, 80, 7, 4],
      dash: ['H', 7, 9, 18, 50, 50, 30, 10, 46, 6, 8], ps: ['R', 20, 4, 30, 112, 54, 29, 16, 36, 7, 15], pu: ['H', 15, 7, 25, 0, 138, 38, 16, 90, 7, 17], pd: ['2', 14, 5, 25, 0, 16, 90, 14, 28, 7, 14],
      nair: ['B', 6, 16, 11, 0, 50, 43, 8, 50, 5, 7], fair: ['R', 12, 4, 20, 76, 54, 25, 10, 36, 5, 11], bair: ['L', 10, 5, 17, -80, 54, 27, 12, 144, 5, 12], uair: ['H', 8, 6, 15, 0, 126, 31, 10, 88, 5, 10], dair: ['K', 12, 12, 19, 0, -4, 32, 11, 272, 5, 9, { bounceUp: 1 }],
    }),
    moves: {
      n: { n: 'Wind-Up', d: 'Hold to crank. Let go and the glove comes out. Crank it all the way and look out.', dur: 34, limb: 'R', a: 8, hold: 80, armorHold: 1,
        on: { 8: (f, w) => { const c = f.chg / 80; w.shoot(f, { k: 'glove', x: 50, h: 54, vx: 12 + c * 10, vy: 0, r: 20 + c * 20, dmg: 7 + c * 17, ang: 38, b: 6 + c * 3, gr: 7 + c * 11, life: 13 + c * 8, thru: 1, spring: 1 }); f.vx -= f.face * c * 6; } } },
      s: { n: 'Pogo Lunge', d: 'Bounces in low and headbutts. Bounces off whoever he hits.', dur: 38, limb: 'H', a: 10, once: 1,
        on: { 9: (f) => { f.vx = f.face * 13; f.vy = -7.5; } }, hits: [{ t0: 10, t1: 28, x: 26, h: 66, r: 36, dmg: 11, ang: 44, b: 7, g: 9, recoil: 1 }] },
      u: { n: 'Pop!', d: 'Goes up like the lid just opened. He can still attack on the way down.', dur: 26, limb: 'H', a: 7, once: 1,
        on: { 7: (f, w) => { f.vy = -20.5; f.vx = f.ctl.x * 5; w.ev('dust', f.x, f.y); } }, hits: [{ t0: 7, t1: 16, x: 0, h: 104, r: 38, dmg: 8, ang: 85, b: 7, g: 7 }] },
      d: { n: 'Back in the Box', d: 'Shuts the lid. Shots bounce back, and anyone who punches the box gets a surprise.', dur: 44, limb: 'B', a: 5, box: 1, counter: [5, 30, 1.15], reflect: [4, 32] },
      flip: { n: 'Surprise Party', d: 'A glove the size of the table swings in from off the screen.', dur: 80, limb: '2', a: 16, big: 1,
        on: { 18: (f, w) => w.shoot(f, { k: 'megaglove', wx: f.x - f.face * 900, wy: f.y - 100, vx: 30, vy: 0, r: 135, dmg: 27, ang: 40, b: 13, gr: 17, life: 58, thru: 1, pierce: 1 }) } },
    },
  },
  // -------------------------------------------------------------------------------------------
  gnash: {
    name: 'Gnash', tag: 'December is his month', from: 'The mantelpiece', style: 'Grappler', stats: [5, 1, 3],
    bio: 'Eleven months a year he stands very still. This is not one of those months.',
    weight: 130, run: 6.3, air: 4.4, jump: 12.8, dj: 12.2, grav: 0.68, fall: 13.5, h: 112, w: 30, grabR: 1.5,
    pals: [['#b92f35', '#f0c04a', '#23304f'], ['#2f7a4c', '#f3e3c0', '#5a1f22'], ['#33508f', '#d7dbe3', '#7c2230'], ['#5b3a86', '#f2a950', '#26183d']],
    normals: kit({
      jab: ['R', 4, 4, 9, 54, 64, 22, 6, 36, 4, 3], side: ['R', 7, 5, 14, 66, 58, 28, 11, 32, 6, 9], up: ['H', 7, 6, 14, 14, 112, 34, 10, 88, 7, 8], down: ['K', 8, 4, 15, 52, 12, 25, 9, 72, 5, 6],
      dash: ['K', 8, 8, 21, 48, 40, 32, 12, 44, 7, 8], ps: ['H', 18, 5, 24, 72, 66, 38, 20, 36, 8, 19], pu: ['2', 18, 5, 28, 0, 130, 46, 18, 90, 8, 18], pd: ['K', 17, 4, 29, 0, 14, 86, 17, 28, 8, 15],
      nair: ['2', 7, 12, 14, 0, 58, 48, 10, 45, 5, 7], fair: ['2', 11, 5, 17, 56, 56, 34, 14, 320, 5, 11], bair: ['K', 11, 4, 20, -56, 54, 31, 14, 142, 6, 13], uair: ['H', 10, 5, 19, 0, 124, 36, 12, 88, 6, 11], dair: ['K', 16, 10, 24, 0, -2, 36, 15, 272, 6, 11],
    }),
    moves: {
      n: { n: 'Hard Shell', d: 'Bowls a walnut along the floor. It keeps rolling until it finds somebody.', dur: 38, limb: 'R', a: 14,
        on: { 14: (f, w) => { w.limit(f, 'nut', 2); w.shoot(f, { k: 'nut', x: 44, h: 24, vx: 7.5, vy: 0, g: 0.6, r: 19, dmg: 10, ang: 60, b: 7, gr: 7, life: 150, roll: 1, bounce: 3 }); } } },
      s: { n: 'Crack!', d: 'Lunges with his jaw open. If he gets you, guarding won’t help. Then he spits.', dur: 46, limb: 'H', a: 14, once: 1,
        tick: (f, w, t) => { if (t >= 12 && t < 22) f.vx = f.face * 11; if (t === 24) f.vx *= 0.3; }, hits: [{ t0: 14, t1: 24, x: 46, h: 66, r: 32, dmg: 15, ang: 42, b: 8, g: 11, unblock: 1, pause: 10 }] },
      u: { n: 'High Step', d: 'A gigantic marching leap. Press down to come down like a dropped piano.', dur: 60, limb: 'K', a: 10, helpless: 1, armor: [6, 26],
        tick: (f, w, t) => { if (t === 10) { f.vy = -19.5; f.vx = f.ctl.x * 7; } if (t > 24 && f.ctl.y > 0.5) { f.vy = 17; f.stomp = 1; } }, hits: [{ t0: 10, t1: 22, x: 14, h: 88, r: 40, dmg: 9, ang: 82, b: 7, g: 7 }, { t0: 26, t1: 60, x: 0, h: 4, r: 40, dmg: 14, ang: 60, b: 7, g: 9 }] },
      d: { n: 'Drum Roll', d: 'Pounds the ground: a shockwave runs both ways along the floor.', dur: 44, limb: '2', a: 17,
        on: { 17: (f, w) => { w.ev('quake', f.x, f.y); if (f.gnd) for (const s of [-1, 1]) w.shoot(f, { k: 'wave', wx: f.x + s * 40, wy: f.y - 18, dirw: s, vx: 11, vy: 0, r: 24, dmg: 9, ang: 74, b: 7, gr: 7, life: 34, floor: 1, pierce: 1 }); } }, hits: [{ t0: 17, t1: 21, x: 0, h: 14, r: 56, dmg: 8, ang: 80, b: 7, g: 6 }] },
      flip: { n: 'The Whole Regiment', d: 'Every nutcracker on the shelf comes marching through.', dur: 100, limb: 'R', a: 12, big: 1,
        tick: (f, w, t) => { if (t >= 12 && t < 84 && t % 9 === 0) w.shoot(f, { k: 'soldier', wx: f.x - f.face * 640, wy: f.y - 44, vx: 14, vy: 0, r: 40, dmg: 8, ang: 48, b: 7, gr: 8, life: 104, thru: 1, pierce: 1 }); } },
    },
  },
  // -------------------------------------------------------------------------------------------
  magna: {
    name: 'Magna', tag: 'Opposites had better watch out', from: 'The fridge door', style: 'Control', stats: [3, 3, 4],
    bio: 'Holds up every drawing in the house. Finally wants something for herself.',
    weight: 98, run: 6.2, air: 4.6, jump: 13.2, dj: 12.8, grav: 0.57, fall: 11.5, h: 94, w: 29,
    pals: [['#d5333a', '#dfe5ea', '#3b6fd1'], ['#2f9c8f', '#f1efe6', '#d9558f'], ['#f0a72e', '#e8ecef', '#5a4bb5'], ['#33363f', '#c9d2d9', '#57d0e8']],
    normals: kit({
      jab: ['R', 4, 3, 10, 50, 54, 20, 5, 38, 3, 3], side: ['2', 8, 4, 15, 62, 50, 28, 9, 34, 5, 9], up: ['H', 7, 6, 14, 0, 110, 34, 8, 90, 6, 8], down: ['K', 6, 3, 13, 50, 10, 22, 7, 74, 5, 5],
      dash: ['H', 6, 10, 17, 40, 50, 30, 9, 50, 6, 7], ps: ['2', 17, 4, 24, 76, 50, 34, 16, 36, 7, 17], pu: ['H', 15, 6, 24, 0, 120, 42, 15, 90, 7, 17], pd: ['2', 13, 5, 24, 0, 14, 76, 13, 28, 7, 14],
      nair: ['B', 6, 15, 11, 0, 48, 43, 8, 48, 5, 7], fair: ['2', 10, 4, 16, 58, 50, 28, 11, 36, 5, 11], bair: ['K', 8, 4, 16, -54, 48, 27, 11, 144, 5, 12], uair: ['H', 8, 6, 15, 0, 112, 33, 9, 88, 5, 10], dair: ['K', 13, 8, 19, 0, -2, 31, 12, 274, 5, 10],
    }),
    moves: {
      n: { n: 'Polar Opposites', d: 'Fires red, then blue, then red. Red yanks them toward her. Blue throws them away.', dur: 28, limb: '2', a: 10,
        on: { 10: (f, w) => { f.pole = !f.pole; w.shoot(f, { k: f.pole ? 'red' : 'blue', x: 42, h: 50, vx: 11, vy: 0, r: 16, dmg: f.pole ? 5 : 8, ang: f.pole ? 160 : 34, b: f.pole ? 9 : 7, gr: f.pole ? 1 : 6, life: 62 }); } } },
      s: { n: 'Rail Rider', d: 'Zips along an invisible rail. Press Attack to stop short.', dur: 36, limb: '2', a: 9, once: 1, stopA: 1,
        tick: (f, w, t) => { if (t >= 9 && t < 24) { f.vx = f.face * 17; f.vy = 0; if (t % 3 === 0) w.ev('spark', f.x - f.face * 20, f.y - 6); } if (t === 24) f.vx *= 0.3; }, hits: [{ t0: 9, t1: 25, x: 34, h: 48, r: 34, dmg: 10, ang: 46, b: 6, g: 9 }] },
      u: { n: 'Same Poles', d: 'Pushes off the ground and floats up, shoving everyone below her down.', dur: 44, limb: 'K', a: 9, helpless: 1,
        tick: (f, w, t) => { if (t >= 9 && t < 28) { f.vy = -15 + (t - 9) * 0.42; f.vx = Math.max(-5.5, Math.min(5.5, f.vx + f.ctl.x * 0.6)); if (t % 4 === 0) w.ev('ring', f.x, f.y + 20); } }, hits: [{ t0: 9, t1: 27, x: 0, h: -26, r: 44, dmg: 9, ang: 280, b: 6, g: 6 }] },
      d: { n: 'Junk Drawer', d: 'Three bolts circle her and hit anyone close. Press it again to fling them.', dur: 24, limb: '2', a: 8,
        on: { 8: (f, w) => { const mine = w.shots.filter((s) => s.o === f.id && s.k === 'bolt' && s.orbit); if (mine.length) { const [ax, ay] = aim(f, f.face, 0); for (const s of mine) { s.orbit = 0; s.vx = ax * 16; s.vy = ay * 16; s.life = 50; s.dmg = 6; s.b = 6; s.gr = 6; s.hit = {}; s.pierce = 0; } } else for (let i = 0; i < 3; i++) w.shoot(f, { k: 'bolt', x: 0, h: 48, vx: 0, vy: 0, r: 13, dmg: 3, ang: 60, b: 5, gr: 2, life: 330, thru: 1, pierce: 1, rehit: 34, orbit: 1 + i * 2.094 }); } } },
      flip: { n: 'The Big Attraction', d: 'Drags the entire stage toward her, then reverses the field.', dur: 100, limb: '2', a: 12, big: 1,
        tick: (f, w, t) => { f.vx = 0; f.vy = Math.min(f.vy, 0.3); if (t > 12 && t < 72) { w.pull(f, 1400, 1.7); if (t % 6 === 0) w.ev('ring', f.x, f.y - 50); if (t % 15 === 0) w.burst(f, { x: 0, h: 50, r: 110, dmg: 3, ang: 90, b: 0, gr: 0, soft: 1 }); } if (t === 76) { w.burst(f, { x: 0, h: 50, r: 240, dmg: 20, ang: 50, b: 12, gr: 16 }); w.ev('burst', f.x, f.y - 50, 220); } } },
    },
  },
};
for (const [id, c] of Object.entries(FIGHTERS)) { c.id = id; c.jumps ||= 1; c.all = { ...c.normals, ...c.moves }; for (const m of Object.values(c.all)) m.hits ||= []; }
export const ORDER = ['rookwell', 'tumble', 'slyver', 'domino', 'marbella', 'cork', 'betty', 'wick', 'glass', 'springo', 'gnash', 'magna'];

// Jabs chain: tap Attack again for the second hit, and once more for the finisher.
for (const c of Object.values(FIGHTERS)) {
  const j = c.normals.jab, h = j.hits[0];
  c.all.jab2 = { ...j, limb: j.limb === 'K' ? 'R' : 'L', hits: [{ ...h, h: h.h + 6 }] };
  c.all.jab3 = { ...j, limb: c.normals.side.limb, a: j.a + 3, dur: j.dur + 12, hits: [{ ...h, t0: h.t0 + 3, t1: h.t1 + 4, r: h.r + 6, x: h.x + 8, dmg: h.dmg + 3, b: 6, g: 7, ang: 40 }] };
  c.all.climb = { limb: 'K', dur: 34, a: 14, hits: [{ t0: 14, t1: 20, x: 44, h: 26, r: 32, dmg: 8, ang: 42, b: 6, g: 6 }] };
}
/** Names for the move list on phones. */
export const MOVE_KEYS = [['n', 'Special', 'Special'], ['s', 'Side special', 'Side + Special'], ['u', 'Up special', 'Up + Special'], ['d', 'Down special', 'Down + Special'], ['flip', 'Table Flip', 'Flip (full meter)']];
