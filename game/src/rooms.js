// BLINK — seven houses, twenty-eight rooms, and a thief still inside.
// Each room is a themed shelf-wall: rows of shelves, a window or arch,
// hanging things, and a floor row, filled procedurally from the room's
// seed with that theme's objects. The last room of every house is a boss
// room: the house's Blinker lives there, blinks faster, swaps and morphs
// things, and sometimes blinks a decoy — the thief's hand darts in and
// touches nothing at all.
'use strict';

const HOUSES = [
  { name: 'House of Breakfast', rooms: [0, 1, 2, 3] },
  { name: 'House of Gardens', rooms: [4, 5, 6, 7] },
  { name: 'House of Night', rooms: [8, 9, 10, 11] },
  { name: 'House of Voyages', rooms: [12, 13, 14, 15] },
  { name: 'House of Winter', rooms: [16, 17, 18, 19] },
  { name: 'House of the Circus', rooms: [20, 21, 22, 23] },
  { name: 'House of Lost Things', rooms: [24, 25, 26, 27] },
];

// diffs: changes to catch to clear the room. blinkMs: time between blinks
// on the middle difficulty. subtle: 0 obvious changes, 1 mixed, 2 sneaky
// ones (marks, facing, small size) join the pool.
const ROOMS = [
  { name: 'The Pantry', house: 0, kinds: ['jar', 'bottle', 'cup', 'teapot', 'cake'],
    wall: '#7a4a2c', wall2: '#96603a', shelf: '#5a3a22', accent: '#e8a33d',
    diffs: 5, blinkMs: 9000, subtle: 0, objects: 42,
    blurb: 'Jars, bottles and one smug teapot. The room is just learning to blink.' },
  { name: 'The Reading Nook', house: 0, kinds: ['book', 'lamp', 'clock', 'cup', 'cat', 'picture'],
    wall: '#4a3566', wall2: '#5d4480', shelf: '#37264e', accent: '#d96c9e',
    diffs: 6, blinkMs: 8500, subtle: 0, objects: 48,
    blurb: 'Books lean, the cat pretends to sleep, the clock lies about the hour.' },
  { name: 'The Jam Cupboard', house: 0, kinds: ['jar', 'candle', 'cup', 'mushroom', 'cake', 'bell'],
    wall: '#6e3b52', wall2: '#874a66', shelf: '#522a3c', accent: '#f2c14e',
    diffs: 7, blinkMs: 8000, subtle: 1, objects: 62,
    blurb: 'Preserves in rows, candles between them, and a thief with a sweet tooth.' },
  { name: 'BOSS: The Breakfast Blinker', house: 0, boss: true,
    kinds: ['cup', 'teapot', 'cake', 'jar', 'cat', 'clock', 'flower'],
    wall: '#8a3324', wall2: '#a8442f', shelf: '#66251a', accent: '#f2c14e',
    diffs: 8, blinkMs: 7000, subtle: 1, objects: 54, decoy: 0.3,
    blurb: 'It blinks over toast. Sometimes it blinks and changes nothing — accuse nothing, if you dare.' },
  { name: 'The Greenhouse', house: 1, kinds: ['plant', 'flower', 'tree', 'jar', 'balloon'],
    wall: '#2e5d46', wall2: '#3a7357', shelf: '#224733', accent: '#a8d86e',
    diffs: 6, blinkMs: 8500, subtle: 1, objects: 50,
    blurb: 'Everything grows here, including, occasionally, an extra petal.' },
  { name: 'The Potting Shed', house: 1, kinds: ['plant', 'key', 'umbrella', 'jar', 'owl', 'flower'],
    wall: '#5d5a2e', wall2: '#73703a', shelf: '#47451f', accent: '#e8a33d',
    diffs: 7, blinkMs: 8000, subtle: 1, objects: 54,
    blurb: 'Keys, umbrellas and an owl who has seen the blink and says nothing.' },
  { name: 'The Bee Wall', house: 1, kinds: ['flower', 'snail', 'mushroom', 'jar', 'tree', 'bell'],
    wall: '#4d5d26', wall2: '#617538', shelf: '#39461c', accent: '#f2c14e',
    diffs: 8, blinkMs: 7500, subtle: 1, objects: 66,
    blurb: 'Honey jars, snails at full speed, and a hand that keeps swapping the flowers.' },
  { name: 'BOSS: The Garden Blinker', house: 1, boss: true,
    kinds: ['flower', 'plant', 'tree', 'cat', 'balloon', 'umbrella', 'owl'],
    wall: '#1f4d3a', wall2: '#28614a', shelf: '#173b2c', accent: '#d96c9e',
    diffs: 9, blinkMs: 6500, subtle: 1, objects: 60, decoy: 0.35,
    blurb: 'It hides behind the flowers and blinks the whole garden at you.' },
  { name: 'The Observatory', house: 2, kinds: ['star', 'moon', 'rocket', 'book', 'lamp', 'clock'],
    wall: '#232a52', wall2: '#2e3868', shelf: '#1a2040', accent: '#f2c14e',
    diffs: 7, blinkMs: 8000, subtle: 1, objects: 56,
    blurb: 'Stars gain points. Moons lose craters. The rocket is not to be trusted.' },
  { name: 'The Music Room', house: 2, kinds: ['guitar', 'lamp', 'picture', 'chair', 'cat', 'balloon'],
    wall: '#5c2e4d', wall2: '#723a5f', shelf: '#47233c', accent: '#e8a33d',
    diffs: 8, blinkMs: 7500, subtle: 2, objects: 58,
    blurb: 'Guitars gain strings mid-song. The chairs turn to listen.' },
  { name: 'The Candle Stair', house: 2, kinds: ['candle', 'key', 'owl', 'book', 'gem', 'clock'],
    wall: '#33244d', wall2: '#433064', shelf: '#261a3a', accent: '#ff9a3d',
    diffs: 9, blinkMs: 7000, subtle: 2, objects: 70,
    blurb: 'A stair of candles. Every blink, one flame is somewhere it was not.' },
  { name: 'BOSS: The Night Blinker', house: 2, boss: true,
    kinds: ['moon', 'star', 'owl', 'cat', 'lamp', 'clock', 'key'],
    wall: '#191233', wall2: '#241b42', shelf: '#120d26', accent: '#b9a8dd',
    diffs: 10, blinkMs: 6000, subtle: 2, objects: 64, decoy: 0.4,
    blurb: 'The dark itself blinks. Half its blinks are lies told in the dark.' },
  { name: 'The Harbour Office', house: 3, kinds: ['boat', 'fish', 'house', 'lamp', 'key', 'picture'],
    wall: '#24506b', wall2: '#2f6486', shelf: '#1a3c52', accent: '#7fd4c1',
    diffs: 8, blinkMs: 7500, subtle: 2, objects: 60,
    blurb: 'Boats change their sails. Fish change their stripes. Tides change everything else.' },
  { name: 'The Toy Attic', house: 3, kinds: ['rocket', 'balloon', 'cake', 'star', 'house', 'umbrella', 'key'],
    wall: '#6b3a5c', wall2: '#834a72', shelf: '#522c46', accent: '#f2c14e',
    diffs: 9, blinkMs: 7000, subtle: 2, objects: 66,
    blurb: 'Every toy up here was left mid-game, and the game is still going.' },
  { name: 'The Map Room', house: 3, kinds: ['anchor', 'boat', 'gem', 'picture', 'key', 'candle'],
    wall: '#2c4a5e', wall2: '#395d75', shelf: '#203847', accent: '#e8a33d',
    diffs: 10, blinkMs: 6500, subtle: 2, objects: 74,
    blurb: 'Anchors, charts and gems. The thief redraws the coast while you blink.' },
  { name: 'BOSS: The Voyage Blinker', house: 3, boss: true,
    kinds: ['cat', 'owl', 'moon', 'key', 'clock', 'rocket', 'boat', 'cake', 'guitar', 'star'],
    wall: '#3d1030', wall2: '#52173f', shelf: '#2c0b22', accent: '#ff8a7a',
    diffs: 12, blinkMs: 5500, subtle: 2, objects: 74, decoy: 0.45,
    blurb: 'It has sailed every shelf in the house and stolen from all of them.' },
  { name: 'The Snow Porch', house: 4, kinds: ['candle', 'bell', 'tree', 'cup', 'snail', 'lamp'],
    wall: '#33506b', wall2: '#416582', shelf: '#274052', accent: '#bfe3ea',
    diffs: 9, blinkMs: 7000, subtle: 2, objects: 64,
    blurb: 'Boots by the door, bells on the rail, wet footprints that were not there before.' },
  { name: 'The Mitten Drawer', house: 4, kinds: ['balloon', 'crown', 'cup', 'cat', 'gem', 'book'],
    wall: '#4a3a6b', wall2: '#5d4a85', shelf: '#372a52', accent: '#d96c9e',
    diffs: 10, blinkMs: 6500, subtle: 2, objects: 68,
    blurb: 'Everything in pairs, until the blink. Then one of every pair is lying.' },
  { name: 'The Frozen Fountain', house: 4, kinds: ['gem', 'moon', 'fish', 'candle', 'star', 'anchor'],
    wall: '#1f3d54', wall2: '#2a5069', shelf: '#172f40', accent: '#7fd4c1',
    diffs: 11, blinkMs: 6000, subtle: 2, objects: 76,
    blurb: 'Gems frozen mid-splash. The thief chips one loose per blink.' },
  { name: 'BOSS: The Winter Blinker', house: 4, boss: true,
    kinds: ['candle', 'bell', 'gem', 'owl', 'moon', 'crown', 'tree', 'key'],
    wall: '#14283d', wall2: '#1d3752', shelf: '#0e1d2c', accent: '#bfe3ea',
    diffs: 13, blinkMs: 5200, subtle: 2, objects: 82, decoy: 0.45,
    blurb: 'Its hand is cold, quick, and already inside your coat pocket.' },
  { name: 'The Ticket Booth', house: 5, kinds: ['drum', 'balloon', 'crown', 'bell', 'cake', 'star'],
    wall: '#7a2e35', wall2: '#94404a', shelf: '#5c2229', accent: '#f2c14e',
    diffs: 10, blinkMs: 6500, subtle: 2, objects: 72,
    blurb: 'Drums, crowns and tickets. The thief works the booth between blinks.' },
  { name: 'The Prop Trunk', house: 5, kinds: ['guitar', 'umbrella', 'crown', 'gem', 'rocket', 'cat', 'drum'],
    wall: '#5e2e5c', wall2: '#753b72', shelf: '#472345', accent: '#ff8a7a',
    diffs: 11, blinkMs: 6000, subtle: 2, objects: 78,
    blurb: 'Every prop from every act, swapped around by a hand in a white glove.' },
  { name: 'The Hall of Mirrors', house: 5, kinds: ['gem', 'moon', 'owl', 'candle', 'crown', 'picture', 'key'],
    wall: '#2e2e5c', wall2: '#3d3d75', shelf: '#222247', accent: '#d96c9e',
    diffs: 12, blinkMs: 5600, subtle: 2, objects: 84,
    blurb: 'Half the room is reflection. The thief only ever touches the real half.' },
  { name: 'BOSS: The First Blinker', house: 5, boss: true,
    kinds: ['cat', 'owl', 'moon', 'key', 'clock', 'rocket', 'crown', 'gem', 'drum', 'candle', 'anchor', 'snail'],
    wall: '#2c0b22', wall2: '#401231', shelf: '#1f0818', accent: '#ff8a7a',
    diffs: 15, blinkMs: 4800, subtle: 2, objects: 92, decoy: 0.5,
    blurb: 'The eye that taught every room to blink, and the hand that taught it to steal.' },
  { name: 'The Coat Closet', house: 6, kinds: ['umbrella', 'key', 'chair', 'lamp', 'book', 'cat'],
    wall: '#4d3a2e', wall2: '#614a3a', shelf: '#3a2c22', accent: '#e8a33d',
    diffs: 12, blinkMs: 5400, subtle: 2, objects: 84,
    blurb: 'Coats, umbrellas, and a cat who has seen the hand come out of the dark.' },
  { name: 'The Lost & Found', house: 6,
    kinds: ['key', 'gem', 'crown', 'umbrella', 'clock', 'guitar', 'balloon'],
    wall: '#3d4a2e', wall2: '#4f603c', shelf: '#2c3822', accent: '#f2c14e',
    diffs: 13, blinkMs: 5100, subtle: 2, objects: 90,
    blurb: 'Everything anyone ever lost is here. He is helping himself to it, one blink at a time.' },
  { name: 'The Key Cabinet', house: 6, kinds: ['key', 'bell', 'candle', 'jar', 'gem', 'owl'],
    wall: '#2e3d4d', wall2: '#3c5064', shelf: '#222f3d', accent: '#7fd4c1',
    diffs: 14, blinkMs: 4800, subtle: 2, objects: 96,
    blurb: 'Ninety-six things and most of them keys. One of them opens the door he came in by.' },
  { name: 'BOSS: The Landlord', house: 6, boss: true,
    kinds: ['cat', 'owl', 'key', 'clock', 'crown', 'gem', 'moon', 'candle', 'anchor', 'rocket', 'drum', 'snail'],
    wall: '#1c1428', wall2: '#2a1e3d', shelf: '#140e1f', accent: '#e8a33d',
    diffs: 16, blinkMs: 4400, subtle: 2, objects: 104, decoy: 0.5,
    blurb: 'He was never hiding in the room. He owns the room. Every blink, he rearranges his property.' },
];

