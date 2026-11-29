// Loads GSAP (vendored in /vendor/gsap, free under GSAP's standard "no charge" license) once,
// with the Draggable, Inertia and Physics2D plugins. Resolves to { gsap, Draggable } or null if it can't load.
const FILES = ['gsap.min.js', 'Draggable.min.js', 'InertiaPlugin.min.js', 'Physics2DPlugin.min.js'];
let ready = null;

function addScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`couldn't load ${src}`));
    document.head.appendChild(s);
  });
}

export function loadGsap() {
  ready ||= (async () => {
    for (const f of FILES) await addScript(new URL(`../vendor/gsap/${f}`, import.meta.url).href);
    const { gsap, Draggable, InertiaPlugin, Physics2DPlugin } = window;
    gsap.registerPlugin(Draggable, InertiaPlugin, Physics2DPlugin);
    return { gsap, Draggable };
  })().catch((err) => { console.warn('[gsap] off:', err.message); return null; });
  return ready;
}
