// BLINK — game logic.
//
// The hook: every few seconds the room blinks. The eyelids close over the
// whole room, and while they are shut one object changes exactly one trait
// (colour, size, facing, mark count, vanished, appeared). Click what
// changed before the next blink. Miss it and the change settles: it stays,
// a second change joins it, and three unsettled changes end the room.
// Boss rooms sometimes blink a decoy — nothing changes — and the only
// correct accusation is the "Nothing changed" button.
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
  { id: 'house4', name: 'First Blinker Blinked', note: 'Beat the First Blinker.' },
  { id: 'perfect', name: 'Flawless Room', note: 'Clear a room with no wrong accusation.' },
  { id: 'lens', name: 'Under The Lens', note: 'Catch a change while the lens is up.' },
  { id: 'frenzied', name: 'Frenzy', note: 'Clear any room on Frenzied.' },
];

const save = loadSave();
function loadSave() {
  try {
    const raw = localStorage.getItem('blink-save-v1');
    if (raw) return JSON.parse(raw);
  } catch (e) { /* fresh save below */ }
  return { stars: {}, best: {}, achievements: {}, difficulty: 'steady', totalScore: 0 };
}
function persist() {
  try { localStorage.setItem('blink-save-v1', JSON.stringify(save)); } catch (e) { /* private mode */ }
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
  ring: { x: 580, y: 320 },
  wrongs: 0, hintPulse: null, particles: [], circles: [], shake: 0,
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
function describe(obj, trait, before, after) {
  const name = 'the ' + KIND_LABEL[obj.kind];
  if (trait === 'color') return name + ' turned ' + PALETTE_NAMES[after] + ' (was ' + PALETTE_NAMES[before] + ')';
  if (trait === 'marks') return name + (after > before ? ' gained a mark' : ' lost a mark') +
    ' (' + before + ' → ' + after + ')';
  if (trait === 'flip') return name + ' turned around';
  if (trait === 'size') return name + (after > before ? ' grew' : ' shrank');
  if (trait === 'present') return after ? name + ' appeared from nowhere' : name + ' vanished';
  return name + ' changed';
}

function mutate() {
  const room = G.built.room;
  const objs = G.built.objects;
  const pendingIds = new Set(G.pending.map(p => p.obj.id));
  const candidates = objs.filter(o => !pendingIds.has(o.id));
  const obj = candidates[Math.floor(G.rng.next() * candidates.length)];

  let traits = ['color', 'present'];
  if (room.subtle >= 1) traits = traits.concat(['size', 'flip']);
  if (room.subtle >= 2) traits = traits.concat(['marks', 'marks', 'flip']);
  if (!obj.present) traits = ['present'];
  const trait = traits[Math.floor(G.rng.next() * traits.length)];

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
  } else {
    before = obj.present; after = !before; obj.present = after;
  }
  return { obj, trait, before, after, decoy: false, text: describe(obj, trait, before, after) };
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
    G.pending.push({ obj: null, trait: 'decoy', decoy: true, text: 'nothing changed — it was a decoy blink' });
    showBanner('IT BLINKED… DID IT?', 'decoy');
  } else {
    G.pending.push(mutate());
    showBanner('IT BLINKED — WHAT CHANGED?');
  }
  updateHud();
}

// ---- accusation ----------------------------------------------------------
function accuseAt(x, y) {
  if (G.mode !== 'play' || G.blinkAnim > 0.55) return;
  const objs = G.built.objects;
  let best = null, bestD = 1e9;
  for (const o of objs) {
    const d = Math.hypot(o.x - x, o.y - y);
    if (d < Math.max(46, o.size * 1.25) && d < bestD) { best = o; bestD = d; }
  }
  const idx = best ? G.pending.findIndex(p => !p.decoy && p.obj.id === best.id) : -1;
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
    G.pending.splice(idx, 1);
    unlock('decoy');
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
  if (G.found === 1) unlock('first');
  if (G.lens) unlock('lens');
  const pts = addScore(100 + Math.max(0, Math.round((G.blinkIn / G.blinkEvery) * 60)));
  G.circles.push({ x: change.obj.x, y: change.obj.y, r: change.obj.size * 1.45, born: performance.now() });
  burst(change.obj.x, change.obj.y, '#e8a33d');
  showToast('Caught: ' + change.text + '  +' + pts);
  checkWin();
  updateHud();
}

