// Felt Karts: the race itself. Runs on the TV (or the hosting phone, or your phone in solo).
// Plain math, no drawing, so it can be tested on its own.
//
// Three kinds of game run here:
//   race   - 3 laps around a track, with items, boost pads, ramps, a spinner and a dirt shortcut
//   time   - time trial: same track, no other karts in your way, 3 rockets, best lap counts
//   battle - balloon battle on an open table: items pop balloons, last kart with balloons wins

export const SC = 2.0;                 // the maps were drawn on a 2400x1500 table; everything is spread out by this much (2.0: about a minute a lap)
export const W = 2400 * SC, H = 1500 * SC;   // every track and battle arena fits on this table
export const HW = 80;                // half the road's normal width (it narrows and widens along each track: tr.hw)
export const LAPS = 3;
export const TURN = 2.05;            // how fast a kart turns at full lock (radians a second; was 2.5, too touchy)
export const BALLOONS = 3;
export const BATTLE_SECS = 150;
export const COLORS = ['#e53935', '#1e88e5', '#fdd835', '#8e24aa', '#43a047', '#fb8c00', '#00acc1', '#ec407a'];
export const COLOR_NAMES = ['Red', 'Blue', 'Yellow', 'Purple', 'Green', 'Orange', 'Teal', 'Pink'];
export const TEAM_COLORS = ['#e53935', '#1e88e5'];
export const TEAM_NAMES = ['Red team', 'Blue team'];
export const POINTS = [15, 12, 10, 9, 8, 7, 6, 5, 4, 3];
export const FIELD = 10;             // always 10 karts: robot karts fill the empty spots

const SEG = 22;
const BASE_V = 255;                  // top speed on the road (world units a second)
const FELT = 0.48, DIRT = 0.47;      // speed off the road; a shortcut only pays off with a rocket
const DIE_V = 430;

// Each track: a loop of control points (smoothed into a curve; square: right-angle corners, rounded
// off), where it starts, where the item boxes sit (fractions of a lap), boost pads [fraction, sideways
// offset], jump ramps, spinners [fraction, side] and a dirt shortcut [from index, to index] that's
// about twice as short as the road around.
// The karts you can pick. Stats are 1-5 bars on the menu; in the race they nudge top speed, how fast you
// get up to speed, how quickly you turn, and who gets shoved when karts bump. The total is the same-ish,
// so there's no best kart, just different ones.
export const KARTS = [
  { id: 'classic', name: 'Classic Kart', speed: 3, accel: 3, handling: 3, weight: 3 },
  { id: 'dice', name: 'Dice Buggy', speed: 2, accel: 5, handling: 3, weight: 2 },
  { id: 'chip', name: 'Chip Racer', speed: 5, accel: 2, handling: 3, weight: 2 },
  { id: 'card', name: 'Card Shark', speed: 3, accel: 3, handling: 5, weight: 1 },
  { id: 'rook', name: 'Rook Tank', speed: 4, accel: 1, handling: 2, weight: 5 },
  { id: 'pawn', name: 'Pawn Scooter', speed: 2, accel: 4, handling: 5, weight: 1 },
  { id: 'rocket', name: 'Rocket Sled', speed: 5, accel: 3, handling: 1, weight: 3, slide: true },
  { id: 'knight', name: 'Knight Charger', speed: 4, accel: 4, handling: 2, weight: 3 },
  { id: 'box', name: 'Game Box Hauler', speed: 3, accel: 2, handling: 3, weight: 5 },
  { id: 'spinner', name: 'Spinner Trike', speed: 2, accel: 4, handling: 4, weight: 2 },
];
const kartStats = (i) => {
  const K = KARTS[i] || KARTS[0];
  return { top: 1 + (K.speed - 3) * 0.025, acc: 1 + (K.accel - 3) * 0.14, turn: 1 + (K.handling - 3) * 0.07, mass: 0.6 + K.weight * 0.2, slide: !!K.slide };
};

export const TRACKS = [
  { name: 'Kitchen Table Circuit', theme: 'kitchen', pts: [[200, 1250], [200, 800], [200, 350], [330, 180], [560, 170], [700, 330], [700, 600], [820, 760], [1000, 760], [1100, 600], [1100, 300], [1240, 170], [1500, 170], [1900, 170], [2180, 220], [2240, 450], [2100, 600], [1800, 650], [1650, 800], [1800, 950], [2150, 1000], [2240, 1200], [2100, 1330], [1600, 1330], [1100, 1330], [600, 1330], [330, 1330]],
    boxes: [0.13, 0.32, 0.5, 0.74, 0.9], pads: [[0.06, 0], [0.42, -16], [0.82, 14]], ramps: [0.27, 0.93], spinners: [[0.47, 1]], shortcut: [494, 578] },
  { name: 'Card Shark Curves', theme: 'casino', pts: [[250, 1300], [150, 1000], [250, 750], [500, 700], [600, 500], [450, 300], [600, 140], [900, 180], [1000, 400], [950, 650], [1100, 850], [1350, 800], [1400, 550], [1350, 300], [1550, 140], [1850, 180], [1900, 420], [1750, 620], [1900, 820], [2200, 850], [2250, 1100], [2050, 1330], [1700, 1250], [1450, 1350], [1150, 1250], [850, 1350], [550, 1250]],
    boxes: [0.1, 0.25, 0.5, 0.66, 0.85], pads: [[0.2, 0], [0.62, 14], [0.92, 0]], ramps: [0.55], spinners: [[0.78, -1]], shortcut: [250, 358] },
  { name: 'Dice Canyon', theme: 'desert', pts: [[300, 1300], [150, 1050], [300, 850], [200, 600], [180, 300], [400, 150], [700, 250], [800, 500], [1000, 620], [1200, 500], [1250, 250], [1500, 150], [1800, 200], [2000, 150], [2250, 300], [2200, 600], [1950, 650], [1750, 550], [1550, 650], [1600, 900], [1900, 950], [2200, 1000], [2250, 1250], [2000, 1350], [1650, 1250], [1300, 1350], [1000, 1150], [700, 1050], [550, 1300]],
    boxes: [0.12, 0.3, 0.45, 0.7, 0.88], pads: [[0.06, 0], [0.38, 0], [0.8, -14]], ramps: [0.22, 0.95], spinners: [[0.6, 1]], shortcut: [506, 590] },
  { name: 'Boardwalk Boulevard', theme: 'city', square: true, start: 0.04, pts: [[150, 1350], [150, 150], [700, 150], [700, 600], [1000, 600], [1000, 150], [1700, 150], [1700, 500], [1400, 500], [1400, 800], [2250, 800], [2250, 1350], [1700, 1350], [1700, 1100], [1100, 1100], [1100, 1350]],
    boxes: [0.08, 0.3, 0.58, 0.72, 0.9], pads: [[0.15, 0], [0.62, 0], [0.82, 0]], ramps: [0.37, 0.98], spinners: [[0.12, 1], [0.68, -1]], shortcut: [418, 494] },
  { name: 'Rainbow Felt', theme: 'rainbow', void: true,
    pts: [[250, 1300], [700, 1330], [950, 1380], [1250, 1310], [1340, 1130], [1170, 980], [1000, 1090], [1060, 1290], [1350, 1400], [1600, 1395], [1900, 1390], [2200, 1300], [2280, 1080], [2180, 900], [1900, 740], [1600, 570], [1350, 420], [1050, 260], [750, 280], [560, 500], [700, 780], [620, 1020], [380, 1080], [200, 1200]],
    // gaps: no road here. A gorge you jump with speed; a star ramp that launches you across the sky.
    gaps: [[0.355, 0.405, 'gorge'], [0.565, 0.675, 'star']], over: [[0.27, 0.34]],
    boxes: [0.06, 0.2, 0.47, 0.73, 0.9], pads: [[0.1, 0], [0.32, 0], [0.52, 0]], ramps: [0.82], spinners: [], shortcut: null },
  // Game Night Cup and Sweet Tooth Cup.
  { name: 'Chess Castle Circuit', theme: 'chess', square: true, start: 0.03,
    pts: [[200, 1350], [200, 200], [800, 200], [800, 700], [1200, 700], [1200, 200], [2200, 200], [2200, 650], [1600, 650], [1600, 1000], [2200, 1000], [2200, 1350], [1300, 1350], [1300, 1000], [700, 1000], [700, 1350]],
    boxes: [0.1, 0.28, 0.47, 0.66, 0.86], pads: [[0.18, 0], [0.4, 0], [0.75, 0]], ramps: [0.57], spinners: [[0.33, 1], [0.8, -1]], shortcut: null },
  { name: 'Pool Hall Rally', theme: 'pool',
    pts: [[300, 1250], [180, 900], [250, 450], [500, 220], [900, 200], [1150, 400], [1100, 700], [850, 850], [900, 1100], [1250, 1150], [1500, 950], [1500, 600], [1650, 300], [2000, 220], [2230, 450], [2150, 800], [1950, 950], [2100, 1200], [1900, 1350], [1300, 1360], [700, 1340]],
    boxes: [0.08, 0.27, 0.45, 0.63, 0.84], pads: [[0.15, 0], [0.55, 14], [0.92, 0]], ramps: [0.36, 0.76], spinners: [[0.5, -1]], shortcut: null },
  { name: 'Candy Lane', theme: 'candy',
    pts: [[300, 1200], [250, 800], [450, 500], [800, 450], [1100, 650], [1300, 900], [1600, 1150], [1950, 1200], [2200, 950], [2150, 550], [1900, 300], [1550, 300], [1300, 550], [1100, 850], [850, 1100], [600, 1300]],
    over: [[0.775, 0.835]], boxes: [0.1, 0.28, 0.5, 0.68, 0.9], pads: [[0.2, 0], [0.45, 0], [0.8, 0]], ramps: [0.6], spinners: [[0.92, 1]], shortcut: null },
  { name: 'Toy Box Tumble', theme: 'toy', void: true,
    pts: [[300, 1250], [250, 900], [300, 500], [550, 250], [950, 250], [1250, 450], [1550, 250], [1950, 250], [2200, 500], [2150, 850], [1850, 1000], [1550, 900], [1350, 1050], [1450, 1250], [1250, 1370], [950, 1360], [650, 1310]],
    gaps: [[0.215, 0.245, 'gorge'], [0.395, 0.45, 'star'], [0.54, 0.565, 'gorge']], boxes: [0.08, 0.3, 0.5, 0.7, 0.9], pads: [[0.15, 0], [0.36, 0], [0.66, 0]], ramps: [], spinners: [], shortcut: null },
  // Adventure Cup and Extreme Cup.
  { name: 'Jungle Temple Run', theme: 'jungle',
    pts: [[350, 1330], [700, 1250], [1000, 1360], [1300, 1250], [1600, 1360], [1950, 1260], [2250, 1000], [2200, 600], [2250, 250], [1800, 180], [1500, 200], [1420, 330], [1280, 330], [1200, 200], [900, 190], [600, 300], [880, 500], [420, 700], [880, 900], [400, 1060], [180, 1200]],
    river: [[1000, 0], [1080, 250], [1020, 500], [1200, 750], [1600, 900], [2000, 1030], [2400, 1000]],
    boxes: [0.1, 0.3, 0.5, 0.7, 0.88], pads: [[0.2, 0], [0.47, 0], [0.8, 0]], ramps: [0.62], spinners: [], shortcut: null },
  { name: 'Desert Ruins', theme: 'ruins', void: true, edge: 400,
    pts: [[250, 1250], [200, 850], [250, 450], [400, 210], [1300, 190], [2100, 200], [2250, 260], [2250, 380], [2100, 440], [1600, 450], [1350, 600], [1450, 850], [1800, 950], [2150, 1050], [2200, 1300], [1700, 1360], [1100, 1360], [700, 1320], [400, 1360]],
    gaps: [[0.82, 0.85, 'gorge']], boxes: [0.1, 0.28, 0.48, 0.68, 0.92], pads: [[0.04, 0], [0.33, 0], [0.62, 0]], ramps: [0.22, 0.55], spinners: [[0.6, 1]], shortcut: null },
  { name: 'Neon City', theme: 'neon', square: true, start: 0.02,
    pts: [[200, 1350], [1500, 1350], [1500, 700], [700, 700], [700, 200], [2200, 200], [2200, 1000], [1100, 1000], [200, 1000]],
    over: [[0.76, 0.82]], boxes: [0.1, 0.3, 0.5, 0.68, 0.9], pads: [[0.2, 0], [0.42, 0], [0.62, 0], [0.88, 0]], ramps: [], spinners: [[0.55, 1]], shortcut: null },
  { name: 'Beach Island', theme: 'beach', void: true, edge: 70,
    pts: [[300, 1300], [1100, 1350], [1900, 1300], [2250, 1000], [2150, 500], [1900, 200], [1500, 250], [1330, 550], [1260, 850], [1200, 950], [1120, 850], [1060, 550], [880, 260], [500, 200], [250, 450], [200, 900]],
    gaps: [[0.765, 0.79, 'gorge']], boxes: [0.1, 0.3, 0.5, 0.7, 0.9], pads: [[0.18, 0], [0.45, 0], [0.74, 0]], ramps: [0.25, 0.9], spinners: [], shortcut: null },
  { name: 'Snow Peak', theme: 'snow', ice: true,
    pts: [[300, 1350], [1100, 1360], [1700, 1330], [2150, 1260], [2250, 900], [2230, 500], [2100, 200], [1400, 190], [700, 200], [350, 200], [230, 260], [230, 380], [350, 430], [900, 430], [1300, 430], [1420, 490], [1420, 600], [1300, 660], [800, 660], [350, 660], [230, 720], [230, 840], [350, 890], [1000, 890], [1120, 950], [1120, 1060], [1000, 1120], [400, 1120], [200, 1200]],
    boxes: [0.1, 0.3, 0.5, 0.7, 0.9], pads: [[0.15, 0], [0.4, 0], [0.65, 0]], ramps: [0.3, 0.8], spinners: [], shortcut: null },
  { name: 'Lava Volcano', theme: 'lava', void: true, edge: 10,
    pts: [[300, 1250], [200, 950], [400, 750], [250, 450], [400, 200], [800, 200], [1100, 350], [1450, 250], [1850, 200], [2200, 400], [2150, 750], [1850, 850], [1750, 1060], [2080, 1140], [2050, 1330], [1500, 1350], [1100, 1150], [750, 1350]],
    gaps: [[0.21, 0.24, 'gorge'], [0.424, 0.452, 'star'], [0.74, 0.765, 'gorge']], boxes: [0.1, 0.3, 0.52, 0.66, 0.9], pads: [[0.15, 0], [0.4, 0], [0.72, 0]], ramps: [], spinners: [], shortcut: null },
];

