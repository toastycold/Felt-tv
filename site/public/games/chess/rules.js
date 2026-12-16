// Chess rules for Felt. The board is 64 squares, index = row * 8 + col, row 0 is Black's back rank (rank 8).
// Pieces are letters: uppercase White (K Q R B N P), lowercase Black.

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const FILES = 'abcdefgh';
export const sqName = (i) => FILES[i % 8] + (8 - Math.floor(i / 8));
export const sqIndex = (n) => (8 - Number(n[1])) * 8 + FILES.indexOf(n[0]);
export const colorOf = (p) => (!p ? '' : p === p.toUpperCase() ? 'w' : 'b');
export const other = (c) => (c === 'w' ? 'b' : 'w');
export const typeOf = (p) => (p ? p.toUpperCase() : '');

export function fromFen(fen = START) {
  const [rows, turn, castle, ep, half, full] = fen.split(' ');
  const b = [];
  for (const ch of rows.replace(/\//g, '')) {
    if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) b.push('');
    else b.push(ch);
  }
  return { b, turn, castle: castle === '-' ? '' : castle, ep: ep === '-' ? -1 : sqIndex(ep), half: Number(half) || 0, full: Number(full) || 1 };
}

export function toFen(pos) {
  let rows = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = pos.b[r * 8 + c];
      if (!p) empty++; else { if (empty) rows += empty; empty = 0; rows += p; }
    }
    if (empty) rows += empty;
    if (r < 7) rows += '/';
  }
  return `${rows} ${pos.turn} ${pos.castle || '-'} ${pos.ep >= 0 ? sqName(pos.ep) : '-'} ${pos.half} ${pos.full}`;
}

/** Same position for the repetition rule: pieces, side to move, castling and en passant. */
export const repKey = (pos) => toFen(pos).split(' ').slice(0, 4).join(' ');

const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const LINE = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

/** Is square `sq` attacked by any piece of color `by`? */
export function attacked(b, sq, by) {
  const r = Math.floor(sq / 8), c = sq % 8;
  const is = (rr, cc, types) => { const p = b[rr * 8 + cc]; return p && colorOf(p) === by && types.includes(typeOf(p)); };
  const pr = by === 'w' ? r + 1 : r - 1;   // a white pawn attacks upward (toward row 0)
  for (const dc of [-1, 1]) if (on(pr, c + dc) && is(pr, c + dc, 'P')) return true;
  for (const [dr, dc] of KN) if (on(r + dr, c + dc) && is(r + dr, c + dc, 'N')) return true;
  for (const [dr, dc] of KG) if (on(r + dr, c + dc) && is(r + dr, c + dc, 'K')) return true;
  const ray = (dirs, types) => dirs.some(([dr, dc]) => {
    let rr = r + dr, cc = c + dc;
    while (on(rr, cc)) { const p = b[rr * 8 + cc]; if (p) return colorOf(p) === by && types.includes(typeOf(p)); rr += dr; cc += dc; }
    return false;
  });
  return ray(DIAG, 'BQ') || ray(LINE, 'RQ');
}

export const kingSq = (b, color) => b.indexOf(color === 'w' ? 'K' : 'k');
export const inCheck = (pos, color = pos.turn) => attacked(pos.b, kingSq(pos.b, color), other(color));

function pseudo(pos) {
  const { b, turn } = pos, out = [];
  const add = (from, to, extra = {}) => out.push({ from, to, piece: b[from], cap: b[to] || '', ...extra });
  for (let from = 0; from < 64; from++) {
    const p = b[from];
    if (!p || colorOf(p) !== turn) continue;
    const r = Math.floor(from / 8), c = from % 8, t = typeOf(p);
    if (t === 'P') {
      const dir = turn === 'w' ? -1 : 1, startRow = turn === 'w' ? 6 : 1, lastRow = turn === 'w' ? 0 : 7;
      const push = (to, extra) => {
        if (Math.floor(to / 8) === lastRow) for (const promo of 'QRBN') add(from, to, { ...extra, promo });
        else add(from, to, extra);
      };
      const one = (r + dir) * 8 + c;
      if (on(r + dir, c) && !b[one]) {
        push(one);
        const two = (r + 2 * dir) * 8 + c;
        if (r === startRow && !b[two]) add(from, two, { flag: 'double' });
      }
      for (const dc of [-1, 1]) {
        if (!on(r + dir, c + dc)) continue;
        const to = (r + dir) * 8 + c + dc;
        if (b[to] && colorOf(b[to]) !== turn) push(to);
        else if (to === pos.ep) add(from, to, { flag: 'ep', cap: turn === 'w' ? 'p' : 'P' });
      }
    } else if (t === 'N' || t === 'K') {
      for (const [dr, dc] of t === 'N' ? KN : KG) {
        if (!on(r + dr, c + dc)) continue;
        const to = (r + dr) * 8 + c + dc;
        if (!b[to] || colorOf(b[to]) !== turn) add(from, to);
      }
      if (t === 'K') {
        const row = turn === 'w' ? 7 : 0, home = row * 8 + 4, them = other(turn);
        const can = (ch) => pos.castle.includes(turn === 'w' ? ch : ch.toLowerCase());
        if (from === home && !attacked(b, home, them)) {
          if (can('K') && !b[home + 1] && !b[home + 2] && b[home + 3] === (turn === 'w' ? 'R' : 'r')
            && !attacked(b, home + 1, them) && !attacked(b, home + 2, them)) add(from, home + 2, { flag: 'castleK' });
          if (can('Q') && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === (turn === 'w' ? 'R' : 'r')
            && !attacked(b, home - 1, them) && !attacked(b, home - 2, them)) add(from, home - 2, { flag: 'castleQ' });
        }
      }
    } else {
      const dirs = t === 'B' ? DIAG : t === 'R' ? LINE : [...DIAG, ...LINE];
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc)) {
          const to = rr * 8 + cc;
          if (b[to]) { if (colorOf(b[to]) !== turn) add(from, to); break; }
          add(from, to); rr += dr; cc += dc;
        }
      }
    }
  }
  return out;
}

