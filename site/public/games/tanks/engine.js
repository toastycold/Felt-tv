// Tanks. The battle itself runs on the TV (or your phone in story mode) so it never lags;
// this engine keeps score: missions, lives, battle wins, and whose turn it is to pick.
import { BaseGameEngine } from '../../js/engine-base.js';
import { CAMPAIGN, CAMPAIGN2, BATTLE } from './maps.js';
import { LOADOUTS, LOADOUT_ORDER } from './sim.js';

export const MISSIONS = CAMPAIGN.length;
// Story 1: 20 missions and the Iron Baron. Story 2 (The Minefields) unlocks on this device after beating story 1.
export const STORIES = { 1: { maps: CAMPAIGN, bonus: [5, 10, 15] }, 2: { maps: CAMPAIGN2, bonus: [5, 10] } };
export const storyMaps = (s) => (STORIES[s.story] || STORIES[1]).maps;
const UNLOCK_KEY = 'felt-tanks-story2';
const story2Unlocked = () => { try { return localStorage.getItem(UNLOCK_KEY) === '1'; } catch { return false; } };
const START_LIVES = 3;
const INTRO_MS = 3200, RESULT_MS = 3200;

export default class TanksEngine extends BaseGameEngine {
  onInit() {
    this.state = {
      phase: 'lobby',    // lobby | choose | pick (team story: everyone picks a tank style) | intro | play | result | over
      mode: 'battle', round: 0, map: 0, startAt: 0,
      mission: 1, lives: START_LIVES, kills: {}, score: 0, won: false,
      bestOf: 3, wins: {}, champ: '', matchOver: false,
      colors: {}, result: null, boards: {}, loadouts: {},
      story: 1, unlocked2: story2Unlocked(),
    };
  }

  onGameStart() {
    super.onGameStart();
    this.color();
    this.newMatch();
    this.sync();
  }

  onPlayerJoin() { this.color(); }

  /** Everyone keeps the same tank color all game, in join order. */
  color() {
    const s = this.state;
    const used = new Set(Object.values(s.colors));
    for (const p of this.players) {
      if (s.colors[p.id] !== undefined) continue;
      let i = 0;
      while (used.has(i)) i++;
      s.colors[p.id] = i; used.add(i);
    }
  }

  newMatch() {
    const s = this.state;
    clearTimeout(this.timer);
    Object.assign(s, { wins: {}, kills: {}, champ: '', matchOver: false, result: null, won: false, score: 0, loadouts: {}, justUnlocked: false });
    // One person (maybe with robot teammates on their phone): straight into story mode.
    // (Solo vs robots on a phone picks battle or story mode like a TV game would.)
    const vsRobots = typeof location !== 'undefined' && /[?&]mode=solo\b/.test(location.search);
    // A solo player picks which story (story 2 shows locked until story 1 is beaten).
    s.unlocked2 = s.unlocked2 || story2Unlocked();
    void vsRobots;
    s.phase = 'choose';
  }

  begin(mode, n, story = 1) {
    const s = this.state;
    s.mode = mode;
    if (mode === 'campaign') Object.assign(s, { story: story === 2 && s.unlocked2 ? 2 : 1, mission: 1, lives: START_LIVES, kills: {}, score: 0, won: false });
    else Object.assign(s, { bestOf: n || 3, wins: {}, kills: {} });
    s.mapOrder = shuffle(BATTLE.map((_, i) => i));
    s.loadouts = {};
    // Story missions start with a pick-your-tank screen (solo too, for now, so every style can be tried).
    if (mode === 'campaign') { s.phase = 'pick'; return; }
    this.next();
  }

  /** Anyone who didn't pick (robots too) gets one of the styles nobody took. */
  fillLoadouts() {
    const s = this.state;
    if (s.mode !== 'campaign') return;
    const taken = new Set(Object.values(s.loadouts));
    for (const p of this.players) {
      if (s.loadouts[p.id]) continue;
      const k = LOADOUT_ORDER.find((x) => !taken.has(x)) || 'classic';
      s.loadouts[p.id] = k; taken.add(k);
    }
  }

