// Racko: 10 slots, front (slot 1) to back. Get your cards in order, lowest at the front.
export const SLOTS = 10;
export const deckSize = (n) => (n <= 2 ? 40 : n === 3 ? 50 : 60);
/** How many cards are in order starting from slot 1. */
export function inOrder(rack) { let k = 1; while (k < rack.length && rack[k] > rack[k - 1]) k++; return k; }
export const isRacko = (rack) => inOrder(rack) === rack.length;
export const roundScore = (rack, racko) => (racko ? 75 : inOrder(rack) * 5);
