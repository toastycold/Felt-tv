// Table Flip: how robots fight. They use the same buttons people do; harder ones just notice sooner,
// miss fewer chances, and know when somebody is wobbly enough to go for the big hit.
const LV = {
  easy: { every: 24, act: 0.38, guard: 0.05, power: 0.25, air: 0.3, miss: 0.35 },
  medium: { every: 13, act: 0.66, guard: 0.22, power: 0.55, air: 0.5, miss: 0.14 },
  hard: { every: 6, act: 0.9, guard: 0.5, power: 0.85, air: 0.7, miss: 0.02 },
};
const RANGED = { rookwell: 1, tumble: 1, slyver: 1, domino: 1, marbella: 1, cork: 1.6, betty: 1.3, wick: 1.4, glass: 1.2, springo: 0.9, gnash: 0.9, magna: 1.2 };

export function think(w, f) {
  const k = f.ctl, ai = f.ai, L = LV[f.cpu] || LV.medium;
  if (f.dummy) { k.x = 0; k.y = 0; k.held = {}; if (!f.gnd && Math.abs(f.x) > 470) recover(w, f, LV.hard); return; }
  if (ai.hold > 0) { ai.hold--; if (ai.hold === 0) k.held = {}; }
  // Mid-jump to the next platform: keep going.
  if (ai.cross > 0) { ai.cross--; if (f.st === 'squat' || (f.st === 'air' && f.y < 30)) { k.x = Math.sign(ai.crossDir); k.y = 0; if (f.vy > 3 && f.jumps && f.y > -60 && !ground(w, f)) w.press(f, 'j'); return; } if (f.gnd) ai.cross = 0; }
  // Off the stage: nothing else matters.
  const home = f.gnd ? null : ground(w, f);
  if (!f.gnd && f.st !== 'ledge' && f.st !== 'back' && !home) { recover(w, f, L); return; }
  if (f.st === 'ledge') { k.y = 0; k.x = 0; if (f.t > 12 + w.rnd(30)) { const r = w.rand(); if (r < 0.45) k.y = -1; else if (r < 0.7) w.press(f, 'j'); else if (r < 0.9) w.press(f, 'a'); else w.press(f, 'g'); } return; }
  if (f.st === 'dizzy') { if (w.rand() < 0.3) w.press(f, 'a'); return; }
  if (f.st === 'hurt') { k.x = -Math.sign(f.vx) || 0; k.y = 0; return; }
  if (f.st === 'hold') { if (f.t > 14) { k.x = Math.abs(f.x) > 250 ? Math.sign(f.x) : f.face; k.y = 0; } else if (w.rand() < 0.1) w.press(f, 'a'); return; }

  if (!ai.foe || w.t - (ai.foeT || 0) > 150 || w.get(ai.foe)?.st === 'out') {
    const c = w.f.filter((o) => w.foe(f, o) && o.st !== 'out');
    if (!c.length) { k.x = 0; k.y = 0; return; }
    c.sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - a.wob * 0.8 - Math.hypot(b.x - f.x, b.y - f.y) + b.wob * 0.8);
    ai.foe = c[w.rand() < 0.8 ? 0 : w.rnd(c.length)].id; ai.foeT = w.t;
  }
  const o = w.get(ai.foe);
  if ((w.t + f.i * 5) % L.every !== 0) { if (f.st === 'move' && f.charging && !ai.hold) k.held = {}; return; }

  const dx = o.x - f.x, dy = o.y - f.y, dist = Math.abs(dx), dir = Math.sign(dx) || 1;
  k.x = 0; k.y = 0;
  if (o.st === 'back' || o.inv > 40) { k.x = dist < 240 ? -dir : 0; if (Math.abs(f.x + k.x * 60) > edge(w)) k.x = 0; return; }

  // Watch for trouble: a swing nearby, or a shot on its way.
  const danger = (o.st === 'move' && dist < 130 && Math.abs(dy) < 100 && o.t < (o.c.all[o.mv]?.a || 0) + 6)
    || w.shots.some((s) => s.o !== f.id && w.foe(w.get(s.o), f) && !s.stick && Math.abs(s.x - f.x) < 150 && Math.abs(s.y - (f.y - f.h / 2)) < 70 && (f.x - s.x) * s.vx > 0);
  if (danger && f.gnd && w.rand() < L.guard && f.guard > 18) { k.held = { g: true }; ai.hold = 14 + w.rnd(14); if (w.rand() < 0.3) k.x = -dir; return; }
  if (f.st === 'guard' && dist < 70 && w.rand() < 0.5) { w.press(f, 'c'); k.held = {}; return; }

  if (f.flip >= 100 && (f.gnd || home) && dist < 420 && Math.abs(dy) < 200 && w.rand() < L.act * 0.5) { k.x = dir * 0.5; f.face = dir; w.press(f, 'f'); return; }
  const kill = o.wob > 75 + (o.weight - 100) * 0.5;
  const reach = f.c.normals.side.hits[0].x + 36;

  if (w.rand() < L.act) {
    if (f.gnd) {
      if (dist < reach && Math.abs(dy) < 60) {
        if (w.rand() < L.miss) { k.x = dir; return; }
        const r = w.rand();
        if (kill && r < L.power) { k.x = dir; k.held = { p: true }; ai.hold = w.rnd(12) + 1; w.press(f, 'p'); if (dy < -20) { k.x = 0; k.y = -1; } } else if (o.st === 'guard' || r < 0.16) { f.face = dir; w.press(f, 'c'); } else if (r < 0.46) { f.face = dir; k.x = 0; w.press(f, 'a'); } else if (r < 0.66) { k.x = dir * 0.6; w.press(f, 'a'); } else if (r < 0.78) { k.y = 1; w.press(f, 'a'); } else if (r < 0.9) { k.y = r < 0.84 ? 1 : 0; k.x = k.y ? 0 : dir; w.press(f, 's'); } else { k.x = dir; w.press(f, 'j'); }
        return;
      }
      if (dy < -70 && dist < 90) { if (dy > -(f.h * 0.5 + 45) || f.vy) { k.y = -1; w.press(f, kill && w.rand() < L.power ? 'p' : 'a'); } else { k.x = dir * 0.4; w.press(f, 'j'); k.held = { j: true }; ai.hold = 8; } return; }
      if (dy < -90) { k.x = dir; w.press(f, 'j'); k.held = { j: true }; ai.hold = 8; return; }
      if (dy > 90 && f.gnd && !f.gnd.solid) { k.y = 1; return; }
      if (dist > 200 && Math.abs(dy) < 70 && w.rand() < 0.2 * (RANGED[f.char] || 1)) { f.face = dir; k.x = 0; const c = f.c.all.n; if (c.hold) { k.held = { s: true }; ai.hold = 6 + w.rnd(c.hold); } w.press(f, 's'); return; }
      if (dist > 110 && dist < 260 && Math.abs(dy) < 50 && w.rand() < 0.16 && Math.abs(f.x + dir * 230) < edge(w)) { k.x = dir; w.press(f, 's'); return; }
      if (w.rand() < 0.05) { k.y = 1; w.press(f, 's'); return; }
      if (dist < 230 && w.rand() < L.air * 0.22) { k.x = dir; w.press(f, 'j'); return; }
      k.x = dir;
      if (Math.abs(f.vx) < 0.3 && dist > 60 && w.stage.solids.some((s) => s.y < f.y - 20 && Math.abs(f.x + dir * 50 - (s.x + s.w / 2)) < s.w / 2 + 10)) { w.press(f, 'j'); k.held = { j: true }; ai.hold = 9; }
    } else {
      k.x = dir * (dist > 24 ? 1 : 0);
      if (dist < 90 && Math.abs(dy) < 110 && w.rand() < L.air + 0.2) {
        if (dy < -50) { k.x = 0; k.y = -1; } else if (dy > 50 && under(w, f.x)) { k.x = 0; k.y = 1; }
        w.press(f, 'a');
      } else if (f.jumps > 0 && dy < -40 && f.vy > 0) w.press(f, 'j');
    }
  } else k.x = dist > reach ? dir * 0.8 : 0;
  // Never run off after somebody, unless they're close and in reach.
  if (f.gnd && k.x && !under(w, f.x + k.x * 70)) { if (w.surfaces().some((p) => p !== f.gnd && (p.x - f.x) * k.x > 0 && Math.abs(p.x - f.x) - p.w / 2 < 210 && Math.abs(p.y - f.y) < 130) && dist > 90) { w.press(f, 'j'); k.held = { j: true }; ai.hold = 9; ai.cross = 46; ai.crossDir = k.x; } else k.x = 0; }
}
const edge = (w) => Math.max(300, ...w.stage.solids.map((s) => s.x + s.w)) - 40;
const under = (w, x) => w.surfaces().some((p) => Math.abs(x - p.x) < p.w / 2 && p.y > -30);
/** Something to land on below? */
const ground = (w, f) => w.surfaces().find((p) => Math.abs(f.x + f.vx * 8 - p.x) < p.w / 2 && f.y <= p.y + 8 && f.st !== 'hurt') || null;

