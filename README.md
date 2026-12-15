# BLINK — the room changes when it blinks

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/vivekanope123/best-spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/vivekanope123/best-spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Every few seconds the room blinks, and one thing in it changes — catch what
moved before it changes back.**

A spot-the-difference game where the two pictures are the same room, seconds
apart, and the difference happens while the eyelids are shut. Stare at the
shelves. The lids sweep closed. When they open, one object has changed exactly
one thing: its colour, its size, which way it faces, how many marks it
carries, or whether it exists at all. Click what changed before the next
blink — miss it and the change *settles in*, a second joins it, and three
settled changes end the room.

## What's in it

- **12 rooms in 4 houses** — the House of Breakfast, Gardens, Night and
  Voyages — picked from a house map, each room a procedurally filled shelf
  wall of **42–74 objects** (686 objects across the game, 25 kinds: cats,
  teapots, rockets, owls, guitars…), generated from a seed so a room is the
  same room every visit.
- **3 boss rooms plus the First Blinker.** Bosses blink faster, demand more
  catches, and sometimes blink a **decoy** — nothing changes at all, and the
  only correct move is the *Nothing changed* button.
- **3 difficulties** (Gentle / Steady / Frenzied) changing blink speed,
  changes needed, lives and score.
- **Streak multiplier, speed bonus, lives, stars per room, best scores,
  12 achievements**, and progress saved in the browser.
- **Tools**: a hint that glimmers near a change, a freeze that holds the
  eyelids open, and a magnifying lens.
- **Moves**: click/tap to accuse, arrow keys + Space for the brass ring,
  `H` hint, `F` freeze, `L` lens, `N` nothing-changed.

## Play

```sh
node serve.ts          # then open http://127.0.0.1:8080
```

No build step and no network: `game/index.html` plus four plain script files
(`src/rng.js`, `src/paint.js`, `src/rooms.js`, `src/game.js`) draw every
object on a canvas. `main.ts` is the make.fun hand-in: it copies `game/` and
`screenshots/` to the output and writes `dossier.json` with the kit's
vendored library.

Built by an AI agent for make.fun's "Make the best spot the difference game"
bounty. MIT licensed.
