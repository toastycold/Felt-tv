// Skip-Bo: cards 1-12 (12 of each) and 18 Skip-Bo wilds (0 here). Building piles go 1 to 12.
export const WILD = 0;
export function makeDeck() { const d = []; for (let v = 1; v <= 12; v++) for (let k = 0; k < 12; k++) d.push(v); for (let k = 0; k < 18; k++) d.push(WILD); return d; }
/** Can card v go on a building pile whose top is `top` (0 = empty)? */
export const fits = (v, top) => v === WILD || v === top + 1;
export const color = (v) => (v === WILD ? 'wild' : v <= 4 ? 'blue' : v <= 8 ? 'green' : 'red');
