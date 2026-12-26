// Phones. Solo: the quiet snow field (snow.html) fills the screen.
// On the TV: your phone shows your side of the same snow (drawn like the solo one). Drag through
// the snow to roll, carry a ball onto another to stack, fling to throw, double-tap a ball to knock it down.
import { TEAMS, W, MID, makeView, makeArt } from './snowcore.js';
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
  const { state: s, me, players, sendAction, setLive, onTvLive, code } = ctx;
  sfStyles();
  if (!pad || !el.contains(pad.root)) { pad?.stop(); pad = makePad(el, setLive, onTvLive, code); }
  pad.s = s; pad.me = me; pad.players = players;
  const team = s.teams?.[me];
  pad.team = team;
  const vip = players[0]?.id === me;
  // Top bar and the line at the bottom.
  const head = pad.view.heads?.[me];
  let say = '', fightCls = '';
  if (s.phase === 'build') say = `Build! Throwing starts in ${clock(s.deadline - Date.now())}`;
  else if (s.phase === 'fight') {
    fightCls = 'fight';
    if (head) say = `${head[1] ? 'Your snowman is safe for a moment. ' : ''}Fling a snowball to throw it`;
    else say = s.mode === 'fort' ? 'Your snowman is down! Keep throwing for your team.' : 'Your snowman got knocked down! It\'s coming back…';
  } else if (s.phase === 'play') say = 'Drag through the snow to roll · drop on a ball to stack · fling to throw';
  const top = team !== undefined && ['build', 'fight', 'play', 'over'].includes(s.phase)
    ? `<span class="t" style="background:${s.mode === 'snowday' ? '#5a6478' : TEAMS[team].color}">${s.mode === 'snowday' ? 'Snow day' : teamName(team)}</span>${['build', 'fight'].includes(s.phase) && s.mode === 'knock' ? `<span>${TEAMS[0].name} ${s.score[0]} · ${TEAMS[1].name} ${s.score[1]}</span>` : '<span></span>'}<span>${s.deadline ? clock(s.deadline - Date.now()) : ''}${s.mode === 'snowday' && s.phase === 'play' ? ' <button class="sf-x" data-flip>⇄ Other side</button>' : ''}</span>` : '';
  if (pad.topK !== top) { pad.topK = top; pad.top.innerHTML = top; pad.top.querySelector('[data-flip]')?.addEventListener('click', () => { pad.half = 1 - pad.half; }); }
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