const DIFFICULTIES = [
  { id: 'gentle', name: 'Gentle', blinkScale: 1.45, diffDelta: -1, lives: 4,
    note: 'Slower blinks, one fewer change, four lives.' },
  { id: 'steady', name: 'Steady', blinkScale: 1.0, diffDelta: 0, lives: 3,
    note: 'The room as it intends to be blinked at.' },
  { id: 'frenzied', name: 'Frenzied', blinkScale: 0.68, diffDelta: 2, lives: 3,
    note: 'Fast blinks, two extra changes, double score.' },
];

// Lay a room out: shelf rows across the wall, each shelf a run of objects
// with jittered spacing, plus a floor row of bigger things. Returns the
// object list; every object carries its five traits and its click radius.
function buildRoom(roomIdx, seedText) {
  const room = ROOMS[roomIdx];
  const rng = makeRng(seedText + '|' + room.name);
  const W = 1160, H = 640;
  const objects = [];
  const rows = 4;
  const shelfYs = [];
  for (let r = 0; r < rows; r++) shelfYs.push(150 + r * 118);
  const perRow = Math.ceil(room.objects / rows);
  let id = 0;
  for (let r = 0; r < rows; r++) {
    const yBase = shelfYs[r];
    const n = r === rows - 1 ? room.objects - perRow * (rows - 1) : perRow;
    const margin = 64;
    const step = (W - margin * 2) / n;
    for (let i = 0; i < n; i++) {
      const big = r === rows - 1;
      const base = big ? 46 : 36;
      const size = Math.min(rng.range(base, base + 14), Math.max(26, step * 0.86));
      objects.push({
        id: id++,
        kind: rng.pick(room.kinds),
        x: margin + step * (i + 0.5) + rng.range(-step * 0.16, step * 0.16),
        y: yBase - size * 0.72 + rng.range(-4, 4),
        size,
        colorIdx: rng.int(0, PALETTE.length - 1),
        marks: rng.int(1, 5),
        flip: rng.chance(0.5),
        rot: 0,
        present: true,
        shelf: r,
      });
    }
  }
  return { room, objects, shelfYs, W, H };
}

