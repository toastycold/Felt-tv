// Staunton-style chess pieces drawn as SVG: lacquered boxwood (White) and ebony (Black).
// Each piece is a silhouette on a 100x100 grid with its base at the bottom.

const BASE = 'M18 93 Q18 86 26 84 L31 82 Q30 78 34 77 L66 77 Q70 78 69 82 L74 84 Q82 86 82 93 Z';
const SHAPES = {
  P: `${BASE} M36 77 Q36 72 41 71 Q38 60 43 54 Q37 52 37 48 Q37 45 41 44 Q35 39 35 32 A15 15 0 1 1 65 32 Q65 39 59 44 Q63 45 63 48 Q63 52 57 54 Q62 60 59 71 Q64 72 64 77 Z`,
  R: `${BASE} M34 77 Q33 72 38 71 L40 40 Q35 39 35 35 L35 18 L43 18 L43 25 L47 25 L47 18 L53 18 L53 25 L57 25 L57 18 L65 18 L65 35 Q65 39 60 40 L62 71 Q67 72 66 77 Z`,
  B: `${BASE} M35 77 Q35 72 40 71 Q37 60 42 50 Q36 49 36 45 Q36 42 41 41 Q32 33 38 22 Q42 15 50 11 Q47 8 50 5 Q53 8 50 11 Q58 15 62 22 Q68 33 59 41 Q64 42 64 45 Q64 49 58 50 Q63 60 60 71 Q65 72 65 77 Z`,
  Q: `${BASE} M34 77 Q34 72 39 71 Q36 56 40 42 Q34 41 34 37 Q34 34 39 33 L31 17 L41 26 L44 13 L50 25 L56 13 L59 26 L69 17 L61 33 Q66 34 66 37 Q66 41 60 42 Q64 56 61 71 Q66 72 66 77 Z`,
  K: `${BASE} M34 77 Q34 72 39 71 Q36 56 40 44 Q34 43 34 39 Q34 36 39 35 Q33 30 34 24 Q36 18 46 19 L47 15 L42 15 L42 10 L47 10 L47 4 L53 4 L53 10 L58 10 L58 15 L53 15 L54 19 Q64 18 66 24 Q67 30 61 35 Q66 36 66 39 Q66 43 60 44 Q64 56 61 71 Q66 72 66 77 Z`,
  N: `${BASE} M31 77 Q30 72 35 70 Q36 62 41 56 Q34 56 27 60 Q21 62 19 56 Q17 50 24 45 L36 33 Q38 26 42 22 L41 12 Q46 15 48 18 L52 12 Q55 18 55 20 Q68 24 72 40 Q76 56 68 70 Q72 72 71 77 Z`,
};
// Lines carved into the pieces (collars, the bishop's slit, the knight's eye and mane).
const DETAIL = {
  P: 'M38 48 L62 48 M40 71 L60 71',
  R: 'M37 35 L63 35 M38 71 L62 71',
  B: 'M38 45 L62 45 M40 71 L60 71 M54 22 L46 31',
  Q: 'M36 37 L64 37 M39 71 L61 71 M40 33 L60 33',
  K: 'M36 39 L64 39 M39 71 L61 71 M40 35 L60 35',
  N: 'M35 70 L68 70 M52 20 Q62 28 64 44 M22 54 L25 53',
};
const EYE = { N: '<circle cx="44" cy="31" r="2.4" class="eye"/>' };
const FINIAL = { P: '', B: '', Q: '<circle cx="31" cy="16" r="3.2"/><circle cx="44" cy="12" r="3.2"/><circle cx="56" cy="12" r="3.2"/><circle cx="69" cy="16" r="3.2"/><circle cx="50" cy="23" r="3"/>' };

const GRAD = `<defs>
  <linearGradient id="chw" x1="0" x2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".45" stop-color="#ead8b2"/><stop offset="1" stop-color="#b8935f"/></linearGradient>
  <linearGradient id="chb" x1="0" x2="1"><stop offset="0" stop-color="#6b5240"/><stop offset=".35" stop-color="#352419"/><stop offset="1" stop-color="#0d0805"/></linearGradient>
  <linearGradient id="chs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>`;

let defsDone = false;
/** One hidden copy of the gradients for the whole page. */
export function pieceDefs() {
  if (defsDone && document.getElementById('chess-defs')) return;
  defsDone = true;
  const svg = document.createElement('div');
  svg.innerHTML = `<svg id="chess-defs" width="0" height="0" style="position:absolute" aria-hidden="true">${GRAD}</svg>`;
  document.body.appendChild(svg.firstChild);
}

const NAMES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };

/** SVG for a piece letter ('K', 'q', …). */
export function pieceSvg(p, cls = '') {
  if (!p) return '';
  const t = p.toUpperCase(), white = p === t;
  const fill = white ? 'url(#chw)' : 'url(#chb)';
  const edge = white ? '#5a3f22' : '#000';
  const carve = white ? 'rgba(90,60,30,.55)' : 'rgba(255,230,190,.22)';
  return `<svg class="ch-piece ${white ? 'w' : 'b'} ${cls}" viewBox="0 0 100 100" aria-label="${white ? 'white' : 'black'} ${NAMES[t]}">
    <g fill="${fill}" stroke="${edge}" stroke-width="2.2" stroke-linejoin="round">
      <path d="${SHAPES[t]}" fill-rule="nonzero"/>${(FINIAL[t] || '').replace(/<circle /g, `<circle fill="${fill}" stroke="${edge}" stroke-width="2" `)}
    </g>
    <path d="${DETAIL[t]}" fill="none" stroke="${carve}" stroke-width="2" stroke-linecap="round"/>
    ${(EYE[t] || '').replace('class="eye"', `fill="${white ? '#3b2814' : '#d9b77a'}"`)}
    <path d="M38 88 Q36 80 40 78" fill="none" stroke="url(#chs)" stroke-width="3" stroke-linecap="round" opacity="${white ? .8 : .5}"/>
  </svg>`;
}