function makePad(el, setLive, onTvLive, code) {
  el.innerHTML = '<div class="sf-phone"><canvas></canvas><div class="sf-top"></div><div class="sf-say" hidden></div><div class="sf-msg" hidden></div><div class="sf-turn"><div>📱↔</div><b>Turn your phone sideways</b></div></div>';
  const root = el.querySelector('.sf-phone'), canvas = root.querySelector('canvas');
  const view = makeView(), art = makeArt(canvas);
  const p = { root, view, top: root.querySelector('.sf-top'), say: root.querySelector('.sf-say'), msg: root.querySelector('.sf-msg'), s: null, me: null, team: 0, half: 0,
    glove: null, down: false, fl: 0, hist: [], sent: 0, timer: 0, xf: { k: 1, ox: 0, oy: 0 }, round: null, lastT: -1, grab: null, offs: [] };
  // The field from the TV: down the direct line when there is one, else through Firebase.
  const take = (m) => {
    if (!m?.sf) return;
    if (m.r !== p.round) { p.round = m.r; p.lastT = -1; }
    if (m.sf.t <= p.lastT && !m.sf.g) return;
    p.lastT = Math.max(p.lastT, m.sf.t);
    view.apply(m.sf);
  };
  p.offs.push(onTvLive?.(take));
  if (code) import('../../js/firebase.js').then((f) => { p.offs.push(f.onValue(f.ref(f.db, `rooms/${code}/media/sfsnap`), (snap) => take(snap.val()))); }).catch(() => {});
  p.stop = () => { p.offs.forEach((off) => { try { off?.(); } catch { /* gone */ } }); p.dead = true; };
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const fit = () => { canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); };
  new ResizeObserver(fit).observe(canvas); fit();
  // The slice of the field this phone shows: your side, from well above the snow down to the ground.
  const region = () => {
    const snow = p.s?.mode === 'snowday', half = snow ? p.half : p.team ?? 0;
    return half === 0 ? [0, 380, MID + 20, 770] : [MID - 20, 380, W, 770];
  };
  const toWorld = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((cx - r.left) * dpr - p.xf.ox) / p.xf.k, y: ((cy - r.top) * dpr - p.xf.oy) / p.xf.k };
  };
  const push = (now = false) => {
    if (!setLive || !p.glove) return;
    const send = () => { p.sent = performance.now(); setLive({ x: Math.round(p.glove.x), y: Math.round(p.glove.y), down: p.down, fl: p.flick || null, t: Date.now() }); };
    clearTimeout(p.timer);
    if (now || performance.now() - p.sent > 35) send(); else p.timer = setTimeout(send, 35);
  };
  const playing = () => p.s && ['build', 'fight', 'play'].includes(p.s.phase) && p.team !== undefined;
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing() || p.down) return;
    e.preventDefault(); canvas.setPointerCapture?.(e.pointerId);
    p.pid = e.pointerId; p.glove = toWorld(e.clientX, e.clientY); p.down = true; p.hist = [{ ...p.glove, t: performance.now() }]; p.grab = null;
    push(true);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!p.down || e.pointerId !== p.pid) return;
    p.glove = toWorld(e.clientX, e.clientY);
    const now = performance.now();
    p.hist.push({ ...p.glove, t: now });
    p.hist = p.hist.filter((q) => now - q.t < 120);
    push();
  });
  const up = (e) => {
    if (!p.down || (e && e.pointerId !== p.pid)) return;
    p.down = false;
    const now = performance.now(), old = p.hist.find((q) => now - q.t < 100) || p.hist[0];
    if (old && now - old.t > 12) {
      const sec = (now - old.t) / 1000;
      p.fl += 1; p.flick = { n: p.fl, vx: Math.round((p.glove.x - old.x) / sec), vy: Math.round((p.glove.y - old.y) / sec) };
    }
    push(true);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('lostpointercapture', up);
  // Draw it the same way the TV (and the solo snow) does, every frame.
  let last = performance.now();
  const draw = (now) => {
    if (!root.isConnected || p.dead) return;
    requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    try {
      // The ball in your hand follows your finger right away instead of waiting for the TV.
      const mine = view.hands?.[p.me], held = mine && mine[2] && p.down ? view.get(mine[2]) : null;
      if (held && p.glove) {
        if (!p.grab || p.grab.id !== held.id) p.grab = { id: held.id, dx: p.glove.x - held.tx, dy: p.glove.y - held.ty };
        held.tx = p.glove.x - p.grab.dx; held.ty = Math.min(p.glove.y - p.grab.dy, view.surf(held.tx) - held.r * 0.86);
      }
      view.step(dt);
      const fight = p.s?.mode !== 'snowday';
      const gloves = [];
      for (const [id, h] of Object.entries(view.hands || {})) {
        if (id === p.me) continue;
        const t = p.s?.teams?.[id];
        if (fight && t !== p.team) continue;
        gloves.push({ x: h[0], y: h[1], color: fight ? TEAMS[t ?? 0].color : '#e8eef6', name: p.players?.find((q) => q.id === id)?.name || '' });
      }
      if (p.glove && playing()) gloves.push({ x: p.glove.x, y: p.glove.y, color: fight ? TEAMS[p.team ?? 0].color : '#ffd34d', me: true });
      const head = view.heads?.[p.me];
      p.xf = art.draw(view, { view: region(), fight, gloves, mineRoot: head ? head[0] : 0, flash: head && head[1] ? [head[0]] : [] });
    } catch (err) { console.error('[snowball phone]', err); }
  };
  requestAnimationFrame(draw);
  return p;
}