function recover(w, f, L) {
  const k = f.ctl;
  if (f.st === 'hurt') { k.x = -Math.sign(f.vx); k.y = 0; return; }
  // Head for the nearest edge.
  let tx = 0, ty = 0, bd = 1e9;
  for (const p of w.surfaces()) {
    if (p.k === 'train' || p.temp) continue;
    const x = Math.max(p.x - p.w / 2 + 24, Math.min(p.x + p.w / 2 - 24, f.x)), d = Math.abs(x - f.x) + Math.max(0, f.y - p.y) * 0.8 + (p.solid || p.hang ? 0 : 130);
    if (d < bd) { bd = d; tx = x; ty = p.y; }
  }
  // Underneath a solid map: get out from under it first, then come up beside the edge.
  const roof = w.stage.solids.find((s) => f.y - f.h * 0.4 > s.y && f.x > s.x - f.w && f.x < s.x + s.w + f.w);
  if (roof) { tx = f.x < roof.x + roof.w / 2 ? roof.x - f.w - 14 : roof.x + roof.w + f.w + 14; ty = roof.y; } else { const s = w.stage.solids.find((q) => f.y > q.y + 20 && Math.abs(f.x - (q.x + q.w / 2)) < q.w / 2 + 130); if (s) tx = f.x < s.x + s.w / 2 ? s.x - f.w * 0.75 - 4 : s.x + s.w + f.w * 0.75 + 4; }
  const dir = Math.sign(tx - f.x) || 1, dx = Math.abs(tx - f.x), low = f.y - ty;
  k.x = dx > 6 ? dir : 0; k.y = 0; k.held = {};
  if (f.st === 'move') { const up = f.mv === 'u'; if (up) { k.y = dx > 30 ? -0.75 : -1; k.x = dx > 14 ? dir * 0.65 : 0; } return; }
  if (f.st !== 'air' || f.vy < 1) return;
  if (w.rand() > (L.act + 0.25) * 0.5) return;
  if (f.jumps > 0 && (low > -30 || dx > 170)) { w.press(f, 'j'); return; }
  if (low > 60 || (dx > 90 && low > -40)) {
    if (!f.jumps || low > 170) { k.y = -1; k.x = dir * 0.6; w.press(f, 's'); } else if (dx > 220 && !f.useds) { k.x = dir; w.press(f, 's'); }
  }
}
