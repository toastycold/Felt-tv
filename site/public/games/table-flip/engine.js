// Table Flip. The fight runs on the TV (or a phone, in solo and nearby play) so it never lags.
// This engine runs everything around it: the menu, picking fighters, voting on a map, and scores.
import { BaseGameEngine } from '../../js/engine-base.js';
import { ORDER } from './fighters.js';
import { STAGES } from './stages.js';

export const MODES = {
  versus: { name: 'Free-for-all', icon: '⚔️', text: 'Everyone against everyone. Last one on the table wins.' },
  teams: { name: 'Teams', icon: '🤝', text: 'Red against blue. You can’t hurt your own side.' },
  gauntlet: { name: 'The Gauntlet', icon: '🏰', text: 'Work together through six fights, ending with a giant.' },
  training: { name: 'Practice', icon: '🎯', text: 'Try every move on somebody who won’t hit back.' },
};
// Each rung: robots, how good they are, and whether they’re oversized. More players, more robots.
export const LADDER = [
  { n: 1, lv: 'easy', name: 'Warm-up' }, { n: 1, lv: 'medium', name: 'A fair fight' }, { n: 2, lv: 'easy', name: 'Two at once' },
  { n: 1, lv: 'hard', name: 'The expert' }, { n: 3, lv: 'medium', name: 'The whole gang' }, { n: 1, lv: 'hard', giant: true, name: 'The big one' },
];
const NAMES = ['Bolt', 'Sprocket', 'Pixel', 'Gizmo', 'Rusty', 'Tinker', 'Widget', 'Cog'];
export const MAX = 8;
const INTRO_MS = 3400, OPTS = { lives: [1, 2, 3, 4, 5], time: [0, 120, 180, 300], level: ['easy', 'medium', 'hard'] };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export default class TableFlipEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', mode: 'versus', rules: { lives: 3, time: 0, hazards: true, items: true, cpus: 0, level: 'medium' }, picks: {}, team: {}, votes: {}, auto: {}, fighters: [], stage: 'cardtable', round: 0, startAt: 0, wins: {}, result: null, rung: 0, tries: 3, paused: false };
  }
  onGameStart() { super.onGameStart(); this.menu(); this.sync(); }
  onPlayerJoin(id) { this.seat(id); }
  onPlayerLeave(id) {
    const s = this.state; delete s.picks[id]; delete s.votes[id]; delete s.team[id]; delete s.auto[id];
    if (s.phase === 'fighters') this.checkReady(); else if (s.phase === 'map') this.checkVotes();
    this.sync();
  }
  get people() { return this.players.slice(0, MAX); }
  seat(id) {
    const s = this.state; if (s.picks[id]) return;
    const used = Object.values(s.picks).map((p) => p.char), free = ORDER.filter((c) => !used.includes(c));
    s.picks[id] = { char: pick(free.length ? free : ORDER), pal: 0, ready: false };
    s.team[id] = Object.values(s.team).filter((t) => t === 0).length > Object.values(s.team).filter((t) => t === 1).length ? 1 : 0;
  }
  menu() {
    const s = this.state; clearTimeout(this.timer);
    Object.assign(s, { phase: 'menu', paused: false, result: null, rung: 0, tries: 3, wins: {} });
    if (this.people.length <= 1 && s.rules.cpus < 1) s.rules.cpus = 1;
  }
  toFighters() { const s = this.state; clearTimeout(this.timer); for (const p of this.people) { this.seat(p.id); s.picks[p.id].ready = !!s.auto[p.id]; } s.votes = {}; s.phase = 'fighters'; s.paused = false; }
  toMap() { const s = this.state; clearTimeout(this.timer); s.votes = {}; s.phase = 'map'; s.paused = false; for (const id of Object.keys(s.auto)) if (this.people.some((p) => p.id === id)) s.votes[id] = pick(STAGES).id; }

  /** Two people on the same fighter get different colors. */
  pal(char, want, me) { const taken = Object.entries(this.state.picks).filter(([id, p]) => id !== me && p.char === char).map(([, p]) => p.pal); for (let i = 0; i < 4; i++) { const v = (want + i) % 4; if (!taken.includes(v)) return v; } return want; }
  checkReady() {
    const s = this.state, all = this.people.length && this.people.every((p) => s.picks[p.id]?.ready);
    clearTimeout(this.timer);
    if (all) this.timer = setTimeout(() => { if (s.phase === 'fighters') { if (s.mode === 'gauntlet') { s.stage = pick(STAGES).id; this.start(); } else this.toMap(); this.sync(); } }, 900);
  }
  checkVotes() {
    const s = this.state, v = this.people.map((p) => s.votes[p.id]);
    if (!v.length || v.some((x) => !x)) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'map') { const c = pick(v); s.stage = c === 'random' ? pick(STAGES).id : c; this.start(); this.sync(); } }, 700);
  }
  start() {
    const s = this.state, co = s.mode === 'gauntlet', rung = LADDER[s.rung], people = this.people;
    s.fighters = people.map((p) => { const k = s.picks[p.id] || { char: pick(ORDER), pal: 0 }; return { id: p.id, name: p.name, person: p.person || '', char: k.char, pal: k.pal, team: co ? 0 : s.mode === 'teams' ? s.team[p.id] ?? 0 : -1, cpu: s.auto[p.id] || '' }; });
    let n = co ? rung.n + (rung.giant ? 0 : people.length - 1) : s.mode === 'training' ? 1 : s.rules.cpus;
    if (s.mode === 'versus' || s.mode === 'teams') n = Math.max(n, 2 - people.length);
    n = Math.max(0, Math.min(MAX - people.length, n));
    const used = s.fighters.map((f) => f.char);
    for (let i = 0; i < n; i++) {
      const free = ORDER.filter((c) => !used.includes(c)), char = pick(free.length ? free : ORDER); used.push(char);
      const reds = s.fighters.filter((f) => f.team === 0).length, blues = s.fighters.filter((f) => f.team === 1).length;
      s.fighters.push({ id: `cpu${i + 1}`, name: s.mode === 'training' ? 'Dummy' : rung?.giant && co ? 'Big ' + NAMES[i] : NAMES[i], person: '', char, pal: 1 + (i % 3), team: co ? 1 : s.mode === 'teams' ? (reds > blues ? 1 : 0) : -1, cpu: co ? rung.lv : s.rules.level, dummy: s.mode === 'training', giant: !!(co && rung.giant) });
    }
    // Teams where everybody picked the same side: move the last one over.
    if (s.mode === 'teams') for (const t of [0, 1]) if (s.fighters.length > 1 && !s.fighters.some((f) => f.team === t)) s.fighters[s.fighters.length - 1].team = t;
    s.round += 1; s.result = null; s.paused = false; s.phase = 'intro'; s.startAt = Date.now() + INTRO_MS;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'intro') { s.phase = 'play'; this.sync(); } }, INTRO_MS);
  }
  finish(r) {
    const s = this.state, w = s.fighters.find((f) => f.id === r.winner);
    s.result = { winner: w?.id || '', team: Number.isInteger(r.team) ? r.team : -1, order: (r.order || []).filter((id) => s.fighters.some((f) => f.id === id)), stats: r.stats || {} };
    if (s.mode === 'gauntlet') {
      if (s.result.team === 0) { s.result.cleared = true; if (s.rung >= LADDER.length - 1) s.result.beat = true; else s.rung += 1; } else { s.tries -= 1; s.result.cleared = false; }
      s.result.end = !!s.result.beat || s.tries <= 0;
    } else if (s.result.team >= 0) { for (const f of s.fighters) if (f.team === s.result.team) s.wins[f.id] = (s.wins[f.id] || 0) + 1; } else if (w) s.wins[w.id] = (s.wins[w.id] || 0) + 1;
    s.phase = 'over';
  }
  processAction(type, p, meta) {
    const s = this.state, id = meta.playerId, boss = meta.isBoard || meta.isVip;
    switch (type) {
      case 'game:mode': if (s.phase !== 'menu' || !boss || !MODES[p.mode]) return; s.mode = p.mode; break;
      case 'game:rule': {
        if (s.phase !== 'menu' || !boss) return; const r = s.rules;
        if (p.k === 'cpus') r.cpus = Math.max(this.people.length <= 1 ? 1 : 0, Math.min(MAX - this.people.length, Number(p.v) || 0));
        else if (p.k === 'hazards' || p.k === 'items') r[p.k] = !!p.v; else if (OPTS[p.k]?.includes(p.v)) r[p.k] = p.v; else return;
        break;
      }
      case 'game:go': if (s.phase !== 'menu' || !boss) return; this.toFighters(); this.checkReady(); break;
      case 'game:pick': {
        if (s.phase !== 'fighters' || !s.picks[id] || s.picks[id].ready) return; const k = s.picks[id];
        if (ORDER.includes(p.char)) k.char = p.char; k.pal = this.pal(k.char, Math.max(0, Math.min(3, Number(p.pal) || 0)), id); break;
      }
      case 'game:ready': if (s.phase !== 'fighters' || !s.picks[id]) return; s.picks[id].ready = !!p.on; this.checkReady(); break;
      case 'game:team': if (s.phase !== 'fighters' || s.mode !== 'teams' || !(id in s.team)) return; s.team[id] = p.t === 1 ? 1 : 0; break;
      case 'game:vote': if (s.phase !== 'map' || !this.people.some((x) => x.id === id) || !(p.stage === 'random' || STAGES.some((x) => x.id === p.stage))) return; s.votes[id] = p.stage; this.checkVotes(); break;
      case 'game:skipmap': if (s.phase !== 'map' || !boss) return; { const v = Object.values(s.votes).filter((x) => x !== 'random'); s.stage = v.length ? pick(v) : pick(STAGES).id; } this.start(); break;
      case 'game:result': if (s.phase !== 'play' || p.round !== s.round || !(meta.isBoard || id === 'me')) return; this.finish(p); break;
      case 'game:pause': if (s.phase !== 'play' || !boss) return; s.paused = !s.paused; break;
      case 'game:next': // after a fight: same fighters again, new fighters, or back to the menu
        if (!boss || !(s.phase === 'over' || s.phase === 'play' && (s.paused || s.mode === 'training') || s.phase === 'fighters' || s.phase === 'map')) return;
        if (p.to === 'menu') this.menu(); else if (p.to === 'fighters') { if (s.result?.end) Object.assign(s, { rung: 0, tries: 3 }); this.toFighters(); this.checkReady(); }
        else if (s.phase !== 'over') return; else if (s.mode === 'gauntlet') { if (s.result?.end) Object.assign(s, { rung: 0, tries: 3 }); s.stage = pick(STAGES).id; this.start(); } else { this.toMap(); this.checkVotes(); }
        break;
      case 'game:bot': if (!OPTS.level.includes(p.level)) return; this.seat(id); s.auto[id] = p.level; if (s.phase === 'fighters' && !s.picks[id].ready) { s.picks[id].ready = true; this.checkReady(); } if (s.phase === 'map' && !s.votes[id]) { s.votes[id] = pick(STAGES).id; this.checkVotes(); } break;
      default: return;
    }
    this.sync();
  }
  onResume() { const s = this.state; if (['intro', 'play'].includes(s.phase)) this.start(); else if (s.phase === 'fighters') this.checkReady(); else if (s.phase === 'map') this.checkVotes(); this.sync(); }
  destroy() { clearTimeout(this.timer); }
}
