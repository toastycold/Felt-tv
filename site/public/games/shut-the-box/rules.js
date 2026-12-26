// Shut the Box: tiles 1-12 (or 1-9). Roll two dice, shut any open tiles that add up to the roll.
export const COLORS = ['#f0a224', '#c9382f', '#3f9b3a', '#2f6fc4', '#8a4fc2', '#17a398', '#d9578e', '#7a5a3a'];
/** Every way to make `sum` from distinct open tiles. */
export function combos(open, sum) {
  const out = [], list = [...open].sort((a, b) => a - b);
  const go = (i, left, pick) => {
    if (left === 0) { out.push([...pick]); return; }
    for (let j = i; j < list.length && list[j] <= left; j++) { pick.push(list[j]); go(j + 1, left - list[j], pick); pick.pop(); }
  };
  go(0, sum, []);
  return out;
}
export const canMake = (open, sum) => combos(open, sum).length > 0;
/** How many dice a box rolls: three for the 15-tile box, two otherwise. */
export const diceFor = (top) => (top >= 15 ? 3 : 2);
/** Fewer dice are allowed once nothing above what they can roll is left: one die once 7 and up are shut,
 *  two dice (in the 15 box) once 13 and up are shut. Returns the dice counts you may choose. */
export const diceChoices = (open, top) => { const out = []; for (let n = diceFor(top); n >= 1; n--) if (n === diceFor(top) || open.every((t) => t <= 6 * n)) out.push(n); return out; };
export const oneDieOk = (open) => open.every((t) => t <= 6);
export const sum = (a) => a.reduce((x, y) => x + y, 0);
