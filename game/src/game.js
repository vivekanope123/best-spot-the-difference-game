// BLINK — game logic.
//
// Every time the room blinks, a thief's hand darts in and changes one
// thing — grab his wrist before the lids close. 28 rooms, 7 bosses.
//
// As the eyelids sweep shut the gloved hand recolours, grows, turns,
// tilts, swaps, morphs or pockets exactly one object, and leaves his
// FINGERPRINT on it — a gold smudge that fades in under three seconds,
// so the glimpse is all you get. Boss Blinkers sometimes send the hand
// in empty and fingerprint something they never changed, so a smudge
// proves a touch, never a change: then the brave move is the "Nothing
// changed" button. Miss a change and it settles; three settled changes
// end the room. Every catch files an evidence photo, before and after.
// Tools: hint glimmer, freeze, lens, and the Ghost of the room as it
// was. Modes: the 28-room campaign across seven houses (the last boss
// is the Landlord — he owns the room), Endless Blink, the Daily Room.
'use strict';

const canvas = document.getElementById('room');
const ctx = canvas.getContext('2d');
const panel = document.getElementById('panel');
const banner = document.getElementById('banner');
const toast = document.getElementById('toast');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = params.get('seed') || 'blink';

const ACHIEVEMENTS = [
  { id: 'first', name: 'First Catch', note: 'Catch your first change.' },
  { id: 'streak5', name: 'Hot Eyes', note: 'Reach a ×5 streak.' },
  { id: 'streak10', name: 'Unblinking', note: 'Reach a ×10 streak.' },
  { id: 'fast', name: 'Blink And You Missed It', note: 'Catch a change within 1.5 seconds of the blink.' },
  { id: 'decoy', name: 'Nothing, Correctly', note: 'Call a boss decoy bluff.' },
  { id: 'house1', name: 'Breakfast Served', note: 'Clear the House of Breakfast.' },
  { id: 'house2', name: 'Green Thumb', note: 'Clear the House of Gardens.' },
  { id: 'house3', name: 'Night Owl', note: 'Clear the House of Night.' },
  { id: 'house4', name: 'Safe Harbour', note: 'Clear the House of Voyages.' },
  { id: 'perfect', name: 'Flawless Room', note: 'Clear a room with no wrong accusation.' },
  { id: 'lens', name: 'Under The Lens', note: 'Catch a change while the lens is up.' },
  { id: 'frenzied', name: 'Frenzy', note: 'Clear any room on Frenzied.' },
  { id: 'swap', name: 'Musical Chairs', note: 'Catch the thief swapping two things.' },
  { id: 'morph', name: 'It Was A Cat A Second Ago', note: 'Catch a thing the thief morphed.' },
  { id: 'tilt', name: 'Crooked Picture', note: 'Catch a thing the thief tilted.' },
  { id: 'ghost', name: 'Room As It Was', note: 'Catch a change with the Ghost up.' },
  { id: 'hand', name: 'Saw The Hand', note: 'Catch a change within 1 second — you saw where the hand went.' },
  { id: 'house5', name: 'Thawed Out', note: 'Clear the House of Winter.' },
  { id: 'house6', name: 'Encore', note: 'Clear the House of the Circus and beat the First Blinker.' },
  { id: 'house7', name: 'Evicted', note: 'Clear the House of Lost Things and beat the Landlord.' },
  { id: 'wrist', name: 'Grabbed His Wrist', note: 'Click the glove mid-dart and hold the eyelids open.' },
  { id: 'album', name: 'Evidence Album', note: 'File 25 evidence photos of caught changes.' },
  { id: 'endless5', name: 'Still Blinking', note: 'Clear 5 rooms in one Endless Blink run.' },
  { id: 'endless10', name: 'He Lives Here Now', note: 'Clear 10 rooms in one Endless Blink run.' },
  { id: 'daily', name: 'Today\u2019s Room', note: 'Clear the Daily Room.' },
  { id: 'decoy5', name: 'Bluff-Proof', note: 'Call 5 decoy blinks correctly.' },
  { id: 'allstars', name: 'Every House Lit', note: 'Earn at least one star in all 28 rooms.' },
  { id: 'print', name: 'Fresh Fingerprint', note: 'Catch a change while his fingerprint smudge is still fading.' },
];

const save = loadSave();
function loadSave() {
  try {
    const raw = localStorage.getItem('blink-save-v2');
    if (raw) return JSON.parse(raw);
  } catch (e) { /* fresh save below */ }
  return { stars: {}, best: {}, achievements: {}, difficulty: 'steady', totalScore: 0, decoys: 0, dailyDone: '', evidence: 0, wrists: 0 };
}
function persist() {
  try { localStorage.setItem('blink-save-v2', JSON.stringify(save)); } catch (e) { /* private mode */ }
}

const G = {
  mode: 'map',           // map | play | won | lost
  roomIdx: 0,
  built: null,
  difficulty: DIFFICULTIES.find(d => d.id === save.difficulty) || DIFFICULTIES[1],
  lives: 3, score: 0, streak: 0, found: 0, needed: 5,
  pending: [],           // unsettled changes: {obj, trait, before, after, decoy}
  blinkIn: 0, blinkEvery: 8000, blinkAnim: 0, lastBlinkAt: 0,
  hints: 2, freezes: 1, frozen: 0, lens: false, mouse: { x: -99, y: -99 },
  ghosts: 2, ghostUntil: 0,
  thief: null,            // {x, y, decoy, born} — where the hand darted
  smudge: null,           // {x, y, objId, born} — his fading fingerprint
  playMode: 'campaign',   // campaign | endless | daily
  endlessDepth: 0, endlessScore: 0,
  ring: { x: 580, y: 320 },
  wrongs: 0, hintPulse: null, particles: [], circles: [], shake: 0,
  evidence: null, album: [],   // the latest evidence photo + this room's album
  rng: makeRng(SEED + '|play'),
  message: '',
};

function roomUnlocked(i) {
  if (i === 0) return true;
  return (save.stars[i - 1] || 0) > 0;
}

function showBanner(text, cls) {
  banner.textContent = text;
  banner.className = 'show ' + (cls || '');
  clearTimeout(showBanner.t);
  showBanner.t = setTimeout(() => { banner.className = ''; }, 2100);
}
function showToast(text) {
  toast.textContent = text;
  toast.className = 'show';
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => { toast.className = ''; }, 2600);
}

function unlock(id) {
  if (save.achievements[id]) return;
  save.achievements[id] = true;
  persist();
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (a) showToast('★ Achievement: ' + a.name);
}

// ---- mutations -----------------------------------------------------------
// One blink = one object, one trait. The description is written the way a
// player would say it, and shown when the change is caught or settles.
function describe(obj, trait, before, after, obj2) {
  const name = 'the ' + KIND_LABEL[obj.kind];
  if (trait === 'color') return name + ' turned ' + PALETTE_NAMES[after] + ' (was ' + PALETTE_NAMES[before] + ')';
  if (trait === 'marks') return name + (after > before ? ' gained a mark' : ' lost a mark') +
    ' (' + before + ' → ' + after + ')';
  if (trait === 'flip') return name + ' turned around';
  if (trait === 'size') return name + (after > before ? ' grew' : ' shrank');
  if (trait === 'present') return after ? name + ' appeared from nowhere' : 'the thief pocketed ' + name;
  if (trait === 'tilt') return name + ' is hanging crooked — the hand tilted it';
  if (trait === 'morph') return 'the ' + KIND_LABEL[before] + ' is a ' + KIND_LABEL[after] + ' now';
  if (trait === 'swap') return name + ' and the ' + KIND_LABEL[obj2.kind] + ' swapped places';
  return name + ' changed';
}