// Balloon battle arenas: the floor is the whole table; walls are rows of giant dice [x, y, w, h].
export const ARENAS = [
  { name: 'Battle Table', wall: 'wall-domino',
    walls: [[0, 0, 500, 300], [1900, 0, 500, 300], [0, 1200, 500, 300], [1900, 1200, 500, 300], [500, 0, 500, 120], [1400, 0, 500, 120], [500, 1380, 500, 120], [1400, 1380, 500, 120],
      [0, 300, 140, 350], [0, 850, 140, 350], [2260, 300, 140, 350], [2260, 850, 140, 350],
      [600, 400, 450, 40], [600, 400, 40, 250], [760, 560, 290, 40], [760, 560, 40, 90],
      [1350, 400, 450, 40], [1760, 400, 40, 250], [1350, 560, 290, 40], [1600, 560, 40, 90],
      [600, 1060, 450, 40], [600, 850, 40, 250], [760, 900, 290, 40], [760, 850, 40, 90],
      [1350, 1060, 450, 40], [1760, 850, 40, 250], [1350, 900, 290, 40], [1600, 850, 40, 90]],
    boxes: [[1200, 150], [1200, 1350], [80, 750], [2320, 750], [880, 480], [1520, 480], [880, 1020], [1520, 1020], [1200, 750], [400, 450], [2000, 450], [400, 1050], [2000, 1050], [1200, 450], [1200, 1050], [880, 750], [1520, 750], [700, 750], [1700, 750], [300, 750], [2100, 750]],
    spawns: [[1200, 250], [1200, 1250], [250, 750], [2150, 750], [700, 300], [1700, 300], [700, 1200], [1700, 1200]] },
  { name: 'Four Forts', wall: 'wall-plank',
    walls: [[250, 200, 750, 40], [250, 200, 40, 450], [250, 610, 500, 40], [960, 200, 40, 250],
      [1400, 200, 750, 40], [2110, 200, 40, 450], [1650, 610, 500, 40], [1400, 200, 40, 250],
      [250, 1260, 750, 40], [250, 850, 40, 450], [250, 850, 500, 40], [960, 1050, 40, 250],
      [1400, 1260, 750, 40], [2110, 850, 40, 450], [1650, 850, 500, 40], [1400, 1050, 40, 250],
      [1130, 680, 140, 140]],
    boxes: [[620, 420], [1780, 420], [620, 1080], [1780, 1080], [1200, 560], [1200, 940], [1050, 750], [1350, 750], [100, 750], [2300, 750], [1200, 100], [1200, 1400], [450, 420], [1950, 1080], [450, 1080], [1950, 420], [100, 100], [2300, 100], [100, 1400], [2300, 1400]],
    spawns: [[620, 430], [1780, 430], [620, 1070], [1780, 1070], [1200, 300], [1200, 1200], [100, 750], [2300, 750]] },
  { name: 'Dirt Bowl', circle: [1200, 750, 680], wall: 'wall-chips',
    walls: [[870, 420, 80, 80], [1450, 420, 80, 80], [870, 1000, 80, 80], [1450, 1000, 80, 80]],
    boxes: [[1200, 750], [1200, 300], [1200, 1200], [750, 750], [1650, 750], [1200, 520], [1200, 980], [850, 300], [1550, 300], [850, 1200], [1550, 1200], [1050, 600], [1350, 900], [1050, 900], [1350, 600]],
    spawns: [[1200, 150], [1200, 1350], [600, 750], [1800, 750], [780, 330], [1620, 330], [780, 1170], [1620, 1170]] },
  // Block Fort: four big raised blocks with ramps up. Up top you're on a different level: items and
  // bumps only reach karts on your level, and you can drive off the edge to drop back down.
  { name: 'Block Fort', walls: [],
    // [x, y, w, h, color, ramps: [side n|s|e|w, center along that side]]
    blocks: [[250, 200, 700, 450, '#e53935', [['e', 425], ['w', 470]]], [1450, 200, 700, 450, '#1e88e5', [['w', 425], ['e', 470]]],
      [250, 850, 700, 450, '#fdd835', [['e', 1075], ['w', 1030]]], [1450, 850, 700, 450, '#43a047', [['w', 1075], ['e', 1030]]]],
    boxes: [[600, 425, 1], [1800, 425, 1], [600, 1075, 1], [1800, 1075, 1], [1200, 750], [1200, 300], [1200, 1200], [700, 750], [1700, 750], [120, 750], [2280, 750], [1200, 520], [1200, 980]],
    spawns: [[1200, 150], [1200, 1350], [120, 750], [2280, 750], [700, 750], [1700, 750], [1200, 600], [1200, 900]] },
];
// Spread every map out to the bigger table (coordinates only; sizes of karts and items stay the same).
{
  const sp = (p) => [p[0] * SC, p[1] * SC, ...p.slice(2)];
  for (const t of TRACKS) { t.pts = t.pts.map(sp); if (t.river) t.river = t.river.map(sp); if (t.pads) t.pads = t.pads.map(([f, o]) => [f, o * SC]); if (t.shortcut) t.shortcut = t.shortcut.map((i) => Math.round(i * SC)); }
  for (const a of ARENAS) {
    a.walls = a.walls.map(([x, y, w, h, ...r]) => [x * SC, y * SC, w * SC, h * SC, ...r]);
    a.boxes = a.boxes.map(sp); a.spawns = a.spawns.map(sp);
    if (a.circle) a.circle = [a.circle[0] * SC, a.circle[1] * SC, a.circle[2] * SC];
    if (a.blocks) a.blocks = a.blocks.map(([x, y, w, h, c, rs]) => [x * SC, y * SC, w * SC, h * SC, c, rs.map(([sd, at]) => [sd, at * SC])]);
  }
}
export const RAMP = 130;   // how long a ramp up onto a block is

