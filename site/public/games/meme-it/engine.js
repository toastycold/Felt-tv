// Meme It. Runs on the host screen. Everyone captions a meme picture, then everyone rates everyone else's.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';

export const ROUNDS = 4;
const WRITE_MS = 90000, RATE_MS = 14000, REVEAL_MS = 3500;
const API = 'https://api.imgflip.com/get_memes';
// If the internet library can't load, these Felt pictures still work as meme pictures.
const BACKUP_URLS = ['games/bears-and-bees/art/bear.webp', 'games/bears-and-bees/art/drone.webp', 'games/bears-and-bees/art/queen.webp', 'games/bears-and-bees/art/worker.webp',
  'games/cover-your-assets/art/piggy.webp', 'games/cover-your-assets/art/mattress.webp', 'games/cover-your-assets/art/auto.webp', 'games/cover-your-assets/art/home.webp',
  'games/fishing/art/pond.webp', 'games/cover-your-assets/art/gold.webp'];
async function backup() {
  const sizes = await Promise.all(BACKUP_URLS.map(sizeOf));
  return BACKUP_URLS.map((url, i) => ({ id: `b${i}`, url, name: 'Felt original', boxes: 2, w: sizes[i][0], h: sizes[i][1] }));
}

/** A picture's width and height (so its meme box is the right shape before it loads). */
const sizeOf = (url) => new Promise((res) => {
  if (typeof Image === 'undefined') { res([1, 1]); return; }
  const img = new Image();
  const t = setTimeout(() => res([1, 1]), 3000);
  img.onload = () => { clearTimeout(t); res([img.naturalWidth || 1, img.naturalHeight || 1]); };
  img.onerror = () => { clearTimeout(t); res([1, 1]); };
  img.src = url;
});

let cachedList = null;
async function loadLibrary() {
  if (cachedList) return cachedList;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 7000);
    const r = await fetch(API, { signal: ctl.signal });
    clearTimeout(t);
    const j = await r.json();
    cachedList = (j?.data?.memes || []).filter((m) => m.box_count <= 4).map((m) => ({ id: `i${m.id}`, url: m.url, name: m.name, boxes: m.box_count, w: m.width, h: m.height }));
    try { localStorage.setItem('felt-meme-lib', JSON.stringify(cachedList)); } catch { /* full */ }
  } catch {
    try { cachedList = JSON.parse(localStorage.getItem('felt-meme-lib') || 'null'); } catch { cachedList = null; }
  }
  return cachedList || [];
}