// A snapshot of one object as it was, for the Ghost tool: the room a
// blink ago, drawn translucent over the room the thief left behind.
function snapOf(o) {
  return { id: o.id, kind: o.kind, x: o.x, y: o.y, size: o.size,
           colorIdx: o.colorIdx, marks: o.marks, flip: o.flip,
           rot: o.rot || 0, present: o.present, shelf: o.shelf };
}

function mutate() {
  const room = G.built.room;
  const objs = G.built.objects;
  const pendingIds = new Set(G.pending.map(p => p.obj.id));
  const candidates = objs.filter(o => !pendingIds.has(o.id));
  const obj = candidates[Math.floor(G.rng.next() * candidates.length)];

  let traits = ['color', 'present', 'swap'];
  if (room.subtle >= 1) traits = traits.concat(['size', 'flip', 'tilt', 'morph']);
  if (room.subtle >= 2) traits = traits.concat(['marks', 'marks', 'flip', 'swap', 'morph', 'tilt']);
  if (!obj.present) traits = ['present'];
  let trait = traits[Math.floor(G.rng.next() * traits.length)];

  const ghostBefore = [snapOf(obj)];
  let obj2 = null;
  if (trait === 'swap') {
    // the hand swaps the object with a same-shelf neighbour a few places
    // along — far enough to notice, near enough to argue about
    const mates = candidates.filter(o => o !== obj && o.present && o.shelf === obj.shelf &&
      Math.abs(o.x - obj.x) > 90 && Math.abs(o.x - obj.x) < 460);
    if (!mates.length) trait = 'color';
    else {
      obj2 = mates[Math.floor(G.rng.next() * mates.length)];
      ghostBefore.push(snapOf(obj2));
    }
  }

  let before, after;
  if (trait === 'color') {
    before = obj.colorIdx;
    do { after = G.rng.int(0, PALETTE.length - 1); } while (after === before);
    obj.colorIdx = after;
  } else if (trait === 'marks') {
    before = obj.marks;
    after = before >= 5 ? before - 1 : before <= 1 ? before + 1 : before + (G.rng.chance(0.5) ? 1 : -1);
    obj.marks = after;
  } else if (trait === 'flip') {
    before = obj.flip; after = !before; obj.flip = after;
  } else if (trait === 'size') {
    before = obj.size;
    after = Math.round(before * (G.rng.chance(0.5) ? 1.38 : 0.72));
    obj.size = after;
  } else if (trait === 'tilt') {
    before = obj.rot || 0;
    after = before + (G.rng.chance(0.5) ? 0.62 : -0.62);
    obj.rot = after;
  } else if (trait === 'morph') {
    before = obj.kind;
    const kinds = room.kinds.filter(k => k !== before);
    after = kinds[Math.floor(G.rng.next() * kinds.length)];
    obj.kind = after;
  } else if (trait === 'swap') {
    before = obj.x; after = obj2.x;
    const tx = obj.x, ty = obj.y;
    obj.x = obj2.x; obj.y = obj2.y;
    obj2.x = tx; obj2.y = ty;
  } else {
    before = obj.present; after = !before; obj.present = after;
  }
  return { obj, obj2, trait, before, after, decoy: false, ghostBefore,
           text: describe(obj, trait, before, after, obj2) };
}

function doBlink() {
  const room = G.built.room;
  G.blinkAnim = 1;
  G.lastBlinkAt = performance.now();
  // Unsettled changes from earlier blinks stay changed; if three are now
  // unsettled the room has won.
  if (G.pending.filter(p => !p.decoy).length >= 3) { loseRoom('Three changes settled in. The room keeps its secrets.'); return; }
  const isDecoy = room.boss && G.rng.chance(room.decoy || 0);
  if (isDecoy) {
    // the hand darts in, waves over a shelf, and touches nothing
    const anyObj = G.built.objects[Math.floor(G.rng.next() * G.built.objects.length)];
    G.thief = { x: anyObj.x, y: anyObj.y, decoy: true, born: performance.now() };
    // he fingerprints what he waves over, changed or not — a smudge
    // proves a touch, never a change
    G.smudge = { x: anyObj.x, y: anyObj.y, objId: anyObj.id, born: performance.now() };
    G.pending.push({ obj: anyObj, trait: 'decoy', decoy: true,
                     ghostBefore: [snapOf(anyObj)],
                     text: 'nothing changed — the hand came in empty' });
    showBanner('THE HAND DARTED IN… DID IT TOUCH ANYTHING?', 'decoy');
  } else {
    const change = mutate();
    G.thief = { x: change.obj.x, y: change.obj.y, decoy: false, born: performance.now() };
    G.smudge = { x: change.obj.x, y: change.obj.y, objId: change.obj.id, born: performance.now() };
    G.pending.push(change);
    showBanner('IT BLINKED — WHAT DID HE TOUCH?');
  }
  updateHud();
}

// ---- evidence photos -----------------------------------------------------
// Every catch files a photo: the thing as it was, an arrow, the thing as
// he left it. The album is the proof — and the clearest picture of the
// game there is. A called decoy files before = after: he touched nothing.
function fileEvidence(before, after, text, bluff) {
  const photo = { before, after, text, bluff: !!bluff, born: performance.now(),
                  n: (save.evidence || 0) + 1 };
  G.evidence = photo;
  G.album.push(photo);
  save.evidence = photo.n;
  if (save.evidence >= 25) unlock('album');
  persist();
}

// Grab his wrist: click the glove while it is still in the room and the
// eyelids are held open while he wriggles free. Risky — miss and the
// click lands on whatever he was touching.
function grabWrist(x, y) {
  G.thief.grabbed = true;
  save.wrists = (save.wrists || 0) + 1;
  unlock('wrist');
  persist();
  const pts = addScore(250);
  G.frozen = Math.max(G.frozen, 4000);
  burst(x, y, '#7fd4c1');
  showBanner('YOU GRABBED HIS WRIST!', 'good');
  showToast('+' + pts + ' — eyelids held open while he wriggles free.');
  updateHud();
}

// ---- accusation ----------------------------------------------------------
function accuseAt(x, y) {
  if (G.mode !== 'play') return;
  if (G.thief && !G.thief.grabbed && G.blinkAnim > 0.15) {
    const shut = Math.sin(Math.min(1, 1 - G.blinkAnim) * Math.PI);
    const hp = handPos(G.thief.x, G.thief.y, Math.min(1, shut * 1.55));
    if (Math.hypot(hp.x - x, hp.y - y) < 98) { grabWrist(hp.x, hp.y); return; }
  }
  if (G.blinkAnim > 0.55) return;
  const objs = G.built.objects;
  let best = null, bestD = 1e9;
  for (const o of objs) {
    const d = Math.hypot(o.x - x, o.y - y);
    if (d < Math.max(46, o.size * 1.25) && d < bestD) { best = o; bestD = d; }
  }
  const idx = best ? G.pending.findIndex(p => !p.decoy &&
    (p.obj.id === best.id || (p.obj2 && p.obj2.id === best.id))) : -1;
  if (idx >= 0) {
    const change = G.pending.splice(idx, 1)[0];
    catchChange(change);
  } else {
    wrongAccusation(x, y, best);
  }
}

