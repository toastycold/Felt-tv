// Tic Tac Toe bots for solo play. Hard never loses (full search); medium wins, blocks, then
// takes the center or a corner; easy plays anywhere, though it will take a win it sees.
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const other = (m) => (m === 'X' ? 'O' : 'X');
const any = (list) => list[Math.floor(Math.random() * list.length)];
const winner = (c) => { const l = LINES.find((x) => c[x[0]] && x.every((i) => c[i] === c[x[0]])); return l ? c[l[0]] : ''; };

function best(cells, mark) {
  const memo = new Map();
  const score = (c, turn, depth) => {
    const w = winner(c);
    if (w) return w === mark ? 10 - depth : depth - 10;
    if (c.every(Boolean)) return 0;
    const key = c.map((x) => x || '.').join('') + turn;
    if (memo.has(key)) return memo.get(key);
    const vals = [];
    for (let i = 0; i < 9; i++) if (!c[i]) { c[i] = turn; vals.push(score(c, other(turn), depth + 1)); c[i] = ''; }
    const v = turn === mark ? Math.max(...vals) : Math.min(...vals);
    memo.set(key, v);
    return v;
  };
  const c = [...cells];
  let top = -Infinity, picks = [];
  for (let i = 0; i < 9; i++) if (!c[i]) {
    c[i] = mark; const v = score(c, other(mark), 1); c[i] = '';
    if (v > top) { top = v; picks = [i]; } else if (v === top) picks.push(i);
  }
  return any(picks);
}

export function soloMove({ state: s, me, level }) {
  if (s.phase !== 'playing' || s.seats?.[s.turn] !== me) return null;
  const { cells, turn } = s;
  const empty = cells.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
  const finishing = (m) => empty.find((i) => LINES.some((l) => l.includes(i) && l.every((k) => k === i || cells[k] === m)));
  let index;
  if (level === 'hard') index = best(cells, turn);
  else if (level === 'easy') index = finishing(turn) ?? any(empty);
  else {
    index = finishing(turn) ?? finishing(other(turn));
    if (index === undefined) index = !cells[4] ? 4 : any([0, 2, 6, 8].filter((i) => !cells[i]).length ? [0, 2, 6, 8].filter((i) => !cells[i]) : empty);
    if (Math.random() < 0.15) index = any(empty);   // the odd slip
  }
  return ['game:move', { index }];
}
