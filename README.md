# best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Zaianlpfp/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Zaianlpfp/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**The Aurora Hole — Ice Fishing Under the Northern Lights.** A complete
fishing game for the desktop browser, built for make.fun's
[“Make the best fishing game”](https://make.fun/bounty/best-fishing-game-20261213-1200)
bounty. One cutaway frame: aurora sky and snowfield above, the ice slab in
cross-section, and the dark green world underneath where your jig, your
sonar cone and the fish all live. It plays offline from its own static
files: no library, no network request, every fish drawn true to its
species and every sound synthesised in code.

## How it plays

- **Drop the jig** — hold mouse or Space to charge, release to drop through
  the drilled hole. The charge sets the depth in metres; **↑ / ↓** works
  the jig up and down while you wait. Species cruise at their own depth,
  so where you park the jig decides what can bite.
- **Read the shadow** — a silhouette closes on the jig as the bite builds,
  the sonar cone rings it at 2 / 4 / 6 m, nibbles flicker, then the real
  bite throws a huge **!**. Strike fast to hook, faster for a PERFECT HOOK
  coin bonus. With the top sonar the shadow even gets a species guess.
- **Fight, don't mash** — hold to reel while the tension needle sits in
  the green window. The fish telegraphs its surge ("it gathers itself…"),
  then runs: let go or the line snaps at its rated tension. Too much
  slack and it slips the hook. A northern pike lunges; a burbot bulldogs;
  a sturgeon simply leaves.
- **Three holes, three lights** — Reed Shallows, Sunken Timber and The
  Deep Trench (keys **1 2 3**), across Polar Dawn, Grey Midday and Aurora
  Night (**T**). Perch and pike haunt the reeds, char and trout circle
  the drowned pines, and the armoured lake sturgeon only rises in the
  trench under the aurora. Daily weather (−18 °C still, snowfall, wind)
  speeds or slows the bite.
- **The day is counted** — every landed fish goes in the catch log with
  weight and coins, tails-up in the bucket beside the hole, with a
  running day total. A daily hunt names one species for a bonus, combo
  streaks multiply consecutive catches, and sleeping (**N**) closes the
  ice ledger and names tomorrow's hunt.
- **Gear changes the cast** — four tackle lines in the shop (**B**): the
  rod widens the green tension window, the line raises the snap point,
  the jig speeds bites and calls deeper species, and the sonar sharpens
  the shadow tell. Each tier says exactly what it changes.

Seven species — yellow perch, lake whitefish, arctic char, burbot, lake
trout, northern pike and the lake sturgeon — each with its own silhouette
(duckbill and bean spots, spiny sail and bars, pink spots, chin barbel,
forked tail, bony scutes), depth, fight temperament and price.

## Run it

```sh
node serve.ts
```

Then open the printed address. Node 22.18 or later; the hand-in program is
`main.ts` (`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the dossier).

## Layout

- `game/index.html` + `game/style.css` — the frame, HUD and panels
- `game/src/species-and-spots.js` — species, holes, hours, gear, bite odds
- `game/src/fish-silhouettes.js` — every species drawn from its own shape
- `game/src/frozen-lake-scene.js` — aurora sky, ice cross-section, sonar, fisher
- `game/src/catch-log-and-shop.js` — the counted day and the tackle shop
- `game/src/sound-synth.js` — synthesised plips, reel clicks and jingles
- `game/src/main.js` — drop / bite / fight state machine and input

---

<sub>Entered on [make.fun](https://make.fun/?ref=vdteqqjz&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