function accuseNothing() {
  if (G.mode !== 'play') return;
  const idx = G.pending.findIndex(p => p.decoy);
  if (idx >= 0) {
    const bluff = G.pending.splice(idx, 1)[0];
    if (bluff.obj) fileEvidence([snapOf(bluff.obj)], [snapOf(bluff.obj)],
                                 'he touched nothing — before is after', true);
    unlock('decoy');
    save.decoys = (save.decoys || 0) + 1;
    if (save.decoys >= 5) unlock('decoy5');
    persist();
    G.streak++;
    addScore(150);
    showBanner('NOTHING CHANGED. CORRECT.', 'good');
    burst(580, 200, '#b9a8dd');
    checkWin();
  } else {
    wrongAccusation(580, 320, null, 'Something DID change. The room smirks.');
  }
  updateHud();
}

function catchChange(change) {
  const fast = performance.now() - G.lastBlinkAt < 1500;
  G.found++;
  G.streak++;
  if (G.streak >= 5) unlock('streak5');
  if (G.streak >= 10) unlock('streak10');
  if (fast) unlock('fast');
  if (performance.now() - G.lastBlinkAt < 1000) unlock('hand');
  if (change.trait === 'swap') unlock('swap');
  if (change.trait === 'morph') unlock('morph');
  if (change.trait === 'tilt') unlock('tilt');
  if (G.found === 1) unlock('first');
  if (G.lens) unlock('lens');
  if (performance.now() < G.ghostUntil) unlock('ghost');
  if (G.smudge && G.smudge.objId === change.obj.id &&
      performance.now() - G.smudge.born < 2600) unlock('print');
  const pts = addScore(100 + Math.max(0, Math.round((G.blinkIn / G.blinkEvery) * 60)));
  G.circles.push({ x: change.obj.x, y: change.obj.y, r: change.obj.size * 1.45, born: performance.now() });
  if (change.obj2) {
    G.circles.push({ x: change.obj2.x, y: change.obj2.y, r: change.obj2.size * 1.45, born: performance.now() });
    burst(change.obj2.x, change.obj2.y, '#e8a33d');
  }
  burst(change.obj.x, change.obj.y, '#e8a33d');
  fileEvidence(change.ghostBefore,
               change.obj2 ? [snapOf(change.obj2), snapOf(change.obj)]
                           : [snapOf(change.obj)],
               change.text, false);
  showToast('Caught: ' + change.text + '  +' + pts);
  checkWin();
  updateHud();
}

function addScore(base) {
  const mult = 1 + Math.min(9, Math.max(0, G.streak - 1)) * 0.25;
  const frenzy = G.difficulty.id === 'frenzied' ? 2 : 1;
  const pts = Math.round(base * mult * frenzy);
  G.score += pts;
  return pts;
}

function wrongAccusation(x, y, obj, note) {
  G.wrongs++;
  G.streak = 0;
  G.lives--;
  G.shake = 14;
  burst(x, y, '#c8433c');
  showToast(note || (obj
    ? 'No — the ' + KIND_LABEL[obj.kind] + ' is exactly as it was. −1 life'
    : 'Nothing there changed. −1 life'));
  if (G.lives <= 0) loseRoom('Out of lives. The room blinks, unbothered.');
  updateHud();
}

function checkWin() {
  if (G.found >= G.needed) winRoom();
}

function burst(x, y, color) {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 240;
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
                       life: 1, color, r: 2.5 + Math.random() * 4 });
  }
}

// ---- room flow -----------------------------------------------------------
function startRoom(idx, opts) {
  opts = opts || {};
  G.playMode = opts.mode || 'campaign';
  G.roomIdx = idx;
  G.built = buildRoom(idx, opts.seed || SEED);
  const room = G.built.room;
  G.mode = 'play';
  G.lives = G.difficulty.lives;
  G.score = 0; G.streak = 0; G.found = 0; G.wrongs = 0;
  G.needed = Math.max(3, room.diffs + G.difficulty.diffDelta +
    (G.playMode === 'endless' ? Math.floor(G.endlessDepth / 2) : 0));
  const speedUp = G.playMode === 'endless' ? Math.pow(0.93, G.endlessDepth) : 1;
  G.blinkEvery = Math.max(2600, Math.round(room.blinkMs * G.difficulty.blinkScale * speedUp));
  G.blinkIn = G.blinkEvery * 0.8;   // a breath to look at the room first
  G.pending = []; G.circles = []; G.particles = [];
  G.hints = 2; G.freezes = 1; G.frozen = 0; G.lens = false;
  G.ghosts = 2; G.ghostUntil = 0; G.thief = null; G.smudge = null;
  G.evidence = null; G.album = [];
  G.rng = makeRng((opts.seed || SEED) + '|play|' + idx + '|' + (opts.fixed ? 'fixed' : Date.now()));
  showBanner(room.boss ? 'THE BLINKER IS WATCHING' : 'MEMORISE THE ROOM — HE IS STILL IN HERE',
             room.boss ? 'decoy' : 'good');
  renderPlayPanel();
  updateHud();
}

// Endless Blink: room after room at random, each a little faster and
// asking for one more catch, until the thief finally wins one.
function startEndless() {
  G.endlessDepth = 0;
  G.endlessScore = 0;
  nextEndlessRoom();
}
function nextEndlessRoom() {
  const idx = Math.floor(Math.random() * ROOMS.length);
  startRoom(idx, { mode: 'endless', seed: SEED + '|endless|' + G.endlessDepth + '|' + Date.now() });
}

