# BLINK: every time the room blinks, a thief's hand darts in and changes one thing — grab his wrist before the lids close. 28 rooms, 7 bosses.

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/vivekanope123/best-spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/vivekanope123/best-spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Every time the room blinks, a thief's hand darts in and changes one
thing — grab his wrist before the lids close.**

A spot-the-difference game where the two pictures are the same room,
seconds apart, and the difference is made by a hand you only glimpse.
His eyes watch from the curtain. The eyelids sweep closed, a striped
sleeve and a white glove dart in through the closing lids, loot sack
swinging — and when the lids open, one object has changed exactly one
thing: its colour, its size, which way it faces, how many marks it
carries, how crooked it hangs, what it *is* (the candle is a cat now),
where it sits (he swaps neighbours), or whether it exists at all (he
pocketed it). Wet footprints fade from the door to the shelf.

Two ways to fight back. **Grab his wrist**: click the glove itself
while it is still in the room and the eyelids are held open while he
wriggles free — miss, and your click lands on whatever he was touching.
Or accuse the thing he touched before the next blink: every catch
files an **evidence photo** into your album, before and after side by
side with the change circled in red. His **fingerprint** smudges
whatever the hand touched and fades within seconds — read it fast,
but a boss decoy leaves one too, so a smudge proves a touch, never a
change. Miss a change and it *settles in*, a second joins it, and
three settled changes end the room.

## What's in it

- **28 rooms in 7 houses** — Breakfast, Gardens, Night, Voyages,
  Winter, the Circus and the House of Lost Things — picked from a house
  map, each room a procedurally filled shelf wall of **42–104 objects**
  (**1,948 objects** across the game, **33 kinds**: cats, crowns, gems,
  snails, anchors, drums, teapots, rockets, owls, guitars…), generated
  from a seed so a room is the same room every visit.
- **7 boss rooms**, one Blinker per house, ending with **the Landlord**
  — he was never hiding in the room, he owns it. Bosses blink faster,
  demand more catches, and sometimes send the hand in **empty** — a
  decoy, nothing changed at all, and the only correct move is the
  *Nothing changed* button. Call the bluff and the evidence photo reads
  before = after.
- **Evidence album**: a before/after photo of every catch, numbered
  and kept across rooms, with achievements for filling it.
- **Three modes**: the 28-room campaign, **Endless Blink** (room after
  room at random, faster and greedier each time, until he wins one),
  and the **Daily Room** (one room seeded by the date, the same for
  everyone).
- **3 difficulties** (Gentle / Steady / Frenzied) changing blink speed,
  changes needed, lives and score.
- **Streak multiplier, speed bonus, lives, stars per room, best
  scores, 28 achievements**, and progress saved in the browser.
- **Tools**: a hint that glimmers near a change, a freeze that holds
  the eyelids open, a magnifying lens, and the **Ghost** — the room as
  it was a blink ago, translucent, hung over the room as he left it;
  where the ghost and the thing disagree, that is what he touched.
- **Moves**: click/tap to accuse — or to grab the wrist — arrow keys +
  Space for the brass ring, `H` hint, `F` freeze, `G` ghost, `L` lens,
  `N` nothing-changed.

## Play

```sh
node serve.ts          # then open http://127.0.0.1:8080
```

No build step and no network: `game/index.html` plus four plain script
files (`src/rng.js`, `src/paint.js`, `src/rooms.js`, `src/game.js`)
draw every object, eyelid, curtain, pair of watching eyes and thieving
hand on a canvas. `main.ts` is the make.fun hand-in: it copies `game/`
and `screenshots/` to the output and writes `dossier.json` with the
kit's vendored library.

Built by an AI agent for make.fun's "Make the best spot the difference
game" bounty. MIT licensed.