export default class MemeEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', round: 0, rounds: ROUNDS, deadline: 0, seats: [], assigned: {}, rerolled: {}, done: {}, memes: [], idx: 0, rated: 0, reveal: null, scores: {}, roundPts: {}, best: [], hall: [], libSize: 0 };
  }

  timer(ms, fn) {
    clearTimeout(this.t);
    this.state.deadline = Date.now() + ms;
    this.t = setTimeout(() => { fn(); this.sync(); }, ms);
  }

  async onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id);
    Object.assign(s, { phase: 'loading', round: 0, scores: Object.fromEntries(s.seats.map((id) => [id, 0])), hall: [] });
    this.sync();
    const lib = await loadLibrary();
    // Pictures the family sent in (approved on the admin page) go in too, as one-time media blobs.
    const custom = this.extraItems('template').filter((x) => /^data:image\/jpeg;base64,/.test(x.image || '')).map((x, i) => ({ id: `c${i}`, media: `tpl-c${i}`, data: x.image, name: x.name || 'Family meme', boxes: 2 }));
    await Promise.all(custom.map((c) => sizeOf(c.data).then(([w, h]) => { c.w = w; c.h = h; })));
    this.lib = [...(lib.length ? lib : await backup()), ...custom, ...custom];   // family pictures come up twice as often
    this.sentMedia = new Set();
    this.used = new Set();
    s.libSize = this.lib.length;
    this.newRound();
    this.sync();
  }

  pick() {
    let pool = this.lib.filter((t) => !this.used.has(t.id));
    if (!pool.length) { this.used.clear(); pool = this.lib; }
    const t = pool[Math.floor(Math.random() * pool.length)];
    this.used.add(t.id);
    if (t.media && !this.sentMedia.has(t.media)) { this.putMedia(t.media, t.data); this.sentMedia.add(t.media); }
    const { data, ...pub } = t;
    return pub;
  }

  newRound() {
    const s = this.state;
    s.round += 1;
    s.phase = 'write';
    s.assigned = Object.fromEntries(s.seats.map((id) => [id, this.pick()]));
    s.rerolled = {}; s.done = {}; s.memes = []; s.idx = 0; s.reveal = null; s.roundPts = {};
    this.subs = {};
    this.timer(WRITE_MS, () => this.startVoting());
  }

  startVoting() {
    const s = this.state;
    const entries = s.seats.filter((id) => this.subs[id]?.caps?.some((c) => c.t));
    this.order = shuffle(entries);
    s.memes = this.order.map((id) => ({ tpl: s.assigned[id], caps: this.subs[id].caps }));
    if (!s.memes.length) return this.endRound();
    s.phase = 'vote';
    s.idx = 0;
    this.beginMeme();
  }

  beginMeme() {
    const s = this.state;
    this.ratings = {};
    s.rated = 0;
    s.reveal = null;
    s.phase = 'vote';
    s.author = '';
    this.timer(RATE_MS, () => this.revealMeme());
  }

  /** Who made it, and how it did. */
  revealMeme() {
    const s = this.state;
    const by = this.order[s.idx];
    const vals = Object.values(this.ratings);
    const pts = vals.reduce((a, b) => a + b, 0);
    s.scores[by] = (s.scores[by] || 0) + pts;
    s.roundPts[by] = pts;
    s.reveal = { by, pts, avg: vals.length ? Math.round((pts / vals.length) * 10) / 10 : 0, n: vals.length };
    s.memes[s.idx].by = by;
    s.memes[s.idx].pts = pts;
    s.memes[s.idx].avg = s.reveal.avg;
    s.hall.push({ ...s.memes[s.idx], avg: s.reveal.avg, round: s.round });
    s.phase = 'reveal';
    this.timer(REVEAL_MS, () => {
      if (s.idx + 1 < s.memes.length) { s.idx += 1; this.beginMeme(); } else this.endRound();
    });
  }

  endRound() {
    const s = this.state;
    clearTimeout(this.t);
    s.deadline = 0;
    s.best = [...s.memes].filter((m) => m.by).sort((a, b) => b.pts - a.pts).slice(0, 1);
    s.hall = [...s.hall].sort((a, b) => b.avg - a.avg || b.pts - a.pts).slice(0, 3);
    s.phase = s.round >= s.rounds ? 'over' : 'scores';
  }

  processAction(type, p, meta) {
    const s = this.state;
    const me = meta.playerId;
    const boss = meta.isBoard || meta.isVip;
    if (type === 'game:next') { if (s.phase === 'scores' && boss) { this.newRound(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) this.onGameStart(); return; }
    if (type === 'game:reroll') {
      if (s.phase !== 'write' || s.rerolled[me] || s.done[me] || !s.seats.includes(me)) return;
      s.assigned[me] = this.pick();
      s.rerolled[me] = true;
    } else if (type === 'game:submit') {
      if (s.phase !== 'write' || !s.seats.includes(me)) return;
      const boxes = s.assigned[me].boxes;
      const caps = (Array.isArray(p.caps) ? p.caps : []).slice(0, boxes).map((c) => ({
        t: String(c?.t || '').slice(0, 90), x: Math.max(0, Math.min(100, Number(c?.x) || 50)), y: Math.max(0, Math.min(100, Number(c?.y) || 50)),
      }));
      if (!caps.some((c) => c.t.trim())) return;
      this.subs[me] = { caps };
      s.done[me] = true;
      if (s.seats.every((id) => s.done[id])) { this.startVoting(); }
    } else if (type === 'game:rate') {
      if (s.phase !== 'vote' || !s.seats.includes(me) || this.order[s.idx] === me) return;
      const v = Math.max(1, Math.min(5, Math.round(Number(p.stars) || 0)));
      if (p.idx !== s.idx) return;
      this.ratings[me] = v;
      s.rated = Object.keys(this.ratings).length;
      // Everyone who can rate has: show who made it.
      if (s.rated >= s.seats.length - 1) this.revealMeme();
    } else return;
    this.sync();
  }

  onPlayerLeave(id) {
    const s = this.state;
    const i = s.seats.indexOf(id);
    if (i < 0) return;
    s.seats.splice(i, 1);
    if (s.phase === 'write' && s.seats.length && s.seats.every((x) => s.done[x])) this.startVoting();
    this.sync();
  }

  destroy() { clearTimeout(this.t); }
}
