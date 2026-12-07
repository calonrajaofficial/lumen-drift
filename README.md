[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/calonrajaofficial/lumen-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/calonrajaofficial/lumen-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Lumen Drift — A Cartographer's Voyage

An original 2D space exploration game, built for make.fun's
"Make the best space exploration game" bounty ($175, 50 paid places).
It runs offline in a desktop browser from static files — no build step,
no network request, no library.

## The game

You are the cartographer of the **SS Lumen Drift**, mapping the Lumen
Reach: nine original worlds around one star, seven lost survey beacons,
two asteroid belts and three wandering flare storms. The star chart
starts blank. Chart every beacon, harvest what the worlds offer, and
bring the completed map home to **Relay Halcyon** before the 12-day
survey window closes.

- **Fly with drift.** WASD or arrow keys thrust; cut the engines and the
  ship keeps its velocity. Click the star map to set an autopilot course.
- **Fuel is a decision.** Thrust burns fuel, fuel costs credits, and the
  station is the only place to refuel. A long route to a far beacon is a
  gamble against the tank.
- **Scan (F).** A scan answers: it logs a world's discovery, charts a
  nearby beacon, and writes the finding into the Captain's Log.
- **Harvest (E).** Fly close to a planet and gather crystals, ice or
  relics. Each world's beds thin with every pass, so the next move is
  always somewhere new.
- **Dock (E at the station).** Sell cargo, refuel, repair the hull, and
  buy upgrades: Auxiliary Tanks, Hull Plating, Ion Thrusters and a
  Long-Range Scanner.
- **Hazards.** Asteroids hit the hull; flare storms scorch it. Hull at
  zero, fuel at zero adrift, or the window closing all end the mission.
- **Score.** Credits earned, 500 per discovery, 400 per beacon charted.
  Win by charting all seven beacons and delivering the map at the station.

Sound is synthesized live with the Web Audio API (scan pings, pickup
chimes, discovery arpeggios, thrust hum) — no audio files. Press M to
mute. The best score is kept in the browser.

## How to play locally

```sh
node serve.ts
# open http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

## Screenshots

`screenshots/` holds three real renders of the game's own code, staged
deterministically with `?shot=start|play|end&seed=7`:

1. `1-start.png` — the title screen over the Reach
2. `2-play.png` — mid-flight near Virelle, scan ringing out, log full
3. `3-end.png` — mission complete, with the final stats

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | Page, HUD, overlays |
| `game/style.css` | The interface's look |
| `game/src/config.js` | Tuning and the catalog of worlds |
| `game/src/random.js` | Seeded random source |
| `game/src/galaxy.js` | Building the star map |
| `game/src/ship.js` | Ship physics, fuel, hull, cargo |
| `game/src/input.js` | Keyboard, mouse and touch |
| `game/src/audio.js` | Synthesized sound |
| `game/src/journal.js` | The Captain's Log |
| `game/src/render.js` | Canvas drawing, all procedural art |
| `game/src/main.js` | Game loop, mission, scan, dock, upgrades |
| `main.ts` | Hand-in program |
| `serve.ts` | Local static server for testing |

## License

MIT — see `LICENSE`.
