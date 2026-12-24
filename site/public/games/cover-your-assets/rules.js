// Cover Your Assets: pair up assets, stack them, and steal the top pair off other stacks.
export const TYPES = {
  home: { name: 'Home', value: 20000, count: 8, icon: '🏠', color: '#c0583a' },
  jewels: { name: 'Jewels', value: 15000, count: 10, icon: '💎', color: '#3d8fc4' },
  auto: { name: 'Classic Auto', value: 15000, count: 10, icon: '🚗', color: '#b8322e' },
  stocks: { name: 'Stocks', value: 10000, count: 10, icon: '📈', color: '#2f8f5b' },
  bank: { name: 'Bank Account', value: 10000, count: 10, icon: '🏦', color: '#56708f' },
  coins: { name: 'Coin Collection', value: 10000, count: 10, icon: '🪙', color: '#a0782e' },
  baseball: { name: 'Baseball Cards', value: 5000, count: 10, icon: '⚾', color: '#6b5a9e' },
  mattress: { name: 'Cash Under the Mattress', value: 5000, count: 10, icon: '💵', color: '#4f8a3a' },
  stamps: { name: 'Stamp Collection', value: 5000, count: 10, icon: '📮', color: '#c2477a' },
  piggy: { name: 'Piggy Bank', value: 5000, count: 10, icon: '🐷', color: '#e07a9a' },
  gold: { name: 'Gold', value: 50000, count: 4, icon: '🥇', color: '#d9a520', wild: true },
  silver: { name: 'Silver', value: 25000, count: 8, icon: '🥈', color: '#9aa3ad', wild: true },
};
export const GOAL = 1000000;
export const isWild = (c) => !!TYPES[c]?.wild;
export const value = (c) => TYPES[c]?.value || 0;
export const setValue = (set) => set.cards.reduce((a, c) => a + value(c), 0);
export const stackValue = (stack = []) => stack.reduce((a, s) => a + setValue(s), 0);
export const handSize = (n) => (n === 2 ? 5 : 4);
export const money = (v) => `$${Math.round(v / 1000)}k`;
export const moneyLong = (v) => `$${v.toLocaleString()}`;

export function newDeck() {
  const d = [];
  for (const [k, t] of Object.entries(TYPES)) for (let i = 0; i < t.count; i++) d.push(k);
  return d;
}

/** Two cards make a pair: the same asset, an asset plus a wild, or two of the same wild. Returns the set's type or null. */
export function pairType(a, b) {
  if (!a || !b) return null;
  if (a === b) return a;
  if (isWild(a) && isWild(b)) return null;
  if (isWild(a)) return b;
  if (isWild(b)) return a;
  return null;
}

/** Can this card challenge for (or defend) a set of this type? */
export const fits = (card, type) => card === type || isWild(card);

export const canBeStolen = (stacks, id) => (stacks[id] || []).length >= 2;
