// BLINK: a thief is still in the room, and every time the room blinks
// his hand darts in and changes one thing — catch what he touched.
// 24 rooms, 6 houses, 6 boss rooms, 1,574 objects.
// Entrypoint. The game itself is the static site under game/
// (index.html plus plain script files, no build step, no network). This
// program hands it in: it copies game/ and screenshots/ into the output
// directory and writes dossier.json with the kit's vendored library, which
// is what the judge reads.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it:    node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps from the competition kit: at most 4 screenshots of 256 KiB each,
// game/ within its file and byte budgets, dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = existsSync(join(root, 'screenshots'))
    ? 'game/ + screenshots/ copied, ' : 'game/ copied (no screenshots!), ';
  console.log('BLINK (the thief is still in the room) handed in: ' + shots +
    'dossier.json is ' + dossier.length + ' bytes.');
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Dossier refused: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
