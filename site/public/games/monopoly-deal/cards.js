// Monopoly Deal's 106 cards.
export const COLORS = {
  brown:     { name: 'Brown',      fill: '#8a5a3b', text: '#fff', rent: [1, 2] },
  lightblue: { name: 'Light blue', fill: '#9fd4f0', text: '#1b2b36', rent: [1, 2, 3] },
  pink:      { name: 'Pink',       fill: '#d9529c', text: '#fff', rent: [1, 2, 4] },
  orange:    { name: 'Orange',     fill: '#f08a24', text: '#fff', rent: [1, 3, 5] },
  red:       { name: 'Red',        fill: '#d8342c', text: '#fff', rent: [2, 3, 6] },
  yellow:    { name: 'Yellow',     fill: '#f3d23a', text: '#2b2410', rent: [2, 4, 6] },
  green:     { name: 'Green',      fill: '#2f9a4e', text: '#fff', rent: [2, 4, 7] },
  darkblue:  { name: 'Dark blue',  fill: '#22489c', text: '#fff', rent: [3, 8] },
  railroad:  { name: 'Railroad',   fill: '#2b2b2b', text: '#fff', rent: [1, 2, 3, 4] },
  utility:   { name: 'Utility',    fill: '#b9d99a', text: '#1d2b12', rent: [1, 2] },
};
export const COLOR_KEYS = Object.keys(COLORS);
/** How many cards make a full set. */
export const setSize = (color) => COLORS[color].rent.length;
export const NO_BUILDINGS = new Set(['railroad', 'utility']);

export const ACTIONS = {
  dealbreaker: { name: 'Deal Breaker', value: 5, count: 2, text: 'Steal a complete set from any player (houses and hotels too).' },
  justsayno:   { name: 'Just Say No', value: 4, count: 3, text: 'Cancel an action played against you. Use it any time.' },
  slydeal:     { name: 'Sly Deal', value: 3, count: 3, text: 'Steal one property that isn\'t part of a full set.' },
  forcedeal:   { name: 'Forced Deal', value: 3, count: 3, text: 'Swap one of your properties for one of theirs (not from full sets).' },
  debt:        { name: 'Debt Collector', value: 3, count: 3, text: 'One player pays you $5M.' },
  birthday:    { name: "It's My Birthday", value: 2, count: 3, text: 'Every player pays you $2M.' },
  passgo:      { name: 'Pass Go', value: 1, count: 10, text: 'Draw 2 cards.' },
  house:       { name: 'House', value: 3, count: 3, text: 'Add to a full set: +$3M rent. Not on railroads or utilities.' },
  hotel:       { name: 'Hotel', value: 4, count: 2, text: 'Add to a full set that has a house: +$4M rent.' },
  double:      { name: 'Double the Rent', value: 1, count: 2, text: 'Play with a rent card to double it. Counts as a play.' },
};

const PROPS = { brown: [1, 2], darkblue: [4, 2], green: [4, 3], lightblue: [1, 3], orange: [2, 3], pink: [2, 3], railroad: [2, 4], red: [3, 3], utility: [2, 2], yellow: [3, 3] };
const STREETS = {
  brown: ['Mediterranean Ave', 'Baltic Ave'], darkblue: ['Park Place', 'Boardwalk'], green: ['Pacific Ave', 'North Carolina Ave', 'Pennsylvania Ave'],
  lightblue: ['Oriental Ave', 'Vermont Ave', 'Connecticut Ave'], orange: ['St. James Place', 'Tennessee Ave', 'New York Ave'],
  pink: ['St. Charles Place', 'States Ave', 'Virginia Ave'], railroad: ['Reading Railroad', 'Pennsylvania Railroad', 'B. & O. Railroad', 'Short Line'],
  red: ['Kentucky Ave', 'Indiana Ave', 'Illinois Ave'], utility: ['Electric Company', 'Water Works'], yellow: ['Atlantic Ave', 'Ventnor Ave', 'Marvin Gardens'],
};
const WILDS = [['darkblue', 'green', 4], ['green', 'railroad', 4], ['utility', 'railroad', 2], ['lightblue', 'railroad', 4], ['lightblue', 'brown', 1],
  ['pink', 'orange', 2], ['pink', 'orange', 2], ['red', 'yellow', 3], ['red', 'yellow', 3]];
const RENTS = [['darkblue', 'green'], ['red', 'yellow'], ['pink', 'orange'], ['lightblue', 'brown'], ['railroad', 'utility']];
const MONEY = [[1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1]];

/** Card shapes:
 *  { type: 'money', value }
 *  { type: 'property', color, value, name }
 *  { type: 'wild', colors: [a, b] | 'any', color (current), value }
 *  { type: 'rent', colors: [a, b] | 'any', value }
 *  { type: 'action', action, value } */
export function buildDeck() {
  const deck = [];
  let n = 0;
  const add = (c) => deck.push({ id: `m${n++}`, ...c });
  for (const [v, k] of MONEY) for (let i = 0; i < k; i++) add({ type: 'money', value: v });
  for (const [color, [value, k]] of Object.entries(PROPS)) for (let i = 0; i < k; i++) add({ type: 'property', color, value, name: STREETS[color][i] });
  for (const [a, b, value] of WILDS) add({ type: 'wild', colors: [a, b], color: a, value });
  for (let i = 0; i < 2; i++) add({ type: 'wild', colors: 'any', color: '', value: 0 });
  for (const [a, b] of RENTS) for (let i = 0; i < 2; i++) add({ type: 'rent', colors: [a, b], value: 1 });
  for (let i = 0; i < 3; i++) add({ type: 'rent', colors: 'any', value: 3 });
  for (const [action, a] of Object.entries(ACTIONS)) for (let i = 0; i < a.count; i++) add({ type: 'action', action, value: a.value });
  return deck;
}

/** Display name of any card. */
export function cardName(c) {
  if (c.type === 'money') return `$${c.value}M`;
  if (c.type === 'property') return c.name;
  if (c.type === 'wild') return c.colors === 'any' ? 'Property wild (any color)' : `${COLORS[c.colors[0]].name} / ${COLORS[c.colors[1]].name} wild`;
  if (c.type === 'rent') return c.colors === 'any' ? 'Rent (any color)' : `Rent: ${COLORS[c.colors[0]].name} / ${COLORS[c.colors[1]].name}`;
  return ACTIONS[c.action].name;
}
