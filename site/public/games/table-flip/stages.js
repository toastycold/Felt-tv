// Table Flip: the ten maps. y = 0 is the main tabletop, up is negative. Solids are thick blocks you
// can hang off; plats are thin and you can jump up through them. `tick` runs a map's own surprises.
const sin = Math.sin;
export const STAGES = [
  { id: 'cardtable', name: 'Game Night', where: 'The card table', note: 'Two stacks of chips and a card laid across the top.', sky: 'lamp',
    solids: [{ x: -440, y: 0, w: 880, h: 150, k: 'felt' }],
    plats: [{ x: -250, y: -135, w: 170, k: 'chips' }, { x: 250, y: -135, w: 170, k: 'chips' }, { x: 0, y: -262, w: 210, k: 'card' }] },
  { id: 'chess', name: 'Split Decision', where: 'A folding chessboard', note: 'The board is open a crack. A bishop slides across the gap.', sky: 'study',
    solids: [{ x: -520, y: 0, w: 430, h: 130, k: 'check' }, { x: 90, y: 0, w: 430, h: 130, k: 'check' }],
    plats: [{ x: 0, y: -120, w: 130, k: 'bishop', mv: { ax: 230, ay: 0, per: 620 } }, { x: -400, y: -190, w: 130, k: 'wood' }, { x: 400, y: -190, w: 130, k: 'wood' }] },
  { id: 'shelf', name: 'Overdue', where: 'The bookshelf', note: 'Tall and narrow. Books slide in and out of the shelf.', sky: 'library',
    solids: [{ x: -340, y: 0, w: 680, h: 170, k: 'books' }],
    plats: [{ x: -300, y: -120, w: 170, k: 'book', mv: { ax: 70, ay: 0, per: 420 } }, { x: 300, y: -210, w: 170, k: 'book', mv: { ax: -70, ay: 0, per: 420 } }, { x: -230, y: -320, w: 170, k: 'book', mv: { ax: 70, ay: 0, per: 500 } }] },
  { id: 'toaster', name: 'Burnt Toast', where: 'The kitchen counter', note: 'Stand on the toaster when it dings and you’re going up.', sky: 'kitchen', hazard: 'Toaster launch',
    solids: [{ x: -500, y: 0, w: 1000, h: 120, k: 'counter' }, { x: -110, y: -92, w: 220, h: 92, k: 'toaster' }],
    plats: [{ x: -350, y: -165, w: 160, k: 'plate' }, { x: 350, y: -165, w: 160, k: 'plate' }],
    tick: (w) => { const t = w.t % 660; if (t === 560) w.ev('ding', 0, -120); if (t === 620) { w.ev('toast', 0, -110); w.zone(-100, -190, 200, 110, { dmg: 8, ang: 90, b: 19, g: 5 }); } } },
  { id: 'bath', name: 'Bath Time', where: 'The bathtub', note: 'No solid ground. Everything floats, and it sinks a little when you land.', sky: 'bath',
    solids: [], ledges: 1,
    plats: [{ x: 0, y: 0, w: 380, k: 'raft', bob: 8, sink: 1, hang: 1 }, { x: -410, y: -20, w: 210, k: 'sponge', bob: 13, sink: 1, hang: 1 }, { x: 410, y: -20, w: 210, k: 'sponge', bob: 13, sink: 1, hang: 1 }, { x: -205, y: -170, w: 130, k: 'bubble', bob: 18 }, { x: 205, y: -170, w: 130, k: 'bubble', bob: 18 }, { x: 0, y: -300, w: 130, k: 'bubble', bob: 18 }] },
  { id: 'train', name: 'Express Line', where: 'The toy train set', note: 'A train comes through. Ride the roof, or be under it and regret it.', sky: 'attic', hazard: 'The 5:15',
    solids: [{ x: -470, y: 0, w: 940, h: 140, k: 'track' }],
    plats: [{ x: -300, y: -200, w: 180, k: 'signal' }, { x: 300, y: -200, w: 180, k: 'signal' }],
    tick: (w) => { const t = w.t % 900; if (t === 420) w.ev('whistle', -700, -40);
      if (t === 500) w.addPlat({ x: -1100, y: -84, w: 330, life: 300, k: 'train', vx: 8 });
      const p = w.temps.find((q) => q.k === 'train'); if (p) { const front = p.x + p.w / 2; w.zone(front - 26, -80, 60, 76, { dmg: 9, ang: 50, b: 10, g: 7, key: 'train' }); } } },
  { id: 'bench', name: 'Some Assembly', where: 'The workbench', note: 'A hammer swings through the middle. It keeps perfect time, so learn it.', sky: 'garage', hazard: 'Swinging hammer',
    solids: [{ x: -460, y: 0, w: 920, h: 140, k: 'bench' }],
    plats: [{ x: -270, y: -150, w: 170, k: 'ruler' }, { x: 270, y: -150, w: 170, k: 'ruler' }],
    pend: { x: 0, y: -620, len: 505, amp: 0.95, per: 300 },
    tick: (w) => { const p = w.pend(); if (Math.abs(p.v) > 0.004) w.zone(p.x - 42, p.y - 34, 84, 68, { dmg: 11, ang: 48, b: 9, g: 9, key: 'hammer', dir: Math.sign(p.v) }); } },
  { id: 'fan', name: 'Ceiling Fan', where: 'Way up there', note: 'Four blades go round and round. Keep up or fall off.', sky: 'night',
    solids: [{ x: -170, y: 0, w: 340, h: 90, k: 'motor' }],
    plats: [0, 1, 2, 3].map((i) => ({ x: 0, y: -70, w: 190, k: 'blade', orb: { rx: 400, ry: 165, per: 1100, ph: i / 4 } })) },
  { id: 'ginger', name: 'Gingerbread Roof', where: 'The holiday table', note: 'Icing is slippery. Gumdrops are bouncy. Merry Christmas.', sky: 'snow', ice: 1,
    solids: [{ x: -430, y: 0, w: 860, h: 140, k: 'ginger' }],
    plats: [{ x: -290, y: -130, w: 150, k: 'candy' }, { x: 290, y: -130, w: 150, k: 'candy' }, { x: 0, y: -210, w: 150, k: 'cookie' }],
    pads: [{ x: -385, y: 0, w: 56, up: 19 }, { x: 385, y: 0, w: 56, up: 19 }] },
  { id: 'blank', name: 'Blank Page', where: 'A sheet of graph paper', note: 'Flat. Nothing moves. Nobody to blame.', sky: 'paper',
    solids: [{ x: -480, y: 0, w: 960, h: 60, k: 'paper' }], plats: [] },
];
export const stageById = (id) => STAGES.find((s) => s.id === id) || STAGES[0];
void sin;
