# TESTLOG — Willowdale Rooftop Garden

Play-tested 2026-12-02 in headless Chrome for Testing, served from `game/` on
localhost, driven with real CDP mouse/keyboard events (driver in the
`-logs/` directory, not part of the entry).

## Play-test (25/25 checks passed, driver-run-8)

- Title screen loads; Start button begins play.
- Trowel tills a bed; Seeds plants Sproutberry (seed count 6 → 5);
  Watering Can fills the bed to 100% water.
- Ending the day advances Day 1 → 2 → 3; a watered Sproutberry reaches
  mature after 2 watered Spring days (1.5x season rate).
- Basket harvests the mature crop: +9 coins, harvest count 0 → 1, bed left
  empty but tilled.
- A snail spawned on a planted bed is shooed by clicking its bed.
- Space pauses and resumes. Day 5 → 6 changes the season to Summer.
- Day 20 → 21 shows the year-end screen with a final score; R restarts a
  new year at Day 1.
- Zero external network requests (38 requests, all localhost); zero console
  errors or exceptions.

## Extra rules probe (7/7 passed)

- A crop left unwatered withers after dry days; the Trowel clears it.
- Rain waters every planted bed to 100% for free.
- Moonmelon refuses to grow in Spring; buying a Starcarrot seed costs 6 coins.
- Score = coins earned + harvests.

## Modules

Every `game/src/*.js` file parses as an ES module (`node --check` on `.mjs`
copies): audio, config, input, main, random, render, shots, world — all OK.

## Screenshots (real renders of this game's own code, 1280x720 JPEG)

| File | Size | Shows |
| --- | --- | --- |
| 1-start.jpg | 87,200 bytes | Title screen, controls, Start button |
| 2-play.jpg | 146,651 bytes | Mid-play, Day 8 Summer: watering can in hand, beds at Seed/Sprout/Growing/Mature, seed + harvest inventory, 20-day season calendar |
| 3-end.jpg | 97,196 bytes | Year-end screen: final score 227, 31 harvests, 196 coins, best crop Sproutberry |

All three are 1280x720, each under the 256 KiB cap, taken with
`?shot=start|play|end&seed=1`.

## Gate-limit checks (via `main.ts`, out dir in the logs directory)

- `main.ts` exit 0; `out/` holds game/ + screenshots/ + dossier.json.
- dossier.json byte-identical across two separate runs.
- /output total: 13 files, 892,078 bytes (cap 1,000 entries / 64 MiB).
- game/: 9 files, ~58 KiB (cap 993 entries / 48 MiB); index.html 908 bytes
  (cap 1 MiB); dossier.json ~502 KiB (cap 1.5 MiB).
- Work dir holds only the deliverables: main.ts, game/, screenshots/,
  vendor/makefun-game.ts, README.md, TESTLOG.md (plus init's .makefun/ and
  LICENSE).
