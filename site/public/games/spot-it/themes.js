// Spot It symbol sets. Each theme uses its picture art (./art/<id>/index.json) when it's there,
// and emoji until then, so every theme always works.
export const THEMES = [
  { id: 'classic', name: 'Classic', icon: '⚓', kid: true,
    emoji: ['⚓', '🍎', '💣', '🌵', '🧀', '🥕', '⏰', '🍀', '🦖', '🐬', '💧', '👁️', '🔥', '🔨', '❤️', '🧊', '🔑', '🐞', '💡', '⚡', '🔒', '🍁', '🌙', '🎵', '✏️', '✂️', '❄️', '🕷️', '☀️', '🕶️', '🎯', '🌲', '🐢', '🏎️', '🚀'] },
  { id: 'harry-potter', name: 'Harry Potter', icon: '⚡',
    emoji: ['⚡', '🦉', '🧙', '🪄', '🧹', '🐍', '🦁', '🦡', '🦅', '🏰', '📜', '🕯️', '🔮', '🧪', '🐈‍⬛', '🐉', '🦄', '🐸', '🗝️', '⏳', '🍄', '💎', '🕷️', '🦇', '👻', '🎩', '📚', '🪶', '🌙', '⭐', '🧣'] },
  { id: 'germany', name: 'Germany', icon: '🥨',
    emoji: ['🥨', '🌭', '⏰', '🏰', '🇩🇪', '⚽', '🦅', '🏡', '🏔️', '🌼', '🍰', '🚗', '🚂', '🗼', '🥔', '🚲', '🪗', '⛪', '🐕', '🥖', '🧀', '🍫', '🌲', '⛵', '🎄', '🍪', '🎡', '🍯', '🧸', '👑', '🗺️'] },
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
      // Warm the images so cards don't pop in.
      return list.slice(0, 31).map((x) => { const i = new Image(); i.src = new URL(x.file, base).href; return { img: i.src, name: x.name }; });
    })
    .catch(() => t.emoji.slice(0, 31).map((e) => ({ emoji: e, name: e })));
  return cache[id];
}
