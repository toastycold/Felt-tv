// Mastermind: crack a hidden code of colored pegs. After each guess: a black peg for each right color
// in the right spot, a white peg for each right color in the wrong spot.
export const PEGS = ['#e5383b', '#f28c28', '#f6d32d', '#3fb950', '#2f81f7', '#9b59d0', '#ff7eb6', '#f4f4f4'];
export const PEG_NAMES = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'white'];

export function score(code, guess) {
  let black = 0;
  const a = [], b = [];
  code.forEach((c, i) => { if (guess[i] === c) black++; else { a.push(c); b.push(guess[i]); } });
  let white = 0;
  for (const g of b) { const k = a.indexOf(g); if (k >= 0) { white++; a.splice(k, 1); } }
  return [black, white];
}

export function makeCode(len, colors, dupes) {
  const out = [];
  while (out.length < len) { const c = Math.floor(Math.random() * colors); if (dupes || !out.includes(c)) out.push(c); }
  return out;
}

/** Every code still possible after these guesses (for robots and hints). */
export function candidates(len, colors, dupes, history) {
  const out = [], cur = Array(len).fill(0);
  const total = colors ** len;
  for (let n = 0; n < total; n++) {
    let x = n;
    for (let i = 0; i < len; i++) { cur[i] = x % colors; x = Math.floor(x / colors); }
    if (!dupes && new Set(cur).size < len) continue;
    if (history.every((h) => { const f = score(cur, h.g); return f[0] === h.fb[0] && f[1] === h.fb[1]; })) out.push([...cur]);
  }
  return out;
}