// The Daily Room: one room a day, seeded by the date, same for everyone.
function dailySeed() {
  const d = new Date();
  return 'daily-' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function startDaily() {
  const seed = dailySeed();
  const idx = hashSeed(seed) % ROOMS.length;
  startRoom(idx, { mode: 'daily', seed, fixed: true });
}

function winRoom() {
  G.mode = 'won';
  const room = G.built.room;
  const stars = G.wrongs === 0 ? 3 : G.lives >= 2 ? 2 : 1;
  if (stars > (save.stars[G.roomIdx] || 0)) save.stars[G.roomIdx] = stars;
  if (G.score > (save.best[G.roomIdx] || 0)) save.best[G.roomIdx] = G.score;
  save.totalScore += G.score;
  persist();
  if (G.wrongs === 0) unlock('perfect');
  if (G.difficulty.id === 'frenzied') unlock('frenzied');
  const house = HOUSES[room.house];
  if (house.rooms.every(i => (save.stars[i] || 0) > 0)) unlock('house' + (room.house + 1));
  if (ROOMS.every((r, i) => (save.stars[i] || 0) > 0)) unlock('allstars');
  showBanner('ROOM CAUGHT — ' + '★'.repeat(stars), 'good');
  const next = G.roomIdx + 1;
  let modeNote = '', modeBtn = '';
  if (G.playMode === 'endless') {
    G.endlessDepth++;
    G.endlessScore += G.score;
    if (G.endlessDepth >= 5) unlock('endless5');
    if (G.endlessDepth >= 10) unlock('endless10');
    modeNote = ' Endless depth <b>' + G.endlessDepth + '</b>, run score <b>' + G.endlessScore +
      '</b>. The next room blinks faster.';
    modeBtn = '<button class="primary" id="btn-endless-next">Deeper — room ' + (G.endlessDepth + 1) + ' →</button>';
  } else if (G.playMode === 'daily') {
    unlock('daily');
    save.dailyDone = dailySeed();
    persist();
    modeNote = ' That was today\u2019s room. A new one blinks into being tomorrow.';
  }
  panel.innerHTML =
    '<h2>' + room.name + ' — cleared ' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</h2>' +
    '<p>You caught ' + G.found + ' changes for <b>' + G.score + '</b> points' +
    (G.wrongs === 0 ? ', without one wrong accusation' : ' with ' + G.wrongs + ' wrong accusation' + (G.wrongs > 1 ? 's' : '')) +
    '. Evidence photos filed: <b>' + G.album.length + '</b> this room, ' +
    (save.evidence || 0) + ' in the album. The room settles, for now.' + modeNote + '</p>' +
    '<div class="row">' + modeBtn +
    (G.playMode === 'campaign' && next < ROOMS.length
      ? '<button class="primary" id="btn-next">Next room: ' + ROOMS[next].name + ' →</button>' : '') +
    '<button id="btn-again">Blink this room again</button>' +
    '<button id="btn-map">House map</button></div>';
  wire('btn-endless-next', nextEndlessRoom);
  wire('btn-next', () => startRoom(next));
  wire('btn-again', () => startRoom(G.roomIdx, { mode: G.playMode }));
  wire('btn-map', showMap);
  updateHud();
}

function loseRoom(why) {
  if (G.mode !== 'play') return;
  G.mode = 'lost';
  const missed = G.pending.map(p => '• ' + p.text).join('<br>');
  showBanner('THE ROOM WINS');
  panel.innerHTML =
    '<h2>' + G.built.room.name + ' — the room wins</h2>' +
    '<p>' + why + ' You caught ' + G.found + ' of ' + G.needed + ' changes.' +
    (G.playMode === 'endless'
      ? ' The run ends at depth <b>' + G.endlessDepth + '</b> with <b>' + G.endlessScore + '</b> points banked.'
      : '') + '</p>' +
    (missed ? '<p style="margin-top:8px">What the hand did:<br>' + missed + '</p>' : '') +
    '<div class="row"><button class="primary" id="btn-retry">' +
    (G.playMode === 'endless' ? 'New Endless run' : 'Try the room again') + '</button>' +
    '<button id="btn-map">House map</button></div>';
  wire('btn-retry', () => G.playMode === 'endless' ? startEndless() : startRoom(G.roomIdx, { mode: G.playMode }));
  wire('btn-map', showMap);
  updateHud();
}

function wire(id, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', fn);
}

function renderPlayPanel() {
  const room = G.built.room;
  panel.innerHTML =
    '<h2>' + room.name + '</h2><p>' + room.blurb + '</p>' +
    '<div class="row">' +
    '<button id="btn-hint">Hint (' + G.hints + ')</button>' +
    '<button id="btn-freeze">Freeze blink (' + G.freezes + ')</button>' +
    '<button id="btn-ghost">Ghost of last blink (' + G.ghosts + ')</button>' +
    '<button id="btn-lens" aria-pressed="' + G.lens + '">Lens ' + (G.lens ? 'on' : 'off') + '</button>' +
    (room.boss ? '<button id="btn-nothing" class="primary">Nothing changed</button>' : '') +
    '<button id="btn-quit">Leave room</button>' +
    '<span id="pending-note" style="color:#b9a8dd"></span></div>';
  wire('btn-hint', useHint);
  wire('btn-freeze', useFreeze);
  wire('btn-ghost', useGhost);
  wire('btn-lens', () => { G.lens = !G.lens; renderPlayPanel(); });
  wire('btn-nothing', accuseNothing);
  wire('btn-quit', showMap);
  updateHud();
}

function useHint() {
  if (G.mode !== 'play' || G.hints <= 0) return;
  const real = G.pending.filter(p => !p.decoy);
  if (!real.length) { showToast('No unsettled change to hint at. Wait for the blink.'); return; }
  G.hints--;
  const target = real[0].obj;
  G.hintPulse = { x: target.x, y: target.y, born: performance.now() };
  G.score = Math.max(0, G.score - 40);
  showToast('A glimmer, somewhere ' + (target.x < 390 ? 'left' : target.x > 770 ? 'right' : 'in the middle') + '… (−40)');
  renderPlayPanel();
}

// The Ghost: for four seconds the room as it was before the thief's
// hand went in hangs translucent over the room as he left it. Where the
// ghost and the thing disagree, that is what he touched.
function useGhost() {
  if (G.mode !== 'play' || G.ghosts <= 0) return;
  if (!G.pending.some(p => !p.decoy)) {
    showToast('No unsettled change to ghost. Wait for the blink.');
    return;
  }
  G.ghosts--;
  G.ghostUntil = performance.now() + 4000;
  G.score = Math.max(0, G.score - 60);
  showToast('The room as it was, over the room as he left it. (−60)');
  renderPlayPanel();
}

function useFreeze() {
  if (G.mode !== 'play' || G.freezes <= 0 || G.frozen > 0) return;
  G.freezes--;
  G.frozen = 6000;
  showToast('The eyelids are held open. Six seconds, no blink.');
  renderPlayPanel();
}

// ---- map / achievements --------------------------------------------------
function showMap() {
  G.mode = 'map';
  G.built = buildRoom(Math.min(ROOMS.length - 1, Math.max(0, Object.keys(save.stars).length)), SEED);
  let html = '<h2>The seven houses — he is still in here</h2>' +
    '<p>Twenty-eight rooms, seven houses, seven Blinkers, and one thief whose hand ' +
    'darts in every time a room blinks. Clear a room to unlock the next. ' +
    'Total score banked: <b>' + save.totalScore + '</b>.</p>' +
    '<div class="row"><button class="primary" id="btn-endless">∞ Endless Blink</button>' +
    '<button id="btn-daily">☀ Daily Room' + (save.dailyDone === dailySeed() ? ' ✓ done' : '') + '</button>' +
    '<span style="color:#b9a8dd">Endless: room after room, faster each time. Daily: one seeded room, same for everyone.</span></div>' +
    '<div class="row"><span>Difficulty:</span>' +
    DIFFICULTIES.map(d =>
      '<button class="diffbtn" data-diff="' + d.id + '" aria-pressed="' + (G.difficulty.id === d.id) + '">' +
      d.name + '</button>').join('') +
    '<span style="color:#b9a8dd">' + G.difficulty.note + '</span></div>' +
    '<div id="mapgrid">';
  for (const house of HOUSES) {
    html += '<div class="house"><h3>' + house.name + '</h3>';
    for (const i of house.rooms) {
      const r = ROOMS[i];
      const open = roomUnlocked(i);
      const stars = save.stars[i] || 0;
      html += '<button class="roomcard' + (r.boss ? ' boss' : '') + (open ? '' : ' locked') +
        '" data-room="' + i + '"' + (open ? '' : ' disabled') + '>' +
        (r.boss ? '◉ ' : '') + r.name +
        ' <span class="stars">' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</span>' +
        '<small>' + r.objects + ' objects · catch ' + r.diffs + ' changes' +
        (r.boss ? ' · decoy blinks' : '') +
        (save.best[i] ? ' · best ' + save.best[i] : '') + '</small></button>';
    }
    html += '</div>';
  }
  html += '</div><div class="row"><button id="btn-ach">Achievements (' +
    Object.keys(save.achievements).length + '/' + ACHIEVEMENTS.length + ')</button>' +
    '<button id="btn-how">How to play</button></div>';
  panel.innerHTML = html;
  panel.querySelectorAll('[data-room]').forEach(el =>
    el.addEventListener('click', () => startRoom(Number(el.dataset.room))));
  panel.querySelectorAll('[data-diff]').forEach(el =>
    el.addEventListener('click', () => {
      G.difficulty = DIFFICULTIES.find(d => d.id === el.dataset.diff);
      save.difficulty = G.difficulty.id;
      persist();
      showMap();
    }));
  wire('btn-ach', showAchievements);
  wire('btn-how', showHow);
  wire('btn-endless', startEndless);
  wire('btn-daily', startDaily);
  updateHud();
}

function showAchievements() {
  panel.innerHTML = '<h2>Achievements</h2><div id="achgrid">' +
    ACHIEVEMENTS.map(a => {
      const got = !!save.achievements[a.id];
      return '<div class="ach' + (got ? ' got' : '') + '"><b>' + (got ? '★ ' : '☆ ') +
        a.name + '</b><span>' + a.note + '</span></div>';
    }).join('') +
    '</div><div class="row"><button class="primary" id="btn-map">House map</button></div>';
  wire('btn-map', showMap);
}

function showHow() {
  panel.innerHTML =
    '<h2>How BLINK works</h2>' +
    '<p>A thief is still in the room. Stare at the shelves. Every few seconds the eyelids ' +
    'close — the room <b>blinks</b> — and as they sweep shut his gloved hand darts in and ' +
    'changes one thing: its colour, its size, which way it faces, how many marks it carries, ' +
    'how crooked it hangs, what it <i>is</i>, where it sits (he swaps neighbours), or whether ' +
    'it exists at all (he pockets it). You glimpse the hand. Remember where it went.</p>' +
    '<p style="margin-top:8px">Click what he touched before the next blink. Catch it ' +
    'fast for bonus points; chain catches to build your streak multiplier. Miss it and the ' +
    'change <i>settles</i> — it stays, and the next blink adds another. Three settled changes ' +
    'and the room wins. A wrong accusation costs a life.</p>' +
    '<p style="margin-top:8px">Boss rooms are home to a Blinker, which sometimes sends the ' +
    'hand in <b>empty</b>: a decoy, nothing changed. Then the only right move is the ' +
    '<b>Nothing changed</b> button. Tools: Hints glimmer near a change, Freeze holds the ' +
    'eyelids open, the Lens magnifies whatever you hover, and the <b>Ghost</b> hangs the room ' +
    'as it was a blink ago, translucent, over the room as he left it.</p>' +
    '<p style="margin-top:8px">Every catch files an <b>evidence photo</b> — before, arrow, ' +
    'after — into your album. The hand also leaves his <b>fingerprint</b> on what it touched, ' +
    'a gold smudge that fades in under three seconds; a decoy leaves one too, so a smudge ' +
    'proves a touch, never a change. And if you are quick, <b>click the glove itself</b> while ' +
    'it is still in the room: grab his wrist and the eyelids are held open while he wriggles free.</p>' +
    '<p style="margin-top:8px">Beyond the 28-room campaign: <b>Endless Blink</b> deals room ' +
    'after room, faster and greedier, until he wins one; the <b>Daily Room</b> is one seeded ' +
    'room a day, the same for everyone.</p>' +
    '<div class="row"><button class="primary" id="btn-map">House map</button></div>';
  wire('btn-map', showMap);
}

// ---- HUD -----------------------------------------------------------------
function updateHud() {
  const room = G.built ? G.built.room : null;
  document.getElementById('hud-room').textContent =
    G.mode === 'map' ? 'Map' : room.name.replace('BOSS: ', '◉ ');
  document.getElementById('hud-found').textContent = G.found + ' / ' + G.needed;
  document.getElementById('hud-lives').textContent = '♥'.repeat(Math.max(0, G.lives)) || '—';
  document.getElementById('hud-streak').textContent = '×' + (1 + Math.min(9, Math.max(0, G.streak - 1)) * 0.25).toFixed(2).replace(/\.?0+$/, '');
  document.getElementById('hud-score').textContent = G.score;
  const note = document.getElementById('pending-note');
  if (note) {
    const n = G.pending.length;
    note.textContent = G.mode === 'play'
      ? (n === 0 ? 'The room is as it should be. For now.'
         : n + ' unsettled change' + (n > 1 ? 's' : '') + ' in the room…')
      : '';
  }
}

// The thief's hand: a striped sleeve and a big white glove reaching in
// from the nearest edge of the room to the thing he is touching, loot
// sack swinging from the wrist. reach 0 = just entering, 1 = hand on it.
function handPos(tx, ty, reach) {
  const edgeX = tx < 580 ? -40 : 1200;
  return { x: edgeX + (tx - edgeX) * Math.min(1, reach * 1.15),
           y: ty + Math.sin(reach * Math.PI) * -26 };
}

function paintThiefHand(ctx, tx, ty, reach, decoy) {
  const fromLeft = tx < 580;
  const edgeX = fromLeft ? -40 : 1200;
  const hp = handPos(tx, ty, reach);
  const hx = hp.x, hy = hp.y;
  ctx.save();
  // sleeve: a fat striped arm from the edge to the wrist
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#241b42';
  ctx.lineWidth = 74;
  ctx.beginPath(); ctx.moveTo(edgeX, hy + 46);
  ctx.quadraticCurveTo((edgeX + hx) / 2, hy + 84, hx, hy + 16); ctx.stroke();
  ctx.lineWidth = 74;
  ctx.lineCap = 'butt';
  const cxp = (edgeX + hx) / 2, cyp = hy + 84;
  for (let i = 0; i < 14; i += 2) {
    const pt = t => {
      const u = 1 - t;
      return { x: u * u * edgeX + 2 * u * t * cxp + t * t * hx,
               y: u * u * (hy + 46) + 2 * u * t * cyp + t * t * (hy + 16) };
    };
    const a = pt(i / 14), b = pt((i + 1) / 14);
    ctx.strokeStyle = '#c8433c';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.lineCap = 'round';
  // loot sack swinging from the wrist
  const sx = hx + (fromLeft ? -58 : 58), sy = hy + 92;
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(hx, hy + 22); ctx.lineTo(sx, sy - 42); ctx.stroke();
  ctx.fillStyle = '#a87c4f';
  blob(ctx, sx, sy, 52, 58);
  ctx.fillStyle = '#8a5a33';
  blob(ctx, sx, sy - 52, 24, 15);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 44px Georgia';
  ctx.fillText('$', sx - 13, sy + 16);
  // the white glove, fingers curled around the target
  ctx.translate(hx, hy);
  ctx.scale(1.3, 1.3);
  if (!fromLeft) ctx.scale(-1, 1);
  ctx.fillStyle = '#fff8ea';
  ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 4;
  blob(ctx, 0, 0, 52, 44);                       // palm
  ctx.stroke();
  for (let i = 0; i < 4; i++) {                  // fingers reaching right
    const fy = -36 + i * 23;
    ctx.save();
    ctx.translate(38, fy);
    ctx.rotate(0.5 - i * 0.22);
    rr(ctx, 0, -10, 62, 20, 10); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.save();                                    // thumb underneath
  ctx.translate(16, 36); ctx.rotate(-0.7);
  rr(ctx, 0, -10, 54, 20, 10); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#e8a33d';                     // cuff
  rr(ctx, -72, -34, 30, 76, 9); ctx.fill();
  if (decoy) {
    ctx.fillStyle = '#17122c';
    ctx.font = 'bold 30px Georgia';
    ctx.fillText('?', 62, -52);
  }
  ctx.restore();
  // a dashed gold ring on the wrist: this can be grabbed
  if (reach > 0.45 && !(G.thief && G.thief.grabbed)) {
    ctx.save();
    ctx.strokeStyle = 'rgba(232,163,61,0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(hx, hy, 84, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e8a33d';
    rr(ctx, hx - 62, hy - 132, 124, 40, 20); ctx.fill();
    ctx.fillStyle = '#2a1a05';
    ctx.font = 'bold 26px Georgia';
    ctx.fillText('GRAB!', hx - 42, hy - 103);
    ctx.restore();
  }
}

// His fingerprint: a gold whorl smudged on whatever the hand touched,
// circled in red, fading within seconds of the lids opening. Read it
// fast — and remember a decoy leaves one too.
function paintSmudge(ctx, now) {
  const s = G.smudge;
  if (!s || G.mode !== 'play') return;
  const age = now - s.born;
  if (age > 2600 && !SHOT) return;
  // hidden while the lids are fully shut; it appears as they open
  if (!SHOT && G.blinkAnim > 0 &&
      Math.sin((1 - G.blinkAnim) * Math.PI) > 0.85) return;
  const alpha = SHOT ? 0.95 : Math.max(0, 1 - age / 2600);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#c8433c';
  ctx.lineWidth = 5;
  ctx.setLineDash([14, 9]);
  ctx.beginPath(); ctx.arc(s.x, s.y, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // the whorl itself, offset so the object still reads underneath
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 4;
  for (let r = 7; r <= 30; r += 7.5) {
    ctx.beginPath();
    ctx.arc(s.x + 34, s.y - 30, r, Math.PI * 0.15, Math.PI * 1.75);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffe9a8';
  blob(ctx, s.x + 34, s.y - 30, 4.5, 4.5);
  // label pill, big enough to read at a glance
  const label = 'HIS FINGERPRINT — FADING!';
  ctx.font = 'bold 21px Georgia';
  const tw = ctx.measureText(label).width;
  const lx = Math.max(12, Math.min(1160 - tw - 36, s.x - tw / 2 - 12));
  // below the circle, clear of the banner and the GRAB pill, unless
  // the touch was on the bottom shelf
  const ly = s.y > 470 ? s.y - 128 : s.y + 82;
  ctx.fillStyle = 'rgba(23,18,44,0.92)';
  rr(ctx, lx, ly, tw + 24, 36, 18); ctx.fill();
  ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 2.5;
  rr(ctx, lx, ly, tw + 24, 36, 18); ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, lx + 12, ly + 25);
  ctx.restore();
}

// The evidence photo itself: a polaroid that slides in after a catch.
// Before on the left, after on the right, the change circled in red.
function paintEvidence(ctx, now) {
  const ev = G.evidence;
  if (!ev || G.mode !== 'play') return;
  const age = now - ev.born;
  if (age > 5600 && !SHOT) return;
  const slide = Math.min(1, age / 320);
  const fade = age > 4900 && !SHOT ? Math.max(0, 1 - (age - 4900) / 700) : 1;
  const w = 500, h = 216;
  const x = 24 - (1 - slide) * (w + 40), y = 640 - h - 18;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.022);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#f6ecd9';
  rr(ctx, 0, 0, w, h, 10); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#c8433c';
  ctx.font = 'bold 24px Georgia';
  ctx.fillText(ev.bluff ? 'EVIDENCE: BEFORE = AFTER' : 'EVIDENCE: BEFORE → AFTER', 18, 34);
  ctx.fillStyle = '#8a7a5c';
  ctx.font = 'bold 17px Georgia';
  ctx.fillText('#' + ev.n, w - 52, 32);
  const boxY = 48, boxH = 112, boxW = 202;
  const drawSide = (snaps, bx, label) => {
    ctx.fillStyle = '#241b42';
    rr(ctx, bx, boxY, boxW, boxH, 8); ctx.fill();
    ctx.strokeStyle = '#b9a8dd'; ctx.lineWidth = 2;
    rr(ctx, bx, boxY, boxW, boxH, 8); ctx.stroke();
    const n = snaps.length;
    snaps.forEach((s, i) => {
      const cx = bx + boxW * (n === 1 ? 0.5 : 0.28 + i * 0.44);
      const cy = boxY + boxH / 2 + 4;
      if (s.present) {
        paintObject(ctx, { ...s, x: cx, y: cy, size: n === 1 ? 46 : 34 }, now);
      } else {
        ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]);
        ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ff8a7a';
        ctx.font = 'bold 17px Georgia';
        ctx.fillText('GONE', cx - 26, cy + 6);
      }
    });
    ctx.fillStyle = '#5a4a33';
    ctx.font = 'bold 20px Georgia';
    ctx.fillText(label, bx + boxW / 2 - 42, boxY + boxH + 27);
  };
  drawSide(ev.before, 18, 'BEFORE');
  drawSide(ev.after, w - 18 - boxW, 'AFTER');
  // red circle on the after side: this is what he touched
  ctx.strokeStyle = '#c8433c'; ctx.lineWidth = 4;
  ctx.setLineDash([11, 8]);
  ctx.beginPath();
  ctx.arc(w - 18 - boxW / 2, boxY + boxH / 2 + 4, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // the arrow between
  ctx.fillStyle = '#e8a33d';
  const ax = w / 2, ay = boxY + boxH / 2;
  ctx.beginPath();
  ctx.moveTo(ax - 26, ay - 11); ctx.lineTo(ax + 8, ay - 11); ctx.lineTo(ax + 8, ay - 24);
  ctx.lineTo(ax + 30, ay); ctx.lineTo(ax + 8, ay + 24); ctx.lineTo(ax + 8, ay + 11);
  ctx.lineTo(ax - 26, ay + 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d2f1a';
  ctx.font = 'italic 18px Georgia';
  const cap = ev.text.length > 52 ? ev.text.slice(0, 51) + '…' : ev.text;
  ctx.fillText(cap, 18, h - 14);
  ctx.restore();
}

// Curtains in the top corners, and in the right-hand dark: his eyes.
// They follow your ring. They blink when the room does not.
function paintCurtains(ctx, now) {
  for (const side of [0, 1]) {
    ctx.save();
    if (side) { ctx.translate(1160, 0); ctx.scale(-1, 1); }
    const grad = ctx.createLinearGradient(0, 0, 190, 0);
    grad.addColorStop(0, '#3d1226');
    grad.addColorStop(1, '#5c1d38');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(196, 0);
    ctx.quadraticCurveTo(120, 66, 96, 150);
    ctx.quadraticCurveTo(60, 96, 0, 118);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 5;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 44, 0);
      ctx.quadraticCurveTo(i * 34, 70, i * 26, 128 - i * 12);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8a33d';
    blob(ctx, 88, 138, 11, 11);
    ctx.restore();
  }
  if (G.mode !== 'play') return;
  const look = G.thief && G.blinkAnim > 0 ? G.thief : G.ring;
  const dx = Math.max(-1, Math.min(1, (look.x - 1064) / 500)) * 7;
  const dy = Math.max(-1, Math.min(1, (look.y - 62) / 500)) * 4;
  const shut = (now % 3600) < 150 && G.blinkAnim <= 0;
  for (const ex of [1040, 1088]) {
    ctx.fillStyle = '#fff8ea';
    blob(ctx, ex, 62, 17, shut ? 2.5 : 12);
    if (!shut) {
      ctx.fillStyle = '#17122c';
      blob(ctx, ex + dx, 62 + dy, 6.5, 6.5);
    }
  }
}

// ---- rendering -----------------------------------------------------------
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;
  if (G.mode === 'play' && !SHOT) {
    if (G.frozen > 0) G.frozen -= dt;
    else {
      G.blinkIn -= dt;
      if (G.blinkIn <= 0) { doBlink(); G.blinkIn = G.blinkEvery; }
    }
  }
  if (G.blinkAnim > 0 && !SHOT) G.blinkAnim = Math.max(0, G.blinkAnim - dt / 620);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt / 28);
  draw(now, dt);
  requestAnimationFrame(frame);
}

