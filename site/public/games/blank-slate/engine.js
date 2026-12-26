// Blank Slate. Everyone secretly finishes the cue card with one word. Match exactly one other
// player: 3 points each. Match more than one: 1 point each. Nobody matches: 0. First to the target wins.
import { BaseGameEngine } from '../../js/engine-base.js';
import { shuffle } from '../../js/ui.js';
import { CARDS } from './cards.js';

export const norm = (w) => { let x = String(w || '').toLowerCase().replace(/[^a-z]/g, ''); if (x.length > 3 && x.endsWith('s') && !x.endsWith('ss')) x = x.slice(0, -1); return x; };
export default class BlankSlateEngine extends BaseGameEngine {
  onInit() {
    this.state = { phase: 'lobby', seats: [], target: 25, round: 0, card: null, done: {}, reveal: null, scores: {}, moveN: 0, winner: [] };
  }
  onGameStart() {
    super.onGameStart();
    const s = this.state;
    s.seats = this.players.map((p) => p.id).slice(0, 10);
    this.secret.deck = shuffle(CARDS.map((_, i) => i));
    Object.assign(s, { phase: 'setup', round: 0, reveal: null, winner: [], scores: Object.fromEntries(s.seats.map((id) => [id, 0])) });
    this.sync();
  }
  onPlayerJoin(id) {
    const s = this.state;
    if (s.phase !== 'lobby' && s.seats && !s.seats.includes(id)) { s.seats.push(id); s.scores[id] = 0; this.sync(); }
  }
  newCard() {
    const s = this.state;
    if (!this.secret.deck.length) this.secret.deck = shuffle(CARDS.map((_, i) => i));
    s.card = CARDS[this.secret.deck.pop()];
    this.secret.answers = {};
    Object.assign(s, { phase: 'write', round: s.round + 1, done: {}, reveal: null });
    s.moveN += 1;
  }
  doReveal() {
    const s = this.state, ans = this.secret.answers;
    const groups = {};
    for (const id of s.seats) { const w = norm(ans[id]); if (w) (groups[w] ||= []).push(id); }
    const pts = {};
    for (const id of s.seats) {
      const g = groups[norm(ans[id])];
      pts[id] = !g ? 0 : g.length === 2 ? 3 : g.length > 2 ? 1 : 0;
      s.scores[id] += pts[id];
    }
    const list = Object.values(groups).map((ids) => ({ word: String(ans[ids[0]]).trim(), ids })).sort((a, b) => b.ids.length - a.ids.length);
    const blank = s.seats.filter((id) => !norm(ans[id]));
    s.reveal = { groups: list, pts, blank };
    s.moveN += 1;
    const top = Math.max(...s.seats.map((id) => s.scores[id]));
    if (top >= s.target) { s.winner = s.seats.filter((id) => s.scores[id] === top); s.phase = 'over'; }
    else s.phase = 'reveal';
  }
  processAction(type, p, meta) {
    const s = this.state, me = meta.playerId, boss = meta.isBoard || meta.isVip;
    if (type === 'game:set') { if (s.phase === 'setup' && boss && [15, 25, 35].includes(p.target)) { s.target = p.target; this.sync(); } return; }
    if (type === 'game:begin') { if (s.phase === 'setup' && boss) { this.newCard(); this.sync(); } return; }
    if (type === 'game:next-round') { if (s.phase === 'reveal' && boss) { this.newCard(); this.sync(); } return; }
    if (type === 'game:play-again') { if (s.phase === 'over' && boss) this.onGameStart(); return; }
    if (type === 'game:new-card') { if (s.phase === 'write' && boss) { s.round -= 1; this.newCard(); this.sync(); } return; }
    if (type === 'game:reveal-now') { if (s.phase === 'write' && boss && Object.keys(s.done).length >= 2) { this.doReveal(); this.sync(); } return; }
    if (type === 'game:answer' && s.phase === 'write' && s.seats.includes(me)) {
      const w = String(p.word || '').trim().slice(0, 24);
      if (!norm(w)) return;
      this.secret.answers[me] = w;
      this.setPrivate(me, { mine: w });
      s.done[me] = true;
      if (s.seats.every((id) => s.done[id])) this.doReveal();
      this.sync();
    }
  }
  onPlayerLeave(id) {
    const s = this.state, i = s.seats.indexOf(id);
    if (i < 0 || s.phase === 'lobby') return;
    s.seats.splice(i, 1);
    if (s.phase === 'write' && s.seats.length && s.seats.every((x) => s.done[x])) this.doReveal();
    this.sync();
  }
}
