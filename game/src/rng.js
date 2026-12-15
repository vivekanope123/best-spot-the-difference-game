// BLINK — seeded randomness. Every room is generated from a seed, so a room
// is the same room on every visit, and a screenshot seed always shows the
// same arrangement of objects.
'use strict';

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedText) {
  let state = hashSeed(String(seedText)) || 1;
  function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const t = out[i]; out[i] = out[j]; out[j] = t;
      }
      return out;
    },
  };
}

// The palette every object draws from. A blink that recolours an object
// always moves it to a different entry, never a shade of the same one.
const PALETTE = [
  '#c8433c', '#e8a33d', '#2e7f7a', '#3d6bc8', '#7a4a9e',
  '#d96c9e', '#5d9e46', '#e4d7b8', '#8a5a33', '#37474f',
];
const PALETTE_NAMES = [
  'red', 'amber', 'teal', 'blue', 'violet',
  'pink', 'green', 'cream', 'brown', 'slate',
];