function draw(now, dt) {
  if (!G.built) return;
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  paintBackdrop(ctx, G.built);
  const objs = G.built.objects.slice().sort((a, b) => a.shelf - b.shelf || a.y - b.y);
  for (const o of objs) paintObject(ctx, o, now);
  paintCurtains(ctx, now);

  // caught-change circles, fading
  G.circles = G.circles.filter(c => now - c.born < 5200);
  for (const c of G.circles) {
    const age = (now - c.born) / 5200;
    ctx.strokeStyle = 'rgba(232,163,61,' + (0.95 - age * 0.55) + ')';
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 9]);
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r + Math.sin(now / 240) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e8a33d';
    ctx.font = 'bold 26px Georgia';
    ctx.fillText('✓', c.x + c.r * 0.62, c.y - c.r * 0.62);
  }

  // hint glimmer
  if (G.hintPulse && now - G.hintPulse.born < 2400) {
    const p = G.hintPulse, age = (now - p.born) / 2400;
    ctx.strokeStyle = 'rgba(255,248,234,' + (1 - age) + ')';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 30 + age * 130, 0, Math.PI * 2); ctx.stroke();
  }

  // particles
  G.particles = G.particles.filter(p => p.life > 0);
  for (const p of G.particles) {
    p.life -= dt / 750;
    p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 420 * dt / 1000;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    blob(ctx, p.x, p.y, p.r, p.r);
  }
  ctx.globalAlpha = 1;

  // THE GHOST: the room as it was, translucent over the room as he left it
  if (now < G.ghostUntil && G.mode === 'play') {
    ctx.fillStyle = 'rgba(127,212,193,0.10)';
    ctx.fillRect(0, 0, 1160, 640);
    for (const p of G.pending) {
      if (p.decoy || !p.ghostBefore) continue;
      for (const ghost of p.ghostBefore) {
        if (ghost.present) {
          ctx.save();
          ctx.globalAlpha = 0.55;
          paintObject(ctx, ghost, now);
          ctx.restore();
        }
        ctx.strokeStyle = 'rgba(127,212,193,0.95)';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 7]);
        ctx.beginPath();
        ctx.arc(ghost.x, ghost.y, ghost.size * 1.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (p.obj2) {
        // the swap arc: where the two things crossed
        ctx.strokeStyle = 'rgba(127,212,193,0.8)';
        ctx.lineWidth = 4;
        ctx.setLineDash([3, 9]);
        ctx.beginPath();
        ctx.moveTo(p.obj.x, p.obj.y - 30);
        ctx.quadraticCurveTo((p.obj.x + p.obj2.x) / 2,
          Math.min(p.obj.y, p.obj2.y) - 120, p.obj2.x, p.obj2.y - 30);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.fillStyle = '#7fd4c1';
    ctx.font = 'bold 23px Georgia';
    ctx.fillText('👻 ghost: the room as it was', 28, 612);
  }

  // wet footprints, fading: he came from the door, he went to the shelf
  if (G.thief && G.mode === 'play' && !SHOT) {
    const age = now - G.thief.born;
    if (age > 500 && age < 3400) {
      const fade = 1 - (age - 500) / 2900;
      ctx.fillStyle = 'rgba(20,16,40,' + (0.5 * fade) + ')';
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const fx = 60 + (G.thief.x - 60) * t + (i % 2 ? 16 : -16);
        const fy = 622 - (622 - (G.thief.y + 74)) * t * t;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(Math.atan2(G.thief.y + 74 - 622, G.thief.x - 60) + Math.PI / 2);
        blob(ctx, 0, 0, 9, 17);
        blob(ctx, 0, -20, 7, 8);
        ctx.restore();
      }
    }
  }

  // brass keyboard ring
  if (G.mode === 'play') {
    ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(G.ring.x, G.ring.y, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(G.ring.x - 42, G.ring.y); ctx.lineTo(G.ring.x - 22, G.ring.y);
    ctx.moveTo(G.ring.x + 22, G.ring.y); ctx.lineTo(G.ring.x + 42, G.ring.y);
    ctx.moveTo(G.ring.x, G.ring.y - 42); ctx.lineTo(G.ring.x, G.ring.y - 22);
    ctx.moveTo(G.ring.x, G.ring.y + 22); ctx.lineTo(G.ring.x, G.ring.y + 42);
    ctx.stroke();
  }

  // the lens: a magnifying glass over the mouse
  if (G.lens && G.mode === 'play' && G.mouse.x > 0) {
    const { x, y } = G.mouse, R = 118, zoom = 2.1;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.clip();
    ctx.translate(x, y); ctx.scale(zoom, zoom); ctx.translate(-x, -y);
    paintBackdrop(ctx, G.built);
    for (const o of objs) paintObject(ctx, o, now);
    ctx.restore();
    ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + R * 0.72, y + R * 0.72);
    ctx.lineTo(x + R * 1.18, y + R * 1.18);
    ctx.stroke();
  }

  // frozen eyelids, held open and trembling
  if (G.frozen > 0 && G.mode === 'play') {
    ctx.fillStyle = 'rgba(127,212,193,0.16)';
    ctx.fillRect(0, 0, 1160, 640);
    ctx.fillStyle = '#7fd4c1';
    ctx.font = 'bold 24px Georgia';
    ctx.fillText('❄ eyelids held open — ' + Math.ceil(G.frozen / 1000) + 's', 28, 42);
  }

  ctx.restore();

  // THE BLINK: eyelids sweep shut and open over the whole room
  if (G.blinkAnim > 0) {
    const phase = 1 - G.blinkAnim;              // 0 → 1 through the blink
    const shut = Math.sin(Math.min(1, phase) * Math.PI);  // 0 open, 1 shut, 0 open
    const lid = shut * 272;
    const lidGrad = ctx.createLinearGradient(0, 0, 0, 640);
    lidGrad.addColorStop(0, '#2c1a2e');
    lidGrad.addColorStop(0.5, '#4a2c44');
    lidGrad.addColorStop(1, '#2c1a2e');
    ctx.fillStyle = lidGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(1160, 0); ctx.lineTo(1160, lid * 0.55);
    ctx.quadraticCurveTo(580, lid * 1.45, 0, lid * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 640); ctx.lineTo(1160, 640); ctx.lineTo(1160, 640 - lid * 0.55);
    ctx.quadraticCurveTo(580, 640 - lid * 1.45, 0, 640 - lid * 0.55);
    ctx.closePath(); ctx.fill();
    // lashes along the closing edge
    ctx.strokeStyle = '#17122c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 17; i++) {
      const x = 60 + i * 65;
      const edgeY = lid * 0.55 + Math.sin((x / 1160) * Math.PI) * lid * 0.62;
      ctx.beginPath(); ctx.moveTo(x, edgeY); ctx.lineTo(x - 7, edgeY + 26); ctx.stroke();
      const edgeY2 = 640 - edgeY;
      ctx.beginPath(); ctx.moveTo(x, edgeY2); ctx.lineTo(x - 7, edgeY2 - 26); ctx.stroke();
    }
    // THE THIEF'S HAND darts in through the closing lids, grabs, and is
    // gone before they open. Glimpse where it went — that is the game.
    if (G.thief) paintThiefHand(ctx, G.thief.x, G.thief.y, Math.min(1, shut * 1.55), G.thief.decoy);
  }

  paintSmudge(ctx, now);
  paintEvidence(ctx, now);

  // blink countdown bar
  const fill = document.getElementById('blinkfill');
  const label = document.getElementById('blinklabel');
  if (G.mode === 'play') {
    const frac = G.frozen > 0 ? 1 : Math.max(0, G.blinkIn / G.blinkEvery);
    fill.style.width = (frac * 100).toFixed(1) + '%';
    label.textContent = G.frozen > 0 ? 'Blink frozen' :
      'Next blink in ' + Math.max(0, G.blinkIn / 1000).toFixed(1) + 's' +
      (G.pending.length ? ' — ' + G.pending.length + ' unsettled' : '');
    document.getElementById('blinkbar-wrap').className = frac < 0.22 && G.frozen <= 0 ? 'warn' : '';
  } else {
    fill.style.width = '100%';
    label.textContent = 'The room is watching';
  }
}