/** Play a move (no legality check). Returns the new position. */
export function makeMove(pos, m) {
  const b = pos.b.slice();
  const turn = pos.turn;
  let p = b[m.from];
  b[m.from] = '';
  if (m.flag === 'ep') b[m.to + (turn === 'w' ? 8 : -8)] = '';
  if (m.promo) p = turn === 'w' ? m.promo : m.promo.toLowerCase();
  b[m.to] = p;
  if (m.flag === 'castleK') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = ''; }
  if (m.flag === 'castleQ') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = ''; }
  let castle = pos.castle;
  const strip = (chars) => { for (const ch of chars) castle = castle.replace(ch, ''); };
  if (typeOf(m.piece) === 'K') strip(turn === 'w' ? 'KQ' : 'kq');
  for (const sq of [m.from, m.to]) {
    if (sq === 63) strip('K'); if (sq === 56) strip('Q'); if (sq === 7) strip('k'); if (sq === 0) strip('q');
  }
  return {
    b, turn: other(turn), castle,
    ep: m.flag === 'double' ? (m.from + m.to) / 2 : -1,
    half: typeOf(m.piece) === 'P' || m.cap ? 0 : pos.half + 1,
    full: pos.full + (turn === 'b' ? 1 : 0),
  };
}

export function legalMoves(pos) {
  return pseudo(pos).filter((m) => !inCheck(makeMove(pos, m), pos.turn));
}

/** Not enough pieces left for anyone to checkmate. */
export function insufficient(b) {
  const rest = b.filter((p) => p && typeOf(p) !== 'K');
  if (!rest.length) return true;
  if (rest.length === 1 && 'BN'.includes(typeOf(rest[0]))) return true;
  // Only bishops, all on the same color of square.
  if (rest.every((p) => typeOf(p) === 'B')) {
    const shades = new Set(b.map((p, i) => (p && typeOf(p) === 'B' ? (Math.floor(i / 8) + i) % 2 : -1)).filter((x) => x >= 0));
    return shades.size === 1;
  }
  return false;
}

/** Is the game over after this position? `seen` counts repeated positions. */
export function gameStatus(pos, seen = {}) {
  const moves = legalMoves(pos);
  if (!moves.length) return inCheck(pos) ? { over: true, result: other(pos.turn), reason: 'checkmate' } : { over: true, result: 'draw', reason: 'stalemate' };
  if (insufficient(pos.b)) return { over: true, result: 'draw', reason: 'material' };
  if (pos.half >= 100) return { over: true, result: 'draw', reason: 'fifty' };
  if ((seen[repKey(pos)] || 0) >= 3) return { over: true, result: 'draw', reason: 'repetition' };
  return { over: false, check: inCheck(pos), moves };
}

/** Standard algebraic notation for a legal move, e.g. Nf3, exd5, O-O, e8=Q+, Qxf7#. */
export function san(pos, m) {
  let s;
  if (m.flag === 'castleK') s = 'O-O';
  else if (m.flag === 'castleQ') s = 'O-O-O';
  else {
    const t = typeOf(m.piece);
    if (t === 'P') s = (m.cap ? FILES[m.from % 8] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo : '');
    else {
      const twins = legalMoves(pos).filter((o) => o.to === m.to && o.from !== m.from && o.piece === m.piece);
      let dis = '';
      if (twins.length) {
        const sameFile = twins.some((o) => o.from % 8 === m.from % 8);
        const sameRow = twins.some((o) => Math.floor(o.from / 8) === Math.floor(m.from / 8));
        dis = !sameFile ? FILES[m.from % 8] : !sameRow ? sqName(m.from)[1] : sqName(m.from);
      }
      s = t + dis + (m.cap ? 'x' : '') + sqName(m.to);
    }
  }
  const next = makeMove(pos, m);
  if (inCheck(next)) s += legalMoves(next).length ? '+' : '#';
  return s;
}

/** Count leaf positions (for testing the move generator). */
export function perft(pos, depth) {
  if (!depth) return 1;
  let n = 0;
  for (const m of legalMoves(pos)) n += perft(makeMove(pos, m), depth - 1);
  return n;
}