  /** The next battle: a mission, or another round on a fresh battle map. */
  next() {
    const s = this.state;
    s.round += 1;
    s.map = s.mode === 'campaign' ? s.mission - 1 : s.mapOrder[(s.round - 1) % s.mapOrder.length];
    s.fighters = this.players.map((p) => p.id);   // who's in this battle (late joiners wait for the next)
    this.fillLoadouts();
    s.phase = 'intro';
    s.startAt = Date.now() + INTRO_MS;
    s.result = null;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { if (s.phase === 'intro') { s.phase = 'play'; this.sync(); } }, INTRO_MS);
  }

  soloRun() { return this.players.length <= 1 || this.players.every((p, i) => i === 0 || p.bot); }

  need() { return Math.floor(this.state.bestOf / 2) + 1; }

  result(r) {
    const s = this.state;
    for (const [id, k] of Object.entries(r.kills || {})) s.kills[id] = (s.kills[id] || 0) + Math.max(0, Math.min(20, k | 0));
    let after = 'next';
    if (s.mode === 'campaign') {
      if (r.cleared) {
        s.score += 1000 + 100 * Object.values(r.kills || {}).reduce((a, b) => a + (b | 0), 0);
        const st = STORIES[s.story] || STORIES[1];
        s.result = { cleared: true, mission: s.mission, bonus: st.bonus.includes(s.mission) };
        if (s.result.bonus) s.lives += 1;
        if (s.mission >= st.maps.length) {
          s.won = true; after = 'over';
          if (s.story === 1 && !s.unlocked2) { s.unlocked2 = true; s.justUnlocked = true; try { localStorage.setItem(UNLOCK_KEY, '1'); } catch { /* private mode */ } }
        }
        else s.mission += 1;
      } else {
        s.lives -= 1;
        s.result = { cleared: false, mission: s.mission };
        if (s.lives <= 0) after = 'over';
      }
      const total = Object.values(s.kills).reduce((a, b) => a + b, 0);
      // Story mode high scores (Felt's arcade table reads boards.me).
      s.boards = Object.fromEntries(this.players.map((p) => [p.id, { score: s.score, lines: total, level: s.won ? storyMaps(s).length : s.mission }]));
    } else {
      const w = this.players.some((p) => p.id === r.winner) ? r.winner : '';
      if (w) s.wins[w] = (s.wins[w] || 0) + 1;
      s.result = { winner: w };
      if (w && s.wins[w] >= this.need()) { s.matchOver = true; s.champ = w; after = 'over'; }
    }
    s.phase = after === 'over' ? 'over' : 'result';
    clearTimeout(this.timer);
    if (after !== 'over') this.timer = setTimeout(() => { if (s.phase === 'result') { this.next(); this.sync(); } }, RESULT_MS);
  }

  processAction(type, p, meta) {
    const s = this.state;
    // The arena reports results: the TV, or your own phone when it's just you (story mode on a phone).
    const arena = meta.isBoard || (meta.playerId === 'me' && this.soloRun());
    switch (type) {
      case 'game:mode': {
        if (s.phase !== 'choose' || !(meta.isBoard || meta.isVip)) return;
        if (p.mode === 'campaign') this.begin('campaign', 0, p.story === 2 ? 2 : 1);
        else if (p.mode === 'battle' && this.players.length >= 2) this.begin('battle', [3, 5, 7].includes(p.n) ? p.n : 3);
        else return;
        break;
      }
      case 'game:loadout': {   // pick a tank style (nobody else may have it)
        if (s.phase !== 'pick' || !LOADOUTS[p.kind] || !this.players.some((x) => x.id === meta.playerId)) return;
        if (Object.entries(s.loadouts).some(([id, k]) => k === p.kind && id !== meta.playerId)) return;
        s.loadouts[meta.playerId] = p.kind;
        break;
      }
      case 'game:rollout':   // everyone's picked (or the host is done waiting): first mission
        if (s.phase !== 'pick' || !(meta.isBoard || meta.isVip)) return;
        this.next();
        break;
      case 'game:result':
        if (!arena || s.phase !== 'play' || p.round !== s.round) return;
        this.result(p);
        break;
      case 'game:unlock2':   // "I already beat story 1" (before story 2 existed)
        if (s.phase !== 'choose' || !(meta.isBoard || meta.isVip || this.soloRun())) return;
        s.unlocked2 = true;
        try { localStorage.setItem(UNLOCK_KEY, '1'); } catch { /* private mode */ }
        break;
      case 'game:again':
        if (s.phase !== 'over' || !(meta.isBoard || meta.isVip)) return;
        this.newMatch();
        break;
      default:
        return;
    }
    this.sync();
  }

  onPlayerLeave(id) {
    const s = this.state;
    if (s.phase === 'choose' && this.players.length <= 1) { this.newMatch(); this.sync(); }
    void id;
  }

  destroy() { clearTimeout(this.timer); }
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