const STEP = 9;   // the centerline is resampled to a point every 9 units
/** The smooth centerline of a track: an array of [x, y], plus handy lookups. */
/**
 * How wide the road is at each point: it swells and pinches along the lap, a bit wider at the start,
 * and never so wide that it runs into another part of the track.
 */
function roadWidths(tr) {
  const { path, N } = tr;
  const seed = path.length * 0.37 + path[0][0] * 0.013;
  const inOver = (i) => tr.over.some(([a, b]) => i >= a - 6 && i <= b + 6);
  const m = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / N * Math.PI * 2;
    let v = 1.08 + 0.17 * Math.sin(3 * t + seed) + 0.1 * Math.sin(5 * t + seed * 2.3);
    if (i < N * 0.05 || i > N * 0.96) v = Math.max(v, 1.12);   // room for the starting grid
    m[i] = Math.max(0.9, Math.min(1.32, v));
  }
  // Keep clear of other parts of the road: half the gap to the nearest far-away point, less a margin.
  const cap = new Float32Array(N).fill(9);
  for (let i = 0; i < N; i += 2) {
    if (inOver(i)) continue;
    let d = 1e9;
    for (let j = 0; j < N; j += 2) {
      const lap = Math.min(Math.abs(i - j), N - Math.abs(i - j));
      if (lap < 40 || inOver(j)) continue;
      const dd = Math.hypot(path[i][0] - path[j][0], path[i][1] - path[j][1]);
      if (dd < d) d = dd;
    }
    cap[i] = cap[(i + 1) % N] = Math.max(0.9, (d / 2 - 14) / HW);
  }
  // Ease into the narrow bits rather than pinching suddenly.
  const er = new Float32Array(N);
  for (let i = 0; i < N; i++) { let v = 9; for (let o = -24; o <= 24; o++) v = Math.min(v, cap[(i + o + N) % N]); er[i] = v; }
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let sum = 0; for (let o = -16; o <= 16; o++) sum += Math.min(m[(i + o + N) % N], er[(i + o + N) % N]);
    out[i] = HW * sum / 33;
  }
  return out;
}

export function buildTrack(def) {
  let c = def.pts;
  if (def.square) {
    // Right-angle corners: replace each with a few points so the curve rounds it off cleanly.
    const out = [];
    for (let i = 0; i < c.length; i++) {
      const p = c[i], a = c[(i - 1 + c.length) % c.length], b = c[(i + 1) % c.length];
      const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const ra = Math.min(90, da / 2.2), rb = Math.min(90, db / 2.2);
      const ax = (a[0] - p[0]) / da, ay = (a[1] - p[1]) / da, bx = (b[0] - p[0]) / db, by = (b[1] - p[1]) / db;
      out.push([p[0] + ax * ra * 1.6, p[1] + ay * ra * 1.6], [p[0] + ax * ra * 0.75, p[1] + ay * ra * 0.75],
        [p[0] + (ax * ra + bx * rb) * 0.3, p[1] + (ay * ra + by * rb) * 0.3],
        [p[0] + bx * rb * 0.75, p[1] + by * rb * 0.75], [p[0] + bx * rb * 1.6, p[1] + by * rb * 1.6]);
    }
    c = out;
  }
  const raw = [];
  for (let i = 0; i < c.length; i++) {
    const p0 = c[(i - 1 + c.length) % c.length], p1 = c[i], p2 = c[(i + 1) % c.length], p3 = c[(i + 2) % c.length];
    for (let s = 0; s < SEG; s++) {
      const t = s / SEG, t2 = t * t, t3 = t2 * t;
      const f = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      raw.push([f(0), f(1)]);
    }
  }
  // Even spacing, so "10 points ahead" means the same distance everywhere.
  let path = [raw[0]], carry = 0;
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i], b = raw[(i + 1) % raw.length];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let pos = STEP - carry;
    while (pos <= seg) { path.push([a[0] + (b[0] - a[0]) * pos / seg, a[1] + (b[1] - a[1]) * pos / seg]); pos += STEP; }
    carry = seg - (pos - STEP);
  }
  if (Math.hypot(path.at(-1)[0] - path[0][0], path.at(-1)[1] - path[0][1]) < STEP * 0.5) path.pop();
  const k0 = Math.floor((def.start || 0) * path.length);
  path = path.slice(k0).concat(path.slice(0, k0));
  const N = path.length;
  const tangent = (i) => { const a = path[((i - 2) % N + N) % N], b = path[(i + 2) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const side = (i, o) => { i = ((Math.round(i) % N) + N) % N; const a = tangent(i) + Math.PI / 2; return [path[i][0] + Math.cos(a) * o, path[i][1] + Math.sin(a) * o]; };
  const tr = { def, path, N, tangent, side, theme: def.theme || '' };
  tr.over = (def.over || []).map(([f0, f1]) => [Math.floor(N * f0), Math.floor(N * f1)]);
  tr.hw = roadWidths(tr);
  tr.hwAt = (i) => tr.hw[((Math.round(i) % N) + N) % N];
  tr.hwMax = Math.max(...tr.hw);
  tr.pads = (def.pads || []).map(([f, o]) => { const i = Math.floor(N * f); const [x, y] = side(i, o); return { x, y, a: tangent(i) }; });
  tr.ramps = (def.ramps || []).map((f) => { const i = Math.floor(N * f); return { x: path[i][0], y: path[i][1], a: tangent(i), hw: tr.hw[i] }; });
  tr.spinners = (def.spinners || []).map(([f, sd]) => { const i = Math.floor(N * f); const [x, y] = side(i, sd * (tr.hw[i] + 8)); return { x, y, len: tr.hw[i] * 2 - 6, ph: f * 7 }; });
  tr.spinner = tr.spinners[0] || null;
  if (def.shortcut) { const [i, j] = def.shortcut; tr.shortcut = { i, j, a: path[i], b: path[j] }; }
  tr.void = !!def.void;
  tr.edge = def.edge ?? 6;     // how far off the road you can go before you fall (Beach Island has sand first)
  tr.ice = !!def.ice;          // Snow Peak: slippery, you slide wide
  tr.gaps = (def.gaps || []).map(([f0, f1, kind]) => { const i0 = Math.floor(N * f0), i1 = Math.floor(N * f1); return { i0, i1, kind, len: (i1 - i0) * STEP, x: path[i0][0], y: path[i0][1], a: tangent(i0) }; });
  tr.gapAt = (i) => tr.gaps.find((g) => i >= g.i0 && i <= g.i1) || null;
  return tr;
}

const inWall = (walls, x, y, pad) => walls.some((w) => x > w.x - pad && x < w.x + w.w + pad && y > w.y - pad && y < w.y + w.h + pad);
const sees = (walls, ax, ay, bx, by, pad = 22) => {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 20);
  for (let i = 1; i < n; i++) if (inWall(walls, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, pad)) return false;
  return true;
};
const arenaCache = {};
/** A battle arena, shaped like a track so drawing code can share, with a little road map for the robots. */
export function buildArena(i = 0) {
  if (arenaCache[i]) return arenaCache[i];
  const def = ARENAS[((i % ARENAS.length) + ARENAS.length) % ARENAS.length];
  const walls = def.walls.map(([x, y, w, h]) => ({ x, y, w, h }));
  const blocks = (def.blocks || []).map(([x, y, w, h, color, ramps]) => {
    const b = { x, y, w, h, color };
    // A ramp sits against one side, going up toward the block.
    b.ramps = (ramps || []).map(([side, at]) => {
      const RW = 120;
      if (side === 'e') return { side, x: x + w, y: at - RW / 2, w: RAMP, h: RW, dx: -1, dy: 0 };
      if (side === 'w') return { side, x: x - RAMP, y: at - RW / 2, w: RAMP, h: RW, dx: 1, dy: 0 };
      if (side === 'n') return { side, x: at - RW / 2, y: y - RAMP, w: RW, h: RAMP, dx: 0, dy: 1 };
      return { side, x: at - RW / 2, y: y + h, w: RW, h: RAMP, dx: 0, dy: -1 };
    });
    return b;
  });
  const solid = walls.concat(blocks);   // robots plan their way around the blocks
  // Waypoints every 150 units that aren't in a wall, joined when they can see each other.
  const nav = [];
  const circle = def.circle ? { x: def.circle[0], y: def.circle[1], r: def.circle[2] } : null;
  for (let y = 75; y < H; y += 150) for (let x = 75; x < W; x += 150) if (!inWall(solid, x, y, 40) && (!circle || Math.hypot(x - circle.x, y - circle.y) < circle.r - 50)) nav.push({ x, y, to: [] });
  for (let a = 0; a < nav.length; a++) for (let b = a + 1; b < nav.length; b++) {
    const A = nav[a], B = nav[b], d = Math.hypot(A.x - B.x, A.y - B.y);
    if (d < 230 && sees(solid, A.x, A.y, B.x, B.y, 30)) { A.to.push([b, d]); B.to.push([a, d]); }
  }
  return (arenaCache[i] = { battle: true, def, index: i, path: [], N: 0, pads: [], ramps: [], spinners: [], spinner: null, shortcut: null, gaps: [], over: [], gapAt: () => null, walls, solid, blocks, nav, circle });
}

/**
 * Block Fort levels. Given a spot and the level you were on (0 floor .. 1 on top of a block), what level
 * are you on now? A ramp takes you smoothly between them. Returns { z, block } where block is the block
 * you bumped into from the floor (it's a wall then), or z = -1 if you just drove off a block's edge.
 */
