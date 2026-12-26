// Drawing pad for phones + stroke renderer for any screen.
// Strokes are stored as { c: color, w: width, p: [x0, y0, x1, y1, ...] } on a 1000 x 750 grid.
import { injectStyles } from '../../js/ui.js';

export const W = 1000, H = 750;
export const COLORS = ['#22201b', '#d6453d', '#2f6fb5', '#2e8b57', '#f2a830', '#8a4fc7', '#ffffff'];

export function paintStrokes(canvas, strokes) {
  const ctx = canvas.getContext('2d');
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const st of strokes || []) {
    const p = st.p || [];
    ctx.strokeStyle = st.c;
    ctx.lineWidth = st.w * sx;
    ctx.beginPath();
    ctx.moveTo(p[0] * sx, p[1] * sy);
    if (p.length === 2) ctx.lineTo(p[0] * sx + 0.1, p[1] * sy);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i] * sx, p[i + 1] * sy);
    ctx.stroke();
  }
}

/** Draw every <canvas data-media="id"> inside el, loading strokes through ctx.media(). */
export function paintAll(el, media) {
  el.querySelectorAll('canvas[data-media]').forEach((c) => {
    const strokes = media(c.dataset.media);
    if (strokes) paintStrokes(c, strokes);
    else paintStrokes(c, []);
  });
}

export function drawStyles() {
  injectStyles('telestrations', `
    .ts-gallery { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 1rem; margin-top: .8rem; align-items: start; }
    .ts-gallery .ts-entry .words { font-size: clamp(1.2rem, 3.6vh, 2rem); }
    .ts-book { background: var(--felt-deep); border-radius: 14px; padding: .6rem; margin-top: .8rem; }
    .ts-book h3 { margin: 0 0 .5rem; font-size: 1rem; }
    .ts-book-pages { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
    .ts-mini { background: var(--card); color: var(--ink); border-radius: 10px; padding: .35rem; text-align: center; font: 800 1rem var(--display); }
    .ts-mini.word { display: grid; place-items: center; min-height: 5rem; padding: .5rem; }
    .ts-mini small { display: block; font: 600 .75rem var(--body); color: var(--ink-soft); margin-top: .2rem; }
    .ts-mini canvas.ts-art { box-shadow: none; border-radius: 6px; }
    .ts-pad { position: relative; width: 100%; aspect-ratio: 4 / 3; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 0 var(--card-edge); touch-action: none; }
    .ts-pad canvas, canvas.ts-art { width: 100%; height: 100%; display: block; border-radius: 12px; background: #fffdf6; }
    canvas.ts-art { aspect-ratio: 4 / 3; height: auto; box-shadow: 0 5px 0 var(--card-edge); }
    .ts-tools { display: flex; gap: .4rem; align-items: center; justify-content: space-between; margin: .6rem 0; flex-wrap: wrap; }
    .ts-swatch { width: 2.1rem; height: 2.1rem; border-radius: 50%; border: 3px solid transparent; cursor: pointer; box-shadow: inset 0 0 0 2px rgba(0,0,0,.15); }
    .ts-swatch.on { border-color: var(--gold); }
    .ts-size { background: var(--felt-deep); color: var(--cream-text); border: 2px solid var(--felt-line); border-radius: 99px; padding: .25rem .7rem; font-weight: 700; cursor: pointer; }
    .ts-size.on { background: var(--gold); color: var(--ink); border-color: var(--gold); }
    .ts-prompt { background: var(--card); color: var(--ink); border-radius: 12px; padding: .5rem 1rem; font: 800 1.5rem var(--display); display: inline-block; box-shadow: 0 4px 0 var(--card-edge); }
    .ts-reveal { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: center; max-width: 1100px; margin: 0 auto; }
    .ts-entry { text-align: center; }
    .ts-entry .by { margin-top: .6rem; font-weight: 700; opacity: .85; }
    .ts-entry .words { font: 800 clamp(2rem, 4.5vw, 3.4rem)/1.1 var(--display); background: var(--card); color: var(--ink); border-radius: 18px; padding: 2rem 1rem; box-shadow: 0 6px 0 var(--card-edge); }
    .ts-entry.dim { opacity: .55; transform: scale(.9); }
    .ts-times-menu { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 3000; display: grid; place-items: center; background: rgba(0,0,0,.55); }
    .ts-times-card { background: var(--felt-deep, #123); border-radius: 18px; padding: 1rem 1.2rem; max-width: min(92vw, 640px); text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,.5); }
    .ts-times-card h2 { margin: 0 0 .6rem; }
    .ts-times-row { display: grid; gap: .35rem; margin: .5rem 0; font-weight: 800; }
    .ts-times-row div { display: flex; flex-wrap: wrap; gap: .35rem; justify-content: center; }
    .ts-times-card .ts-size { font-size: 1rem; padding: .35rem .8rem; }
    .ts-times-card .ts-size:focus-visible, .ts-times-card .btn:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
    .ts-note { font-size: .8rem; margin: .3rem 0 0; }
    .game-head [data-times] { font-size: .8rem; padding: .15rem .55rem; }
    .ts-chips { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: center; margin: 1rem 0; }
    .ts-chips span { padding: .35rem .85rem; border-radius: 99px; background: var(--felt-deep); font-weight: 700; }
    .ts-chips span.in { background: var(--gold); color: var(--ink); }
    .ts-slideshow { display: flex; flex-direction: column; gap: .55rem; }
    .ts-slide-head { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; font: 800 1.3rem var(--display); }
    .ts-slide-head span { font: 700 .9rem var(--body); opacity: .8; white-space: nowrap; }
    .ts-slide-by { text-align: center; font-weight: 700; font-size: 1.1rem; }
    .ts-slide { width: 100%; max-width: calc((100dvh - 20rem) * 4 / 3); min-width: 12rem; margin: 0 auto; }
    .ts-slide-words { aspect-ratio: 4 / 3; box-sizing: border-box; display: grid; place-items: center; text-align: center; padding: 1rem; overflow: hidden; overflow-wrap: anywhere;
      font: 800 clamp(1.7rem, 9vw, 2.6rem)/1.1 var(--display); background: var(--card); color: var(--ink); border-radius: 12px; box-shadow: 0 5px 0 var(--card-edge); }
    .ts-slide-end { min-height: 1.4rem; text-align: center; font-weight: 700; color: var(--gold); }
    .ts-strip { display: flex; gap: .3rem; justify-content: center; }
    .ts-thumb { flex: 1 1 0; min-width: 0; max-width: 4.6rem; aspect-ratio: 4 / 3; border-radius: 6px; overflow: hidden; background: var(--card); color: var(--ink); display: grid; place-items: center; border: 2px solid transparent; }
    .ts-thumb.now { border-color: var(--gold); }
    .ts-thumb.next { background: var(--felt-deep); }
    .ts-thumb canvas { width: 100%; height: 100%; display: block; }
    .ts-thumb span { font: 700 .55rem/1.1 var(--body); text-align: center; padding: 1px; overflow: hidden; max-height: 100%; overflow-wrap: anywhere; }
    .ts-slide-nav { display: flex; gap: .6rem; margin-top: .3rem; }
    .ts-slide-nav .btn { margin: 0; flex: 1; }
    .ts-slide-nav .btn-primary { flex: 2; }
    @media (max-width: 800px) { .ts-reveal { grid-template-columns: 1fr; } }
  `);
}

