// Phones. Solo: the quiet snow field (snow.html) fills the screen.
// On the TV: your phone shows your side of the snow; drag to roll and carry, flick to throw,
// double-tap to make your snowman hop over there.
import { TEAMS, W, MID } from './fight-sim.js';
import { sfStyles, setupHtml, wireSetup, clock, teamName } from './shared.js';

const SOLO_PAGE = /solo\.html$/.test(location.pathname);
let frame = null;

function soloFrame(el) {
  if (frame && el.contains(frame)) return;
  frame = document.createElement('iframe');
  frame.title = 'Snowball Fight';
  frame.src = new URL('snow.html', import.meta.url).href;
  Object.assign(frame.style, { position: 'fixed', left: 0, right: 0, bottom: 0, width: '100%', border: 0, background: '#000', touchAction: 'none' });
  el.replaceChildren(frame);
  const size = () => {
    if (!frame.isConnected) return removeEventListener('resize', size);
    const top = document.body.classList.contains('solo-full') ? 0 : Math.ceil(document.querySelector('.solo-bar')?.getBoundingClientRect().bottom || 0);
    frame.style.top = `${top}px`;
    frame.style.height = `calc(100dvh - ${top}px)`;
  };
  size(); addEventListener('resize', size); setTimeout(size, 200);
}

let pad = null;
export function renderPlayer(el, ctx) {
  if (SOLO_PAGE) return soloFrame(el);
  const { state: s, me, players, sendAction, setLive } = ctx;
  sfStyles();
  if (!pad || !el.contains(pad.root)) pad = makePad(el, setLive);
  pad.s = s; pad.me = me;
  const team = s.teams?.[me];
  pad.team = team;
  const vip = players[0]?.id === me;
  // Top bar and the line at the bottom.
  const head = s.map?.heads?.[me];
  let say = '', fightCls = '';
  if (s.phase === 'build') say = `Build! Throwing starts in ${clock(s.deadline - Date.now())}`;
  else if (s.phase === 'fight') {
    fightCls = 'fight';
    if (s.mode === 'snowday') say = 'Flick to throw';
    else if (head) say = `${head[2] ? 'Your snowman is safe for a moment. ' : ''}Flick to throw · double-tap to hop`;
    else say = s.mode === 'fort' ? 'Your snowman is down! Keep building and throwing for your team.' : 'Your snowman got knocked down! It\'s coming back…';
  } else if (s.phase === 'play') say = 'Drag to roll · drop on a ball to stack · flick to throw';
  const top = team !== undefined && ['build', 'fight', 'play', 'over'].includes(s.phase)
    ? `<span class="t" style="background:${TEAMS[team].color}">${s.mode === 'snowday' ? 'Snow day' : teamName(team)}</span>${['build', 'fight'].includes(s.phase) && s.mode === 'knock' ? `<span>${TEAMS[0].name} ${s.score[0]} · ${TEAMS[1].name} ${s.score[1]}</span>` : '<span></span>'}<span>${s.deadline ? clock(s.deadline - Date.now()) : ''}</span>` : '';
  if (pad.topK !== top) { pad.topK = top; pad.top.innerHTML = top; }
  if (pad.sayK !== say + fightCls) { pad.sayK = say + fightCls; pad.say.textContent = say; pad.say.className = `sf-say ${fightCls}`; pad.say.hidden = !say; }
  // Start screen / game over on top.
  let msg = '';
  if (s.phase === 'setup') msg = vip ? setupHtml(s, true) : '<div class="sf-setup small"><h2>❄️ Snowball Fight</h2><p class="sf-blurb">Picking the game on the TV…</p></div>';
  else if (s.phase === 'over') msg = `<div class="sf-setup small"><h2>${s.winner < 0 ? 'It\'s a tie!' : s.winner === team ? 'Your team wins! 🎉' : `${teamName(s.winner)} wins`}</h2>${s.kos?.[me] ? `<p class="sf-blurb">You knocked down ${s.kos[me]}.</p>` : ''}${vip ? '<button class="btn btn-primary" data-again>Play again</button>' : ''}</div>`;
  else if (team === undefined && ['build', 'fight', 'play'].includes(s.phase)) msg = '<div class="sf-setup small"><p class="sf-blurb">This game started without you. You\'ll be in the next one!</p></div>';
  if (pad.msgK !== msg) {
    pad.msgK = msg; pad.msg.innerHTML = msg; pad.msg.hidden = !msg;
    wireSetup(pad.msg, sendAction);
    pad.msg.querySelector('[data-again]')?.addEventListener('click', () => sendAction('game:again'));
  }
  clearTimeout(pad.tick);
  pad.tick = setTimeout(() => renderPlayer(el, ctx), 500);   // keep the clock moving
}

