// Cover flow game picker for the TV: one game box faces you, the rest fan out at an angle on
// both sides. Left/right on the remote (or arrow keys) slides to the next box, OK/Enter starts it.
// With a mouse or touchscreen you can drag and throw the row (GSAP Draggable + Inertia): it glides
// with your throw and settles on whichever box it stops nearest to. Tap a side box to bring it to
// the middle; tap the middle box (or Play) to start.
import { loadGsap } from './gsap-loader.js';
import { escapeHtml } from './catalog.js';

const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let G = null; // GSAP, once it has loaded

/**
 * Draws the picker into el. games: catalog entries (id, name, coverUrl, players, averageDurationMinutes, description).
 * onChoose(game) runs when someone picks one.
 */
export async function coverFlow(el, games, { onChoose, start = 0, autoFocus = true, keysWhen = () => true, extra } = {}) {
  el._cfStop?.();               // drawing again into the same spot (e.g. a new filter): retire the old one
  let alive = true;
  const N = games.length;
  if (!N) { el.innerHTML = '<p class="empty">No games fit that. Try another player count.</p>'; return; }
  el.innerHTML = `
    <div class="cf" role="listbox" aria-label="Games" tabindex="-1">
      <div class="cf-stage">${games.map((g, i) => `
        <button type="button" class="cf-box" data-i="${i}" role="option" tabindex="-1" aria-label="${escapeHtml(g.name)}">
          <img src="${g.coverUrl}" alt="" draggable="false"><b>${escapeHtml(g.name)}</b>
        </button>`).join('')}
      </div>
    </div>
    <div class="cf-foot">
      <div class="cf-facts" aria-live="polite"><h2 class="cf-name"></h2><p class="cf-meta"></p><p class="cf-blurb"></p></div>
      <div class="cf-actions"><button type="button" class="btn btn-primary btn-big cf-play">Play this</button>${extra ? '<a class="cf-extra"></a>' : ''}</div>
    </div>`;
  const stage = el.querySelector('.cf-stage');
  const boxes = [...stage.children];
  const play = el.querySelector('.cf-play');
  const S = { pos: Math.max(0, Math.min(N - 1, start)) };
  let shown = -1, w = 0;

  const measure = () => { w = boxes[0]?.offsetWidth || 260; };
  const clamp = (p) => Math.max(0, Math.min(N - 1, p));

  function draw() {
    boxes.forEach((b, i) => {
      const d = i - S.pos, ad = Math.abs(d), sgn = Math.sign(d);
      // The middle box sits flat and a little bigger; neighbours swing to 58° and stack closer together.
      const x = ad < 1 ? d * w * 0.75 : sgn * (w * 0.75 + (ad - 1) * w * 0.3);
      const rot = -Math.max(-1, Math.min(1, d)) * 58;
      const z = -Math.min(ad, 1) * 220 - ad * 14;
      const s = ad < 1 ? 1.12 - 0.12 * ad : 1;
      b.style.transform = `translate(-50%, -50%) translateX(${x}px) translateZ(${z}px) rotateY(${rot}deg) scale(${s})`;
      b.style.zIndex = String(100 - Math.round(ad * 2));
      b.style.opacity = ad > 7 ? '0' : String(1 - Math.max(0, ad - 4) * 0.3);
      b.style.visibility = ad > 8 ? 'hidden' : '';
    });
    facts();
  }

  function facts() {
    const i = Math.round(S.pos);
    if (i === shown) return;
    shown = i;
    const g = games[i];
    boxes.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
    const name = el.querySelector('.cf-name');
    name.innerHTML = g.name.split(/\s+/).map((word) => `<span>${escapeHtml(word)}</span>`).join(' ');
    el.querySelector('.cf-meta').textContent = `${g.players.min}–${g.players.max} players · about ${g.averageDurationMinutes} min`;
    el.querySelector('.cf-blurb').textContent = g.description || '';
    play.textContent = `Play ${g.name}`;
    const ex = el.querySelector('.cf-extra');
    if (ex && extra) { const { href, text } = extra(g); ex.href = href; ex.textContent = text; }
    if (G && !reduced) G.gsap.from(name.children, { yPercent: 110, opacity: 0, rotation: 6, duration: 0.45, stagger: 0.05, ease: 'back.out(1.8)', overwrite: true });
    try { localStorage.setItem('felt-picker-game', g.id); } catch { /* private mode */ }
  }

  function go(i) {
    const to = clamp(i);
    if (!G || reduced) { S.pos = to; draw(); return; }
    G.gsap.to(S, { pos: to, duration: 0.55, ease: 'power3.out', onUpdate: draw, overwrite: true });
  }
  const choose = () => {
    const g = games[Math.round(S.pos)];
    const b = boxes[Math.round(S.pos)];
    if (G && !reduced) G.gsap.fromTo(b, { '--cf-pop': 1 }, { '--cf-pop': 1.08, yoyo: true, repeat: 1, duration: 0.12 });
    setTimeout(() => onChoose?.(g), reduced ? 0 : 200);
  };

  // Remote / keyboard. Focus stays on Play so OK always means "start this one".
  const onKey = (e) => {
    if (!alive || !el.isConnected) { removeEventListener('keydown', onKey); return; }
    if (!keysWhen(e)) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      go(Math.round(S.pos) + (e.key === 'ArrowRight' ? 1 : -1));
      play.focus({ preventScroll: true });
    } else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement !== play) {
      e.preventDefault(); choose();
    }
  };
  addEventListener('keydown', onKey);
  play.addEventListener('click', choose);

  // Draw right away (GSAP loads in the background); keys and Play already work.
  measure(); draw();
  if (autoFocus) play.focus({ preventScroll: true });
  const onResize = () => { measure(); draw(); };
  addEventListener('resize', onResize);
  let drag = null;
  el._cfStop = () => { alive = false; removeEventListener('keydown', onKey); removeEventListener('resize', onResize); drag?.kill(); };

  G = await loadGsap();
  if (!G || !alive || !el.isConnected) return;
  // A little slide-in from the left so it's obvious the row moves.
  if (!reduced && !el._cfSeen) { const to = S.pos; S.pos = Math.max(0, to - 3); draw(); G.gsap.to(S, { pos: to, duration: 1.1, ease: 'power3.out', onUpdate: draw }); }
  el._cfSeen = true;

  // Drag and throw: snap only where the throw comes to rest, to the nearest whole box.
  const proxy = document.createElement('div');
  let from = 0;
  const spacing = () => w * 0.42;
  [drag] = G.Draggable.create(proxy, {
    trigger: el.querySelector('.cf'),
    type: 'x', inertia: true, minimumMovement: 6, allowNativeTouchScrolling: true, dragClickables: true,
    onPress() { G.gsap.killTweensOf(S); from = S.pos + this.x / spacing(); el.classList.add('grabbing'); },
    onDrag() { S.pos = clamp(from - this.x / spacing()); draw(); },
    onThrowUpdate() { S.pos = clamp(from - this.x / spacing()); draw(); },
    snap: { x: (v) => (from - Math.round(clamp(from - v / spacing()))) * spacing() },
    onRelease() { el.classList.remove('grabbing'); },
    onClick(e) {
      const b = e.target.closest('.cf-box');
      if (!b) return;
      const i = +b.dataset.i;
      if (i === Math.round(S.pos)) choose(); else go(i);
    },
  });
}
