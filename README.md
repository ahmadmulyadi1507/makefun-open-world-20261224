# Kasemen Vale — Kurir Senja Pesisir

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ahmadmulyadi1507/makefun-open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ahmadmulyadi1507/makefun-open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world courier game in the browser. You are the sunset
courier of Kasemen Vale, a coastal valley of 3600 × 2600 metres with
eight named landmarks — **Menara Pesisir** (the lighthouse),
**Pelabuhan Karang** (coral harbour), **Pasar Ikan** (fish market),
**Kampung Nelayan** (fishing village), **Hutan Mangrove**,
**Jembatan Sungai** (river bridge), **Bukit Senja** (sunset hill) and
**Tambak Garam** (salt ponds). Cross it on foot or by motorbike,
follow the dashed route on the minimap or the full map, talk to the
people who live there, gather coins and shells, and finish a chain of
five delivery tasks before the sun touches the sea:

1. Collect Sari's parcel at Pasar Ikan.
2. Deliver it to Bimo, the harbour master.
3. Gather 5 shells from the wet sand and return them to Sari.
4. Carry medicine south to Rahma in Kampung Nelayan.
5. Ride Rahma's letter to Darto at the lighthouse — against the
   sunset timer.

Everything is procedural canvas art and Web Audio sound: no image
files, no fonts, no libraries, no network requests. The game is
static files under `game/` and plays offline in desktop Chrome.

## Controls

| Key | Action |
| --- | --- |
| W A S D / arrows | walk (steer + throttle/brake while riding) |
| Shift | run (stamina) |
| E | talk · mount / park the motorbike · advance dialog |
| M | full map with landmarks and route |
| P / Esc | pause |
| N | mute |
| R | restart the day |
| Mouse | click to start / advance dialog, hold to walk or ride toward the pointer |

## Play locally

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static HTTP server.

## Layout

- `game/index.html` — page shell
- `game/src/world.js` — geography: landmarks, roads, buildings, people
- `game/src/quests.js` — the five-task chain and its dialog
- `game/src/render.js` — all canvas drawing: world, HUD, map, screens
- `game/src/main.js` — game state, movement, collisions, camera
- `game/src/input.js` — keyboard / mouse / touch
- `game/src/audio.js` — procedural Web Audio sound
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real browser renders (`?shot=title|quest|ride|map`)

## License

MIT — see `LICENSE`.