export function levelAt(tr, x, y, z) {
  for (const b of tr.blocks || []) {
    for (const r of b.ramps) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        const t = r.dx > 0 ? (x - r.x) / r.w : r.dx < 0 ? (r.x + r.w - x) / r.w : r.dy > 0 ? (y - r.y) / r.h : (r.y + r.h - y) / r.h;
        // Coming onto a ramp from its side, while down on the floor? It's a slope, so you just go up.
        return { z: Math.max(0, Math.min(1, t)) };
      }
    }
    if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return z > 0.75 ? { z: 1 } : { z, block: b };
  }
  return { z: z >= 0.99 ? -1 : 0 };
}
export const sight = (tr, ax, ay, bx, by) => sees(tr.solid || tr.walls, ax, ay, bx, by);

/** Robots in battle: the next waypoint toward a target when there's a wall in the way. */
function route(tr, from, to) {
  if (sees(tr.solid || tr.walls, from.x, from.y, to.x, to.y)) return to;
  const near = (p) => { let bi = -1, bd = 1e9; tr.nav.forEach((n, i) => { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bd && sees(tr.solid || tr.walls, p.x, p.y, n.x, n.y)) { bd = d; bi = i; } }); return bi; };
  const s = near(from), g = near(to);
  if (s < 0 || g < 0) return to;
  const dist = new Array(tr.nav.length).fill(Infinity), prev = new Array(tr.nav.length).fill(-1), done = new Set();
  dist[s] = 0;
  for (;;) {
    let u = -1, ud = Infinity;
    for (let i = 0; i < dist.length; i++) if (!done.has(i) && dist[i] < ud) { ud = dist[i]; u = i; }
    if (u < 0 || u === g) break;
    done.add(u);
    for (const [v, w] of tr.nav[u].to) if (ud + w < dist[v]) { dist[v] = ud + w; prev[v] = u; }
  }
  let step = g;
  while (prev[step] >= 0 && prev[step] !== s) step = prev[step];
  // Skip ahead to the furthest waypoint already in sight.
  let pick = tr.nav[step];
  for (let v = g; v >= 0 && v !== s; v = prev[v]) if (sees(tr.solid || tr.walls, from.x, from.y, tr.nav[v].x, tr.nav[v].y)) { pick = tr.nav[v]; break; }
  return pick;
}

/** Where the item boxes sit: rows of three across the road (or scattered around the battle table). */
export function boxSpots(tr) {
  if (tr.battle) return tr.def.boxes.map((p) => [...p]);
  const out = [];
  for (const f of tr.def.boxes) { const i = Math.floor(tr.N * f); for (const o of [-26, 0, 26]) out.push(tr.side(i, o)); }
  return out;
}

/** Where the spinner's arm points at race time t. */
export const spinnerAngle = (t, ph = 0) => t * 1.3 + ph;

const BOT = {
  easy: { spd: 0.84, look: 7, wob: 0.55, item: 0.25, drift: false, start: 0.15 },
  medium: { spd: 0.92, look: 9, wob: 0.28, item: 0.45, drift: false, start: 0.35 },
  hard: { spd: 0.985, look: 11, wob: 0.1, item: 0.9, drift: true, start: 0.6 },
};

const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t];
};
function pickWeighted(table) {
  let sum = 0; for (const [, w] of table) sum += w;
  let r = Math.random() * sum;
  for (const [it, w] of table) { r -= w; if (r <= 0) return it; }
  return table[0][0];
}

export class Race {
  /**
   * racers: [{ id, name, person, color, team, bot: null | 'easy' | 'medium' | 'hard', cpu: bool }]
   * mode: 'race' | 'time' | 'battle'
   * on(type, data): 'item' | 'boost' | 'drop' | 'throw' | 'hit' | 'block' | 'zap' | 'jump' | 'pad' | 'lap' | 'finish' | 'pop' | 'out'
   */
  constructor({ track = 0, racers, mode = 'race', cc = 100, on = () => {} }) {
    this.speed = cc === 50 ? 0.8 : cc === 150 ? 1.2 : 1;   // 50cc / 100cc / 150cc
    this.mode = mode;
    this.battle = mode === 'battle';
    // Battle: track -1 is the first arena, -2 the second.
    this.tr = this.battle ? buildArena(track < 0 ? -track - 1 : track) : buildTrack(TRACKS[((track % TRACKS.length) + TRACKS.length) % TRACKS.length]);
    this.on = on;
    this.t = 0;
    this.finished = [];
    this.over = null;
    this.karts = racers.map((r, n) => {
      const k = {
        ...r, x: 0, y: 0, a: 0, v: 0, idx: 0, laps: 0, half: false, started: false,
        off: false, boost: 0, spin: 0, dc: 0, item: null, uses: 0, lastI: undefined,
        inp: { s: 0, d: 0 }, lane: (Math.random() - 0.5) * 40, done: false, place: 0, finishT: 0,
        shield: 0, small: 0, air: 0, hitCD: 0, padCD: 0, ouch: 0, balloons: BALLOONS, out: false, hits: 0,
        lapT0: 0, best: 0, total: 0,
        drift: 0, hop: 0, roll: 0, pending: null, gold: 0, torp: 0, fall: 0, safe: 0, ma: 0,
        kart: Math.max(0, Math.min(KARTS.length - 1, Number(r.kart) || 0)), z: 0,
      };
      k.st = kartStats(k.kart);
      if (this.battle) {
        // More karts than spawn spots: the extras start a little closer to the middle.
        const L = this.tr.def.spawns.length, sp = this.tr.def.spawns[n % L], ring = Math.floor(n / L);
        const tm = Math.min(0.35, ring * 0.18);
        k.x = sp[0] + (W / 2 - sp[0]) * tm; k.y = sp[1] + (H / 2 - sp[1]) * tm;
        k.a = Math.atan2(H / 2 - k.y, W / 2 - k.x);
      } else {
        // The grid follows the road back from the line (10 karts reach round the last bend).
        const { N, path, tangent } = this.tr;
        const back = 34 + Math.floor(n / 2) * 36, sideOff = (n % 2 ? 1 : -1) * 20;
        const i = (N - Math.round(back / STEP) + N) % N, a0 = tangent(i);
        k.x = path[i][0] + Math.cos(a0 + Math.PI / 2) * sideOff;
        k.y = path[i][1] + Math.sin(a0 + Math.PI / 2) * sideOff;
        k.a = a0; k.idx = (i - 2 + N) % N;
      }
      // Time trial: three rockets to use whenever you like.
      if (mode === 'time') { k.item = 'boost'; k.uses = 3; }
      k.ma = k.a; k.safe = k.idx;
      return k;
    });
    this.boxes = mode === 'time' ? [] : boxSpots(this.tr).map(([x, y, z]) => ({ x, y, t: 0, z: z || 0 }));
    this.traps = [];     // oil slicks and chip piles on the ground
    this.dice = [];      // thrown dice tumbling along
  }

  kart(id) { return this.karts.find((k) => k.id === id); }
  get slicks() { return this.traps; }

  /** inp: { s: steer -1..1, d: drift 0/1, i: item presses so far (a counter, so a lost message can't eat a press) } */
  setInput(id, inp) {
    const k = this.kart(id);
    if (!k || !inp) return;
    k.inp.s = Math.max(-1, Math.min(1, Number(inp.s) || 0));
    k.inp.d = inp.d ? 1 : 0;
    k.inp.h = inp.h ? 1 : 0;     // item button held down (a trap is held behind you)
    const i = Number(inp.i) || 0, b = Number(inp.k) || 0;
    if (k.lastI === undefined) k.lastI = i;
    else if (i > k.lastI) { k.lastI = i; if (k.roll > 0) k.roll = Math.min(k.roll, 0.3); else this.useItem(k); }
    // Flicked back: throw it behind you.
    if (k.lastK === undefined) k.lastK = b;
    else if (b > k.lastK) { k.lastK = b; if (k.roll <= 0) this.useItem(k, true); }
  }

  /** At "GO!": drift held for under 0.7s is a perfect start; held much longer, the wheels just spin. */
  start(held = {}) {
    for (const k of this.karts) {
      const B = BOT[k.bot] || (k.cpu ? BOT.medium : null);
      const h = B ? (Math.random() < B.start ? 0.4 : -1) : held[k.id] ?? -1;
      if (h >= 0 && h < 0.7) { k.boost = 1.0; this.on('boost', { id: k.id, start: true }); }
      else if (h > 1.6) { k.spin = 0.5; this.on('stall', { id: k.id }); }
    }
  }

  progress(k) {
    if (this.battle) return (k.out ? 0 : 1e6) + k.balloons * 1000 + k.hits * 10 - k.place;
    if (k.done) return 1e9 - k.place;
    return k.started ? k.laps * this.tr.N + k.idx : k.idx - this.tr.N;
  }

  standings() { return [...this.karts].sort((a, b) => this.progress(b) - this.progress(a)); }

  /** What comes out of a ? box depends on how you're doing. */
  rollItem(k, order) {
    if (this.battle) return pickWeighted([['die', 3], ['seek', 2], ['dice3', 1.5], ['oil', 2], ['chips', 2], ['shield', 2], ['boost', 2], ['joker', 0.8]]);
    const n = order.length, i = order.indexOf(k), f = i / Math.max(1, n - 1);
    if (f < 0.34) return pickWeighted([['oil', 3], ['chips', 3], ['shield', 3], ['die', 2.5], ['dice3', 1], ['boost', 0.5]]);
    if (f < 0.67) return pickWeighted([['die', 2], ['seek', 2.5], ['dice3', 1.5], ['boost', 2], ['shield', 1.5], ['chips', 1.5], ['oil', 1], ['joker', 1], ['ace', 0.25]]);
    const last = i === n - 1 && n >= 3;
    return pickWeighted([['boost', 3], ['gold', 2], ['seek', 2.5], ['joker', 1], ['shield', 0.5], ['ace', 0.5], ...(last ? [['torpedo', 2.5], ['zap', 1.2]] : [['zap', 0.3]])]);
  }

  /** Open a ? box: the item spins like a slot machine for a moment first. */
  giveItem(k, order) {
    k.pending = this.rollItem(k, order);
    k.roll = 2.2; k.item = null; k.uses = 0;
    this.on('roll', { id: k.id });
  }

