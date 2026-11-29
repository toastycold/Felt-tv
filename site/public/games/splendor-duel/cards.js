// Splendor Duel's pieces: 67 jewel cards, 4 royal cards and the 25 board tokens.
// Card list checked against two independent copies of the official set.
export const COLORS = ['white', 'blue', 'green', 'red', 'black'];
export const PEARL = 'pearl', GOLD = 'gold';
export const TOKENS = [...COLORS, PEARL, GOLD];

// The board is 5×5. Tokens go on starting in the middle and spiralling out.
export const SIZE = 5;
export const SPIRAL = [12, 7, 8, 13, 18, 17, 16, 11, 6, 1, 2, 3, 4, 9, 14, 19, 24, 23, 22, 21, 20, 15, 10, 5, 0];

/** 4 of each gem, 2 pearls, 3 gold. */
export const bagContents = () => [...COLORS.flatMap((c) => [c, c, c, c]), PEARL, PEARL, GOLD, GOLD, GOLD];

// [tier, color, bonus count, points, crowns, ability, cost]
// color 'joker' = takes the color of one of your cards; 'none' = points only, no bonus.
// ability: again (take another turn), same (take a token of this card's color from the board),
//          scroll (take a privilege), steal (take a token from your opponent)
const RAW = [
  [1, 'black', 1, 0, 0, '', {"white":1,"blue":1,"green":1,"red":1}],
  [1, 'black', 1, 0, 0, 'again', {"white":2,"blue":2,"pearl":1}],
  [1, 'black', 1, 0, 0, 'same', {"green":2,"red":2}],
  [1, 'black', 1, 1, 0, '', {"blue":2,"green":3}],
  [1, 'black', 1, 0, 1, '', {"white":3}],
  [1, 'red', 1, 0, 0, '', {"white":1,"blue":1,"green":1,"black":1}],
  [1, 'red', 1, 0, 0, 'again', {"white":2,"black":2,"pearl":1}],
  [1, 'red', 1, 0, 0, 'same', {"blue":2,"green":2}],
  [1, 'red', 1, 1, 0, '', {"white":2,"blue":3}],
  [1, 'red', 1, 0, 1, '', {"black":3}],
  [1, 'green', 1, 0, 0, '', {"white":1,"blue":1,"red":1,"black":1}],
  [1, 'green', 1, 0, 0, 'again', {"red":2,"black":2,"pearl":1}],
  [1, 'green', 1, 0, 0, 'same', {"white":2,"blue":2}],
  [1, 'green', 1, 1, 0, '', {"white":3,"black":2}],
  [1, 'green', 1, 0, 1, '', {"red":3}],
  [1, 'blue', 1, 0, 0, '', {"white":1,"green":1,"red":1,"black":1}],
  [1, 'blue', 1, 0, 0, 'again', {"green":2,"red":2,"pearl":1}],
  [1, 'blue', 1, 0, 0, 'same', {"white":2,"black":2}],
  [1, 'blue', 1, 1, 0, '', {"red":2,"black":3}],
  [1, 'blue', 1, 0, 1, '', {"green":3}],
  [1, 'white', 1, 0, 0, '', {"blue":1,"green":1,"red":1,"black":1}],
  [1, 'white', 1, 0, 0, 'again', {"blue":2,"green":2,"pearl":1}],
  [1, 'white', 1, 0, 0, 'same', {"red":2,"black":2}],
  [1, 'white', 1, 1, 0, '', {"green":2,"red":3}],
  [1, 'white', 1, 0, 1, '', {"blue":3}],
  [1, 'none', 0, 3, 0, '', {"red":4,"pearl":1}],
  [1, 'joker', 1, 1, 0, '', {"black":4,"pearl":1}],
  [1, 'joker', 1, 0, 1, '', {"white":4,"pearl":1}],
  [1, 'joker', 1, 1, 0, '', {"white":2,"green":2,"black":1,"pearl":1}],
  [1, 'joker', 1, 1, 0, '', {"blue":2,"red":2,"black":1,"pearl":1}],
  [2, 'black', 1, 1, 0, 'steal', {"white":4,"green":3}],
  [2, 'black', 2, 1, 0, '', {"white":5,"blue":2}],
  [2, 'black', 1, 2, 1, '', {"blue":2,"green":2,"red":2,"pearl":1}],
  [2, 'black', 1, 2, 0, 'scroll', {"red":2,"black":4,"pearl":1}],
  [2, 'red', 1, 1, 0, 'steal', {"blue":3,"black":4}],
  [2, 'red', 2, 1, 0, '', {"white":2,"black":5}],
  [2, 'red', 1, 2, 1, '', {"white":2,"blue":2,"green":2,"pearl":1}],
  [2, 'red', 1, 2, 0, 'scroll', {"green":2,"red":4,"pearl":1}],
  [2, 'green', 1, 1, 0, 'steal', {"white":3,"red":4}],
  [2, 'green', 2, 1, 0, '', {"red":5,"black":2}],
  [2, 'green', 1, 2, 1, '', {"white":2,"blue":2,"black":2,"pearl":1}],
  [2, 'green', 1, 2, 0, 'scroll', {"blue":2,"green":4,"pearl":1}],
  [2, 'blue', 1, 1, 0, 'steal', {"green":4,"black":3}],
  [2, 'blue', 2, 1, 0, '', {"green":5,"red":2}],
  [2, 'blue', 1, 2, 1, '', {"white":2,"red":2,"black":2,"pearl":1}],
  [2, 'blue', 1, 2, 0, 'scroll', {"white":2,"blue":4,"pearl":1}],
  [2, 'white', 1, 1, 0, 'steal', {"blue":4,"red":3}],
  [2, 'white', 2, 1, 0, '', {"blue":5,"green":2}],
  [2, 'white', 1, 2, 1, '', {"green":2,"red":2,"black":2,"pearl":1}],
  [2, 'white', 1, 2, 0, 'scroll', {"white":4,"black":2,"pearl":1}],
  [2, 'none', 0, 5, 0, '', {"blue":6,"pearl":1}],
  [2, 'joker', 1, 2, 0, '', {"green":6,"pearl":1}],
  [2, 'joker', 1, 0, 2, '', {"green":6,"pearl":1}],
  [2, 'joker', 1, 0, 2, '', {"blue":6,"pearl":1}],
  [3, 'black', 1, 3, 2, '', {"white":3,"green":5,"red":3,"pearl":1}],
  [3, 'black', 1, 4, 0, '', {"white":2,"red":2,"black":6}],
  [3, 'red', 1, 3, 2, '', {"blue":5,"green":3,"black":3,"pearl":1}],
  [3, 'red', 1, 4, 0, '', {"green":2,"red":6,"black":2}],
  [3, 'green', 1, 3, 2, '', {"white":5,"blue":3,"red":3,"pearl":1}],
  [3, 'green', 1, 4, 0, '', {"blue":2,"green":6,"red":2}],
  [3, 'blue', 1, 3, 2, '', {"white":3,"green":3,"black":5,"pearl":1}],
  [3, 'blue', 1, 4, 0, '', {"white":2,"blue":6,"green":2}],
  [3, 'white', 1, 3, 2, '', {"blue":3,"red":5,"black":3,"pearl":1}],
  [3, 'white', 1, 4, 0, '', {"white":6,"blue":2,"black":2}],
  [3, 'none', 0, 6, 0, '', {"white":8}],
  [3, 'joker', 1, 0, 3, '', {"black":8}],
  [3, 'joker', 1, 3, 0, 'again', {"red":8}],];

export function allCards() {
  return RAW.map(([tier, color, bonus, points, crowns, ability, cost], i) => ({
    id: `d${i}`, tier, color, bonus, points, crowns, ability, cost,
  }));
}

export const ROYALS = [
  { id: 'r0', points: 2, ability: 'steal' },
  { id: 'r1', points: 2, ability: 'scroll' },
  { id: 'r2', points: 2, ability: 'again' },
  { id: 'r3', points: 3, ability: '' },
];

export const ABILITY_TEXT = {
  again: 'Take another turn',
  same: 'Take a matching token from the board',
  scroll: 'Take a privilege',
  steal: 'Take a token from your opponent',
};