function addScore(base) {
  const mult = 1 + Math.min(9, G.streak - 1) * 0.25;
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
function startRoom(idx) {
  G.roomIdx = idx;
  G.built = buildRoom(idx, SEED);
  const room = G.built.room;
  G.mode = 'play';
  G.lives = G.difficulty.lives;
  G.score = 0; G.streak = 0; G.found = 0; G.wrongs = 0;
  G.needed = Math.max(3, room.diffs + G.difficulty.diffDelta);
  G.blinkEvery = Math.round(room.blinkMs * G.difficulty.blinkScale);
  G.blinkIn = G.blinkEvery * 0.8;   // a breath to look at the room first
  G.pending = []; G.circles = []; G.particles = [];
  G.hints = 2; G.freezes = 1; G.frozen = 0; G.lens = false;
  G.rng = makeRng(SEED + '|play|' + idx + '|' + Date.now());
  showBanner(room.boss ? 'THE BLINKER IS WATCHING' : 'MEMORISE THE ROOM…', room.boss ? 'decoy' : 'good');
  renderPlayPanel();
  updateHud();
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
  showBanner('ROOM CAUGHT — ' + '★'.repeat(stars), 'good');
  const next = G.roomIdx + 1;
  panel.innerHTML =
    '<h2>' + room.name + ' — cleared ' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</h2>' +
    '<p>You caught ' + G.found + ' changes for <b>' + G.score + '</b> points' +
    (G.wrongs === 0 ? ', without one wrong accusation' : ' with ' + G.wrongs + ' wrong accusation' + (G.wrongs > 1 ? 's' : '')) +
    '. The room settles, for now. It will blink again when you come back — it always does.</p>' +
    '<div class="row">' +
    (next < ROOMS.length ? '<button class="primary" id="btn-next">Next room: ' + ROOMS[next].name + ' →</button>' : '') +
    '<button id="btn-again">Blink this room again</button>' +
    '<button id="btn-map">House map</button></div>';
  wire('btn-next', () => startRoom(next));
  wire('btn-again', () => startRoom(G.roomIdx));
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
    '<p>' + why + ' You caught ' + G.found + ' of ' + G.needed + ' changes.</p>' +
    (missed ? '<p style="margin-top:8px">What you missed:<br>' + missed + '</p>' : '') +
    '<div class="row"><button class="primary" id="btn-retry">Try the room again</button>' +
    '<button id="btn-map">House map</button></div>';
  wire('btn-retry', () => startRoom(G.roomIdx));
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
    '<button id="btn-lens" aria-pressed="' + G.lens + '">Lens ' + (G.lens ? 'on' : 'off') + '</button>' +
    (room.boss ? '<button id="btn-nothing" class="primary">Nothing changed</button>' : '') +
    '<button id="btn-quit">Leave room</button>' +
    '<span id="pending-note" style="color:#b9a8dd"></span></div>';
  wire('btn-hint', useHint);
  wire('btn-freeze', useFreeze);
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
  G.built = buildRoom(Math.min(11, Math.max(0, Object.keys(save.stars).length)), SEED);
  let html = '<h2>The four houses</h2>' +
    '<p>Twelve rooms, four houses, three Blinkers and the First Blinker. ' +
    'Clear a room to unlock the next. Total score banked: <b>' + save.totalScore + '</b>.</p>' +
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
    '<p>Stare at the room. Every few seconds the eyelids close — the room <b>blinks</b> — ' +
    'and while they are shut, one object changes one thing: its colour, its size, which way ' +
    'it faces, how many marks it carries, or whether it exists at all.</p>' +
    '<p style="margin-top:8px">Click the thing that changed before the next blink. Catch it ' +
    'fast for bonus points; chain catches to build your streak multiplier. Miss it and the ' +
    'change <i>settles</i> — it stays, and the next blink adds another. Three settled changes ' +
    'and the room wins. A wrong accusation costs a life.</p>' +
    '<p style="margin-top:8px">Boss rooms are home to a Blinker, which sometimes blinks a ' +
    '<b>decoy</b>: nothing changes at all. Then the only right move is the ' +
    '<b>Nothing changed</b> button. Hints glimmer near a change, Freeze holds the eyelids ' +
    'open, and the Lens magnifies whatever you hover.</p>' +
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
    const lid = shut * 330;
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
  }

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
});

// ---- screenshot staging --------------------------------------------------
// ?shot=cover|boss|lens|map&seed=1 stages a real gameplay moment (the same
// code paths a player reaches) so the entry screenshots show the hook
// happening: a blink landing, caught changes circled, a decoy bluff.
function stageShot() {
  document.querySelector('footer').style.display = 'none';
  if (SHOT === 'map') {
    save.stars = { 0: 3, 1: 2, 2: 3, 3: 2, 4: 1, 5: 2, 6: 3, 7: 2 };
    save.best = { 0: 940, 2: 1210, 5: 1080 };
    save.totalScore = 6840;
    document.getElementById('stage').style.display = 'none';
    showMap();
    return;
  }
  const roomFor = { cover: 1, boss: 8, lens: 6 };
  startRoom(roomFor[SHOT] !== undefined ? roomFor[SHOT] : 1);
  G.rng = makeRng(SEED + '|shot|' + SHOT);
  // two changes already caught and circled, one fresh blink pending
  let lastCaught = null;
  for (let i = 0; i < 2; i++) {
    const change = mutate();
    if (!change.obj.present) change.obj.present = true;
    lastCaught = change;
    G.circles.push({ x: change.obj.x, y: change.obj.y, r: change.obj.size * 1.45, born: performance.now() - 900 });
    G.found++; G.streak++;
  }
  G.score = 640;
  if (SHOT === 'boss') {
    G.pending.push({ obj: null, trait: 'decoy', decoy: true, text: 'nothing changed' });
    showBanner('IT BLINKED… DID IT?', 'decoy');
    showToast('The Night Blinker blinks. Did anything actually change?');
  } else {
    let change = mutate();
    while (!change.obj.present) { change.obj.present = true; change = mutate(); }
    G.pending.push(change);
    showBanner('IT BLINKED — WHAT CHANGED?');
    showToast('Caught: ' + lastCaught.text + ' — one more change is hiding.');
  }
  if (SHOT === 'lens') {
    G.lens = true;
    const target = G.pending[0].obj;
    G.mouse = { x: target.x, y: target.y };
    G.ring = { x: target.x, y: target.y };
    renderPlayPanel();
  }
  G.blinkIn = G.blinkEvery * 0.62;
  G.blinkAnim = SHOT === 'cover' ? 0.9 : 0;
  updateHud();
}

if (SHOT) stageShot(); else showMap();
requestAnimationFrame(frame);
