// Felt's motion layer, built on Anime.js v4 (vendored in /vendor, MIT).
//
// Games redraw their whole screen with innerHTML on every state change, so nothing here
// animates "on render". Instead, after each render we compare what's on screen with what was
// there last time (by a key per element) and only animate what actually changed:
// a Codenames card that just got revealed, a score that went up, a new player in the lobby.
//
//   scan(root, ctx)   call after rendering into root (host.js and play.js do this)
//   celebrate(level)  confetti: 'big' or 'small'
//   burst(x, y, opt)  a little particle pop at a screen point
//
// Everything is skipped for people who ask their device for reduced motion.
import { animate, stagger, spring, utils, createDraggable } from '../vendor/anime.esm.min.js';
import { poseFor } from './people.js';
import { loadGsap } from './gsap-loader.js';
import { flipCard } from './flip.js';

const UA = navigator.userAgent;
export const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** TVs and TV sticks have slow chips: fewer particles there. */
export const lite = (/Android/i.test(UA) && !/Mobile/i.test(UA)) || /AFT|BRAVIA|SMART-TV|Tizen|Web0S|CrKey/i.test(UA);
const isPhonePage = () => document.body.classList.contains('phone');
// GSAP's Physics2D throws confetti and sparks with real velocity and gravity. Until it loads
// (or if it can't), the Anime.js versions below are used instead.
let G = null;
if (!reduced) loadGsap().then((g) => { G = g; });

const GOLD = ['#f2c230', '#ffe08a', '#f7f0dc', '#e58a3a'];
const PARTY = ['#f2c230', '#d6453d', '#2f6fb5', '#f7f0dc', '#5fbf7f', '#e58a3a'];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/* ------------------------------------------------------------------ */
/* Animating real page elements without fighting their CSS transforms  */
/* ------------------------------------------------------------------ */
// Elements get the .m-on class, whose translate/scale/rotate read CSS variables (see style.css).
// Those properties stack on top of any transform the element already has, so a tile that is
// tilted by CSS stays tilted while it bounces. When the animation ends, the class goes away.
const VAR = { x: '--m-x', y: '--m-y', s: '--m-s', sx: '--m-sx', sy: '--m-sy', r: '--m-r' };
const live = new WeakMap(); // el -> number of motion animations running on it

function move(targets, props, opts = {}) {
  const els = (Array.isArray(targets) ? targets : [targets]).filter(Boolean);
  if (!els.length || reduced) return null;
  const params = { duration: 600, ease: 'outCubic', ...opts };
  for (const [k, v] of Object.entries(props)) {
    const name = VAR[k] || (k === 'o' ? 'opacity' : k);
    params[name] = v;
    // Put every element at its starting point now, so nothing flashes before the first frame.
    const first = Array.isArray(v) ? v[0] : null;
    if (first != null && typeof first !== 'object') {
      els.forEach((el, i) => {
        const val = typeof first === 'function' ? first(el, i, els.length) : first;
        if (name.startsWith('--')) el.style.setProperty(name, val);
        else el.style[name] = val;
      });
    }
  }
  els.forEach((el) => { el.classList.add('m-on'); live.set(el, (live.get(el) || 0) + 1); });
  const done = opts.onComplete;
  params.onComplete = (a) => {
    els.forEach((el) => {
      const n = (live.get(el) || 1) - 1;
      live.set(el, n);
      if (n > 0) return;
      el.classList.remove('m-on');
      Object.values(VAR).forEach((p) => el.style.removeProperty(p));
      el.style.removeProperty('opacity');
    });
    done?.(a);
  };
  return animate(els, params);
}

const bouncy = (bounce = 0.45, duration = 650) => spring({ bounce, duration });

/* ------------------------------ effects ------------------------------ */
export const fx = {
  pop: (el, d = 0) => move(el, { s: [0.3, 1], o: [0, 1] }, { ease: bouncy(0.5), delay: d }),
  rise: (els, gap = 55) => move(els, { y: [26, 0], o: [0, 1] }, { duration: 560, delay: stagger(gap), ease: 'outQuart' }),
  slideIn: (els, gap = 60) => move(els, { x: [60, 0], o: [0, 1] }, { duration: 520, delay: stagger(gap), ease: 'outBack(1.4)' }),
  drop: (el, d = 0) => move(el, { y: [-70, 0], o: [0, 1] }, { ease: bouncy(0.55, 700), delay: d }),
  slam: (el) => move(el, { s: [2.1, 1], o: [0, 1], r: [rand(-25, 25), 0] }, { ease: bouncy(0.35, 520) }),
  flipX: (el, d = 0) => move(el, { sx: [0, 1], sy: [1.14, 1] }, { ease: bouncy(0.4, 560), delay: d }),
  flipY: (el, d = 0) => move(el, { sy: [0, 1], sx: [1.08, 1] }, { ease: bouncy(0.4, 560), delay: d }),
  tick: (el) => move(el, { s: [1.45, 1] }, { ease: bouncy(0.6, 450) }),
  nudge: (el) => move(el, { s: [1.12, 1] }, { ease: bouncy(0.6, 500) }),
  shake: (el, amount = 12) => move(el, { x: [0, -amount, amount, -amount * 0.7, amount * 0.6, -amount * 0.3, 0] }, { duration: 520, ease: 'linear' }),
  hop: (el, times = 3) => move(el, { y: [0, -22, 0, -14, 0, -7, 0].slice(0, times * 2 + 1) }, { duration: 260 * times, ease: 'linear' }),
};

