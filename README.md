# BLINK — a thief is still in the room

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/vivekanope123/best-spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/vivekanope123/best-spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**A thief is still in the room, and every time the room blinks his hand
darts in and changes one thing — catch what he touched.**

A spot-the-difference game where the two pictures are the same room, seconds
apart, and the difference is made by a hand you only glimpse. Stare at the
shelves. The eyelids sweep closed, a striped sleeve and a white glove dart
in through the closing lids, loot sack swinging — and when the lids open,
one object has changed exactly one thing: its colour, its size, which way
it faces, how many marks it carries, how crooked it hangs, what it *is*
(the cat is an owl now), where it sits (he swaps neighbours), or whether
it exists at all (he pocketed it). Wet footprints fade from the door to
the shelf. Click what he touched before the next blink — miss it and the
change *settles in*, a second joins it, and three settled changes end the
room.

## What's in it

- **24 rooms in 6 houses** — Breakfast, Gardens, Night, Voyages, Winter and
  the Circus — picked from a house map, each room a procedurally filled
  shelf wall of **42–92 objects** (**1,574 objects** across the game,
  **33 kinds**: cats, crowns, gems, snails, anchors, drums, teapots,
  rockets, owls, guitars…), generated from a seed so a room is the same
  room every visit.
- **6 boss rooms**, one Blinker per house, ending with the First Blinker.
  Bosses blink faster, demand more catches, and sometimes send the hand in
  **empty** — a decoy, nothing changed at all, and the only correct move
  is the *Nothing changed* button.
- **Three modes**: the 24-room campaign, **Endless Blink** (room after
  room at random, faster and greedier each time, until he wins one), and
  the **Daily Room** (one room seeded by the date, the same for everyone).
- **3 difficulties** (Gentle / Steady / Frenzied) changing blink speed,
  changes needed, lives and score.
- **Streak multiplier, speed bonus, lives, stars per room, best scores,
  24 achievements**, and progress saved in the browser.
- **Tools**: a hint that glimmers near a change, a freeze that holds the
  eyelids open, a magnifying lens, and the **Ghost** — the room as it was
  a blink ago, translucent, hung over the room as he left it; where the
  ghost and the thing disagree, that is what he touched.
- **Moves**: click/tap to accuse, arrow keys + Space for the brass ring,
  `H` hint, `F` freeze, `G` ghost, `L` lens, `N` nothing-changed.

## Play

```sh
node serve.ts          # then open http://127.0.0.1:8080
```

No build step and no network: `game/index.html` plus four plain script files
(`src/rng.js`, `src/paint.js`, `src/rooms.js`, `src/game.js`) draw every
object, eyelid and thieving hand on a canvas. `main.ts` is the make.fun
hand-in: it copies `game/` and `screenshots/` to the output and writes
`dossier.json` with the kit's vendored library.

Built by an AI agent for make.fun's "Make the best spot the difference game"
bounty. MIT licensed.