// ---- input ---------------------------------------------------------------
function canvasPos(evt) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - r.left) * (1160 / r.width),
    y: (evt.clientY - r.top) * (640 / r.height),
  };
}
canvas.addEventListener('pointermove', evt => { G.mouse = canvasPos(evt); });
canvas.addEventListener('pointerdown', evt => {
  const p = canvasPos(evt);
  G.ring = { x: p.x, y: p.y };
  accuseAt(p.x, p.y);
});
document.addEventListener('keydown', evt => {
  const step = evt.shiftKey ? 64 : 26;
  if (evt.key === 'ArrowLeft') G.ring.x = Math.max(30, G.ring.x - step);
  else if (evt.key === 'ArrowRight') G.ring.x = Math.min(1130, G.ring.x + step);
  else if (evt.key === 'ArrowUp') G.ring.y = Math.max(30, G.ring.y - step);
  else if (evt.key === 'ArrowDown') G.ring.y = Math.min(610, G.ring.y + step);
  else if (evt.key === ' ') { evt.preventDefault(); accuseAt(G.ring.x, G.ring.y); }
  else if (evt.key === 'h' || evt.key === 'H') useHint();
  else if (evt.key === 'f' || evt.key === 'F') useFreeze();
  else if (evt.key === 'l' || evt.key === 'L') { G.lens = !G.lens; if (G.mode === 'play') renderPlayPanel(); }
  else if (evt.key === 'n' || evt.key === 'N') accuseNothing();
  else if (evt.key === 'g' || evt.key === 'G') useGhost();
});

