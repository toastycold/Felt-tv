// Felt Karts records: races, wins and cup trophies for each person, kept in Firebase so they follow
// you to any TV or phone. Karts unlock as your record grows.
import { KARTS } from './sim.js';

const cache = {};
const waiting = {};

/** The record's key: the family member's id, or a cleaned-up name for anyone else. */
export const saveKey = (person, name) => String(person || name || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);

/** Unlocks: which karts need what (the rest are open from the start). */
export const UNLOCKS = {
  3: { text: 'Finish a Grand Prix in the top 3', ok: (r) => Object.keys(r.cups || {}).length > 0 },
  5: { text: 'Win gold in any Grand Prix', ok: (r) => Object.values(r.cups || {}).some((v) => v === 1) },
  6: { text: 'Race 10 times', ok: (r) => (r.races || 0) >= 10 },
  7: { text: 'Win gold in a 150cc Grand Prix', ok: (r) => Object.entries(r.cups || {}).some(([k, v]) => v === 1 && k.endsWith('-150')) },
};
export const isUnlocked = (rec, i) => !UNLOCKS[i] || !!(rec && UNLOCKS[i].ok(rec));
export const unlockedKarts = (rec) => KARTS.map((_, i) => i).filter((i) => isUnlocked(rec, i));

/** The record if we already have it (null while it's loading); starts loading it otherwise. */
export function record(key, onLoad) {
  if (!key) return null;
  if (cache[key]) return cache[key];
  if (!waiting[key]) {
    waiting[key] = (async () => {
      try {
        const m = await import('../../js/firebase.js');
        await m.ensureUser();
        const snap = await m.get(m.ref(m.db, `kartsave/${key}`));
        cache[key] = snap.val() || {};
      } catch { cache[key] = {}; }
      dispatchEvent(new Event('kt-record'));
      return cache[key];
    })();
  }
  if (onLoad) waiting[key].then(onLoad);
  return null;
}

/**
 * Add a finished cup to each person's record. entries: [{ key, name, races, wins, podiums, cup, place, battleWin }]
 * (cup is like "2-150" for the Star Cup at 150cc, place 1-3 earns a trophy). Returns newly unlocked karts per key.
 */
export async function recordCup(entries) {
  const out = {};
  try {
    const m = await import('../../js/firebase.js');
    await m.ensureUser();
    for (const e of entries) {
      if (!e.key) continue;
      const snap = await m.get(m.ref(m.db, `kartsave/${e.key}`));
      const before = snap.val() || {};
      const rec = { ...before, cups: { ...(before.cups || {}) } };
      rec.name = String(e.name || '').slice(0, 16);
      rec.races = (rec.races || 0) + (e.races || 0);
      rec.wins = (rec.wins || 0) + (e.wins || 0);
      rec.podiums = (rec.podiums || 0) + (e.podiums || 0);
      rec.cupsPlayed = (rec.cupsPlayed || 0) + 1;
      if (e.battleWin) rec.battleWins = (rec.battleWins || 0) + 1;
      if (e.cup && e.place >= 1 && e.place <= 3) rec.cups[e.cup] = Math.min(rec.cups[e.cup] || 9, e.place);
      rec.at = Date.now();
      await m.set(m.ref(m.db, `kartsave/${e.key}`), rec);
      const was = unlockedKarts(before), now = unlockedKarts(rec);
      out[e.key] = now.filter((i) => !was.includes(i));
      cache[e.key] = rec;
    }
    dispatchEvent(new Event('kt-record'));
  } catch (err) { console.warn('[karts] could not save records', err); }
  return out;
}
