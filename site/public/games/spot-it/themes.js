// Spot It symbol sets. Each theme uses its picture art (./art/<id>/index.json) when it's there,
// and emoji until then, so every theme always works.
export const THEMES = [
  { id: 'classic', name: 'Classic', icon: '⚓', kid: true,
    emoji: ['⚓', '🍎', '💣', '🌵', '🧀', '🥕', '⏰', '🍀', '🦖', '🐬', '💧', '👁️', '🔥', '🔨', '❤️', '🧊', '🔑', '🐞', '💡', '⚡', '🔒', '🍁', '🌙', '🎵', '✏️', '✂️', '❄️', '🕷️', '☀️', '🕶️', '🎯', '🌲', '🐢', '🏎️', '🚀'] },
  { id: 'harry-potter', name: 'Harry Potter', icon: '⚡',
    emoji: ['⚡', '🦉', '🧙', '🪄', '🧹', '🐍', '🦁', '🦡', '🦅', '🏰', '📜', '🕯️', '🔮', '🧪', '🐈‍⬛', '🐉', '🦄', '🐸', '🗝️', '⏳', '🍄', '💎', '🕷️', '🦇', '👻', '🎩', '📚', '🪶', '🌙', '⭐', '🧣'] },
  { id: 'germany', name: 'Germany', icon: '🥨',
    emoji: ['🥨', '🌭', '⏰', '🏰', '🇩🇪', '⚽', '🦅', '🏡', '🏔️', '🌼', '🍰', '🚗', '🚂', '🗼', '🥔', '🚲', '🎻', '⛪', '🐕', '🥖', '🧀', '🍫', '🌲', '⛵', '🎄', '🍪', '🎡', '🍯', '🧸', '👑', '🗺️'] },
  { id: 'lds', name: 'Book of Mormon & Church', icon: '📖',
    emoji: ['⛪', '📖', '🙏', '🕊️', '⛵', '🌳', '🗡️', '🏹', '🛡️', '🪖', '🍞', '💧', '📜', '⭐', '🐝', '🌾', '🫒', '🏔️', '🎺', '👼', '🪨', '🔥', '💎', '🌅', '🕯️', '🧭', '⛰️', '🌊', '🌈', '🎶', '🗝️'] },
  { id: 'christmas', name: 'Christmas', icon: '🎄',
    emoji: ['🎄', '🎁', '🍬', '🧦', '⛄', '🍪', '🦌', '🛷', '🎅', '🔔', '⭐', '🕯️', '☕', '🧤', '🚂', '🥛', '👼', '🧸', '❄️', '⛸️', '🔥', '🐧', '🐻‍❄️', '🍭', '🌿', '🔮', '🏠', '🐫', '🐑', '🎀', '🎶'] },
];

const cache = {};
/** A theme's 31 symbols: [{ img } or { emoji }, name]. */
export function loadTheme(id) {
  if (cache[id]) return cache[id];
  const t = THEMES.find((x) => x.id === id) || THEMES[0];
  const base = new URL(`./art/${t.id}/`, import.meta.url);
  cache[id] = fetch(new URL('index.json', base))
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no art'))))
    .then((list) => {
      if (list.length < 31) throw new Error('not enough art');
      // Every picture gets used: each game picks its 31 from the whole set (see pick()). Warm the images so cards don't pop in.
      return list.map((x) => { const i = new Image(); i.src = new URL(x.file, base).href; return { img: i.src, name: x.name }; });
    })
    .catch(() => t.emoji.map((e) => ({ emoji: e, name: e })));
  return cache[id];
}

/** The 31 pictures for one game: a shuffle of the whole set, the same on every screen (same seed). */
export function pick(list, seed) {
  const a = list.map((_, i) => i);
  let r = (seed >>> 0) || 1;
  const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, 31).map((i) => list[i]);
}