/** A number counts from `from` to `to` (the first number in el's own text). */
export function countUp(el, from, to, duration = 1100) {
  const node = [...el.childNodes].find((n) => n.nodeType === 3 && /-?\d/.test(n.nodeValue));
  if (!node || from === to) return;
  el.dataset.v = to;          // what scans read while the count is running
  if (reduced) { node.nodeValue = node.nodeValue.replace(/-?\d+/, to); return; }
  const o = { v: from };
  fx.nudge(el);
  animate(o, {
    v: to, duration, ease: 'outExpo',
    onUpdate: () => { node.nodeValue = node.nodeValue.replace(/-?\d+/, Math.round(o.v)); dropOwnMutations(); },
    onComplete: () => { delete el.dataset.v; },
  });
}

/** Letters or digits flicker randomly, then land on the real text. */
export function scramble(el, { chars = 'BCDFGHJKLMNPQRSTVWXZ', duration = 650 } = {}) {
  const real = el.dataset.real ?? el.textContent;
  if (reduced || !real.trim()) return;
  el.dataset.real = real;
  const t0 = performance.now();
  const step = () => {
    if (!el.isConnected) return;
    const p = (performance.now() - t0) / duration;
    if (p >= 1) { el.textContent = real; delete el.dataset.real; dropOwnMutations(); return; }
    el.textContent = real.replace(/\S/g, (c, i) => (i / real.length < p ? c : pick(chars)));
    dropOwnMutations();
    setTimeout(step, 45);
  };
  step();
}