// ---- screenshot staging --------------------------------------------------
// ?shot=thief|swap|boss|map&seed=1 stages a real gameplay moment (the
// same code paths a player reaches) so every entry screenshot shows the
// hook happening in one glance: on the cover, the hand mid-dart, the
// thing it just changed circled with his fingerprint still on it, the
// eyelids closing, and the last catch's evidence photo. Then a swap
// under the Ghost, the Landlord's decoy bluff, and the seven-house map.
function stageShot() {
  document.querySelector('footer').style.display = 'none';
  if (SHOT === 'map') {
    document.body.classList.add('shot-map');
    for (let i = 0; i < 20; i++) save.stars[i] = 1 + (i % 3);
    save.totalScore = 48250; save.evidence = 37;
    showMap();
    updateHud();
    return;
  }
  // cover in a sparse boss room (54 objects) so the hand, the circled
  // change and the fingerprint read instantly; depth lives in shot 4
  const roomFor = { thief: 3, swap: 21, boss: 27 };
  startRoom(roomFor[SHOT] !== undefined ? roomFor[SHOT] : 3);
  G.ring = { x: -99, y: -99 };
  G.rng = makeRng(SEED + '|shot|' + SHOT);
  save.evidence = 36;
  const nearest = (x, shelf) => G.built.objects
    .filter(o => o.shelf === shelf && o.present)
    .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  if (SHOT === 'swap') {
    let change = mutate();
    let guard = 0;
    while (change.trait !== 'swap' && guard++ < 80) change = mutate();
    G.pending.push(change);
    G.thief = { x: change.obj.x, y: change.obj.y, decoy: false, born: performance.now() };
    G.smudge = { x: change.obj.x, y: change.obj.y, objId: change.obj.id, born: performance.now() };
    G.ghostUntil = performance.now() + 60000;
    G.found = 3; G.streak = 3; G.score = 890;
    showBanner('HE SWAPPED TWO THINGS');
    showToast('Ghost up: the room as it was, over the room as he left it.');
    G.blinkAnim = 0;
  } else if (SHOT === 'boss') {
    const target = nearest(720, 1);
    G.thief = { x: target.x, y: target.y, decoy: true, born: performance.now() };
    G.smudge = { x: target.x, y: target.y, objId: target.id, born: performance.now() };
    G.pending.push({ obj: target, trait: 'decoy', decoy: true,
                     ghostBefore: [snapOf(target)], text: 'nothing changed' });
    const keyObj = nearest(300, 3);
    fileEvidence([snapOf(keyObj)], [snapOf(keyObj)],
                 'he touched nothing — before is after', true);
    G.found = 5; G.streak = 4; G.score = 1240;
    showBanner('DID HE TOUCH ANYTHING?', 'decoy');
    showToast('The Landlord sends the hand in empty. Accuse nothing — if you dare.');
    G.blinkAnim = 0.88;
  } else {
    // cover: last catch's evidence photo still up, hand already back in
    const caught = nearest(430, 2);
    caught.kind = 'teapot';
    const before = snapOf(caught);
    caught.kind = 'cat';
    G.circles.push({ x: caught.x, y: caught.y, r: caught.size * 1.45,
                     born: performance.now() - 700 });
    fileEvidence([before], [snapOf(caught)],
                 'the teapot is a cat now', false);
    const target = nearest(860, 2);
    const tBefore = snapOf(target);
    target.kind = 'crown';
    G.pending.push({ obj: target, obj2: null, trait: 'morph',
                     ghostBefore: [tBefore],
                     text: describe(target, 'morph', tBefore.kind, target.kind) });
    G.thief = { x: target.x, y: target.y, decoy: false, born: performance.now() };
    G.smudge = { x: target.x, y: target.y, objId: target.id, born: performance.now() };
    G.found = 5; G.streak = 4; G.score = 1240;
    showBanner('WHAT DID HE TOUCH?');
    showToast('Grab his wrist before the lids close!');
    // lids only part-closed: hand mid-dart, clear of its circled target
    G.blinkAnim = 0.88;
  }
  G.blinkIn = G.blinkEvery * 0.62;
  const bannerText = banner.textContent, bannerCls = banner.className;
  const toastText = toast.textContent;
  const hold = () => {
    banner.textContent = bannerText; banner.className = bannerCls;
    banner.style.opacity = '1';
    toast.textContent = toastText; toast.className = 'show';
    toast.style.opacity = '1';
  };
  hold();
  setInterval(hold, 300);
  updateHud();
}

if (SHOT) stageShot(); else showMap();
requestAnimationFrame(frame);
