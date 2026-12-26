// The Game of Life (our version): the board, careers, houses and the events on the action spaces.
// Money is in thousands ($1k units).
// Space types: start, act (action), big (risky action), pay (payday), life (LIFE tile), baby, twins,
// tax, and stops (grad, marry, house, fork, retire) where you always stop.
export const STOPS = ['start', 'grad', 'marry', 'house', 'fork', 'retire'];
const CHUNKS = [
  { one: ['start'] },
  { split: [['act', 'life', 'act', 'act', 'life', 'act', 'grad'], ['pay', 'act', 'life', 'act']], names: ['College', 'Career'] },
  { one: ['pay', 'act', 'act', 'life', 'pay', 'act', 'act', 'tax', 'act', 'pay', 'act', 'marry'] },
  { one: ['baby', 'act', 'pay', 'life', 'act', 'twins', 'act', 'pay', 'act', 'house', 'fork'] },
  { split: [['baby', 'life', 'pay', 'act', 'baby', 'life', 'act', 'pay', 'life'], ['big', 'pay', 'big', 'big', 'pay', 'big', 'big']], names: ['Family path', 'Risky road'] },
  { one: ['act', 'pay', 'baby', 'act', 'life', 'act', 'pay', 'tax', 'act', 'life', 'act', 'pay', 'act', 'retire'] },
];
export const BAND_W = 14, BANDS = 4;
/** Nodes: { t, next: [ids], b (band), x (column 0..13), lane (-1 top, 0 middle, 1 bottom) } */
export const BOARD = (() => {
  const nodes = [];
  let x = 0, band = 0, tails = [];
  const place = (t, lane, col) => { const id = nodes.length; nodes.push({ t, next: [], b: band, x: col, lane }); return id; };
  const link = (from, to) => from.forEach((f) => nodes[f].next.push(to));
  for (const ch of CHUNKS) {
    if (ch.one) {
      for (const t of ch.one) {
        if (x >= BAND_W) { x = 0; band++; }
        const id = place(t, 0, x++);
        link(tails, id); tails = [id];
      }
    } else {
      const w = Math.max(ch.split[0].length, ch.split[1].length);
      if (x + w > BAND_W) { x = 0; band++; }
      const ends = [];
      ch.split.forEach((list, k) => {
        let prev = tails;
        list.forEach((t, i) => { const id = place(t, k ? 1 : -1, x + i); if (i === 0) nodes[id].branch = k; link(prev, id); prev = [id]; });
        ends.push(prev[0]);
      });
      x += w; tails = ends;
    }
  }
  return nodes;
})();
export const BRANCH_NAMES = { 0: ['College', 'Career'], [BOARD.findIndex((n) => n.t === 'fork')]: ['Family path', 'Risky road'] };
export const CAREERS = [
  { n: 'Mechanic', s: 50, e: '🔧' }, { n: 'Salesperson', s: 55, e: '💼' }, { n: 'Police officer', s: 60, e: '👮' },
  { n: 'Hair stylist', s: 45, e: '💇' }, { n: 'Chef', s: 55, e: '👨‍🍳' }, { n: 'Pro athlete', s: 70, e: '🏀' }, { n: 'Musician', s: 40, e: '🎸' },
];
export const COLLEGE_CAREERS = [
  { n: 'Doctor', s: 110, e: '🩺' }, { n: 'Lawyer', s: 100, e: '⚖️' }, { n: 'Engineer', s: 95, e: '🛠️' }, { n: 'Vet', s: 90, e: '🐶' },
  { n: 'Accountant', s: 80, e: '🧮' }, { n: 'Teacher', s: 65, e: '🍎' }, { n: 'Scientist', s: 90, e: '🔬' },
];
export const HOUSES = [
  { n: 'Starter home', c: 100, v: 130, e: '🏠' }, { n: 'Cozy cottage', c: 150, v: 190, e: '🏡' }, { n: 'Log cabin', c: 180, v: 220, e: '🛖' },
  { n: 'Family home', c: 250, v: 320, e: '🏘️' }, { n: 'Beach house', c: 350, v: 460, e: '🏖️' }, { n: 'Mansion', c: 500, v: 680, e: '🏰' },
];
export const LIFE_VALUES = [50, 50, 100, 100, 150, 200, 250];
export const EVENTS = {
  act: [
    ['Win a cooking contest!', 20], ['Your car breaks down.', -15], ['Find a rare comic book in the attic.', 30], ['Adopt a puppy. Vet bills!', -10],
    ['Win a radio trivia prize.', 10], ['Go on a cruise.', -25], ['Sell your old guitar.', 15], ['Speeding ticket.', -5], ['Get a tax refund.', 25],
    ['Take up golf.', -20], ['Write a hit song.', 40], ['Flood in the basement.', -30], ['Win the office fantasy league.', 15],
    ['Buy a big TV for game nights.', -15], ['Your blog goes viral.', 35], ['Family reunion trip.', -20], ['Bonus at work!', 'salary/2'],
    ['Each kid needs braces.', 'kids*-10'], ['Kids sell lemonade.', 'kids*5'], ['Hike the whole Appalachian Trail.', -10], ['Lottery scratch-off winner!', 50],
  ],
  big: [
    ['Invest in a startup. It takes off!', 150], ['A stock tip goes bad.', -100], ['Win a reality TV show!', 200], ['Your food truck flops.', -80],
    ['Strike oil in the backyard!', 180], ['Lose a bet in Las Vegas.', -120], ['Your app gets bought!', 160], ['Hurricane hits your town.', -90],
  ],
  tax: [['Tax day! Pay half a salary.', 'salary/-2']],
};
export const SPIN_MAX = 10;
