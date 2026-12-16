// Named openings (and a couple of famous quick mates). When the game reaches one of these positions,
// by any move order, the screens show its name. Later, more specific names replace earlier ones.
import { fromFen, legalMoves, makeMove, san, repKey } from './rules.js';

const LINES = `
Open Game|e4 e5
King's Pawn Opening|e4
Queen's Pawn Opening|d4
English Opening|c4
Réti Opening|Nf3
Bird's Opening|f4
Grob's Attack|g4
Polish Opening|b4
Nimzowitsch-Larsen Attack|b3
Sicilian Defense|e4 c5
Sicilian Defense: Najdorf Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6
Sicilian Defense: Dragon Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6
Sicilian Defense: Scheveningen Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6
Sicilian Defense: Classical Variation|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6
Sicilian Defense: Sveshnikov Variation|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5
Sicilian Defense: Taimanov Variation|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6
Sicilian Defense: Kan Variation|e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6
Sicilian Defense: Accelerated Dragon|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6
Sicilian Defense: Alapin Variation|e4 c5 c3
Sicilian Defense: Smith-Morra Gambit|e4 c5 d4 cxd4 c3
Sicilian Defense: Closed Variation|e4 c5 Nc3
Sicilian Defense: Rossolimo Variation|e4 c5 Nf3 Nc6 Bb5
French Defense|e4 e6
French Defense: Advance Variation|e4 e6 d4 d5 e5
French Defense: Exchange Variation|e4 e6 d4 d5 exd5
French Defense: Tarrasch Variation|e4 e6 d4 d5 Nd2
French Defense: Winawer Variation|e4 e6 d4 d5 Nc3 Bb4
French Defense: Classical Variation|e4 e6 d4 d5 Nc3 Nf6
Caro-Kann Defense|e4 c6
Caro-Kann Defense: Advance Variation|e4 c6 d4 d5 e5
Caro-Kann Defense: Classical Variation|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5
Caro-Kann Defense: Exchange Variation|e4 c6 d4 d5 exd5 cxd5
Caro-Kann Defense: Panov Attack|e4 c6 d4 d5 exd5 cxd5 c4
Pirc Defense|e4 d6 d4 Nf6 Nc3 g6
Modern Defense|e4 g6
Alekhine's Defense|e4 Nf6
Scandinavian Defense|e4 d5
Owen's Defense|e4 b6
Nimzowitsch Defense|e4 Nc6
King's Knight Opening|e4 e5 Nf3
Ruy López|e4 e5 Nf3 Nc6 Bb5
Ruy López: Berlin Defense|e4 e5 Nf3 Nc6 Bb5 Nf6
Ruy López: Morphy Defense|e4 e5 Nf3 Nc6 Bb5 a6
Ruy López: Exchange Variation|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6
Ruy López: Closed|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7
Ruy López: Marshall Attack|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5
Ruy López: Schliemann Gambit|e4 e5 Nf3 Nc6 Bb5 f5
Italian Game|e4 e5 Nf3 Nc6 Bc4
Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5
Giuoco Pianissimo|e4 e5 Nf3 Nc6 Bc4 Bc5 d3
Evans Gambit|e4 e5 Nf3 Nc6 Bc4 Bc5 b4
Two Knights Defense|e4 e5 Nf3 Nc6 Bc4 Nf6
Fried Liver Attack|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7
Traxler Counterattack|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5
Hungarian Defense|e4 e5 Nf3 Nc6 Bc4 Be7
Scotch Game|e4 e5 Nf3 Nc6 d4
Scotch Gambit|e4 e5 Nf3 Nc6 d4 exd4 Bc4
Four Knights Game|e4 e5 Nf3 Nc6 Nc3 Nf6
Three Knights Game|e4 e5 Nf3 Nc6 Nc3
Ponziani Opening|e4 e5 Nf3 Nc6 c3
Petrov's Defense|e4 e5 Nf3 Nf6
Philidor Defense|e4 e5 Nf3 d6
Latvian Gambit|e4 e5 Nf3 f5
Elephant Gambit|e4 e5 Nf3 d5
Damiano Defense|e4 e5 Nf3 f6
King's Gambit|e4 e5 f4
King's Gambit Accepted|e4 e5 f4 exf4
King's Gambit Declined|e4 e5 f4 Bc5
Vienna Game|e4 e5 Nc3
Vienna Gambit|e4 e5 Nc3 Nf6 f4
Center Game|e4 e5 d4 exd4 Qxd4
Danish Gambit|e4 e5 d4 exd4 c3
Bishop's Opening|e4 e5 Bc4
The Bongcloud|e4 e5 Ke2
Queen's Gambit|d4 d5 c4
Queen's Gambit Accepted|d4 d5 c4 dxc4
Queen's Gambit Declined|d4 d5 c4 e6
Queen's Gambit Declined: Orthodox Defense|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7
Queen's Gambit Declined: Exchange Variation|d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5
Tarrasch Defense|d4 d5 c4 e6 Nc3 c5
Slav Defense|d4 d5 c4 c6
Semi-Slav Defense|d4 d5 c4 c6 Nf3 Nf6 Nc3 e6
Albin Countergambit|d4 d5 c4 e5
Chigorin Defense|d4 d5 c4 Nc6
Catalan Opening|d4 Nf6 c4 e6 g3
London System|d4 d5 Bf4
London System|d4 Nf6 Bf4
London System|d4 d5 Nf3 Nf6 Bf4
Colle System|d4 d5 Nf3 Nf6 e3
Jobava London System|d4 d5 Nc3 Nf6 Bf4
Trompowsky Attack|d4 Nf6 Bg5
Richter-Veresov Attack|d4 Nf6 Nc3 d5 Bg5
Blackmar-Diemer Gambit|d4 d5 e4
Indian Defense|d4 Nf6
King's Indian Defense|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6
King's Indian Defense: Classical Variation|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5
King's Indian Defense: Sämisch Variation|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3
King's Indian Defense: Four Pawns Attack|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4
Grünfeld Defense|d4 Nf6 c4 g6 Nc3 d5
Nimzo-Indian Defense|d4 Nf6 c4 e6 Nc3 Bb4
Queen's Indian Defense|d4 Nf6 c4 e6 Nf3 b6
Bogo-Indian Defense|d4 Nf6 c4 e6 Nf3 Bb4+
Old Indian Defense|d4 Nf6 c4 d6
Benoni Defense|d4 Nf6 c4 c5
Modern Benoni|d4 Nf6 c4 c5 d5 e6
Benko Gambit|d4 Nf6 c4 c5 d5 b5
Budapest Gambit|d4 Nf6 c4 e5
Dutch Defense|d4 f5
Dutch Defense: Stonewall|d4 f5 c4 Nf6 g3 e6 Bg2 d5
Dutch Defense: Leningrad Variation|d4 f5 c4 Nf6 g3 g6
Staunton Gambit|d4 f5 e4
Englund Gambit|d4 e5
English Opening: Symmetrical Variation|c4 c5
English Opening: Reversed Sicilian|c4 e5
King's Indian Attack|Nf3 d5 g3 Nf6 Bg2 c6 O-O Bg4 d3
Fool's Mate|f3 e5 g4 Qh4#
Fool's Mate|f3 e6 g4 Qh4#
Fool's Mate|f4 e5 g4 Qh4#
Fool's Mate|f4 e6 g4 Qh4#
Scholar's Mate|e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#
Scholar's Mate|e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#
Scholar's Mate|e4 e5 Qf3 Nc6 Bc4 Bc5 Qxf7#
Legal's Mate|e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#
`;

let book = null;
/** Position (by its repetition key) -> opening name. Built once, the first time it's needed. */
function buildBook() {
  book = new Map();
  for (const line of LINES.trim().split('\n')) {
    const [name, moves] = line.split('|');
    let pos = fromFen();
    let ok = true;
    for (const want of moves.trim().split(/\s+/)) {
      const m = legalMoves(pos).find((x) => san(pos, x) === want);
      if (!m) { ok = false; console.warn('[openings] bad line', name, want); break; }
      pos = makeMove(pos, m);
    }
    if (ok) book.set(repKey(pos), name);
  }
  return book;
}

/** The opening name for this position, or '' if it isn't a named one. */
export function openingFor(pos) {
  return (book || buildBook()).get(repKey(pos)) || '';
}
