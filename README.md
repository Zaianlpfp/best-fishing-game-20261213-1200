# best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Zaianlpfp/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Zaianlpfp/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Duskpier — One More Cast.** A complete fishing game for the desktop browser,
built for make.fun's [“Make the best fishing game”](https://make.fun/bounty/best-fishing-game-20261213-1200)
bounty. It plays offline from its own static files: no library, no network
request, every fish drawn and every sound synthesised in code.

## How it plays

- **Cast** — hold mouse or Space to charge, release to throw. The gold zone
  reaches the deep band where the big fish live.
- **Fish your depth** — while you wait, **↑ / ↓** raises and lowers the hook
  through three depth bands (surface, mid, deep). Species bite hardest in
  their own band, the gold tick on the depth ruler shows your metres, and a
  **shadow silhouette** closes on the hook as the bite builds — read its
  approach, then the nibbles, then the real bite's **!**. Press fast to hook,
  faster for a PERFECT HOOK (perfects stack a coin bonus).
- **The tide turns daily** — spring, rising, slack or falling: each tide
  changes bite speed and drifts your bobber with the current.
- **The Legendary Hunt** — every dawn names one rare species (Golden Koi,
  Moon Eel, Bluefin Tuna, Mahi-mahi or the Sunken Chest) with a quota and a
  fat coin bonus, tracked in the HUD and the ledger with progress pips and
  where/when to find it. The hunted species bites more often that day, its
  shadow is called out as it circles your hook, and landing the quota pays
  the bonus on the catch card.
- **Combo streaks** — consecutive landed fish build a combo (×2, ×3, …)
  that multiplies every catch up to ×2.0, shown as a big badge mid-fight
  and in the HUD. Lose one fish and the combo is gone.
- **Daily weather** — clear, windy or drizzle, on top of the tide: wind
  chops the surface and drifts the bobber, drizzle rings the water and
  brings bites quicker, clear days let you sight-fish the shadows. The
  sky, clouds, rain and whitecaps all show it.
- **Fight, don't mash** — hold to reel while the tension needle sits in the
  green. The fish telegraphs its surge (a splash, “It gathers itself…”), then
  runs: let go or the line snaps. Too slack for too long and it slips the hook.
- **Spots and hours matter** — Sunny Pier, Coral Reef and The Deep Drop, across
  dawn, noon, dusk and night. The Golden Koi only rises at dawn over the reef;
  the Moon Eel only glows in the deep at night; tuna hunt at noon.
- **The day is worth counting** — every catch lands in the ledger with its
  weight, spot, hour and coin value; a daily earnings target pays a bonus, and
  the day ends with its own ledger page.
- **Gear changes the cast** — three rods (reach and reel speed; the Carbon Rod
  unlocks The Deep Drop), three lines (how much tension you may hold), and four
  lures that each call different species.

Ten species in all — anchovy to bluefin tuna, plus an old boot and a sunken
chest — each with its own silhouette, fight temperament and price, tracked in
the ledger's species collection.

## Run it

```sh
node serve.ts
```

Then open the printed address. Node 22.18 or later; the hand-in program is
`main.ts` (`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the dossier).

## Layout

- `game/index.html` + `game/style.css` — the frame and the panels
- `game/src/data.js` — phases, spots, species, tackle, bite odds
- `game/src/fish-art.js` — every species drawn from its own silhouette
- `game/src/scene.js` — sky, cross-section sea, pier, angler, meters
- `game/src/panels.js` — catch log and tackle shop
- `game/src/audio.js` — synthesised waves, splashes, bite bell, jingles
- `game/src/main.js` — cast / bite / fight state machine and input

---

<sub>Entered on [make.fun](https://make.fun/?ref=vdteqqjz&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