function makePad(el, setLive) {
  el.innerHTML = '<div class="sf-phone"><canvas></canvas><div class="sf-top"></div><div class="sf-say" hidden></div><div class="sf-msg" hidden></div><div class="sf-turn"><div>📱↔</div><b>Turn your phone sideways</b></div></div>';
  const root = el.querySelector('.sf-phone'), canvas = root.querySelector('canvas'), g = canvas.getContext('2d');
  const p = { root, top: root.querySelector('.sf-top'), say: root.querySelector('.sf-say'), msg: root.querySelector('.sf-msg'), s: null, me: null, team: 0,
    glove: null, down: false, fl: 0, hop: 0, hist: [], lastTap: 0, sent: 0, timer: 0 };
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const fit = () => { canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; };
  new ResizeObserver(fit).observe(canvas); fit();
  // The slice of the world this phone shows: your side, from a bit above the snow down to the ground.
  const view = () => {
    const snow = p.s?.mode === 'snowday';
    const lo = snow ? 0 : p.team === 0 ? 0 : MID, hi = snow ? W : p.team === 0 ? MID : W;
    const y0 = 380, y1 = 880;
    const cw = canvas.width, ch = canvas.height;
    const k = Math.min(cw / (hi - lo), ch / (y1 - y0));
    return { lo, hi, y0, y1, k, ox: (cw - (hi - lo) * k) / 2, oy: (ch - (y1 - y0) * k) / 2 };
  };
  const toWorld = (cx, cy) => {
    const v = view(), r = canvas.getBoundingClientRect();
    const x = ((cx - r.left) * dpr - v.ox) / v.k + v.lo, y = ((cy - r.top) * dpr - v.oy) / v.k + v.y0;
    return { x, y };
  };
  const push = (now = false) => {
    if (!setLive || !p.glove) return;
    const send = () => { p.sent = performance.now(); setLive({ x: Math.round(p.glove.x), y: Math.round(p.glove.y), down: p.down, fl: p.flick || null, hop: p.hopMsg || null, t: Date.now() }); };
    clearTimeout(p.timer);
    if (now || performance.now() - p.sent > 40) send(); else p.timer = setTimeout(send, 40);
  };
  const playing = () => p.s && ['build', 'fight', 'play'].includes(p.s.phase) && p.team !== undefined;
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing()) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    p.glove = toWorld(e.clientX, e.clientY); p.down = true; p.hist = [{ ...p.glove, t: performance.now() }];
    p.tapStart = { ...p.glove, t: performance.now() };
    push(true);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!p.down) return;
    p.glove = toWorld(e.clientX, e.clientY);
    const now = performance.now();
    p.hist.push({ ...p.glove, t: now });
    p.hist = p.hist.filter((q) => now - q.t < 120);
    push();
  });
  const up = () => {
    if (!p.down) return;
    p.down = false;
    const now = performance.now();
    const old = p.hist.find((q) => now - q.t < 110) || p.hist[0];
    if (old && now - old.t > 15) {
      const vx = (p.glove.x - old.x) / ((now - old.t) / 1000), vy = (p.glove.y - old.y) / ((now - old.t) / 1000);
      p.fl += 1; p.flick = { n: p.fl, vx: Math.round(vx * 1.4), vy: Math.round(vy * 1.4) };
    }
    // Double-tap: hop your snowman over to here.
    const short = p.tapStart && now - p.tapStart.t < 250 && Math.hypot(p.glove.x - p.tapStart.x, p.glove.y - p.tapStart.y) < 25;
    if (short) {
      if (now - p.lastTap < 350) { p.hop += 1; p.hopMsg = { n: p.hop, x: Math.round(p.glove.x) }; p.lastTap = 0; navigator.vibrate?.(20); }
      else p.lastTap = now;
    }
    push(true);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('lostpointercapture', up);
  // Draw the map of your side a few times a second (the TV sends it), plus your glove right away.
  const draw = () => {
    if (!root.isConnected) return;
    requestAnimationFrame(draw);
    const v = view(), m = p.s?.map;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b1020'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(v.k, 0, 0, v.k, v.ox - v.lo * v.k, v.oy - v.y0 * v.k);
    g.fillStyle = '#141c33'; g.fillRect(v.lo, v.y0, v.hi - v.lo, v.y1 - v.y0);
    g.save(); g.beginPath(); g.rect(v.lo, v.y0, v.hi - v.lo, v.y1 - v.y0); g.clip();
    if (m?.ground) {
      g.fillStyle = '#e8eef6'; g.beginPath(); g.moveTo(v.lo, v.y1);
      m.ground.forEach((y, i) => g.lineTo(i * (W / 40), y));
      g.lineTo(v.hi, v.y1); g.lineTo(v.lo, v.y1); g.fill();
    }
    if (m) {
      for (const [x, w, h, t] of m.walls) { const i = Math.round(x / (W / 40)); const gy = m.ground[Math.max(0, Math.min(40, i))]; g.fillStyle = '#c9d6e6'; g.fillRect(x - w / 2, gy - h, w, h); g.fillStyle = TEAMS[t]?.color || '#888'; g.fillRect(x - w / 2, gy - h, w, 5); }
      g.fillStyle = '#f4f7fb';
      for (const [x, y, r] of m.balls) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
      const mine = m.heads?.[p.me];
      if (mine) {
        g.strokeStyle = '#ffd34d'; g.lineWidth = 5; g.beginPath(); g.arc(mine[0], mine[1] - 10, 34, 0, 6.3); g.stroke();
        g.fillStyle = '#ffd34d'; g.font = '700 30px system-ui'; g.textAlign = 'center'; g.fillText('⭐ you', mine[0], mine[1] - 52);
      }
    }
    g.restore();
    if (p.glove && playing()) {
      const col = TEAMS[p.team ?? 0].color;
      g.fillStyle = p.down ? col : 'rgba(0,0,0,.3)'; g.strokeStyle = col; g.lineWidth = 5;
      g.beginPath(); g.arc(p.glove.x, p.glove.y, 16, 0, 6.3); g.fill(); g.stroke();
    }
  };
  requestAnimationFrame(draw);
  return p;
}