/* ------------------------- particles & confetti ------------------------- */
let layer;
function fxLayer() {
  if (!layer?.isConnected) {
    layer = document.createElement('div');
    layer.className = 'fx-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}
function bit(color, w, h, round) {
  const b = document.createElement('i');
  b.className = 'fx-bit';
  b.style.cssText = `width:${w}px;height:${h}px;background:${color};border-radius:${round ? '50%' : '2px'}`;
  fxLayer().appendChild(b);
  return b;
}
const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/** Sparks flying out of a point. */
export function burst(x, y, { count = 14, colors = GOLD, spread = 120, size = 9, gravity = 60, duration = 900 } = {}) {
  if (reduced) return;
  if (lite) count = Math.ceil(count / 2);
  if (G) {
    const { gsap } = G;
    for (let i = 0; i < count; i++) {
      const s = size * rand(0.6, 1.3);
      const b = bit(pick(colors), s, s * rand(0.5, 1.4), Math.random() < 0.5);
      const d = (duration / 1000) * rand(0.8, 1.25);
      gsap.set(b, { x, y });
      gsap.to(b, { duration: d, physics2D: { velocity: spread * rand(1.8, 3.4), angle: (i / count) * 360 + rand(-18, 18), gravity: 420 + gravity * 6, friction: 0.04 },
        rotation: rand(-540, 540), ease: 'none', onComplete: () => b.remove() });
      gsap.to(b, { opacity: 0, scale: 0.2, duration: d * 0.45, delay: d * 0.55, ease: 'power1.in' });
    }
    return;
  }
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand(-0.3, 0.3);
    const d = spread * rand(0.45, 1.1);
    const s = size * rand(0.6, 1.3);
    const b = bit(pick(colors), s, s * rand(0.5, 1.4), Math.random() < 0.5);
    animate(b, {
      x: [x, x + Math.cos(a) * d], y: [y, y + Math.sin(a) * d + gravity],
      rotate: rand(-540, 540), scale: [rand(0.8, 1.3), 0], opacity: [1, 1, 0],
      duration: duration * rand(0.7, 1.2), ease: 'outCubic', onComplete: () => b.remove(),
    });
  }
}
export const burstAt = (el, opt) => { if (el?.isConnected) { const [x, y] = centerOf(el); burst(x, y, opt); } };

/** Confetti: 'big' fires from both bottom corners and rains from the top; 'small' is one puff. */
export function celebrate(level = 'big', colors = PARTY) {
  if (reduced) return;
  const W = innerWidth, H = innerHeight;
  if (level === 'small') { burst(W / 2, H * 0.45, { count: 26, colors, spread: Math.min(W, H) * 0.35, size: 10 }); return; }
  const cannon = lite ? 24 : 46;
  if (G) {
    // Two confetti cannons fire up from the bottom corners, then the paper tumbles down with drag.
    const { gsap } = G;
    for (const side of [0, 1]) for (let i = 0; i < cannon; i++) {
      const b = bit(pick(colors), rand(7, 13), rand(10, 18), Math.random() < 0.25);
      const d = rand(2.6, 3.6);
      gsap.set(b, { x: side ? W + 10 : -10, y: H + 10 });
      gsap.to(b, { duration: d, delay: rand(0, 0.25), ease: 'none',
        physics2D: { velocity: H * rand(1.25, 1.75), angle: side ? rand(-128, -100) : rand(-80, -52), gravity: H * 1.15, friction: 0.035 },
        rotation: rand(-900, 900), rotationX: rand(-720, 720), onComplete: () => b.remove() });
    }
    const rain = lite ? 26 : 60;
    for (let i = 0; i < rain; i++) {
      const b = bit(pick(colors), rand(6, 11), rand(9, 16), false);
      gsap.set(b, { x: rand(0, W), y: -30 });
      gsap.to(b, { duration: rand(3.2, 4.6), delay: rand(0.35, 1.4), ease: 'none',
        physics2D: { velocity: rand(30, 110), angle: rand(60, 120), gravity: H * 0.12, friction: 0.01 },
        rotation: rand(-720, 720), rotationY: rand(-720, 720), onComplete: () => b.remove() });
    }
    return;
  }
  for (const side of [0, 1]) {
    for (let i = 0; i < cannon; i++) {
      const b = bit(pick(colors), rand(7, 13), rand(10, 18), Math.random() < 0.25);
      const x0 = side ? W + 10 : -10;
      const x1 = side ? W - rand(W * 0.15, W * 0.65) : rand(W * 0.15, W * 0.65);
      const peak = rand(H * 0.05, H * 0.45);
      const dur = rand(1900, 2900);
      animate(b, {
        x: [x0, x1 + rand(-60, 60)],
        y: [{ from: H + 10, to: peak, duration: dur * 0.38, ease: 'outQuad' }, { to: H + 40, duration: dur * 0.62, ease: 'inQuad' }],
        rotate: rand(-900, 900), rotateX: rand(-720, 720),
        duration: dur, delay: rand(0, 220), ease: 'outSine', onComplete: () => b.remove(),
      });
    }
  }
  const rain = lite ? 26 : 60;
  for (let i = 0; i < rain; i++) {
    const b = bit(pick(colors), rand(6, 11), rand(9, 16), false);
    const x = rand(0, W);
    animate(b, {
      x: [x, x + rand(-140, 140)], y: [-30, H + 40], rotate: rand(-720, 720), rotateY: rand(-720, 720),
      duration: rand(2600, 4200), delay: rand(350, 1400), ease: 'inSine', onComplete: () => b.remove(),
    });
  }
}

/* ------------------------------------------------------------------ */
/* Rules: what to watch and how to react                               */
/* ------------------------------------------------------------------ */
// Each rule watches every element matching `sel` inside a scanned root.
// key(el, i) says which element is "the same one" between renders (default: its position),
// sig(el) is what counts as a change (default: its classes and text).
// run({ entered, changed, items, firstSight, root, ctx }) decides what to animate.
const num = (el) => Number(el?.dataset.v ?? (String(el?.textContent || '').match(/-?\d+/) || [NaN])[0]);
/** Visible text, ignoring countdowns, and using the real value of anything mid-count or mid-flicker. */
function textOf(el) {
  if (!el) return '';
  if (el.dataset?.real != null) return el.dataset.real;
  if (el.dataset?.v != null) return el.dataset.v;
  if (!el.querySelector('[data-deadline], [data-real], [data-v]')) return el.textContent.trim();
  let t = '';
  const walk = (n) => n.childNodes.forEach((c) => {
    if (c.nodeType === 3) t += c.nodeValue;
    else if (c.dataset?.real != null) t += c.dataset.real;
    else if (c.dataset?.v != null) t += c.dataset.v;
    else if (c.nodeType === 1 && c.dataset.deadline == null) walk(c);
  });
  walk(el);
  return t.trim();
}
const bg = (el) => getComputedStyle(el).backgroundColor;
/** An element's classes, minus the ones motion and dragging add for a moment (so those never count as a change). */
const cls = (el) => [...el.classList].filter((c) => c !== 'm-on' && !c.startsWith('fling')).join(' ');
const dealt = ({ items, entered, changed, firstSight }) =>
  items.length >= 4 && (firstSight || (entered.length + changed.length) / items.length >= 0.6);

/** Headlines: words fly in one by one. */
function headline(el) {
  if (!el.isConnected) return;
  const text = el.textContent;
  if (!el.children.length && text.length < 140 && text.trim()) {
    el.innerHTML = text.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="m-word">${w.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</span>`)).join('');
    dropOwnMutations();
    move([...el.querySelectorAll('.m-word')], { y: [34, 0], r: [9, 0], o: [0, 1] }, { delay: stagger(55), ease: bouncy(0.4, 700) });
  } else {
    move(el, { s: [0.85, 1], o: [0, 1] }, { ease: bouncy(0.4) });
  }
}

const RULES = [
  { name: 'headline', sel: '.display-xl, .display-l, .ff-q, .cn-clue, .hm-big, .im-big, .jo-big, .ql-prompt, .wl-clue, .tp-verdict, .sg-letter, .waiting-room h2',
    sig: textOf,
    run: ({ entered, changed, firstSight }) => [...changed, ...(firstSight ? [] : entered)].forEach((it) => headline(it.el)) },

  // Shared scoreboard: rows slide in the first time; later, scores tally up and rows swap places.
  { name: 'scores', sel: '.scoreboard li', key: (el) => textOf(el.querySelector('span') || el), sig: (el) => String(num(el.querySelector('strong'))),
    run: ({ items, entered, firstSight }) => {
      const firstTime = entered.length === items.length;
      const h = items[0]?.el.offsetHeight + 8 || 50;
      items.forEach((it, i) => {
        const strong = it.el.querySelector('strong');
        if (firstTime) {
          move(it.el, { x: [-80, 0], o: [0, 1] }, { delay: 120 + i * 90, ease: bouncy(0.35, 600) });
          if (strong) countUp(strong, 0, num(strong), 900 + i * 90);
          return;
        }
        if (it.prev) {
          const was = Number(it.prev.sig), now = Number(it.sig);
          if (strong && was !== now && !Number.isNaN(was)) countUp(strong, was, now);
          if (it.prevRank != null && it.prevRank !== it.rank) move(it.el, { y: [(it.prevRank - it.rank) * h, 0] }, { ease: bouncy(0.3, 800), delay: 250 });
        } else move(it.el, { s: [0.6, 1], o: [0, 1] }, { ease: bouncy(0.5) });
      });
      const lead = items.find((it) => it.el.classList.contains('lead'));
      if (lead && (firstTime || lead.prevRank !== 0)) setTimeout(() => burstAt(lead.el, { count: 18 }), firstTime ? 500 : 700);
    } },

  { name: 'players', sel: '.player-list li', key: (el) => textOf(el).replace(/VIP|✕/g, ''),
    run: ({ entered, firstSight }) => entered.forEach((it, i) => {
      fx.pop(it.el, firstSight ? i * 70 : 0);
      if (!firstSight && !it.el.classList.contains('waiting')) setTimeout(() => burstAt(it.el, { count: 12, spread: 80 }), 120);
    }) },

  { name: 'choices', sel: '.choice-btn', sig: textOf,
    run: (r) => {
      if (dealt(r)) fx.slideIn(r.items.map((it) => it.el));
      else r.changed.forEach((it) => { if (it.el.classList.contains('picked')) fx.nudge(it.el); });
    } },

  { name: 'timer', sel: '.timer.urgent', sig: (el) => el.textContent,
    run: ({ changed, entered }) => [...changed, ...entered].forEach((it) => fx.tick(it.el)) },

  { name: 'oops', sel: '.error, .cn-error, .sc-err', sig: textOf,
    run: ({ changed, entered }) => [...changed, ...entered].forEach((it) => fx.shake(it.el)) },

  // Big numbers that go up: Codenames cards left, Family Feud scores and bank.
  { name: 'counter', sel: '.cn-count, .ff-score, .ff-bank b, .sp-pts, .rb-cash', sig: (el) => String(num(el)),
    run: ({ changed }) => changed.forEach((it) => countUp(it.el, Number(it.prev.sig), Number(it.sig), 800)) },

  // Family characters on the TV: cheer = jump for joy, knocked out = wobble.
  { name: 'cast', sel: '.cast-member', key: (el) => el.querySelector('figcaption')?.textContent, sig: (el) => el.querySelector('.sprite')?.className || '',
    run: ({ changed, entered, firstSight }) => {
      changed.forEach((it) => {
        if (/cheering/.test(it.sig)) fx.hop(it.el);
        else if (/eliminated/.test(it.sig)) fx.shake(it.el, 8);
        else if (/waving/.test(it.sig)) fx.nudge(it.el);
      });
      entered.forEach((it, i) => fx.drop(it.el, firstSight ? i * 80 : 0));
    } },

  /* ----- game-specific ----- */
  { name: 'codenames', sel: '.cn-card', sig: (el) => `${cls(el)}|${el.textContent}`,
    run: (r) => {
      // New words on the table = a fresh deal. Same words with new colours = cards being turned over.
      const newWords = r.changed.filter((it) => it.prev.sig.split('|')[1] !== it.el.textContent);
      if (r.firstSight || newWords.length + r.entered.length >= r.items.length * 0.6) {
        move(r.items.map((it) => it.el), { s: [0, 1], r: () => [rand(-25, 25), 0], o: [0, 1] },
          { delay: stagger(35, { grid: [5, 5], from: 'center' }), ease: bouncy(0.45, 600) });
        return;
      }
      const guessed = r.changed.filter((it) => /done/.test(it.sig) && !/done/.test(it.prev.sig));
      guessed.forEach((it) => {
        fx.flipX(it.el);
        if (/assassin/.test(it.sig)) { fx.shake(r.root.firstElementChild, 22); burstAt(it.el, { count: 34, colors: ['#2a2724', '#000', '#6b6355', '#d6453d'], spread: 260, size: 14 }); }
        else burstAt(it.el, { count: 16, colors: [bg(it.el), '#f7f0dc'], spread: 110 });
      });
      // Game over: the rest of the key turns over in a wave from the last guess.
      const rest = r.changed.filter((it) => !guessed.includes(it));
      const from = guessed[0] ? r.items.indexOf(guessed[0]) : 'center';
      if (rest.length) move(rest.map((it) => it.el), { sx: [0, 1] }, { delay: stagger(40, { start: 350, grid: [5, 5], from }), ease: bouncy(0.4, 500) });
    } },

  { name: 'feud', sel: '.ff-tile', sig: (el) => cls(el) + textOf(el),
    run: (r) => {
      if (r.firstSight || r.entered.length === r.items.length) { r.items.forEach((it, i) => fx.drop(it.el, i * 60)); return; }
      r.changed.forEach((it, i) => {
        if (!/shown/.test(it.sig)) return;
        fx.flipY(it.el, i * 120);
        setTimeout(() => burstAt(it.el, { count: 14, spread: 130 }), 180 + i * 120);
        const pts = it.el.querySelector('.pts');
        if (pts) countUp(pts, 0, num(pts), 700);
      });
    } },

  { name: 'hangman', sel: '.hm-art', sig: (el) => String(el.querySelectorAll('svg *').length),
    run: ({ changed }) => changed.forEach((it) => fx.shake(it.el, 14)) },

  { name: 'battleship', sel: '.bs-cell', sig: (el) => cls(el),
    run: ({ changed }) => changed.forEach((it) => {
      if (/\bhit\b/.test(it.sig)) {
        fx.slam(it.el);
        fx.shake(it.el.closest('.bs-sea') || it.el.parentElement, 10);
        burstAt(it.el, { count: 22, colors: ['#ff5a1f', '#f2c230', '#e0574e', '#3b3b3b'], spread: 140, size: 11, gravity: -20 });
      } else if (/\bmiss\b/.test(it.sig)) {
        fx.pop(it.el);
        burstAt(it.el, { count: 12, colors: ['#ffffff', '#9cc4ff', '#4a8ad6'], spread: 70, size: 7, gravity: 40 });
      }
    }) },

  { name: 'tictactoe', sel: '.ttt-cell', sig: (el) => `${cls(el)}|${textOf(el)}`,
    run: ({ changed }) => {
      const placed = changed.filter((it) => it.el.textContent.trim() && it.prev.sig.split('|')[1] !== textOf(it.el));
      placed.forEach((it) => move(it.el, { s: [0, 1], r: [-40, 0] }, { ease: bouncy(0.55) }));
      const wins = changed.filter((it) => /\bwin\b/.test(it.sig) && !/\bwin\b/.test(it.prev.sig));
      wins.forEach((it, i) => setTimeout(() => { fx.tick(it.el); burstAt(it.el, { count: 14 }); }, 450 + i * 160));
    } },

  // Cards are matched by who owns them and where (data-k), so a pile card appearing doesn't make every board flip.
  { name: 'skyjo', sel: '.sk-card:not(.sk-hand)',   // the drawn card pops in by itself (CSS), since it can be dragged
    key: (el, i) => el.dataset.k || `n${i}`, sig: (el) => cls(el).replace(/\btap\b/, '').trim() + textOf(el),
    run: (r) => {
      if (dealt(r)) { move(r.items.map((it) => it.el), { y: [-50, 0], r: () => [rand(-30, 30), 0], o: [0, 1] }, { delay: stagger(25), ease: bouncy(0.45) }); return; }
      r.changed.forEach((it) => (/sk-gone/.test(it.sig) ? fx.shake(it.el, 6) : fx.flipX(it.el)));
    } },

  { name: 'scrabble', sel: '.sc-cell', sig: (el) => cls(el) + textOf(el),
    run: ({ changed, firstSight }) => { if (!firstSight && changed.length < 20) changed.forEach((it, i) => { if (/filled/.test(it.sig)) fx.drop(it.el, i * 70); }); } },

  { name: 'boggle', sel: '.bg-die', sig: textOf,
    run: (r) => {
      if (!dealt(r)) return;
      const els = r.items.map((it) => it.el);
      const side = Math.round(Math.sqrt(els.length)) || 4;
      move(els, { s: [0.2, 1], r: () => [pick([-270, -180, -90, 90, 180, 270]), 0], o: [0, 1] },
        { delay: stagger(45, { grid: [side, side], from: 'random' }), ease: bouncy(0.4, 750) });
      els.forEach((el) => scramble(el, { chars: 'ABCDEFGHIJKLMNOPRSTUVWY', duration: 600 }));
    } },

  { name: 'splendor', sel: '.sp-card', sig: textOf,
    run: (r) => { if (dealt(r)) fx.rise(r.items.map((it) => it.el), 35); else r.changed.forEach((it) => fx.flipX(it.el)); } },

  { name: 'policies', sel: '.sh-slot', sig: (el) => cls(el),
    run: ({ changed }) => changed.forEach((it) => {
      if (!/\bon\b/.test(it.sig)) return;
      fx.slam(it.el);
      setTimeout(() => burstAt(it.el, { count: 20, colors: [bg(it.el), '#f7f0dc'], spread: 120 }), 200);
    }) },

  // Quiplash answers, Just One clues, drawings, votes…: things that show up one at a time.
  { name: 'reveals', sel: '.ql-answer, .jo-clue, .im-clue, .ts-entry, .tp-voter, .mf-person, .sg-row, .im-chip, .bg-player',
    sig: textOf,
    run: ({ entered, firstSight }) => { if (!firstSight) fx.rise(entered.map((it) => it.el), 90); } },

  // Secret role cards (Mafia, Imposter) flip over when they're dealt to you.
  { name: 'roles', sel: '.mf-role, .im-secret', key: () => 'card', sig: () => 'card',
    run: ({ entered }) => entered.forEach((it) => { if (it.el.offsetParent) flipCard(it.el, null, { reveal: true }); }) },

  // Rail Baron dice tumble and flicker before they land.
  { name: 'dice', sel: '.rb-dice', sig: textOf,
    run: ({ changed, entered, firstSight }) => [...changed, ...(firstSight ? [] : entered)].forEach((it) => {
      const dice = [...it.el.querySelectorAll('b')];
      move(dice, { r: () => [pick([-720, -540, 540, 720]), 0], s: [0.4, 1], y: [-30, 0] }, { delay: stagger(70), ease: bouncy(0.35, 900) });
      dice.forEach((d) => scramble(d, { chars: '123456', duration: 700 }));
    }) },

  // Wavelength: the needle swings to its new spot on a springy pivot instead of teleporting.
  { name: 'needle', sel: '.wl-dial:not(.drag) line.wl-needle, .wl-dial:not(.drag) line.wl-team', key: (el) => el.getAttribute('class'),
    sig: (el) => `${el.getAttribute('x2')},${el.getAttribute('y2')}`,
    run: ({ changed, entered, firstSight }) => {
      const swing = (el, fromAngle) => {
        const x2 = +el.getAttribute('x2'), y2 = +el.getAttribute('y2');
        const len = Math.hypot(x2 - 200, 200 - y2), to = Math.atan2(200 - y2, x2 - 200);
        const o = { a: fromAngle };
        const put = () => { el.setAttribute('x2', (200 + Math.cos(o.a) * len).toFixed(1)); el.setAttribute('y2', (200 - Math.sin(o.a) * len).toFixed(1)); };
        put();
        animate(o, { a: to, ease: bouncy(0.5, 1100), onUpdate: put });
      };
      changed.forEach((it) => { const [x, y] = it.prev.sig.split(',').map(Number); swing(it.el, Math.atan2(200 - y, x - 200)); });
      if (!firstSight) entered.forEach((it) => swing(it.el, Math.PI));
    } },
  { name: 'bands', sel: '.wl-dialbox svg path[fill="#f2c230"]', sig: (el) => el.getAttribute('d'),
    run: ({ entered, changed }) => [...changed, ...entered].forEach((it) => {
      const wedges = [...it.el.parentNode.querySelectorAll('path[fill="#f2c230"], path[fill="#e58a3a"], path[fill="#d6453d"]')];
      // Grow each wedge out of the dial's pivot (200, 200 in the dial's drawing).
      wedges.forEach((w) => { const b = w.getBBox(); w.style.transformBox = 'fill-box'; w.style.transformOrigin = `${200 - b.x}px ${200 - b.y}px`; });
      move(wedges, { s: [0, 1], o: [0, 1] }, { delay: stagger(110), ease: bouncy(0.28, 800) });
      setTimeout(() => burstAt(it.el, { count: 24, spread: 180 }), 300);
    }) },
];

const WIN_PHASES = /^(over|gameover|game-over|final|end|ended|done|results-final)$/;

/* ------------------------------ scanning ------------------------------ */
const roots = new Map();
let observer = null;

/**
 * Call after drawing into root. ctx: { state, me }
 * (me is this phone's player id; leave it out on the TV).
 */
export function scan(root, ctx) {
  if (!root) return;
  let r = roots.get(root);
  if (!r) {
    r = { mem: new Map(), ctx: {}, fresh: true, entrance: !!ctx };
    roots.set(root, r);
    watch(root);
  }
  if (ctx) r.ctx = ctx;
  try { pass(root, r); } catch (err) { console.warn('[motion]', err); }
  dropOwnMutations();
}

function pass(root, r) {
  const fresh = r.fresh;
  r.fresh = false;

  // New parts of the screen ease in. A whole new screen (most parts new) rises in all together.
  // Only for game screens (scan called with a ctx), not little lists like the lobby.
  const top = root.firstElementChild;
  const kids = top ? [...top.children].filter((el) => !el.matches('script, style')) : [];
  const sigs = kids.map((c) => `${c.tagName}.${c.classList[0] || ''}#${c.id}`);
  // Only the screen's main class counts: a state class switching on (like "picking") is not a new screen.
  const head = top ? `${top.tagName}.${top.classList[0] || ''}` : "";
  if (r.entrance && top && !reduced) {
    let allNew = head !== r.head;
    let added = kids;
    if (!allNew) {
      const left = [...(r.kids || [])];
      added = kids.filter((_, i) => { const j = left.indexOf(sigs[i]); if (j < 0) return true; left.splice(j, 1); return false; });
      if (kids.length && added.length / kids.length >= 0.6) allNew = true;
    }
    if (allNew) fx.rise(kids.length > 1 && kids.length < 14 ? kids : [top], fresh ? 80 : 55);
    else if (added.length) fx.rise(added, 60);
  }
  r.head = head;
  r.kids = sigs;

  for (const rule of RULES) {
    const els = root.querySelectorAll(rule.sel);
    let mem = r.mem.get(rule.name);
    if (!els.length && !mem) continue;
    const firstSight = !mem;
    if (!mem) r.mem.set(rule.name, (mem = new Map()));
    const items = [], entered = [], changed = [];
    [...els].forEach((el, i) => {
      const key = rule.key ? rule.key(el, i) : i;
      const sig = rule.sig ? rule.sig(el) : cls(el) + '|' + textOf(el);
      const prev = mem.get(key);
      const it = { el, key, sig, rank: i, prev, prevRank: prev?.rank };
      items.push(it);
      if (!prev) entered.push(it);
      else if (prev.sig !== sig) changed.push(it);
    });
    items.forEach((it) => mem.set(it.key, { sig: it.sig, rank: it.rank }));
    if (fresh || reduced || (!entered.length && !changed.length)) continue;
    rule.run({ items, entered, changed, firstSight, root, ctx: r.ctx });
  }

  moments(r, fresh);
}

/** Game over confetti, and a buzz on your phone when it becomes your turn. */
function moments(r, fresh) {
  const s = r.ctx.state;
  if (!s || typeof s !== 'object') return;
  const phase = String(s.phase || '');
  const me = r.ctx.me;
  const pose = me ? poseFor(s, me) : null;
  const was = { phase: r.phase, pose: r.pose };
  r.phase = phase;
  r.pose = pose;
  if (fresh) return;

  // Co-op games that were lost (win === false) get no confetti.
  if (WIN_PHASES.test(phase) && !WIN_PHASES.test(was.phase || '') && s.win !== false) {
    if (!me) setTimeout(() => celebrate('big'), 350);
    else if (pose === 'cheering') { setTimeout(() => celebrate('big'), 250); buzz([30, 60, 30, 60, 80]); }
  }
  if (me && pose === 'waving' && was.pose !== 'waving' && !WIN_PHASES.test(phase)) {
    buzz([18, 40, 18]);
    const ctl = document.querySelector('#controller');
    if (ctl) move(ctl, { s: [0.96, 1] }, { ease: bouncy(0.6, 500) });
  }
}

export function buzz(pattern = 12) {
  try { if (isPhonePage() && !reduced) navigator.vibrate?.(pattern); } catch { /* not allowed */ }
}

function watch(root) {
  // Games sometimes redraw themselves (a timer, a drag, a picture finishing loading),
  // so also look again whenever the DOM changes without a scan() call.
  observer ||= new MutationObserver((records) => {
    const hit = new Set();
    for (const rec of records) {
      if ((rec.target.closest ? rec.target : rec.target.parentElement)?.closest('[data-live]')) continue;   // fast game parts look after themselves
      for (const [root] of roots) if (root.contains(rec.target)) hit.add(root);
    }
    hit.forEach((root) => { const r = roots.get(root); if (root.isConnected) { try { pass(root, r); } catch (err) { console.warn('[motion]', err); } } });
    dropOwnMutations();
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true });
}
/** Forget the DOM changes motion just made itself, so they don't trigger another look. */
function dropOwnMutations() { observer?.takeRecords(); }

/* ------------------------------------------------------------------ */
/* Pages: home, lobby, phone join                                      */
/* ------------------------------------------------------------------ */

/** Room code on the TV: tiles fall in like a slot machine and the letters spin into place. */
export function roomCode(container) {
  const tiles = [...container.children];
  if (reduced || !tiles.length) return;
  move(tiles, { y: [-220, 0], r: () => [rand(-50, 50), 0], o: [0, 1] }, { delay: stagger(130, { start: 150 }), ease: bouncy(0.5, 900) });
  tiles.forEach((t, i) => setTimeout(() => scramble(t, { duration: 650 + i * 120 }), 150));
  const qr = document.querySelector('.qr-wrap');
  if (qr) move(qr, { s: [0.6, 1], o: [0, 1] }, { delay: 750, ease: bouncy(0.5) });
}

/** The Start button breathes once there are enough players. */
const breathing = new WeakMap();
export function breathe(btn, on) {
  if (!btn || reduced) return;
  const anim = breathing.get(btn);
  if (on && !anim) {
    breathing.set(btn, animate(btn, { '--press': [1, 1.05], duration: 900, ease: 'inOutSine', alternate: true, loop: true }));
    fx.tick(btn);
  } else if (!on && anim) {
    anim.revert();
    breathing.delete(btn);
  }
}

/** Words rise up out of an invisible slot one after another ("word pull up"), like the Felt title. */
export function pullUp(el, { gap = 0.11, delay = 0.1 } = {}) {
  if (!el || reduced || el.children.length) return;
  const text = el.textContent.trim();
  el.innerHTML = text.split(/\s+/).map((w) => `<span class="m-pull"><span>${w.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</span></span>`).join(' ');
  const words = [...el.querySelectorAll('.m-pull > span')];
  const lh = parseFloat(getComputedStyle(el).fontSize) * 1.2;
  move(words, { y: [lh, 0], o: [0, 1] }, { delay: stagger(gap * 1000, { start: delay * 1000 }), ease: bouncy(0.3, 800) });
}

/** Home page: headline, join card, poker chips you can fling around, shelf boxes. */
export function home() {
  document.documentElement.classList.remove('m-intro');
  if (reduced) return;
  pullUp(document.querySelector('.hero h1'));
  move([...document.querySelectorAll('.hero .sub, .hero-actions')], { y: [24, 0], o: [0, 1] }, { delay: stagger(120, { start: 350 }), duration: 700, ease: 'outQuart' });
  const card = document.querySelector('.join-card');
  if (card) {
    move(card, { x: [160, 0], r: [16, 0], o: [0, 1] }, { delay: 200, ease: bouncy(0.4, 1000) });
    move([...card.querySelectorAll('.tile-input input')], { y: [-40, 0], o: [0, 1] }, { delay: stagger(80, { start: 600 }), ease: bouncy(0.55) });
  }
  coin();
  chips();
}

/** Shelf boxes rise in as they scroll into view, and the lid tilts toward the mouse. */
export function shelf(container) {
  if (reduced || !container) return;
  const boxes = [...container.querySelectorAll('.box')];
  const seen = new IntersectionObserver((entries) => {
    const show = entries.filter((e) => e.isIntersecting).map((e) => e.target);
    show.forEach((el) => seen.unobserve(el));
    if (show.length) move(show, { y: [60, 0], s: [0.92, 1], o: [0, 1] }, { delay: stagger(70), ease: bouncy(0.35, 800) });
  }, { rootMargin: '0px 0px -40px 0px' });
  boxes.forEach((b) => { b.style.opacity = 0; seen.observe(b); });
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  boxes.forEach((box) => {
    const lid = box.querySelector('.box-lid');
    if (!lid) return;
    box.addEventListener('pointermove', (e) => {
      const r = box.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      animate(box, { rotateY: px * 10, rotateX: -py * 8, translateY: -6, duration: 350, ease: 'outQuad' });
    });
    box.addEventListener('pointerleave', () => animate(box, { rotateY: 0, rotateX: 0, translateY: 0, ease: bouncy(0.5, 700) }));
  });
}

/** The gold chip in the Felt logo spins in, and flips when you poke it. */
function coin() {
  document.querySelectorAll('.wordmark .chip').forEach((c) => {
    animate(c, { rotateY: [720, 0], y: [-30, 0], scale: [0, 1], ease: bouncy(0.5, 1100), delay: 150 });
    const flip = () => animate(c, { rotateY: [0, 540], y: [0, -14, 0], duration: 700, ease: 'outQuad' });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) c.parentElement.addEventListener('pointerenter', flip);
    else c.parentElement.addEventListener('click', flip);
  });
}

/** A few poker chips scattered behind the hero. Grab one and throw it: it springs around and settles. */
function chips() {
  const hero = document.querySelector('.hero');
  // Phones are too narrow: the chips would sit on top of the title and the Join buttons.
  if (!hero || lite || innerWidth < 700 || document.documentElement.classList.contains('is-tv')) return;
  const wrap = document.createElement('div');
  wrap.className = 'chip-table';
  wrap.setAttribute('aria-hidden', 'true');
  hero.prepend(wrap);
  // Wait for the title and buttons to finish sliding in, so we measure where they really end up.
  setTimeout(() => placeChips(hero, wrap), 1300);
}

function placeChips(hero, wrap) {
  // Find empty spots: never on top of any words, buttons or the join card, and not on each other.
  const SIZE = 38, PAD = 10;
  const box = wrap.getBoundingClientRect();
  const busy = [...document.querySelectorAll('.hero h1, .hero h2, .hero p, .hero a, .hero button, .hero input, .hero label, .join-card, .hero-actions, header a, .shelf-head, .shelf-head *')]
    .map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height)
    .map((r) => ({ l: r.left - box.left - PAD, t: r.top - box.top - PAD, r: r.right - box.left + PAD, b: r.bottom - box.top + PAD }));
  const free = (x, y) => !busy.some((o) => x + SIZE > o.l && x < o.r && y + SIZE > o.t && y < o.b);
  const spots = [];
  for (let y = 0; y <= box.height - SIZE; y += 14) for (let x = 0; x <= box.width - SIZE; x += 14) if (free(x, y)) spots.push([x, y]);
  const picked = [];
  // Spread them out: each new chip takes the open spot farthest from the chips already placed (with a little randomness).
  const colors = ['red', 'blue', 'gold', 'cream', 'red', 'blue'];
  for (let i = 0; i < colors.length && spots.length; i++) {
    let best = null, bestD = -1;
    for (let k = 0; k < 60; k++) {
      const sp = spots[Math.floor(Math.random() * spots.length)];
      const d = picked.length ? Math.min(...picked.map(([x, y]) => Math.hypot(x - sp[0], y - sp[1]))) : Math.random() * 100;
      if (d > bestD) { bestD = d; best = sp; }
    }
    if (picked.length && bestD < SIZE * 2) break;
    picked.push(best);
  }
  wrap.innerHTML = picked.map(([x, y], i) => `<span class="poker-chip ${colors[i]}" style="left:${x}px;top:${y}px"></span>`).join('');
  [...wrap.children].forEach((chip, i) => {
    animate(chip, { scale: [0, 1], rotate: [rand(-180, 180), rand(-25, 25)], ease: bouncy(0.5, 900), delay: i * 90 });
    createDraggable(chip, {
      container: document.body,
      releaseStiffness: 60, releaseDamping: 8, releaseMass: 1,
      onGrab: () => { chip.classList.add('grabbed'); animate(chip, { scale: 1.15, duration: 200 }); },
      onRelease: () => { chip.classList.remove('grabbed'); animate(chip, { scale: 1, rotate: `+=${rand(-200, 200)}`, ease: bouncy(0.5, 900) }); },
    });
  });
}

/** Phone join screen: the card slides up and the family names hop in. */
export function joinForm(form) {
  if (reduced || !form) return;
  move(form, { y: [70, 0], o: [0, 1] }, { ease: bouncy(0.35, 800) });
  move([...form.querySelectorAll('.who-grid button')], { s: [0.4, 1], o: [0, 1] }, { delay: stagger(25, { start: 250 }), ease: bouncy(0.55) });
}

/* ------------------------------------------------------------------ */
/* Touch & remote feel                                                  */
/* ------------------------------------------------------------------ */
// Buttons squish when pressed and spring back. Done with a CSS variable (--press) so it
// adds to each button's own transform instead of replacing it.
const PRESSABLE = '.btn, .choice-btn, .token, .ttt-cell, .sk-card.tap, .bs-cell, .cn-card, .sc-tile, .who-grid button, .poker-chip';
if (typeof document !== 'undefined') {
  // The squish itself is CSS (:active in style.css). Nothing here touches the page while a finger
  // is down: on iPhones that turns a tap into a "hover" and the first press does nothing.
  document.addEventListener('touchstart', () => {}, { passive: true });   // lets :active work on iOS
  document.addEventListener('click', (e) => {
    const el = e.target.closest?.(PRESSABLE);
    if (el && !el.disabled && el.matches('.choice-btn, .btn-primary, .ttt-cell, .bs-cell, .sk-card, .cn-card, .who-grid button')) buzz(8);
  });

  let lastFocus = '';
  // TV remotes: whatever the cursor lands on gives a little bounce, so you can see where you are.
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest?.(PRESSABLE);
    if (!el || !el.matches(':focus-visible') || !document.body.classList.contains('host')) return;
    // The TV puts the cursor back on the main button after every redraw: only bounce when it really moved.
    const key = el.id || el.textContent.trim();
    if (key === lastFocus) return;
    lastFocus = key;
    animate(el, { '--press': [1, 1.08, 1], duration: 380, ease: 'outQuad' });
  });

  // Room-code tiles pop as you type each letter.
  document.addEventListener('input', (e) => {
    if (e.target.matches?.('.tile-input input') && e.target.value) fx.tick(e.target);
  });
}

export { animate, stagger, spring, utils };