  /** The kart (or foe) a seeking die goes after: the one just ahead in a race, the nearest in battle. */
  seekTarget(k, back = false) {
    const foes = this.karts.filter((o) => o !== k && !o.out && !o.done && (k.team === undefined || o.team !== k.team));
    if (!foes.length) return null;
    if (this.battle) return foes.reduce((b, o) => (Math.hypot(o.x - k.x, o.y - k.y) < Math.hypot(b.x - k.x, b.y - k.y) ? o : b));
    const me = this.progress(k);
    const ahead = foes.filter((o) => this.progress(o) > me).sort((a, b) => this.progress(a) - this.progress(b));
    const behind = foes.filter((o) => this.progress(o) <= me).sort((a, b) => this.progress(b) - this.progress(a));
    // Thrown backward (or you're in front): it goes after the kart behind you.
    return (back ? behind[0] || ahead[0] : ahead[0] || behind[0]) || null;
  }

  leader(k) {
    return this.standings().find((o) => o !== k && !o.done && !o.out && (k.team === undefined || o.team !== k.team)) || null;
  }

  throwDie(k, seek, back = false) {
    const a = back ? k.a + Math.PI : k.a, off = back ? 30 : 26;
    this.dice.push({ x: k.x + Math.cos(a) * off, y: k.y + Math.sin(a) * off, a, v: (seek ? 400 : DIE_V) + (back ? 0 : k.v * 0.4), life: seek ? 7 : 9, arm: 0.3, owner: k.id, team: k.team, idx: k.idx, rot: 0, bounces: 0, z: k.z || 0, kind: seek ? 'seek' : 'die', seek: seek ? this.seekTarget(k, back)?.id || null : null });
    this.on('throw', { id: k.id, seek });
  }

  /** The Ace: flies up the road after whoever's in first and comes down on them (and anyone close). */
  throwAce(k) {
    const t = this.leader(k);
    this.dice.push({ x: k.x, y: k.y, a: k.a, v: 560, life: 25, arm: 0, owner: k.id, team: k.team, idx: k.idx, rot: 0, kind: 'ace', ace: true, seek: t?.id || null });
    this.on('ace', { id: k.id, target: t?.id });
  }

  useItem(k, back = false) {
    if (!k.item || k.done || k.out || k.air > 0 || k.roll > 0 || k.fall > 0) return;
    const it = k.item;
    k.holding = false;
    if (it === 'boost') { k.boost = 1.3; this.on('boost', { id: k.id }); }
    else if (it === 'gold') {
      // Golden rocket: boost as often as you like until it runs out.
      if (k.gold <= 0) k.gold = 7;
      k.boost = 1.0; this.on('boost', { id: k.id, gold: true });
      return;
    } else if (it === 'oil' || it === 'chips') {
      this.traps.push({ kind: it, x: k.x - Math.cos(k.a) * 28, y: k.y - Math.sin(k.a) * 28, arm: 0.4, life: 20, owner: k.id, team: k.team, z: k.z || 0 });
      this.on('drop', { id: k.id, kind: it });
    } else if (it === 'die' || it === 'dice3') this.throwDie(k, false, back);
    else if (it === 'seek') this.throwDie(k, true, back);
    else if (it === 'ace') this.throwAce(k);
    else if (it === 'shield') { k.shield = 10; this.on('shield', { id: k.id }); }
    else if (it === 'joker') {
      // Joker: swipe the item from anyone on the course who has one. Nobody has one? You get a rocket.
      const marks = this.karts.filter((o) => o !== k && o.item && !o.out && o.item !== 'joker' && (k.team === undefined || o.team !== k.team));
      const o = marks[Math.floor(Math.random() * marks.length)];
      if (o) { k.item = o.item; k.uses = o.uses || 1; o.item = null; o.uses = 0; this.on('steal', { id: k.id, from: o.id }); return; }
      k.item = 'boost'; k.uses = 1;
      return;
    } else if (it === 'torpedo') {
      // Torpedo: you become one for a few seconds, flying down the road and knocking karts aside.
      k.torp = 5; k.boost = 0; this.on('torpedo', { id: k.id });
    } else if (it === 'zap') {
      // Lightning: everyone ahead of you shrinks for a few seconds (a shield soaks it up).
      const me = this.progress(k);
      for (const o of this.karts) {
        if (o === k || o.done || this.progress(o) <= me || (k.team !== undefined && o.team === k.team)) continue;
        if (o.shield > 0) { o.shield = 0; this.on('block', { id: o.id }); continue; }
        if (o.torp > 0) continue;
        o.small = 4; o.v *= 0.6; o.item = null;
      }
      this.on('zap', { id: k.id });
    }
    if (k.uses > 1) k.uses--; else { k.item = null; k.uses = 0; }
  }

  /** Something got you. Returns true if it landed. */
  hit(k, kind, by) {
    if (k.air > 0 || k.hitCD > 0 || k.out || k.done || k.torp > 0 || k.fall > 0) return false;
    if (k.shield > 0) { k.shield = 0; this.on('block', { id: k.id }); return false; }
    if (kind === 'chips') { k.v *= 0.3; k.spin = 0.35; } else k.spin = 0.9;
    k.hitCD = 1.4; k.ouch = 1.2; k.dc = 0; k.drift = 0;
    const att = by && this.kart(by);
    if (att && att !== k) att.hits++;
    this.on('hit', { id: k.id, by, kind });
    if (this.battle) {
      k.balloons--;
      this.on('pop', { id: k.id, left: k.balloons });
      if (k.balloons <= 0) {
        k.out = true; k.v = 0; k.item = null;
        k.place = this.karts.filter((o) => !o.out).length + 1;
        this.on('out', { id: k.id });
      }
    }
    return true;
  }

