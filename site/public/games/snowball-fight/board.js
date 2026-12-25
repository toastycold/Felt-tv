// TV view for Snowball Fight: the whole snowy field.
import { Field, Painter, TEAMS, W, H } from './fight-sim.js';
import { sfStyles, setupHtml, wireSetup, clock, teamName, MODES } from './shared.js';
import { sfx, unlock } from '../tanks/sound.js';
import { esc } from '../../js/ui.js';

let tv = null;
const nameOf = (players, s, id) => players.find((p) => p.id === id)?.name || s.bots?.find((b) => b.id === id)?.name || 'Someone';

export function renderBoard(el, { state: s, players, sendAction, onLive }) {
  sfStyles();
  if (!tv || !el.contains(tv.root)) {
    if (tv) cancelAnimationFrame(tv.raf);
    el.innerHTML = '<div class="sf-tv"><div class="sf-hud"></div><div class="sf-stage"><canvas></canvas><div class="sf-layer"></div></div></div>';
    const root = el.querySelector('.sf-tv');
    tv = { root, stage: root.querySelector('.sf-stage'), canvas: root.querySelector('canvas'), layer: root.querySelector('.sf-layer'), hud: root.querySelector('.sf-hud'), live: {}, field: null, round: -1, mapT: 0, last: performance.now(), send: (t, p) => setTimeout(() => sendAction(t, p), 0) };
    tv.paint = new Painter(tv.canvas);
    onLive?.((all) => { tv.live = all || {}; });
    const size = () => {
      if (!root.isConnected) return removeEventListener('resize', size);
      const top = root.getBoundingClientRect().top + scrollY;
      root.style.height = `${Math.max(300, innerHeight - top - 12)}px`;
      const r = tv.stage.getBoundingClientRect();
      tv.paint.fit(r.width - 6, r.height - 6);
    };
    size(); addEventListener('resize', size); setTimeout(size, 120);
    const loop = (now) => {
      tv.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - tv.last) / 1000); tv.last = now;
      const f = tv.field;
      if (!f) return;
      if (['build', 'fight', 'play'].includes(tv.s.phase)) {
        f.fighting = tv.s.phase === 'fight' || tv.s.mode === 'snowday';
        f.step(dt, tv.live);
        tv.mapT += dt;
        if (tv.mapT > 0.35) { tv.mapT = 0; tv.send('game:map', { round: tv.round, map: f.snapshot() }); }
      }
      tv.paint.draw(f, { names: tv.names });
      hud(tv);
    };
    tv.raf = requestAnimationFrame(loop);
  }
  tv.s = s; tv.players = players;
  if (['build', 'play'].includes(s.phase) && s.round !== tv.round) {
    tv.round = s.round;
    const list = [...players.filter((p) => s.teams[p.id] !== undefined).map((p) => ({ id: p.id, name: p.name, team: s.teams[p.id], scarf: s.scarf[p.id] })),
      ...(s.bots || []).map((b) => ({ id: b.id, name: b.name, team: b.team, scarf: s.scarf[b.id], robot: true, level: b.level }))];
    tv.names = Object.fromEntries(list.map((p) => [p.id, p.name]));
    tv.field = new Field({ mode: s.mode, players: list, on: (type, d) => event(type, d) });
    sfx('go');
  }
  if (!tv.field && s.phase === 'setup') {
    tv.field = new Field({ mode: 'snowday', players: [] });   // a quiet field behind the start screen
  }
  layer(tv, s, players, sendAction);
}

function event(type, d) {
  const s = tv.s;
  if (type === 'ko') { tv.send('game:ko', { round: tv.round, ...d }); sfx('boom'); }
  else if (type === 'wipe') tv.send('game:wipe', { round: tv.round, loser: d.loser });
  else if (type === 'throw') sfx('pop');
  else if (type === 'thud' || type === 'hit') sfx('hit');
  else if (type === 'wallbreak') sfx('boom');
  else if (type === 'wall') sfx('mine');
  else if (type === 'blocked') sfx('bounce');
  void s;
}

function hud(box) {
  const s = box.s, f = box.field;
  if (!s) return;
  let html = '';
  if (['build', 'fight'].includes(s.phase) && f) {
    const left = s.deadline ? clock(s.deadline - Date.now()) : '';
    const val = (t) => (s.mode === 'fort' ? `${f.standing(t)} standing` : s.score[t] || 0);
    html = `<span class="t" style="background:${TEAMS[0].color}">${TEAMS[0].name} ${val(0)}</span><span class="clock">${s.phase === 'build' ? 'Build ' : ''}${left}</span><span class="t" style="background:${TEAMS[1].color}">${TEAMS[1].name} ${val(1)}</span>`;
  } else if (s.phase === 'play') html = '<span class="clock">Snow day</span>';
  if (box.hudKey !== html) { box.hudKey = html; box.hud.innerHTML = html; }
}

function layer(box, s, players, sendAction) {
  const name = (id) => esc(nameOf(players, s, id));
  let html = '';
  if (s.phase === 'setup') html = `<div class="sf-over"><div class="sf-card">${setupHtml(s)}</div></div>`;
  else if (s.phase === 'build') html = `<div class="sf-banner">Build your forts!<small>Drag along the snow to roll. Drop a ball on another to stack it; 5 make a wall. Throwing starts when the clock runs out.</small></div>`;
  else if (s.phase === 'fight' && s.last && Date.now() - (box.koAt || 0) < 2500) html = `<div class="sf-banner">💥 ${name(s.last.by)} knocked down ${name(s.last.victim)}!</div>`;
  else if (s.phase === 'play') html = `<div class="sf-banner" style="top:auto;bottom:4%;font-size:1rem">Everyone builds together. <button class="btn btn-ghost" data-end style="pointer-events:auto;margin-left:.5rem">Done</button></div>`;
  else if (s.phase === 'over') {
    const mvp = Object.entries(s.kos || {}).sort((a, b) => b[1] - a[1])[0];
    html = `<div class="sf-over"><div class="sf-card"><h2>${s.winner < 0 ? 'It\'s a tie!' : `${teamName(s.winner)} wins!`}</h2>
      <div>${s.mode === 'knock' ? `${TEAMS[0].name} ${s.score[0]} · ${TEAMS[1].name} ${s.score[1]}` : MODES[s.mode].name}</div>
      ${mvp ? `<div>⭐ Most knockdowns: ${name(mvp[0])} (${mvp[1]})</div>` : ''}
      <button class="btn btn-primary btn-big" data-again>Play again</button></div></div>`;
  }
  if (s.last?.n !== box.lastN) { box.lastN = s.last?.n; box.koAt = Date.now(); }
  if (box.layerKey === html) return;
  box.layerKey = html;
  box.layer.innerHTML = html;
  wireSetup(box.layer, (t, p) => { unlock(); sendAction(t, p); });
  box.layer.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:again'));
  box.layer.querySelector('[data-end]')?.addEventListener('click', () => sendAction('game:end'));
}
export { W, H };