export const TIME_CHOICES = { draw: [30, 45, 55, 75, 90, 120], guess: [15, 20, 25, 35, 45, 60] };
export const timesLabel = (t) => `${t?.draw ?? 55}s draw · ${t?.guess ?? 25}s guess`;

/** The timer menu (TV and the VIP's phone): seconds per drawing page and per guessing page. Works mid-game. */
export function timesMenu(host, getTimes, onPick) {
  host.querySelector('.ts-times-menu')?.remove();
  const box = document.createElement('div');
  box.className = 'ts-times-menu';
  const draw = () => {
    const t = getTimes() || {};
    box.innerHTML = `<div class="ts-times-card"><h2>Timer</h2>
      ${['draw', 'guess'].map((k) => `<div class="ts-times-row"><span>${k === 'draw' ? 'Drawing' : 'Guessing'}</span>
        <div>${TIME_CHOICES[k].map((v) => `<button class="ts-size ${t[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${v}s</button>`).join('')}</div></div>`).join('')}
      <p class="muted">Changes the page everyone is on right now, too.</p>
      <button class="btn btn-primary" data-close>Done</button></div>`;
    box.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.k, v = Number(b.dataset.v);
      onPick({ [k]: v });
      box.querySelectorAll(`[data-k="${k}"]`).forEach((x) => x.classList.toggle('on', x === b));
    }));
    box.querySelector('[data-close]').onclick = () => box.remove();
  };
  draw();
  box.addEventListener('click', (e) => { if (e.target === box) box.remove(); });
  host.appendChild(box);
  (box.querySelector('.ts-size.on') || box.querySelector('button'))?.focus();
  return box;
}

/** A drawing pad. Keeps its strokes in `store.strokes` so a re-render doesn't lose the drawing. */
export function mountPad(container, store) {
  const canvas = container.querySelector('canvas');
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * devicePixelRatio);
    canvas.height = Math.round(r.height * devicePixelRatio);
    paintStrokes(canvas, store.strokes);
  };
  resize();
  let current = null;
  const toGrid = (e) => {
    const r = canvas.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)];
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    current = { c: store.color, w: store.width, p: toGrid(e) };
    store.strokes.push(current);
    paintStrokes(canvas, store.strokes);
  };
  canvas.onpointermove = (e) => {
    if (!current) return;
    const [x, y] = toGrid(e);
    const p = current.p;
    if (Math.abs(p[p.length - 2] - x) + Math.abs(p[p.length - 1] - y) < 4) return; // skip tiny moves
    p.push(x, y);
    paintStrokes(canvas, store.strokes);
  };
  canvas.onpointerup = canvas.onpointercancel = () => { if (current) store.onStroke?.(); current = null; };
  return { repaint: () => paintStrokes(canvas, store.strokes), resize };
}