  nearest(k) {
    const { N, path } = this.tr;
    let best = k.idx, bd = 1e12;
    for (let o = -12; o <= 30; o++) {
      const j = (k.idx + o + N) % N, dx = path[j][0] - k.x, dy = path[j][1] - k.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = j; }
    }
    return [best, Math.sqrt(bd)];
  }

  /** Robot driving: race karts follow the road; battle karts hunt. */
  botThink(k, dt, order) {
    const B = BOT[k.bot] || BOT.medium;
    const { N, tangent } = this.tr;
    if (this.battle) {
      const foes = this.karts.filter((o) => o !== k && !o.out && (k.team === undefined || o.team !== k.team));
      let target = null;
      if (!k.item) {
        let bd = 1e9;
        for (const b of this.boxes) if (b.t <= 0) { const d = Math.hypot(b.x - k.x, b.y - k.y); if (d < bd) { bd = d; target = b; } }
      }
      let foe = null, fd = 1e9;
      for (const o of foes) { const d = Math.hypot(o.x - k.x, o.y - k.y); if (d < fd) { fd = d; foe = o; } }
      if (!target) target = foe;
      // Block Fort: to reach something up on a block, head for its nearest ramp first.
      let direct = false;
      if (target && this.tr.blocks?.length && (target.z || 0) > 0.5 && (k.z || 0) < 0.5) {
        const blk = this.tr.blocks.find((b) => target.x > b.x && target.x < b.x + b.w && target.y > b.y && target.y < b.y + b.h);
        if (blk && blk.ramps.length) {
          const foot = (r) => ({ x: r.x + r.w / 2 - r.dx * (RAMP / 2 + 40), y: r.y + r.h / 2 - r.dy * (RAMP / 2 + 40) });
          const r = blk.ramps.reduce((a, b) => (Math.hypot(foot(a).x - k.x, foot(a).y - k.y) < Math.hypot(foot(b).x - k.x, foot(b).y - k.y) ? a : b));
          const f = foot(r);
          if ((k.z || 0) > 0.02 || Math.hypot(f.x - k.x, f.y - k.y) < 50) direct = true; else target = f;
        }
      }
      if (target) {
        // Find a way around the walls (worked out a few times a second, not every frame).
        k.think = (k.think || 0) - dt;
        if (direct) k.wp = target;
        else if (k.think <= 0 || !k.wp) { k.think = 0.35; k.wp = route(this.tr, k, target); }
        let d = angDiff(k.a, Math.atan2(k.wp.y - k.y, k.wp.x - k.x));
        const th = this.threat(k);
        if (th && Math.random() < B.item) {
          d += th.side > 0 ? -0.7 : 0.7;
          if (k.item === 'shield') this.useItem(k);
          if (k.item === 'oil' || k.item === 'chips') k.inp.h = 1;
        }
        k.inp.s = Math.max(-1, Math.min(1, d * 2 + (Math.random() - 0.5) * B.wob));
      }
      // Stuck on a wall: back off by turning hard.
      k.stuck = k.v < 60 ? (k.stuck || 0) + dt : 0;
      if (k.stuck > 0.6) { k.inp.s = 1; if (k.stuck > 1.4) k.stuck = 0; }
      k.inp.d = 0;
      if (k.item && foe) {
        const facing = Math.abs(angDiff(k.a, Math.atan2(foe.y - k.y, foe.x - k.x)));
        const want = ((k.item === 'die' || k.item === 'dice3') && facing < 0.3 && fd < 420 && sees(this.tr.solid || this.tr.walls, k.x, k.y, foe.x, foe.y) && Math.abs((k.z || 0) - (foe.z || 0)) < 0.5) || k.item === 'seek' || k.item === 'joker' || k.item === 'gold' || ((k.item === 'oil' || k.item === 'chips') && facing > 2.4 && fd < 160)
          || k.item === 'shield' || k.item === 'boost';
        if (want && Math.random() < dt * (1 + B.item * 3)) this.useItem(k);
      }
      return;
    }
    const look = (k.idx + B.look + (k.v > 200 ? 2 : 0)) % N;
    // Racing line: good robots hug the inside of the next bend.
    const turn = angDiff(tangent(k.idx), tangent((k.idx + 18) % N));
    let lane = k.lane;
    if (B.item > 0.4 && Math.abs(turn) > 0.25) lane = Math.sign(turn) * 22;
    // Steer around oil and chips lying on the road ahead.
    for (const t of this.traps) {
      const dx = t.x - k.x, dy = t.y - k.y, ahead = dx * Math.cos(k.a) + dy * Math.sin(k.a), side = -dx * Math.sin(k.a) + dy * Math.cos(k.a);
      if (ahead > 0 && ahead < 140 && Math.abs(side) < 30 && Math.random() < B.item + 0.3) { lane = side > 0 ? -34 : 34; break; }
    }
    const [tx, ty] = this.tr.side(look, lane * (this.tr.hwAt ? this.tr.hwAt(look) / 46 : 1));
    let d = angDiff(k.a, Math.atan2(ty - k.y, tx - k.x));
    // Dodge dice rolling at you (good robots see them coming).
    const threat = this.threat(k);
    if (threat && Math.random() < B.item) d += threat.side > 0 ? -0.6 : 0.6;
    k.inp.s = Math.max(-1, Math.min(1, d * 2.2 + (Math.random() - 0.5) * B.wob * 0.4));
    const bend = Math.abs(angDiff(tangent(k.idx), tangent((k.idx + 14) % N)));
    k.inp.d = B.drift && bend > 0.5 ? 1 : 0;
    if (Math.random() < dt * 0.3) k.lane = (Math.random() - 0.5) * 44;
    if (k.item) {
      const i = order.indexOf(k);
      const ahead = order[i - 1], behind = order[i + 1];
      const near = (o) => o && Math.hypot(o.x - k.x, o.y - k.y);
      const it = k.item;
      // Good robots keep chips or oil held behind them as a shield until someone's right on their tail.
      k.inp.h = (it === 'oil' || it === 'chips') && B.item > 0.4 ? 1 : 0;
      // A die coming? Put up the shield, or take it on the chips held behind.
      if (threat && it === 'shield' && Math.random() < B.item) { this.useItem(k); return; }
      if (threat && (it === 'oil' || it === 'chips')) k.inp.h = 1;
      // The Ace is saved for when the leader is well clear of you.
      if (it === 'ace') { const lead = order[0]; if (lead === k || (lead && this.progress(lead) - this.progress(k) < N * 0.08)) return; }
      const backShot = (it === 'die' || it === 'dice3') && behind && near(behind) < 150 && !(ahead && near(ahead) < 260);
      if (backShot && Math.random() < dt * B.item * 2) { this.useItem(k, true); return; }
      const want = (it === 'die' || it === 'dice3') ? (ahead && near(ahead) < 260) : (it === 'oil' || it === 'chips') ? (behind && near(behind) < 140)
        : (it === 'boost' || it === 'gold') ? bend < 0.2 && k.boost <= 0 : it === 'torpedo' ? bend < 0.6 : true;
      if ((want && Math.random() < dt * (1 + B.item * 2)) || (it !== 'boost' && Math.random() < dt * B.item * 0.15)) this.useItem(k);
    }
  }

  /** A die rolling toward this kart (within reach in about a second), and which side it's on. */
  threat(k) {
    for (const d of this.dice) {
      if (d.owner === k.id || d.ace || Math.abs((d.z || 0) - (k.z || 0)) > 0.5) continue;
      const dx = k.x - d.x, dy = k.y - d.y, dist = Math.hypot(dx, dy);
      if (dist > 260) continue;
      const closing = (Math.cos(d.a) * dx + Math.sin(d.a) * dy) / dist;
      if (closing < 0.7 && d.seek !== k.id) continue;
      const side = -(d.x - k.x) * Math.sin(k.a) + (d.y - k.y) * Math.cos(k.a);
      return { d, side, dist };
    }
    return null;
  }

  /**
   * Steering and drifting, Mario Kart style: hold Drift while turning to hop into a drift that
   * locks your direction. Steer into the turn to tighten it (and charge faster), away to widen it.
   * Sparks go blue, then orange, then purple; let go of Drift for a mini-turbo.
   */
  steer(k, dt) {
    const held = k.inp.d && !k.done && !k.off;
    if (k.air > 0) return;
    if (held && !k.drift && Math.abs(k.inp.s) > 0.3 && k.v > 120) { k.drift = Math.sign(k.inp.s); k.dc = 0; k.hop = 0.18; k.dt8 = 0.85; }
    if (k.drift && (!held || k.v < 90)) {
      const tier = k.dc > 2.4 ? 3 : k.dc > 1.4 ? 2 : k.dc > 0.6 ? 1 : 0;
      if (tier) { k.boost = Math.max(k.boost, [0, 0.55, 0.95, 1.4][tier]); this.on('boost', { id: k.id, drift: true, tier }); }
      k.drift = 0; k.dc = 0;
    }
    const grip = Math.min(1, k.v / 110);
    if (k.drift) {
      // Steering while drifting bends the drift: into the turn tightens it, the other way opens it
      // up until you're nearly going straight. Let go and it holds its own curve.
      const into = k.inp.s * k.drift;                     // -1 steering out of the turn .. 1 into it
      const want = into >= 0 ? 0.85 + 0.6 * into : 0.85 + 0.75 * into;   // 0.1 (nearly straight) .. 0.85 .. 1.45
      k.dt8 = (k.dt8 ?? 0.85) + (want - (k.dt8 ?? 0.85)) * Math.min(1, dt * 10);
      k.a += k.drift * k.dt8 * 2.05 * grip * k.st.turn * dt;
      k.dc += dt * (0.75 + 0.75 * Math.max(0, into));
    } else k.a += k.inp.s * TURN * grip * k.st.turn * dt;
  }

  step(dt) {
    if (dt <= 0) return;
    this.t += dt;
    const tr = this.tr, { N } = tr;
    for (const b of this.boxes) if (b.t > 0) b.t -= dt;
    for (const s of this.traps) { s.arm -= dt; s.life -= dt; }
    this.traps = this.traps.filter((s) => s.life > 0);
    const order = this.standings();
    const humans = this.karts.filter((k) => !k.bot && !k.cpu && !k.done);
    const leadHuman = !this.battle && humans.length ? Math.max(...humans.map((k) => this.progress(k))) : null;

    for (const k of this.karts) {
      for (const f of ['shield', 'small', 'hitCD', 'padCD', 'ouch', 'hop']) if (k[f] > 0) k[f] -= dt;
      if (k.out) continue;
      // Item roulette finishing.
      if (k.roll > 0) { k.roll -= dt; if (k.roll <= 0) { k.item = k.pending; k.uses = k.item === 'dice3' ? 3 : 1; k.pending = null; this.on('item', { id: k.id, item: k.item }); } }
      k.holding = !!(k.inp.h && (k.item === 'chips' || k.item === 'oil') && k.roll <= 0);
      if (k.gold > 0) { k.gold -= dt; if (k.gold <= 0 && k.item === 'gold') { k.item = null; k.uses = 0; } }
      // Fell off Rainbow Felt: a moment later you're put back on the road (it costs a few seconds).
      if (k.fall > 0) {
        k.fall -= dt; k.v *= Math.pow(0.05, dt);
        if (k.fall <= 0) {
          // Back on the road; before a gap, far enough back to get up to jumping speed.
          const g = tr.gaps.find((x) => k.safe >= x.i0 - 40 && k.safe <= x.i1);
          const i = (((g ? g.i0 - 34 : k.safe - 3)) % N + N) % N, p = tr.path[i];
          Object.assign(k, { x: p[0], y: p[1], a: tr.tangent(i), ma: tr.tangent(i), idx: i, safe: i, v: 0, hitCD: 1.6, drift: 0, dc: 0, air: 0, boost: g ? 0.9 : 0 });
          this.on('respawn', { id: k.id });
        }
        continue;
      }
      if ((k.bot || k.cpu) && !k.done) this.botThink(k, dt, order);
      // Robots ease off when far ahead of the people and push when far behind, so races stay close.
      let rubber = 1;
      if ((k.bot || k.cpu) && leadHuman !== null) {
        const gap = this.progress(k) - leadHuman;
        if (gap > N * 0.3) rubber = 0.93; else if (gap < -N * 0.3) rubber = 1.05;
      }
      const B = BOT[k.bot] || (k.cpu ? BOT.medium : null);
      const top = BASE_V * this.speed * (B ? B.spd : 1) * rubber * (k.small > 0 ? 0.72 : 1) * k.st.top;
      const ground = k.air > 0 ? 1 : k.dirt ? DIRT : k.off ? FELT : 1;

      if (k.air > 0) k.air -= dt;
      if (k.torp > 0 && !this.battle) {
        // Torpedo: the road drives you, fast.
        k.torp -= dt;
        const [tx, ty] = tr.side(k.idx + 14, 0);
        k.a += angDiff(k.a, Math.atan2(ty - k.y, tx - k.x)) * Math.min(1, dt * 8); k.ma = k.a;
        k.v += (BASE_V * this.speed * 1.9 - k.v) * Math.min(1, dt * 3);
        k.drift = 0; k.dc = 0; k.spin = 0; k.spinA0 = undefined;
      } else if (k.spin > 0) {
        // Spin out: whole turns only, ending facing the way you were going (the camera never loses its bearings).
        // You keep sliding forward while you spin.
        if (k.spinA0 === undefined) k.spinA0 = k.a;
        if (k.spinA0 !== undefined && !(k.spin <= (k.spinLeft ?? -1) + 1e-6)) k.spinT = k.spin;   // a new (or longer) hit
        k.spin -= dt; k.spinLeft = k.spin;
        const p = Math.min(1, 1 - Math.max(0, k.spin) / k.spinT), turns = 2;
        k.a = k.spinA0 + Math.PI * 2 * turns * (1 - (1 - p) * (1 - p));
        if (k.spin <= 0) { k.spin = 0; k.a = k.ma = k.spinA0; k.spinA0 = k.spinLeft = undefined; }
        k.v *= Math.pow(0.15, dt); k.drift = 0;
      } else {
        if (k.spinA0 !== undefined) { k.a = k.spinA0; k.spinA0 = k.spinLeft = undefined; }
        const maxV = top * (k.boost > 0 ? 1.55 : 1) * ground * (k.done ? 0.55 : 1);
        k.v += (maxV - k.v) * Math.min(1, dt * (k.v < maxV ? 1.4 * k.st.acc : 3.5));
        this.steer(k, dt);
      }
      k.boost -= dt;
      // You travel the way you're moving; drifting, your kart points further into the corner than that.
      const slip = (tr.ice && k.air <= 0) || k.st.slide;
      if (k.spinA0 === undefined) k.ma += angDiff(k.ma, k.a) * Math.min(1, dt * (slip ? (k.drift ? 2.6 : (tr.ice && k.st.slide ? 3.5 : 6.5)) : k.drift ? 5 : 16));
      k.x = Math.max(12, Math.min(W - 12, k.x + Math.cos(k.ma) * k.v * dt));
      k.y = Math.max(12, Math.min(H - 12, k.y + Math.sin(k.ma) * k.v * dt));

      if (this.battle) {
        // Walls stop you and you slide along them (no bouncing). Driving straight in slows you most.
        const scrape = (nx, ny) => { k.v *= 1 - 0.85 * Math.abs(Math.cos(k.a) * nx + Math.sin(k.a) * ny) * Math.min(1, dt * 20); };
        for (const w of tr.walls) {
          const r = 13;
          if (k.x > w.x - r && k.x < w.x + w.w + r && k.y > w.y - r && k.y < w.y + w.h + r) {
            const pl = k.x - (w.x - r), pr = w.x + w.w + r - k.x, pt = k.y - (w.y - r), pb = w.y + w.h + r - k.y;
            const m = Math.min(pl, pr, pt, pb);
            if (m === pl) { k.x = w.x - r; scrape(1, 0); } else if (m === pr) { k.x = w.x + w.w + r; scrape(1, 0); }
            else if (m === pt) { k.y = w.y - r; scrape(0, 1); } else { k.y = w.y + w.h + r; scrape(0, 1); }
          }
        }
        // Block Fort: up the ramps onto the blocks; from the floor a block is a wall; off an edge you drop.
        if (tr.blocks?.length) {
          const L = levelAt(tr, k.x, k.y, k.z || 0);
          if (L.block) {
            const w = L.block, r = 0;
            const pl = k.x - w.x, pr = w.x + w.w - k.x, pt = k.y - w.y, pb = w.y + w.h - k.y, m = Math.min(pl, pr, pt, pb);
            if (m === pl) { k.x = w.x - 1 - r; scrape(1, 0); } else if (m === pr) { k.x = w.x + w.w + 1 + r; scrape(1, 0); }
            else if (m === pt) { k.y = w.y - 1 - r; scrape(0, 1); } else { k.y = w.y + w.h + 1 + r; scrape(0, 1); }
          } else if (L.z === -1) { k.z = 0; if (k.air <= 0) { k.air = 0.3; this.on('jump', { id: k.id, drop: true }); } }
          else k.z = L.z;
        }
        if (k.x <= 12 || k.x >= W - 12) scrape(1, 0);
        if (k.y <= 12 || k.y >= H - 12) scrape(0, 1);
        const c = tr.circle;
        if (c) {
          const dx = k.x - c.x, dy = k.y - c.y, d = Math.hypot(dx, dy), lim = c.r - 16;
          if (d > lim) { k.x = c.x + dx / d * lim; k.y = c.y + dy / d * lim; scrape(dx / d, dy / d); }
        }
      } else {
        const prev = k.idx;
        let [ni, dist] = this.nearest(k);
        // The dirt shortcut counts as progress along the road it skips.
        k.dirt = false;
        const hw = tr.hwAt(ni);
        if (tr.shortcut && dist > hw - 6) {
          const { i, j, a, b } = tr.shortcut;
          const [sd, st] = segDist(k.x, k.y, a[0], a[1], b[0], b[1]);
          if (sd < 18 && st > 0.03 && st < 0.97) { k.dirt = true; ni = Math.round(i + (j - i) * st); dist = 0; }
        }
        k.idx = ni; k.off = dist > tr.hwAt(ni) && !k.dirt;
        if (tr.void) {
          // Rainbow Felt: no rails. Jump the gaps, and don't drive off the edge.
          const gp = tr.gapAt(ni), entering = tr.gaps.find((g) => prev < g.i0 && ni >= g.i0 && ni - prev < 40);
          if (entering && k.air <= 0) {
            if (entering.kind === 'star') { k.boost = Math.max(k.boost, 1.3); k.air = entering.len / (top * 1.45) + 0.3; this.on('star', { id: k.id }); }
            else if (k.v > 170 || k.torp > 0) { k.air = entering.len / Math.max(k.v, 200) + 0.2; this.on('jump', { id: k.id }); }
          }
          if (k.air > 0 && gp) {
            // In the air over a gap you drift toward the road on the other side.
            const [tx, ty] = tr.side(ni + 12, 0);
            k.a += angDiff(k.a, Math.atan2(ty - k.y, tx - k.x)) * Math.min(1, dt * 4); k.ma = k.a;
            k.air = Math.max(k.air, 0.1); k.v = Math.max(k.v, 160);   // once you're launched, you make it across
          } else if (k.air <= 0 && k.torp <= 0 && (dist > tr.hwAt(ni) + tr.edge || gp)) {
            k.fall = 1.1; k.drift = 0; k.dc = 0; this.on('fall', { id: k.id });
          } else if (k.air <= 0 && dist < tr.hwAt(ni) - 6) k.safe = ni;
          if (k.torp > 0) k.safe = ni;
        }
        if (!k.started && ni < N / 2) k.started = true;
        if (ni > N * 0.4 && ni < N * 0.6) k.half = true;
        if (k.started && prev > N * 0.8 && ni < N * 0.2 && k.half) this.lap(k);
        // Boost pads and jump ramps.
        for (const p of tr.pads) {
          const dx = k.x - p.x, dy = k.y - p.y, al = dx * Math.cos(p.a) + dy * Math.sin(p.a), ac = -dx * Math.sin(p.a) + dy * Math.cos(p.a);
          if (Math.abs(al) < 18 && Math.abs(ac) < 20 && k.air <= 0) { k.boost = Math.max(k.boost, 0.7); if (k.padCD <= 0) { k.padCD = 1; this.on('pad', { id: k.id }); } }
        }
        for (const r of tr.ramps) {
          const dx = k.x - r.x, dy = k.y - r.y, al = dx * Math.cos(r.a) + dy * Math.sin(r.a), ac = -dx * Math.sin(r.a) + dy * Math.cos(r.a);
          if (Math.abs(al) < 10 && Math.abs(ac) < r.hw && k.air <= 0 && k.v > 140 && Math.cos(angDiff(r.a, k.a)) > 0.3) { k.air = 0.55; this.on('jump', { id: k.id }); }
        }
        for (const sp of tr.spinners) {
          if (k.air > 0) break;
          const spA = spinnerAngle(this.t, sp.ph);
          const [d] = segDist(k.x, k.y, sp.x, sp.y, sp.x + Math.cos(spA) * sp.len, sp.y + Math.sin(spA) * sp.len);
          if (d < 12) this.hit(k, 'spin', null);
        }
      }
      // Item boxes: further back in the pack, better odds of a boost.
      if (!k.item && k.roll <= 0 && !k.done && k.air <= 0 && k.fall <= 0 && k.torp <= 0) for (const b of this.boxes) {
        if (b.t <= 0 && Math.hypot(b.x - k.x, b.y - k.y) < 18 && Math.abs(b.z - (k.z || 0)) < 0.5) {
          b.t = this.battle ? 4 : 3;
          this.giveItem(k, order);
          break;
        }
      }
      for (const s of this.traps) {
        if (s.life <= 0 || k.air > 0 || Math.hypot(s.x - k.x, s.y - k.y) > 17 || Math.abs((s.z || 0) - (k.z || 0)) > 0.5) continue;
        if (s.arm > 0 && s.owner === k.id) continue;
        if (s.team !== undefined && s.team === k.team && s.owner !== k.id) continue;
        this.hit(k, s.kind === 'chips' ? 'chips' : 'spin', s.owner);
        s.life = 0;
      }
    }
    this.stepDice(dt);
    // Bumping (not in time trials: nobody gets in your way).
    if (this.mode !== 'time') {
      const ks = this.karts.filter((k) => !k.out && k.air <= 0 && k.fall <= 0);
      for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
        const a = ks[i], b = ks[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (Math.abs((a.z || 0) - (b.z || 0)) > 0.5) continue;   // one of you is up on a block
        const r = (a.small > 0 || b.small > 0) ? 18 : 24;
        if (d < r && d > 0) {
          // A torpedo knocks you aside; in battle, ramming someone while boosting steals a balloon.
          if (a.torp > 0 && b.torp <= 0) { this.hit(b, 'spin', a.id); continue; }
          if (b.torp > 0 && a.torp <= 0) { this.hit(a, 'spin', b.id); continue; }
          if (this.battle) { if (a.boost > 0 && b.boost <= 0) this.steal(a, b); else if (b.boost > 0 && a.boost <= 0) this.steal(b, a); }
          // Heavy karts shove light ones out of the way.
          const ma = a.st.mass, mb = b.st.mass, nx = dx / d, ny = dy / d, ov = r - d;
          const pa = ov * mb / (ma + mb), pb = ov * ma / (ma + mb);
          a.x -= nx * pa; a.y -= ny * pa; b.x += nx * pb; b.y += ny * pb;
          if (ma > mb * 1.6 && b.hitCD <= 0) b.v *= 0.85; else if (mb > ma * 1.6 && a.hitCD <= 0) a.v *= 0.85;
        }
      }
    }
    this.checkOver();
  }

  /** Battle: boost into someone to take one of their balloons. */
  steal(a, b) {
    if (b.hitCD > 0 || b.shield > 0 || b.out || (a.team !== undefined && a.team === b.team)) return;
    b.balloons--; a.balloons = Math.min(5, a.balloons + 1); a.hits++;
    b.spin = 0.5; b.hitCD = 1.4; b.ouch = 1.2;
    this.on('steal', { id: a.id, from: b.id, balloon: true });
    this.on('pop', { id: b.id, left: b.balloons });
    if (b.balloons <= 0) { b.out = true; b.v = 0; b.item = null; b.place = this.karts.filter((o) => !o.out).length + 1; this.on('out', { id: b.id }); }
  }

  lap(k) {
    const lt = this.t - k.lapT0;
    k.lapT0 = this.t;
    if (lt > 1) k.best = k.best ? Math.min(k.best, lt) : lt;
    k.laps++; k.half = false;
    if (k.laps >= LAPS && !k.done) {
      k.done = true; k.finishT = this.t; k.total = this.t; k.place = this.finished.length + 1; k.dc = 0;
      this.finished.push(k.id);
      this.on('finish', { id: k.id, place: k.place, best: k.best });
    } else this.on('lap', { id: k.id, lap: k.laps + 1, time: lt });
  }

  stepDice(dt) {
    const tr = this.tr;
    const bounce = (d) => {
      const a0 = d.a;
      if (d.x < 10 || d.x > W - 10) { d.a = Math.PI - d.a; d.x = Math.max(10, Math.min(W - 10, d.x)); }
      if (d.y < 10 || d.y > H - 10) { d.a = -d.a; d.y = Math.max(10, Math.min(H - 10, d.y)); }
      for (const w of tr.walls || []) {
        const r = 8;
        if (d.x > w.x - r && d.x < w.x + w.w + r && d.y > w.y - r && d.y < w.y + w.h + r) {
          const pl = d.x - (w.x - r), pr = w.x + w.w + r - d.x, pt = d.y - (w.y - r), pb = w.y + w.h + r - d.y, m = Math.min(pl, pr, pt, pb);
          if (m === pl) { d.x = w.x - r; d.a = Math.PI - d.a; } else if (m === pr) { d.x = w.x + w.w + r; d.a = Math.PI - d.a; }
          else if (m === pt) { d.y = w.y - r; d.a = -d.a; } else { d.y = w.y + w.h + r; d.a = -d.a; }
        }
      }
      const c = tr.circle;
      if (c) {
        const dx = d.x - c.x, dy = d.y - c.y, dd = Math.hypot(dx, dy), lim = c.r - 10;
        if (dd > lim) { const nx = dx / dd, ny = dy / dd; d.x = c.x + nx * lim; d.y = c.y + ny * lim; const vx = Math.cos(d.a), vy = Math.sin(d.a), dot = vx * nx + vy * ny; d.a = Math.atan2(vy - 2 * dot * ny, vx - 2 * dot * nx); }
      }
      return d.a !== a0;
    };
    // Karts holding chips or oil behind them: a die that hits the pile is stopped (and so is the pile).
    const shields = this.karts.filter((k) => k.holding && (k.item === 'chips' || k.item === 'oil') && !k.out);
    for (const d of this.dice) {
      d.life -= dt; d.arm -= dt; d.rot += dt * 12;
      if (d.ace) {
        // Always after whoever's leading right now; flies over everything else.
        const ow = this.kart(d.owner) || {};
        const lead = this.leader(ow);
        if (lead) d.seek = lead.id;
      }
      if (!d.ace && shields.length) {
        const sh = shields.find((k) => k.id !== d.owner && Math.hypot(k.x - Math.cos(k.a) * 30 - d.x, k.y - Math.sin(k.a) * 30 - d.y) < 24);
        if (sh) { d.life = 0; sh.item = null; sh.uses = 0; sh.holding = false; this.on('block', { id: sh.id, held: true }); continue; }
      }
      const tgt = d.seek && this.kart(d.seek);
      if (tgt && !tgt.out && !tgt.done) {
        // Seeking die: follows the road toward its target, then homes in when close.
        let tx = tgt.x, ty = tgt.y;
        if (!this.battle && Math.hypot(tgt.x - d.x, tgt.y - d.y) > 220) {
          const { N, path } = tr;
          let bi = d.idx, bd = 1e12;
          for (let o = -6; o <= 24; o++) { const j = (d.idx + o + N) % N, dd = (path[j][0] - d.x) ** 2 + (path[j][1] - d.y) ** 2; if (dd < bd) { bd = dd; bi = j; } }
          d.idx = bi; [tx, ty] = tr.side(bi + 8, 0);
        } else if (this.battle && !sight(tr, d.x, d.y, tgt.x, tgt.y)) { const wp = route(tr, d, tgt); tx = wp.x; ty = wp.y; }
        d.a += angDiff(d.a, Math.atan2(ty - d.y, tx - d.x)) * Math.min(1, dt * 6);
      }
      d.x += Math.cos(d.a) * d.v * dt; d.y += Math.sin(d.a) * d.v * dt;
      if (d.ace) {
        const t = tgt && !tgt.done && !tgt.out ? tgt : null;
        if (!t) { d.life = Math.min(d.life, 0.01); continue; }
        if (Math.hypot(t.x - d.x, t.y - d.y) < 34) {
          // Boom: the leader spins out, and anyone right next to them too.
          for (const k of this.karts) if (k.id !== d.owner && Math.hypot(k.x - t.x, k.y - t.y) < 70) { const sh = k.shield; this.hit(k, 'ace', d.owner); if (!sh && k === t) { k.spin = 1.6; k.v *= 0.2; } }
          this.on('boom', { x: t.x, y: t.y, id: t.id });
          d.life = 0;
        }
        continue;
      }
      if (this.battle) {
        if (bounce(d)) d.bounces++;
        if (tr.blocks?.length) {
          const L = levelAt(tr, d.x, d.y, d.z || 0);
          if (L.block) {
            // A die rolling along the floor bounces off a block's side.
            const w = L.block, pl = d.x - w.x, pr = w.x + w.w - d.x, pt = d.y - w.y, pb = w.y + w.h - d.y, m = Math.min(pl, pr, pt, pb);
            if (m === pl || m === pr) { d.a = Math.PI - d.a; d.x = m === pl ? w.x - 2 : w.x + w.w + 2; } else { d.a = -d.a; d.y = m === pt ? w.y - 2 : w.y + w.h + 2; }
            d.bounces++;
          } else d.z = Math.max(0, L.z);
        }
        if (d.bounces > 6) d.life = 0;
      }
      else {
        const { N, path } = tr;
        let bi = d.idx, bd = 1e12;
        for (let o = -8; o <= 24; o++) { const j = (d.idx + o + N) % N, dd = (path[j][0] - d.x) ** 2 + (path[j][1] - d.y) ** 2; if (dd < bd) { bd = dd; bi = j; } }
        d.idx = bi;
        if (tr.gapAt(bi) && Math.sqrt(bd) < tr.hw[bi] + 20) d.life = 0;            // dropped into a gap
        else if (!tgt && Math.sqrt(bd) > tr.hw[bi] - 4) {
          // A plain die keeps rolling until it hits something: off the curb it bounces back in (a few times).
          const [cx, cy] = path[bi], ta = tr.tangent(bi);
          const nx = (d.x - cx) / Math.sqrt(bd), ny = (d.y - cy) / Math.sqrt(bd);
          const vx = Math.cos(d.a), vy = Math.sin(d.a), dot = vx * nx + vy * ny;
          if (dot > 0) { d.a = Math.atan2(vy - 2 * dot * ny, vx - 2 * dot * nx); d.bounces++; this.on('bump', { x: d.x, y: d.y }); }
          d.x = cx + nx * (tr.hw[bi] - 5); d.y = cy + ny * (tr.hw[bi] - 5);
          if (d.bounces > 5 || ta === undefined) d.life = 0;
        }
        // Spinners knock dice out too.
        for (const sp of tr.spinners || []) if (Math.hypot(sp.x - d.x, sp.y - d.y) < 26) d.life = 0;
      }
      for (const k of this.karts) {
        if (k.out || (d.arm > 0 && k.id === d.owner) || (d.team !== undefined && d.team === k.team && k.id !== d.owner) || Math.abs((d.z || 0) - (k.z || 0)) > 0.5) continue;
        if (Math.hypot(k.x - d.x, k.y - d.y) < 20) { this.hit(k, 'spin', d.owner); d.life = 0; break; }
      }
    }
    this.dice = this.dice.filter((d) => d.life > 0);
  }

  checkOver() {
    if (this.over) return;
    if (this.battle) {
      const alive = this.karts.filter((k) => !k.out);
      const peopleLeft = this.karts.some((k) => !k.bot && !k.cpu && !k.out);
      const hasPeople = this.karts.some((k) => !k.bot && !k.cpu);
      if (alive.length <= 1 || this.t >= BATTLE_SECS || (hasPeople && !peopleLeft)) {
        const order = this.standings();
        order.forEach((k, i) => { if (!k.out) k.place = i + 1; });
        this.finished = [...this.karts].sort((a, b) => a.place - b.place).map((k) => k.id);
        this.over = { order: this.finished, at: this.t };
      }
      return;
    }
    // A race ends when every person is home, or 12 seconds after the first kart finishes
    // (time trial: when everyone has done their laps).
    const people = this.karts.filter((k) => !k.bot && !k.cpu);
    const firstAt = this.finished.length ? this.kart(this.finished[0]).finishT : null;
    const allHome = people.length ? people.every((k) => k.done) : this.karts.every((k) => k.done);
    const late = this.mode === 'time' ? this.t > 300 : firstAt !== null && this.t - firstAt > 12;
    if (this.karts.every((k) => k.done) || allHome || late) {
      for (const k of this.standings()) if (!k.done) { k.done = true; k.place = this.finished.length + 1; this.finished.push(k.id); }
      this.over = { order: [...this.finished], at: this.t };
    }
  }

  /** Finished? Keep the karts rolling slowly so the screen doesn't freeze. */
  stepIdle(dt) {
    for (const k of this.karts) {
      if (k.spin > 0) { k.spin = Math.max(0, k.spin - dt); k.a += 11 * dt; }
      if (k.ouch > 0) k.ouch -= dt;
      k.v *= Math.pow(0.4, dt);
      k.x = Math.max(10, Math.min(W - 10, k.x + Math.cos(k.a) * k.v * dt));
      k.y = Math.max(10, Math.min(H - 10, k.y + Math.sin(k.a) * k.v * dt));
    }
  }
}