// The wall behind the objects: gradient, wallpaper diamonds, an arched
// window with the house's accent sky, shelf boards with brackets, a rug.
function paintBackdrop(ctx, built) {
  const { room, shelfYs, W, H } = built;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, room.wall2);
  grad.addColorStop(1, room.wall);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#ffffff';
  for (let x = 30; x < W; x += 74) {
    for (let y = 26; y < H - 60; y += 74) {
      ctx.beginPath();
      ctx.moveTo(x, y - 13); ctx.lineTo(x + 13, y); ctx.lineTo(x, y + 13); ctx.lineTo(x - 13, y);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();

  // arched window, top centre, with a crescent and stars
  const wx = W / 2, wy = 26, ww = 210, wh = 118;
  ctx.fillStyle = '#171233';
  ctx.beginPath();
  ctx.moveTo(wx - ww / 2, wy + wh);
  ctx.lineTo(wx - ww / 2, wy + ww / 2);
  ctx.arc(wx, wy + ww / 2, ww / 2, Math.PI, 0);
  ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = room.accent; ctx.lineWidth = 6; ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#f2e3ac';
  blob(ctx, wx + 42, wy + 52, 26, 26);
  ctx.fillStyle = '#171233';
  blob(ctx, wx + 56, wy + 42, 22, 22);
  ctx.fillStyle = '#fff8ea';
  const starPts = [[-70, 40], [-30, 78], [8, 34], [-52, 96], [72, 88], [30, 96]];
  for (const [dx, dy] of starPts) blob(ctx, wx + dx, wy + dy, 3.2, 3.2);
  ctx.restore();
  ctx.strokeStyle = room.accent; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(wx, wy + 6); ctx.lineTo(wx, wy + wh); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx - ww / 2, wy + wh - 34); ctx.lineTo(wx + ww / 2, wy + wh - 34); ctx.stroke();

  // bunting under the window — circus rooms only, elsewhere it is clutter
  if (room.house === 5) {
  ctx.strokeStyle = '#00000044'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(40, 58); ctx.quadraticCurveTo(W / 2, 128, W - 40, 58); ctx.stroke();
  for (let i = 0; i < 15; i++) {
    const t = (i + 0.5) / 15;
    const x = 40 + (W - 80) * t;
    const y = 58 + Math.sin(t * Math.PI) * 44;
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    tri(ctx, x - 15, y, x + 15, y, x, y + 30);
  }
  }

  // shelves with brackets and a soft shadow line
  for (const y of shelfYs) {
    ctx.fillStyle = '#00000038';
    ctx.fillRect(44, y + 13, W - 88, 9);
    ctx.fillStyle = room.shelf;
    rr(ctx, 40, y, W - 80, 15, 5); ctx.fill();
    ctx.fillStyle = shade(room.shelf, 32);
    rr(ctx, 40, y, W - 80, 5, 3); ctx.fill();
    ctx.fillStyle = shade(room.shelf, -22);
    for (const bx of [110, W / 2 - 14, W - 138]) {
      tri(ctx, bx, y + 15, bx + 28, y + 15, bx + 14, y + 40);
    }
  }

  // floor: planks with perspective seams, a baseboard, then the rug
  ctx.fillStyle = shade(room.wall, -38);
  ctx.fillRect(0, H - 44, W, 44);
  ctx.fillStyle = shade(room.wall, -18);
  ctx.fillRect(0, H - 50, W, 7);
  ctx.strokeStyle = '#00000040'; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + (i - 5) * 74, H - 44);
    ctx.lineTo(W / 2 + (i - 5) * 128, H);
    ctx.stroke();
  }
  ctx.fillStyle = room.accent;
  ctx.globalAlpha = 0.5;
  blob(ctx, W / 2, H - 20, 330, 20);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#fff8ea88'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(W / 2, H - 20, 268, 14, 0, 0, Math.PI * 2); ctx.stroke();

  // vignette: the corners of the room stay dark, where he waits
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.72);
  vig.addColorStop(0, 'rgba(10,6,24,0)');
  vig.addColorStop(1, 'rgba(10,6,24,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function paintObject(ctx, obj, t) {
  if (!obj.present) return;
  const bob = Math.sin(t / 900 + obj.id * 1.7) * 1.6;
  ctx.save();
  ctx.translate(obj.x, obj.y + bob);
  // soft shadow on the shelf
  ctx.fillStyle = '#00000033';
  blob(ctx, 0, obj.size * 0.94 - bob, obj.size * 0.78, obj.size * 0.16);
  if (obj.flip) ctx.scale(-1, 1);
  if (obj.rot) ctx.rotate(obj.rot);
  ctx.scale(obj.size, obj.size);
  ctx.lineJoin = 'round';
  PAINTERS[obj.kind](ctx, PALETTE[obj.colorIdx], obj.marks);
  ctx.restore();
}
